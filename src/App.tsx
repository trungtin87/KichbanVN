import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  Copy,
  Download,
  FileCode2,
  Home,
  Image as ImageIcon,
  LayoutGrid,
  MoreVertical,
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
import { CreateHomeView } from './components/views/CreateHomeView';
import { StoryboardView } from './components/views/StoryboardView';
import { CanvasEditor } from './components/canvas/CanvasEditor';
import { ScriptView } from './components/views/ScriptView';
import { StoryBibleView } from './components/views/StoryBibleView';
import { VideoView } from './components/views/VideoView';
import { ImportScriptModal } from './components/modals/ImportScriptModal';
import { ProjectSettingsModal } from './components/modals/ProjectSettingsModal';

const STORAGE_KEY = 'inkboard_projects_v4';

const VIEW_META: { id: EditorView; label: string; icon: React.ReactNode }[] = [
  { id: 'bible', label: 'Story Bible', icon: <BookOpen className="w-4 h-4" /> },
  { id: 'script', label: 'Script', icon: <ScrollText className="w-4 h-4" /> },
  { id: 'storyboard', label: 'Storyboard', icon: <LayoutGrid className="w-4 h-4" /> },
  { id: 'canvas', label: 'Canvas', icon: <ImageIcon className="w-4 h-4" /> },
  { id: 'video', label: 'Video', icon: <Clapperboard className="w-4 h-4" /> },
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
    <div className="h-[100dvh] w-screen flex flex-col bg-[#F5F6F8] overflow-hidden overscroll-none">
      <input
        ref={importJsonRef}
        type="file"
        accept=".json"
        className="hidden"
        onChange={handleImportJsonFile}
      />

      {/* TOP STUDIO HEADER (matching screenshots 1, 2, 3, 4, 6, 9!) */}
      <header className="no-print relative z-40 h-14 px-3 sm:px-4 bg-white border-b border-black/[0.08] flex items-center justify-between gap-2 shrink-0">
        {/* Left: Home icon */}
        <button
          onClick={() => {
            setShowViewMenu(false);
            setShowRightMenu(false);
            setRoute('home');
          }}
          className="p-2 rounded-xl text-[#14171A] hover:bg-neutral-100 transition-colors shrink-0"
          title="Về trang tạo dự án"
        >
          <Home className="w-5 h-5" />
        </button>

        {/* Center: StoryTribe-style Mode Switcher Dropdown */}
        <div className="relative">
          <button
            onClick={() => {
              setShowViewMenu((v) => !v);
              setShowRightMenu(false);
            }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-xl bg-white border border-black/[0.12] hover:bg-neutral-50 shadow-[0_1px_2px_rgba(0,0,0,0.03)] text-sm font-semibold text-[#14171A] transition-colors whitespace-nowrap"
          >
            {currentViewMeta.icon}
            <span>{currentViewMeta.label}</span>
            {showViewMenu ? (
              <ChevronUp className="w-4 h-4 text-neutral-500" />
            ) : (
              <ChevronDown className="w-4 h-4 text-neutral-500" />
            )}
          </button>

          {showViewMenu && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setShowViewMenu(false)}
              />
              <div className="absolute left-1/2 -translate-x-1/2 top-12 w-56 bg-white rounded-2xl border border-black/[0.08] shadow-[0_12px_36px_rgba(0,0,0,0.12)] py-2 z-50">
                {VIEW_META.map((item) => {
                  const active = item.id === view;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setView(item.id);
                        setShowViewMenu(false);
                      }}
                      className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-colors text-left ${
                        active
                          ? 'bg-neutral-100 font-semibold text-[#14171A]'
                          : 'text-neutral-700 hover:bg-neutral-50'
                      }`}
                    >
                      <span className={active ? 'text-[#14171A]' : 'text-neutral-500'}>
                        {item.icon}
                      </span>
                      {item.label}
                    </button>
                  );
                })}
                <div className="my-1.5 h-px bg-black/[0.06]" />
                <button
                  onClick={() => {
                    setShowViewMenu(false);
                    setShowSettingsModal(true);
                  }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-neutral-700 hover:bg-neutral-50 transition-colors text-left"
                >
                  <Settings className="w-4 h-4 text-neutral-500" />
                  Cài đặt dự án
                </button>
              </div>
            </>
          )}
        </div>

        {/* Right: Overflow menu */}
        <div className="relative shrink-0">
          <button
            onClick={() => {
              setShowRightMenu((v) => !v);
              setShowViewMenu(false);
            }}
            className="p-2 rounded-xl text-[#14171A] hover:bg-neutral-100 transition-colors"
            title="Tùy chọn dự án"
          >
            <MoreVertical className="w-5 h-5" />
          </button>

          {showRightMenu && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setShowRightMenu(false)}
              />
              <div className="absolute right-0 top-12 w-52 bg-white rounded-2xl border border-black/[0.08] shadow-[0_12px_36px_rgba(0,0,0,0.12)] py-2 z-50 text-sm">
                <button
                  onClick={() => {
                    setShowRightMenu(false);
                    setShowSettingsModal(true);
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2 hover:bg-neutral-50 text-left text-neutral-800"
                >
                  <Settings className="w-4 h-4 text-neutral-500" />
                  Cài đặt dự án
                </button>
                <button
                  onClick={() => {
                    setShowRightMenu(false);
                    exportProjectToVectorSvg(activeProject);
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2 hover:bg-violet-50 text-left text-violet-800 font-medium"
                >
                  <FileCode2 className="w-4 h-4 text-violet-600" />
                  Xuất AI / Inkscape (.svg)
                </button>
                <button
                  onClick={() => {
                    setShowRightMenu(false);
                    exportProjectJson(activeProject);
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2 hover:bg-neutral-50 text-left text-neutral-800"
                >
                  <Download className="w-4 h-4 text-neutral-500" />
                  Sao lưu JSON
                </button>
                <button
                  onClick={() => {
                    setShowRightMenu(false);
                    importJsonRef.current?.click();
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2 hover:bg-neutral-50 text-left text-neutral-800"
                >
                  <Upload className="w-4 h-4 text-neutral-500" />
                  Mở tệp JSON
                </button>
                <button
                  onClick={() => {
                    setShowRightMenu(false);
                    handleDuplicateProject(activeProject.id);
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2 hover:bg-neutral-50 text-left text-neutral-800"
                >
                  <Copy className="w-4 h-4 text-neutral-500" />
                  Nhân bản dự án
                </button>
                <button
                  onClick={() => {
                    setShowRightMenu(false);
                    setView('video');
                    setTimeout(() => window.print(), 150);
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2 hover:bg-neutral-50 text-left text-neutral-800"
                >
                  <Printer className="w-4 h-4 text-neutral-500" />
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
          />
        )}
      </main>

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
    </div>
  );
}
