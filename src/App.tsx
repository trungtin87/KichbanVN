import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  Copy,
  Download,
  FileCode2,
  FileDown,
  FileText,
  Home,
  Image as ImageIcon,
  LayoutGrid,
  MoreVertical,
  Package,
  Printer,
  ScrollText,
  Settings,
  Upload,
} from 'lucide-react';
import {
  AppRoute,
  EditorView,
  LookStyle,
  Project,
  Scene,
  Shot,
  StoryboardLayout,
} from './types/storyboard';
import { createBlankProject, createId, createSeedProject } from './data/presets';
import { parseScriptText } from './utils/scriptParser';
import { exportProjectJson } from './utils/export';
import { exportProjectToVectorSvg } from './utils/vectorExport';
import { exportStoryboardProPackage } from './utils/storyboardProExport';
import { buildScreenplayFromProject, exportFinalDraftFdxFile } from './utils/finalDraft';
import { CreateHomeView } from './components/views/CreateHomeView';
import { StoryboardView } from './components/views/StoryboardView';
import { CanvasEditor } from './components/canvas/CanvasEditor';
import { ScriptView } from './components/views/ScriptView';
import { ScreenplayView } from './components/views/ScreenplayView';
import { StoryBibleView } from './components/views/StoryBibleView';
import { VideoView } from './components/views/VideoView';
import { ImportScriptModal } from './components/modals/ImportScriptModal';
import { ProjectSettingsModal } from './components/modals/ProjectSettingsModal';

const STORAGE_KEY = 'inkboard_projects_v4';

const VIEW_META: { id: EditorView; label: string; icon: React.ReactNode }[] = [
  { id: 'bible', label: 'Hồ sơ câu chuyện', icon: <BookOpen className="w-4 h-4" /> },
  { id: 'screenplay', label: 'Viết kịch bản', icon: <FileText className="w-4 h-4" /> },
  { id: 'script', label: 'Kịch bản theo cảnh', icon: <ScrollText className="w-4 h-4" /> },
  { id: 'storyboard', label: 'Bảng phân cảnh', icon: <LayoutGrid className="w-4 h-4" /> },
  { id: 'canvas', label: 'Bàn dựng khung hình', icon: <ImageIcon className="w-4 h-4" /> },
  { id: 'video', label: 'Xem trước & Xuất phim', icon: <Clapperboard className="w-4 h-4" /> },
];

function loadInitialProjects(): Project[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [createSeedProject()];
}

export default function App() {
  const [projects, setProjects] = useState<Project[]>(loadInitialProjects);
  const [route, setRoute] = useState<AppRoute>('editor');
  const [activeProjectId, setActiveProjectId] = useState<string>(() => loadInitialProjects()[0].id);
  const [view, setView] = useState<EditorView>('storyboard');
  const [storyboardLayout, setStoryboardLayout] = useState<StoryboardLayout>('tiles');
  const [activeShotId, setActiveShotId] = useState<string>(() => loadInitialProjects()[0].shots[0]?.id || '');

  // Dropdowns & modals
  const [showViewMenu, setShowViewMenu] = useState(false);
  const [showRightMenu, setShowRightMenu] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [exportProgress, setExportProgress] = useState<string | null>(null);
  const [printRequestNonce, setPrintRequestNonce] = useState(0);
  const importJsonRef = useRef<HTMLInputElement>(null);

  // History stack for Undo/Redo within the active project
  const [past, setPast] = useState<Project[]>([]);
  const [future, setFuture] = useState<Project[]>([]);

  // Persist projects to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
    } catch {
      // ignore quota errors
    }
  }, [projects]);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) || projects[0],
    [projects, activeProjectId]
  );

  const activeShotIndex = useMemo(() => {
    const idx = activeProject.shots.findIndex((s) => s.id === activeShotId);
    return idx >= 0 ? idx : 0;
  }, [activeProject, activeShotId]);

  const activeShot = activeProject.shots[activeShotIndex] || activeProject.shots[0];
  const previousShot = activeShotIndex > 0 ? activeProject.shots[activeShotIndex - 1] : undefined;

  const updateActiveProject = useCallback(
    (updater: (proj: Project) => Project, recordHistory = false) => {
      setProjects((prev) => {
        const current = prev.find((p) => p.id === activeProject.id);
        if (!current) return prev;
        if (recordHistory) {
          setPast((h) => [...h.slice(-24), current]);
          setFuture([]);
        }
        const next = { ...updater(current), updatedAt: Date.now() };
        return prev.map((p) => (p.id === current.id ? next : p));
      });
    },
    [activeProject.id]
  );

  const handleUndo = useCallback(() => {
    setPast((prevPast) => {
      if (prevPast.length === 0) return prevPast;
      const previous = prevPast[prevPast.length - 1];
      setFuture((f) => [activeProject, ...f.slice(0, 24)]);
      setProjects((ps) => ps.map((p) => (p.id === previous.id ? previous : p)));
      return prevPast.slice(0, -1);
    });
  }, [activeProject]);

  const handleRedo = useCallback(() => {
    setFuture((prevFuture) => {
      if (prevFuture.length === 0) return prevFuture;
      const next = prevFuture[0];
      setPast((p) => [...p.slice(-24), activeProject]);
      setProjects((ps) => ps.map((p) => (p.id === next.id ? next : p)));
      return prevFuture.slice(1);
    });
  }, [activeProject]);

  const handleOpenProject = (projectId: string, startView: 'storyboard' | 'canvas' = 'storyboard') => {
    const target = projects.find((p) => p.id === projectId);
    if (!target) return;
    setActiveProjectId(target.id);
    setActiveShotId(target.shots[0]?.id || '');
    setPast([]);
    setFuture([]);
    setView(startView);
    setRoute('editor');
  };

  const handleCreateBlank = (width: number, height: number, style: LookStyle, title?: string) => {
    const proj = createBlankProject(title || 'Chưa có tiêu đề', width, height, style);
    setProjects((prev) => [proj, ...prev]);
    setActiveProjectId(proj.id);
    setActiveShotId(proj.shots[0].id);
    setPast([]);
    setFuture([]);
    setView('canvas');
    setRoute('editor');
  };

  const handleCreateFromText = (text: string, style: LookStyle) => {
    const parsed = parseScriptText(text);
    const proj: Project = {
      ...createBlankProject(parsed.detectedTitle || 'Phân cảnh mới', 1280, 720, style),
      scenes: parsed.scenes,
      shots: parsed.shots,
    };
    setProjects((prev) => [proj, ...prev]);
    setActiveProjectId(proj.id);
    setActiveShotId(proj.shots[0]?.id || '');
    setPast([]);
    setFuture([]);
    setView('storyboard');
    setRoute('editor');
  };

  const handleImportIntoProject = (data: { scenes: Scene[]; shots: Shot[]; detectedTitle?: string }) => {
    if (route === 'home') {
      const proj: Project = {
        ...createBlankProject(data.detectedTitle || 'Kịch bản đã nhập', 1280, 720, 'ink'),
        scenes: data.scenes,
        shots: data.shots,
      };
      setProjects((prev) => [proj, ...prev]);
      setActiveProjectId(proj.id);
      setActiveShotId(proj.shots[0]?.id || '');
      setView('storyboard');
      setRoute('editor');
    } else {
      updateActiveProject(
        (proj) => ({
          ...proj,
          title: data.detectedTitle || proj.title,
          scenes: data.scenes,
          shots: data.shots,
        }),
        true
      );
      setActiveShotId(data.shots[0]?.id || '');
      setView('storyboard');
    }
    setShowImportModal(false);
  };

  const handleDuplicateProject = (projectId: string) => {
    const found = projects.find((p) => p.id === projectId);
    if (!found) return;
    const copy: Project = {
      ...JSON.parse(JSON.stringify(found)),
      id: createId('proj'),
      title: `${found.title} (Bản sao)`,
      updatedAt: Date.now(),
    };
    setProjects((prev) => [copy, ...prev]);
  };

  const handleDeleteProject = (projectId: string) => {
    if (projects.length <= 1) return;
    setProjects((prev) => {
      const next = prev.filter((p) => p.id !== projectId);
      if (projectId === activeProjectId && next[0]) {
        setActiveProjectId(next[0].id);
        setActiveShotId(next[0].shots[0]?.id || '');
      }
      return next;
    });
  };

  const handleAddShot = (sceneId?: string) => {
    const targetSceneId = sceneId || activeShot?.sceneId || activeProject.scenes[0].id;
    const newShot: Shot = {
      id: createId('shot'),
      sceneId: targetSceneId,
      background: '#FFFFFF',
      updatedAt: Date.now(),
      properties: { duration: 3, shotSize: 'Trung cảnh (MS)', cameraAngle: 'Ngang tầm mắt' },
      scriptLines: [{ id: createId('line'), type: 'action', text: '' }],
      elements: [],
    };
    updateActiveProject((proj) => ({ ...proj, shots: [...proj.shots, newShot] }), true);
    setActiveShotId(newShot.id);
    if (view === 'canvas') {
      setView('canvas');
    }
  };

  const handleDuplicateShot = (shotId: string) => {
    const idx = activeProject.shots.findIndex((s) => s.id === shotId);
    if (idx === -1) return;
    const orig = activeProject.shots[idx];
    const copy: Shot = {
      ...JSON.parse(JSON.stringify(orig)),
      id: createId('shot'),
      updatedAt: Date.now(),
    };
    updateActiveProject((proj) => {
      const next = [...proj.shots];
      next.splice(idx + 1, 0, copy);
      return { ...proj, shots: next };
    }, true);
    setActiveShotId(copy.id);
  };

  const handleDeleteShot = (shotId: string) => {
    if (activeProject.shots.length <= 1) return;
    const idx = activeProject.shots.findIndex((s) => s.id === shotId);
    const remaining = activeProject.shots.filter((s) => s.id !== shotId);
    updateActiveProject((proj) => ({ ...proj, shots: remaining }), true);
    const nextFocus = remaining[Math.max(0, idx - 1)] || remaining[0];
    setActiveShotId(nextFocus.id);
  };

  const handleReorderShots = (fromId: string, toId: string) => {
    updateActiveProject((proj) => {
      const arr = [...proj.shots];
      const fromIdx = arr.findIndex((s) => s.id === fromId);
      const toIdx = arr.findIndex((s) => s.id === toId);
      if (fromIdx === -1 || toIdx === -1) return proj;
      const [moved] = arr.splice(fromIdx, 1);
      arr.splice(toIdx, 0, moved);
      return { ...proj, shots: arr };
    }, true);
  };

  const handleAddScene = () => {
    const sc: Scene = {
      id: createId('scene'),
      title: `PHÂN CẢNH ${activeProject.scenes.length + 1}`,
    };
    const sh: Shot = {
      id: createId('shot'),
      sceneId: sc.id,
      background: '#FFFFFF',
      updatedAt: Date.now(),
      properties: { duration: 3 },
      scriptLines: [{ id: createId('line'), type: 'action', text: '' }],
      elements: [],
    };
    updateActiveProject(
      (proj) => ({
        ...proj,
        scenes: [...proj.scenes, sc],
        shots: [...proj.shots, sh],
      }),
      true
    );
  };

  const handleDeleteScene = (sceneId: string) => {
    if (activeProject.scenes.length <= 1) return;
    updateActiveProject((proj) => {
      const nextScenes = proj.scenes.filter((s) => s.id !== sceneId);
      const nextShots = proj.shots.filter((sh) => sh.sceneId !== sceneId);
      return { ...proj, scenes: nextScenes, shots: nextShots };
    }, true);
  };

  const handleImportJsonFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '')) as Project;
        if (parsed && Array.isArray(parsed.shots) && parsed.shots.length > 0) {
          const imported: Project = { ...parsed, id: createId('proj'), updatedAt: Date.now() };
          setProjects((prev) => [imported, ...prev]);
          setActiveProjectId(imported.id);
          setActiveShotId(imported.shots[0].id);
          setView('storyboard');
          setRoute('editor');
        }
      } catch {
        // invalid json silently ignored
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const currentViewMeta = VIEW_META.find((m) => m.id === view) || VIEW_META[2];

  if (route === 'home') {
    return (
      <>
        <CreateHomeView
          projects={projects}
          onOpenProject={handleOpenProject}
          onCreateBlank={handleCreateBlank}
          onCreateFromText={handleCreateFromText}
          onOpenImport={() => setShowImportModal(true)}
          onDuplicateProject={handleDuplicateProject}
          onDeleteProject={handleDeleteProject}
        />
        {showImportModal && (
          <ImportScriptModal
            onClose={() => setShowImportModal(false)}
            onImport={handleImportIntoProject}
          />
        )}
      </>
    );
  }

  return (
    <div className="print-root h-[100dvh] w-screen flex flex-col bg-[#F7F5F0] text-[#1B1814] overflow-hidden overscroll-none">
      <input
        ref={importJsonRef}
        type="file"
        accept=".json"
        className="hidden"
        onChange={handleImportJsonFile}
      />

      {/* TOP STUDIO HEADER (Variation 1 architectural ledger style) */}
      <header className="no-print relative z-40 h-14 sm:h-16 px-3 sm:px-10 bg-white border-b-[1.5px] border-[#1B1814] flex items-center justify-between gap-2 sm:gap-4 shrink-0">
        {/* Left: Home button + Mode switcher */}
        <div className="flex items-center gap-2 sm:gap-4 min-w-0 flex-1">
          <button
            onClick={() => {
              setShowViewMenu(false);
              setShowRightMenu(false);
              setRoute('home');
            }}
            className="w-[38px] h-[38px] border border-[#1B1814] rounded-[2px] bg-transparent text-[#1B1814] hover:bg-[#F2EFE9] inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            title="Về trang tạo dự án"
          >
            <Home className="w-[18px] h-[18px]" />
          </button>

          <div className="relative min-w-0 max-w-full">
            <button
              onClick={() => {
                setShowViewMenu((v) => !v);
                setShowRightMenu(false);
              }}
              className="inline-flex items-center gap-2 px-2.5 sm:px-4 py-1.5 bg-white border-[1.5px] border-[#1B1814] shadow-[2px_2px_0_#1B1814] hover:bg-[#F2EFE9] font-mono text-[11px] sm:text-xs font-bold tracking-[0.04em] sm:tracking-[0.08em] uppercase text-[#1B1814] transition-colors max-w-full cursor-pointer"
            >
              <span className="shrink-0">{currentViewMeta.icon}</span>
              <span className="truncate">{currentViewMeta.label}</span>
              {showViewMenu ? (
                <ChevronUp className="w-3.5 h-3.5 text-[#1B1814] shrink-0" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-[#1B1814] shrink-0" />
              )}
            </button>

            {showViewMenu && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setShowViewMenu(false)}
                />
                <div className="absolute left-0 top-12 w-60 bg-white border-[1.5px] border-[#1B1814] shadow-[4px_4px_0_#1B1814] py-1.5 z-50">
                  {VIEW_META.map((item) => {
                    const active = item.id === view;
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          setView(item.id);
                          setShowViewMenu(false);
                        }}
                        className={`w-full flex items-center gap-3 px-4 py-2.5 font-mono text-xs tracking-[0.06em] uppercase transition-colors text-left cursor-pointer ${
                          active
                            ? 'bg-[#1B1814] text-white font-bold'
                            : 'text-[#1B1814] hover:bg-[#F2EFE9]'
                        }`}
                      >
                        <span className={active ? 'text-[#FFFFFF]' : 'text-[#1B1814]/70'}>
                          {item.icon}
                        </span>
                        {item.label}
                      </button>
                    );
                  })}
                  <div className="my-1.5 h-px bg-[#1B1814]/15" />
                  <button
                    onClick={() => {
                      setShowViewMenu(false);
                      setShowSettingsModal(true);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 font-mono text-xs tracking-[0.06em] uppercase text-[#1B1814] hover:bg-[#F2EFE9] transition-colors text-left cursor-pointer"
                  >
                    <Settings className="w-4 h-4 text-[#1B1814]/70" />
                    Cài đặt dự án
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right: Overflow menu */}
        <div className="relative shrink-0">
          <button
            onClick={() => {
              setShowRightMenu((v) => !v);
              setShowViewMenu(false);
            }}
            className="w-[38px] h-[38px] border border-[#1B1814] rounded-[2px] bg-transparent text-[#1B1814] hover:bg-[#F2EFE9] inline-flex items-center justify-center transition-colors cursor-pointer"
            title="Tùy chọn dự án"
          >
            <MoreVertical className="w-[18px] h-[18px]" />
          </button>

          {showRightMenu && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setShowRightMenu(false)}
              />
              <div className="absolute right-0 top-12 w-60 bg-white border-[1.5px] border-[#1B1814] shadow-[4px_4px_0_#1B1814] py-1.5 z-50 text-xs">
                <button
                  onClick={() => {
                    setShowRightMenu(false);
                    setShowSettingsModal(true);
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 hover:bg-[#F2EFE9] text-left text-[#1B1814] font-medium cursor-pointer"
                >
                  <Settings className="w-4 h-4 text-[#1B1814]/65" />
                  Cài đặt dự án
                </button>
                <button
                  onClick={async () => {
                    setShowRightMenu(false);
                    if (exportProgress) return;
                    setExportProgress('Đang chuẩn bị gói Storyboard Pro...');
                    try {
                      await exportStoryboardProPackage(activeProject, (cur, total, label) => {
                        setExportProgress(`${label} (${cur}/${total})`);
                      });
                    } finally {
                      setExportProgress(null);
                    }
                  }}
                  disabled={Boolean(exportProgress)}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 hover:bg-[#F2EFE9] text-left text-[#B23A22] font-bold disabled:opacity-50 cursor-pointer"
                >
                  <Package className="w-4 h-4 text-[#B23A22]" />
                  Xuất gói Storyboard Pro (.zip)
                </button>
                <button
                  onClick={() => {
                    setShowRightMenu(false);
                    const blocks =
                      activeProject.screenplay && activeProject.screenplay.length > 0
                        ? activeProject.screenplay
                        : buildScreenplayFromProject(activeProject);
                    exportFinalDraftFdxFile(activeProject, blocks);
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 hover:bg-[#F2EFE9] text-left text-[#1B1814] font-semibold cursor-pointer"
                >
                  <FileDown className="w-4 h-4 text-[#B23A22]" />
                  Xuất tệp kịch bản (.fdx)
                </button>
                <button
                  onClick={() => {
                    setShowRightMenu(false);
                    exportProjectToVectorSvg(activeProject);
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 hover:bg-[#F2EFE9] text-left text-[#1B1814] font-semibold cursor-pointer"
                >
                  <FileCode2 className="w-4 h-4 text-[#1B1814]/75" />
                  Xuất hình vẽ nét vector (.svg)
                </button>
                <div className="my-1 h-px bg-[#1B1814]/15" />
                <button
                  onClick={() => {
                    setShowRightMenu(false);
                    exportProjectJson(activeProject);
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 hover:bg-[#F2EFE9] text-left text-[#1B1814] cursor-pointer"
                >
                  <Download className="w-4 h-4 text-[#1B1814]/65" />
                  Sao lưu dự án (.json)
                </button>
                <button
                  onClick={() => {
                    setShowRightMenu(false);
                    importJsonRef.current?.click();
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 hover:bg-[#F2EFE9] text-left text-[#1B1814] cursor-pointer"
                >
                  <Upload className="w-4 h-4 text-[#1B1814]/65" />
                  Mở bản sao lưu (.json)
                </button>
                <button
                  onClick={() => {
                    setShowRightMenu(false);
                    handleDuplicateProject(activeProject.id);
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 hover:bg-[#F2EFE9] text-left text-[#1B1814] cursor-pointer"
                >
                  <Copy className="w-4 h-4 text-[#1B1814]/65" />
                  Nhân bản dự án
                </button>
                <button
                  onClick={() => {
                    setShowRightMenu(false);
                    setView('video');
                    setPrintRequestNonce((n) => n + 1);
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 hover:bg-[#F2EFE9] text-left text-[#1B1814] cursor-pointer"
                >
                  <Printer className="w-4 h-4 text-[#1B1814]/65" />
                  In bảng phân cảnh
                </button>
              </div>
            </>
          )}
        </div>
      </header>

      {/* ACTIVE VIEW */}
      <main className="flex-1 flex flex-col min-h-0 overflow-hidden">
        {view === 'storyboard' && (
          <StoryboardView
            project={activeProject}
            activeShotId={activeShot.id}
            layout={storyboardLayout}
            onChangeLayout={setStoryboardLayout}
            onSelectShot={(id) => setActiveShotId(id)}
            onEditShot={(id) => {
              setActiveShotId(id);
              setView('canvas');
            }}
            onAddShot={handleAddShot}
            onDuplicateShot={handleDuplicateShot}
            onDeleteShot={handleDeleteShot}
            onUpdateShot={(shotId, updater) =>
              updateActiveProject((proj) => ({
                ...proj,
                shots: proj.shots.map((s) => (s.id === shotId ? updater(s) : s)),
              }))
            }
            onUpdateSceneTitle={(sceneId, title) =>
              updateActiveProject((proj) => ({
                ...proj,
                scenes: proj.scenes.map((sc) => (sc.id === sceneId ? { ...sc, title } : sc)),
              }))
            }
            onToggleSceneCollapse={(sceneId) =>
              updateActiveProject((proj) => ({
                ...proj,
                scenes: proj.scenes.map((sc) =>
                  sc.id === sceneId ? { ...sc, collapsed: !sc.collapsed } : sc
                ),
              }))
            }
            onReorderShots={handleReorderShots}
          />
        )}

        {view === 'canvas' && activeShot && (
          <CanvasEditor
            project={activeProject}
            shot={activeShot}
            previousShot={previousShot}
            shotIndex={activeShotIndex}
            totalShots={activeProject.shots.length}
            canUndo={past.length > 0}
            canRedo={future.length > 0}
            onUndo={handleUndo}
            onRedo={handleRedo}
            onUpdateShot={(updater, recordHistory = false) =>
              updateActiveProject(
                (proj) => ({
                  ...proj,
                  shots: proj.shots.map((s) =>
                    s.id === activeShot.id ? updater(s) : s
                  ),
                }),
                recordHistory
              )
            }
            onSelectShotByIndex={(idx) => {
              const target = activeProject.shots[idx];
              if (target) setActiveShotId(target.id);
            }}
            onAddNewShot={() => handleAddShot(activeShot.sceneId)}
          />
        )}

        {view === 'screenplay' && (
          <ScreenplayView
            project={activeProject}
            onUpdateProject={updateActiveProject}
            onSyncToStoryboard={(data, mode) => {
              updateActiveProject(
                (proj) =>
                  mode === 'append'
                    ? {
                        ...proj,
                        scenes: [...proj.scenes, ...data.scenes],
                        shots: [...proj.shots, ...data.shots],
                      }
                    : {
                        ...proj,
                        scenes: data.scenes,
                        shots: data.shots,
                      },
                true
              );
              if (data.shots[0]?.id) {
                setActiveShotId(data.shots[0].id);
              }
              setView('storyboard');
            }}
          />
        )}

        {view === 'script' && (
          <ScriptView
            project={activeProject}
            onOpenImport={() => setShowImportModal(true)}
            onEditShotCanvas={(id) => {
              setActiveShotId(id);
              setView('canvas');
            }}
            onAddShot={handleAddShot}
            onAddScene={handleAddScene}
            onUpdateSceneTitle={(sceneId, title) =>
              updateActiveProject((proj) => ({
                ...proj,
                scenes: proj.scenes.map((sc) => (sc.id === sceneId ? { ...sc, title } : sc)),
              }))
            }
            onDeleteScene={handleDeleteScene}
            onUpdateShot={(shotId, updater) =>
              updateActiveProject((proj) => ({
                ...proj,
                shots: proj.shots.map((s) => (s.id === shotId ? updater(s) : s)),
              }))
            }
            onDeleteShot={handleDeleteShot}
          />
        )}

        {view === 'bible' && (
          <StoryBibleView
            project={activeProject}
            onUpdateProject={(updater) => updateActiveProject(updater)}
          />
        )}

        {view === 'video' && (
          <VideoView
            project={activeProject}
            onUpdateShot={(shotId, updater) =>
              updateActiveProject((proj) => ({
                ...proj,
                shots: proj.shots.map((s) => (s.id === shotId ? updater(s) : s)),
              }))
            }
            onEditShot={(id) => {
              setActiveShotId(id);
              setView('canvas');
            }}
            openPrintSignal={printRequestNonce}
          />
        )}
      </main>

      {view !== 'canvas' && view !== 'screenplay' && (
        <footer className="no-print h-[34px] sm:h-[36px] bg-[#1B1814] text-white flex items-center justify-between px-3 sm:px-10 font-mono text-[10px] tracking-[0.08em] sm:tracking-[0.12em] uppercase shrink-0 gap-3">
          <span className="truncate">
            InkBoard — {activeProject.title || 'Chưa có tiêu đề'}
          </span>
          <span className="whitespace-nowrap shrink-0 tabular-nums text-white/85">
            {activeProject.scenes.length} phân cảnh · {activeProject.shots.length} cảnh quay
            <span className="hidden sm:inline"> · {activeProject.canvasWidth}×{activeProject.canvasHeight}</span>
          </span>
        </footer>
      )}

      {/* Modals */}
      {showSettingsModal && (
        <ProjectSettingsModal
          project={activeProject}
          onClose={() => setShowSettingsModal(false)}
          onSave={(patch) =>
            updateActiveProject((proj) => {
              const newW = patch.canvasWidth || proj.canvasWidth;
              const newH = patch.canvasHeight || proj.canvasHeight;
              if (newW === proj.canvasWidth && newH === proj.canvasHeight) {
                return { ...proj, ...patch };
              }
              const s = Math.min(newW / proj.canvasWidth, newH / proj.canvasHeight);
              const offX = (newW - proj.canvasWidth * s) / 2;
              const offY = (newH - proj.canvasHeight * s) / 2;
              const shots = proj.shots.map((sh) => ({
                ...sh,
                elements: sh.elements.map((el) => {
                  const isBg =
                    el.type === 'template' || (el.type === 'image' && el.isBackground);
                  if (isBg) {
                    return { ...el, x: 0, y: 0, width: newW, height: newH };
                  }
                  const scaled = {
                    ...el,
                    x: Math.round(offX + el.x * s),
                    y: Math.round(offY + el.y * s),
                    width: Math.max(12, Math.round(el.width * s)),
                    height: Math.max(12, Math.round(el.height * s)),
                  };
                  if (scaled.type === 'text' || scaled.type === 'bubble') {
                    return {
                      ...scaled,
                      fontSize: Math.max(10, Math.round(scaled.fontSize * s)),
                    };
                  }
                  if (scaled.type === 'path') {
                    return {
                      ...scaled,
                      strokeWidth: Math.max(1, Math.round(scaled.strokeWidth * s * 10) / 10),
                      points: scaled.points.map((p) => ({ x: p.x * s, y: p.y * s })),
                    };
                  }
                  return scaled;
                }),
              }));
              return { ...proj, ...patch, shots };
            }, true)
          }
        />
      )}

      {showImportModal && (
        <ImportScriptModal
          onClose={() => setShowImportModal(false)}
          onImport={handleImportIntoProject}
        />
      )}

      {exportProgress && (
        <div className="fixed bottom-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 bg-[#1B1814] text-white border-[1.5px] border-[#1B1814] shadow-[3px_3px_0_#B23A22] font-mono text-xs font-bold whitespace-nowrap">
          {exportProgress}
        </div>
      )}
    </div>
  );
}
