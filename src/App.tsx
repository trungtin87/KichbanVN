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
  Redo2,
  ScrollText,
  Settings,
  Undo2,
  Upload,
} from 'lucide-react';
import {
  AppRoute,
  BibleEntry,
  EditorView,
  LookStyle,
  Project,
  Scene,
  Shot,
  StoryboardLayout,
} from './types/storyboard';
import { createBlankProject, createId, createSeedProject } from './data/presets';
import { ParsedScript, parseScriptText } from './utils/scriptParser';
import {
  convertExternalBackupToProject,
  isExternalStudioBackup,
} from './utils/externalProjectImporter';
import { exportProjectJson } from './utils/export';
import { exportProjectToVectorSvg } from './utils/vectorExport';
import { exportStoryboardProPackage } from './utils/storyboardProExport';
import { buildScreenplayFromProject, exportFinalDraftFdxFile } from './utils/finalDraft';
import { CreateHomeView } from './components/views/CreateHomeView';
import { StoryboardView } from './components/views/StoryboardView';
const CanvasEditor = React.lazy(() =>
  import('./components/canvas/CanvasEditor').then((m) => ({ default: m.CanvasEditor }))
);
const ScriptView = React.lazy(() =>
  import('./components/views/ScriptView').then((m) => ({ default: m.ScriptView }))
);
const ScreenplayView = React.lazy(() =>
  import('./components/views/ScreenplayView').then((m) => ({ default: m.ScreenplayView }))
);
const StoryBibleView = React.lazy(() =>
  import('./components/views/StoryBibleView').then((m) => ({ default: m.StoryBibleView }))
);
const VideoView = React.lazy(() =>
  import('./components/views/VideoView').then((m) => ({ default: m.VideoView }))
);
import { ImportScriptModal, ImportTargetMode } from './components/modals/ImportScriptModal';
import { ProjectSettingsModal } from './components/modals/ProjectSettingsModal';
import { PWAInstallButton } from './components/pwa/PWAInstallButton';
import { ProcessingOverlay, ProcessingTaskState } from './components/ui/ProcessingOverlay';
import {
  cloneSnapshot,
  loadProjectsFromStore,
  migrateLegacyDemoInList,
  readLegacyLocalProjects,
  saveProjectsToStore,
} from './utils/projectStore';
import {
  exportWorkspaceBackupZip,
  importWorkspaceBackupZip,
} from './utils/workspaceBackup';

const MAX_HISTORY = 40;
const HISTORY_DEBOUNCE_MS = 650;

interface HistoryState {
  past: Project[];
  future: Project[];
}

const VIEW_META: { id: EditorView; label: string; icon: React.ReactNode }[] = [
  { id: 'bible', label: 'Hồ sơ câu chuyện', icon: <BookOpen className="w-4 h-4" /> },
  { id: 'screenplay', label: 'Viết kịch bản', icon: <FileText className="w-4 h-4" /> },
  { id: 'script', label: 'Kịch bản theo cảnh', icon: <ScrollText className="w-4 h-4" /> },
  { id: 'storyboard', label: 'Bảng phân cảnh', icon: <LayoutGrid className="w-4 h-4" /> },
  { id: 'canvas', label: 'Bàn dựng khung hình', icon: <ImageIcon className="w-4 h-4" /> },
  { id: 'video', label: 'Xem trước & Xuất phim', icon: <Clapperboard className="w-4 h-4" /> },
];

function loadInitialProjects(): Project[] {
  const legacy = readLegacyLocalProjects();
  if (legacy.length > 0) {
    try {
      if (localStorage.getItem('official_template_brick_steel_v1') === '1') {
        return legacy;
      }
    } catch {
      // ignore
    }
    return migrateLegacyDemoInList(legacy).projects;
  }
  return [createSeedProject()];
}

export default function App() {
  const [projects, setProjects] = useState<Project[]>(loadInitialProjects);
  const [route, setRoute] = useState<AppRoute>('editor');
  const [activeProjectId, setActiveProjectId] = useState<string>(() => projects[0]?.id || 'proj_brick_steel_official');
  const [view, setView] = useState<EditorView>('storyboard');
  const [storyboardLayout, setStoryboardLayout] = useState<StoryboardLayout>('tiles');
  const [activeShotId, setActiveShotId] = useState<string>(() => projects[0]?.shots[0]?.id || '');

  // Dropdowns & modals
  const [showViewMenu, setShowViewMenu] = useState(false);
  const [showRightMenu, setShowRightMenu] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [exportProgress, setExportProgress] = useState<string | null>(null);
  const [busyTask, setBusyTask] = useState<ProcessingTaskState | null>(null);
  const [printRequestNonce, setPrintRequestNonce] = useState(0);
  const [canvasHeaderSlotEl, setCanvasHeaderSlotEl] = useState<HTMLDivElement | null>(null);
  const importJsonRef = useRef<HTMLInputElement>(null);
  const importBackupZipRef = useRef<HTMLInputElement>(null);

  const hydratedRef = useRef(false);
  const dirtyBeforeHydrateRef = useRef(false);
  const saveTimerRef = useRef<number | null>(null);

  // Atomic ref-safe history stack for global Undo/Redo within the active project
  const [history, setHistory] = useState<HistoryState>({ past: [], future: [] });
  const historyRef = useRef<HistoryState>(history);
  const lastBurstTimeRef = useRef<number>(0);

  useEffect(() => {
    historyRef.current = history;
  }, [history]);

  // Hydrate projects asynchronously from IndexedDB (auto-migrates legacy localStorage)
  useEffect(() => {
    let active = true;
    loadProjectsFromStore().then((stored) => {
      if (!active) return;
      hydratedRef.current = true;
      if (stored && stored.length > 0 && !dirtyBeforeHydrateRef.current) {
        setProjects(stored);
        setActiveProjectId(stored[0].id);
        setActiveShotId(stored[0].shots[0]?.id || '');
      } else if (!stored || stored.length === 0) {
        saveProjectsToStore(projectsRef.current);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Debounced IndexedDB persistence (eliminates 5MB localStorage limit & 60fps drag jank)
  useEffect(() => {
    if (!hydratedRef.current) {
      dirtyBeforeHydrateRef.current = true;
    }
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(() => {
      saveProjectsToStore(projects);
      saveTimerRef.current = null;
    }, 220);

    return () => {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, [projects]);

  useEffect(() => {
    const flushSave = () => {
      saveProjectsToStore(projectsRef.current);
    };
    window.addEventListener('beforeunload', flushSave);
    return () => window.removeEventListener('beforeunload', flushSave);
  }, []);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) || projects[0],
    [projects, activeProjectId]
  );

  const projectsRef = useRef<Project[]>(projects);
  const activeProjectRef = useRef<Project>(activeProject);

  useEffect(() => {
    projectsRef.current = projects;
  }, [projects]);

  useEffect(() => {
    activeProjectRef.current = activeProject;
  }, [activeProject]);

  const activeShotIndex = useMemo(() => {
    const idx = activeProject.shots.findIndex((s) => s.id === activeShotId);
    return idx >= 0 ? idx : 0;
  }, [activeProject, activeShotId]);

  const activeShot = activeProject.shots[activeShotIndex] || activeProject.shots[0];
  const previousShot = activeShotIndex > 0 ? activeProject.shots[activeShotIndex - 1] : undefined;

  const resetHistory = useCallback(() => {
    const empty: HistoryState = { past: [], future: [] };
    historyRef.current = empty;
    lastBurstTimeRef.current = 0;
    setHistory(empty);
  }, []);

  const updateActiveProject = useCallback(
    (updater: (proj: Project) => Project, recordHistory: boolean | 'debounce' = false) => {
      const targetId = activeProjectRef.current.id;
      const current = projectsRef.current.find((p) => p.id === targetId);
      if (!current) return;

      const updated = updater(current);
      if (updated === current) return;

      const next: Project = { ...updated, updatedAt: Date.now() };
      const now = Date.now();

      const shouldPushHistory =
        recordHistory === true ||
        (recordHistory === 'debounce' && now - lastBurstTimeRef.current > HISTORY_DEBOUNCE_MS);

      if (recordHistory === 'debounce') {
        lastBurstTimeRef.current = now;
      } else if (recordHistory === true) {
        lastBurstTimeRef.current = 0;
      }

      if (shouldPushHistory) {
        const snapshot: Project = cloneSnapshot(current);
        const nextHistory: HistoryState = {
          past: [...historyRef.current.past.slice(-(MAX_HISTORY - 1)), snapshot],
          future: [],
        };
        historyRef.current = nextHistory;
        setHistory(nextHistory);
      }

      const nextProjects = projectsRef.current.map((p) => (p.id === current.id ? next : p));
      projectsRef.current = nextProjects;
      activeProjectRef.current = next;
      setProjects(nextProjects);
    },
    []
  );

  const handleUndo = useCallback(() => {
    const { past, future } = historyRef.current;
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    const currentSnapshot: Project = cloneSnapshot(activeProjectRef.current);
    const nextHistory: HistoryState = {
      past: past.slice(0, -1),
      future: [currentSnapshot, ...future.slice(0, MAX_HISTORY - 1)],
    };
    historyRef.current = nextHistory;
    lastBurstTimeRef.current = 0;
    setHistory(nextHistory);

    const nextProjects = projectsRef.current.map((p) => (p.id === previous.id ? previous : p));
    projectsRef.current = nextProjects;
    activeProjectRef.current = previous;
    setProjects(nextProjects);
  }, []);

  const handleRedo = useCallback(() => {
    const { past, future } = historyRef.current;
    if (future.length === 0) return;
    const next = future[0];
    const currentSnapshot: Project = cloneSnapshot(activeProjectRef.current);
    const nextHistory: HistoryState = {
      past: [...past.slice(-(MAX_HISTORY - 1)), currentSnapshot],
      future: future.slice(1),
    };
    historyRef.current = nextHistory;
    lastBurstTimeRef.current = 0;
    setHistory(nextHistory);

    const nextProjects = projectsRef.current.map((p) => (p.id === next.id ? next : p));
    projectsRef.current = nextProjects;
    activeProjectRef.current = next;
    setProjects(nextProjects);
  }, []);

  // Global keyboard shortcuts for Undo / Redo across all editor views
  useEffect(() => {
    if (route !== 'editor') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if ((key === 'z' && e.shiftKey) || (key === 'y' && e.ctrlKey)) {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [route, handleUndo, handleRedo]);

  const handleOpenProject = (projectId: string, startView: 'storyboard' | 'canvas' = 'storyboard') => {
    const target = projects.find((p) => p.id === projectId);
    if (!target) return;
    setActiveProjectId(target.id);
    setActiveShotId(target.shots[0]?.id || '');
    resetHistory();
    setView(startView);
    setRoute('editor');
  };

  const handleCreateBlank = (width: number, height: number, style: LookStyle, title?: string) => {
    const proj = createBlankProject(title || 'Chưa có tiêu đề', width, height, style);
    setProjects((prev) => [proj, ...prev]);
    setActiveProjectId(proj.id);
    setActiveShotId(proj.shots[0].id);
    resetHistory();
    setView('canvas');
    setRoute('editor');
  };

  const mergeBibleEntries = (existing: BibleEntry[], incoming?: BibleEntry[]): BibleEntry[] => {
    if (!incoming || incoming.length === 0) return existing;
    const seen = new Set(
      existing.map((e) => `${e.kind}:${e.name.trim().toLowerCase()}`)
    );
    const merged = [...existing];
    for (const entry of incoming) {
      const key = `${entry.kind}:${entry.name.trim().toLowerCase()}`;
      if (!seen.has(key)) {
        seen.add(key);
        merged.push(entry);
      }
    }
    return merged;
  };

  const buildProjectFromParsedScript = (data: ParsedScript, style: LookStyle = 'ink'): Project => {
    const base = createBlankProject(data.detectedTitle || 'Kịch bản đã nhập', 1920, 1080, style);
    return {
      ...base,
      title: data.detectedTitle || base.title,
      info: data.detectedInfo || base.info,
      synopsis: data.detectedSynopsis || base.synopsis,
      scenes: data.scenes,
      shots: data.shots,
      ...(data.blocks ? { screenplay: data.blocks } : {}),
      ...(data.bibleEntries && data.bibleEntries.length > 0
        ? { bibleEntries: data.bibleEntries }
        : {}),
      scriptDetails: {
        ...base.scriptDetails,
        scriptTitle: data.detectedTitle || base.scriptDetails.scriptTitle,
        authors: data.metadata?.authors || base.scriptDetails.authors,
        version: data.metadata?.version || base.scriptDetails.version,
        draftDate: data.metadata?.draftDate || base.scriptDetails.draftDate,
        contact: data.metadata?.contact || base.scriptDetails.contact,
      },
      screenplayMeta: {
        ...base.screenplayMeta,
        showSceneNumbers: true,
        ...(data.metadata?.subtitle ? { subtitle: data.metadata.subtitle } : {}),
        ...(data.metadata?.credit ? { credit: data.metadata.credit } : {}),
        ...(data.metadata?.source ? { source: data.metadata.source } : {}),
        ...(data.metadata?.copyright ? { copyright: data.metadata.copyright } : {}),
      },
    };
  };

  const handleCreateFromText = (text: string, style: LookStyle) => {
    const parsed = parseScriptText(text);
    const proj = buildProjectFromParsedScript(parsed, style);
    setProjects((prev) => [proj, ...prev]);
    setActiveProjectId(proj.id);
    setActiveShotId(proj.shots[0]?.id || '');
    resetHistory();
    setView('storyboard');
    setRoute('editor');
  };

  const handleImportIntoProject = (data: ParsedScript, mode: ImportTargetMode = 'new_project') => {
    if (route === 'home' || mode === 'new_project') {
      const proj = buildProjectFromParsedScript(data, 'ink');
      setProjects((prev) => [proj, ...prev]);
      setActiveProjectId(proj.id);
      setActiveShotId(proj.shots[0]?.id || '');
      resetHistory();
      setView('storyboard');
      setRoute('editor');
      setExportProgress(`Đã tạo dự án mới: ${data.scenes.length} phân cảnh · ${data.shots.length} cảnh quay`);
      window.setTimeout(() => setExportProgress(null), 2800);
    } else if (mode === 'append') {
      updateActiveProject(
        (proj) => {
          const existingBlocks =
            proj.screenplay && proj.screenplay.length > 0
              ? proj.screenplay
              : buildScreenplayFromProject(proj);
          const nextScreenplay =
            data.blocks && data.blocks.length > 0
              ? [...existingBlocks, ...data.blocks]
              : proj.screenplay;
          return {
            ...proj,
            scenes: [...proj.scenes, ...data.scenes],
            shots: [...proj.shots, ...data.shots],
            ...(nextScreenplay ? { screenplay: nextScreenplay } : {}),
            bibleEntries: mergeBibleEntries(proj.bibleEntries, data.bibleEntries),
          };
        },
        true
      );
      if (data.shots[0]?.id) {
        setActiveShotId(data.shots[0].id);
      }
      setView('storyboard');
      setExportProgress(`Đã chèn ${data.scenes.length} phân cảnh · ${data.shots.length} cảnh quay`);
      window.setTimeout(() => setExportProgress(null), 2800);
    } else {
      updateActiveProject(
        (proj) => ({
          ...proj,
          title: data.detectedTitle || proj.title,
          info: data.detectedInfo || proj.info,
          synopsis: data.detectedSynopsis || proj.synopsis,
          scenes: data.scenes,
          shots: data.shots,
          ...(data.blocks ? { screenplay: data.blocks } : {}),
          bibleEntries:
            data.bibleEntries && data.bibleEntries.length > 0
              ? data.bibleEntries
              : proj.bibleEntries,
          scriptDetails: {
            ...proj.scriptDetails,
            scriptTitle: data.detectedTitle || proj.scriptDetails.scriptTitle,
            authors: data.metadata?.authors || proj.scriptDetails.authors,
            version: data.metadata?.version || proj.scriptDetails.version,
            draftDate: data.metadata?.draftDate || proj.scriptDetails.draftDate,
            contact: data.metadata?.contact || proj.scriptDetails.contact,
          },
          screenplayMeta: {
            ...proj.screenplayMeta,
            ...(data.metadata?.subtitle ? { subtitle: data.metadata.subtitle } : {}),
            ...(data.metadata?.credit ? { credit: data.metadata.credit } : {}),
            ...(data.metadata?.source ? { source: data.metadata.source } : {}),
            ...(data.metadata?.copyright ? { copyright: data.metadata.copyright } : {}),
          },
        }),
        true
      );
      setActiveShotId(data.shots[0]?.id || '');
      setView('storyboard');
      setExportProgress(`Đã nạp ${data.scenes.length} phân cảnh · ${data.shots.length} cảnh quay`);
      window.setTimeout(() => setExportProgress(null), 2800);
    }
    setShowImportModal(false);
  };

  const handleDuplicateProject = (projectId: string) => {
    const found = projects.find((p) => p.id === projectId);
    if (!found) return;
    const copy: Project = {
      ...cloneSnapshot(found),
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
      properties: { duration: 3, shotSize: 'Trung cảnh (từ thắt lưng trở lên)', cameraAngle: 'Ngang tầm mắt' },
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
      ...cloneSnapshot(orig),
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
        const parsed = JSON.parse(String(reader.result || '')) as unknown;
        if (
          parsed &&
          typeof parsed === 'object' &&
          Array.isArray((parsed as Project).shots) &&
          (parsed as Project).shots.length > 0
        ) {
          const nativeProj = parsed as Project;
          const imported: Project = { ...nativeProj, id: createId('proj'), updatedAt: Date.now() };
          setProjects((prev) => [imported, ...prev]);
          setActiveProjectId(imported.id);
          setActiveShotId(imported.shots[0].id);
          resetHistory();
          setView('storyboard');
          setRoute('editor');
          setExportProgress(
            `Đã mở dự án "${imported.title}": ${imported.scenes.length} phân cảnh · ${imported.shots.length} cảnh quay`
          );
          window.setTimeout(() => setExportProgress(null), 2800);
          return;
        }

        if (isExternalStudioBackup(parsed)) {
          const imported = convertExternalBackupToProject(parsed);
          setProjects((prev) => [imported, ...prev]);
          setActiveProjectId(imported.id);
          setActiveShotId(imported.shots[0]?.id || '');
          resetHistory();
          setView('storyboard');
          setRoute('editor');
          const modeLabel = parsed.mode === 'novel' ? 'Tiểu thuyết' : 'Biên kịch';
          setExportProgress(
            `Đã nhận dạng ${modeLabel}: ${imported.scenes.length} phân cảnh · ${imported.shots.length} cảnh quay · ${imported.bibleEntries.length} hồ sơ`
          );
          window.setTimeout(() => setExportProgress(null), 3200);
          return;
        }

        setExportProgress('Tệp .json chưa đúng cấu trúc dự án hoặc mẫu biên kịch / tiểu thuyết.');
        window.setTimeout(() => setExportProgress(null), 3200);
      } catch {
        setExportProgress('Không thể đọc tệp .json này (lỗi cú pháp JSON).');
        window.setTimeout(() => setExportProgress(null), 3200);
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleExportWorkspaceZip = async () => {
    if (busyTask || exportProgress) return;
    setBusyTask({
      stage: 'SAO LƯU DỮ LIỆU',
      title: 'Đang tạo bản sao lưu toàn bộ (.zip)...',
      status: 'Đang chuẩn bị dữ liệu dự án & thư viện...',
      percent: 4,
      accent: 'sky',
    });
    try {
      const res = await exportWorkspaceBackupZip(projectsRef.current, (info) => {
        setBusyTask({
          stage: 'SAO LƯU DỮ LIỆU',
          title: 'Đang tạo bản sao lưu toàn bộ (.zip)...',
          status: info.status,
          percent: info.percent,
          accent: 'sky',
        });
      });
      setExportProgress(
        `Đã sao lưu ${res.projectCount} dự án, ${res.assetCount} ảnh thư viện (${res.filename}).`
      );
      window.setTimeout(() => setExportProgress(null), 2600);
    } catch (err) {
      setExportProgress(err instanceof Error ? err.message : 'Lỗi khi tạo tệp sao lưu .zip');
      window.setTimeout(() => setExportProgress(null), 3000);
    } finally {
      setBusyTask(null);
    }
  };

  const handleImportWorkspaceZipFile = async (file: File) => {
    if (busyTask || exportProgress) return;
    setBusyTask({
      stage: 'KHÔI PHỤC DỮ LIỆU',
      title: 'Đang khôi phục từ bản sao lưu (.zip)...',
      status: 'Đang đọc tệp sao lưu...',
      percent: 5,
      accent: 'amber',
    });
    try {
      const res = await importWorkspaceBackupZip(file, (info) => {
        setBusyTask({
          stage: 'KHÔI PHỤC DỮ LIỆU',
          title: 'Đang khôi phục từ bản sao lưu (.zip)...',
          status: info.status,
          percent: info.percent,
          accent: 'amber',
        });
      });
      projectsRef.current = res.projects;
      setProjects(res.projects);
      setActiveProjectId(res.projects[0].id);
      setActiveShotId(res.projects[0].shots[0]?.id || '');
      resetHistory();
      setExportProgress(
        `Đã khôi phục ${res.projects.length} dự án và ${res.assetCount} ảnh thư viện.`
      );
      window.setTimeout(() => setExportProgress(null), 2600);
    } catch (err) {
      setExportProgress(err instanceof Error ? err.message : 'Không thể đọc tệp sao lưu .zip');
      window.setTimeout(() => setExportProgress(null), 3200);
    } finally {
      setBusyTask(null);
    }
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
          onExportWorkspaceZip={handleExportWorkspaceZip}
          onImportWorkspaceZip={handleImportWorkspaceZipFile}
        />
        {showImportModal && (
          <ImportScriptModal
            onClose={() => setShowImportModal(false)}
            onImport={handleImportIntoProject}
          />
        )}
        {exportProgress && !busyTask && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2 bg-[#181820] text-white border-2 border-[#363644] shadow-[4px_4px_0_#000000] font-mono text-xs font-bold whitespace-nowrap">
            {exportProgress}
          </div>
        )}
        <ProcessingOverlay
          open={Boolean(busyTask)}
          stage={busyTask?.stage}
          title={busyTask?.title || ''}
          status={busyTask?.status}
          percent={busyTask?.percent}
          stepLabel={busyTask?.stepLabel}
          accent={busyTask?.accent}
          zIndexClass="z-[98]"
        />
      </>
    );
  }

  return (
    <div className="print-root h-[100dvh] w-screen flex flex-col bg-[#121214] text-white/75 overflow-hidden overscroll-none">
      <input
        ref={importJsonRef}
        type="file"
        accept=".json"
        className="hidden"
        onChange={handleImportJsonFile}
      />
      <input
        ref={importBackupZipRef}
        type="file"
        accept=".zip"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) handleImportWorkspaceZipFile(f);
        }}
      />

      {/* TOP STUDIO DECK (merged single-row compact bar on canvas view) */}
      <header
        className={`no-print relative z-40 bg-[#141418] border-b-2 border-[#282832] flex items-center justify-between shrink-0 flex-nowrap ${
          view === 'canvas'
            ? 'h-[46px] px-1.5 sm:px-3 gap-1 sm:gap-2'
            : 'h-[56px] sm:h-[60px] px-3 sm:px-7 gap-2 sm:gap-4'
        }`}
      >
        {/* Left: Home button + Mode switcher */}
        <div
          className={`flex items-center min-w-0 ${
            view === 'canvas' ? 'gap-1 sm:gap-1.5 shrink-0' : 'gap-2 sm:gap-3.5 flex-1'
          }`}
        >
          <button
            onClick={() => {
              setShowViewMenu(false);
              setShowRightMenu(false);
              setRoute('home');
            }}
            className={`${
              view === 'canvas' ? 'w-8 h-8' : 'w-[38px] h-[38px]'
            } bg-[#1c1c24] border-[1.5px] border-[#363644] text-white/75 hover:bg-[#252530] hover:text-white hover:border-[#555566] shadow-[2px_2px_0_#000000] inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer`}
            title="Về trang tạo dự án"
          >
            <Home className={view === 'canvas' ? 'w-4 h-4' : 'w-[18px] h-[18px]'} />
          </button>

          <div className="relative min-w-0 max-w-full">
            <button
              onClick={() => {
                setShowViewMenu((v) => !v);
                setShowRightMenu(false);
              }}
              title={currentViewMeta.label}
              className={`${
                view === 'canvas'
                  ? 'h-8 px-2 lg:px-2.5 gap-1.5'
                  : 'h-[38px] px-2.5 sm:px-3.5 gap-2'
              } inline-flex items-center bg-[#1c1c24] border-[1.5px] border-[#363644] shadow-[2px_2px_0_#000000] hover:bg-[#252530] hover:border-[#555566] font-mono text-[11px] font-bold tracking-[0.06em] uppercase text-white transition-colors max-w-full whitespace-nowrap cursor-pointer`}
            >
              <span className="shrink-0 text-white/80">{currentViewMeta.icon}</span>
              <span
                className={
                  view === 'canvas'
                    ? 'hidden xl:inline truncate max-w-[168px]'
                    : 'truncate'
                }
              >
                {currentViewMeta.label}
              </span>
              {view === 'canvas' && (
                <span className="hidden lg:inline xl:hidden truncate max-w-[92px]">
                  Bàn dựng
                </span>
              )}
              {showViewMenu ? (
                <ChevronUp className="w-3.5 h-3.5 text-white/70 shrink-0" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-white/70 shrink-0" />
              )}
            </button>

            {showViewMenu && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setShowViewMenu(false)}
                />
                <div
                  className={`absolute left-0 ${
                    view === 'canvas' ? 'top-10' : 'top-12'
                  } w-60 bg-[#181820] border-2 border-[#363644] shadow-[5px_5px_0_#000000] py-1.5 z-50`}
                >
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
                            ? 'bg-white text-[#0c0c0e] font-bold'
                            : 'text-white/75 hover:bg-[#252530] hover:text-white'
                        }`}
                      >
                        <span className={active ? 'text-[#0c0c0e]' : 'text-white/60'}>
                          {item.icon}
                        </span>
                        {item.label}
                      </button>
                    );
                  })}
                  <div className="my-1.5 h-px bg-[#282834]" />
                  <button
                    onClick={() => {
                      setShowViewMenu(false);
                      setShowSettingsModal(true);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 font-mono text-xs tracking-[0.06em] uppercase text-white/75 hover:bg-[#252530] hover:text-white transition-colors text-left cursor-pointer"
                  >
                    <Settings className="w-4 h-4 text-white/60" />
                    Cài đặt dự án
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Center/Right Canvas Merged Sub-Toolbar Portal Slot (only when view === 'canvas') */}
        {view === 'canvas' && (
          <div
            ref={setCanvasHeaderSlotEl}
            className="flex-1 min-w-0 flex items-center justify-between gap-1 flex-nowrap"
          />
        )}

        {/* Right: Global Undo/Redo + Overflow menu */}
        <div className={`flex items-center shrink-0 ${view === 'canvas' ? 'gap-1' : 'gap-2 sm:gap-3'}`}>
          <div
            className={`${
              view === 'canvas' ? 'hidden sm:inline-flex h-8' : 'inline-flex h-[38px]'
            } items-center shadow-[2px_2px_0_#000000] shrink-0`}
          >
            <button
              onClick={handleUndo}
              disabled={history.past.length === 0}
              className={`${
                view === 'canvas' ? 'w-7 h-full' : 'w-[34px] sm:w-[38px] h-full'
              } bg-[#1c1c24] border-[1.5px] border-[#363644] border-r-0 inline-flex items-center justify-center text-white/75 hover:bg-[#252530] hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer`}
              title="Hoàn tác (Ctrl+Z)"
              aria-label="Hoàn tác"
            >
              <Undo2 className={view === 'canvas' ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
            </button>
            <button
              onClick={handleRedo}
              disabled={history.future.length === 0}
              className={`${
                view === 'canvas' ? 'w-7 h-full' : 'w-[34px] sm:w-[38px] h-full'
              } bg-[#1c1c24] border-[1.5px] border-[#363644] inline-flex items-center justify-center text-white/75 hover:bg-[#252530] hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer`}
              title="Làm lại (Ctrl+Shift+Z)"
              aria-label="Làm lại"
            >
              <Redo2 className={view === 'canvas' ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
            </button>
          </div>

          <div className="relative shrink-0">
            <button
              onClick={() => {
                setShowRightMenu((v) => !v);
                setShowViewMenu(false);
              }}
              className={`${
                view === 'canvas' ? 'w-8 h-8' : 'w-[38px] h-[38px]'
              } bg-[#1c1c24] border-[1.5px] border-[#363644] text-white/75 hover:bg-[#252530] hover:text-white hover:border-[#555566] shadow-[2px_2px_0_#000000] inline-flex items-center justify-center transition-colors cursor-pointer`}
              title="Tùy chọn dự án"
            >
              <MoreVertical className={view === 'canvas' ? 'w-4 h-4' : 'w-[18px] h-[18px]'} />
            </button>

            {showRightMenu && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setShowRightMenu(false)}
                />
                <div className="absolute right-0 top-12 w-64 bg-[#181820] border-2 border-[#363644] shadow-[5px_5px_0_#000000] py-1.5 z-50 text-xs">
                  <button
                    onClick={() => {
                      setShowRightMenu(false);
                      setShowSettingsModal(true);
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 hover:bg-[#252530] text-left text-white/85 hover:text-white font-medium cursor-pointer"
                  >
                    <Settings className="w-4 h-4 text-white/60" />
                    Cài đặt dự án
                  </button>
                  <button
                    onClick={async () => {
                      setShowRightMenu(false);
                      if (busyTask || exportProgress) return;
                      setBusyTask({
                        stage: 'STORYBOARD PRO ZIP',
                        title: 'Đang xuất gói Storyboard Pro (.zip)...',
                        status: 'Đang khởi tạo danh sách khung hình...',
                        percent: 0,
                        stepLabel: `0/${activeProject.shots.length}`,
                        accent: 'sky',
                      });
                      try {
                        await exportStoryboardProPackage(
                          activeProject,
                          (cur, total, label, pct) => {
                            setBusyTask({
                              stage: 'STORYBOARD PRO ZIP',
                              title: 'Đang xuất gói Storyboard Pro (.zip)...',
                              status: label,
                              percent:
                                typeof pct === 'number'
                                  ? pct
                                  : Math.round((cur / Math.max(1, total)) * 100),
                              stepLabel: `${cur}/${total}`,
                              accent: 'sky',
                            });
                          }
                        );
                        setExportProgress('Đã xuất xong gói Storyboard Pro (.zip).');
                        window.setTimeout(() => setExportProgress(null), 2600);
                      } catch (err) {
                        setExportProgress(
                          err instanceof Error ? err.message : 'Lỗi khi xuất Storyboard Pro ZIP.'
                        );
                        window.setTimeout(() => setExportProgress(null), 3200);
                      } finally {
                        setBusyTask(null);
                      }
                    }}
                    disabled={Boolean(busyTask || exportProgress)}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 hover:bg-[#252530] text-left text-white font-bold disabled:opacity-50 cursor-pointer"
                  >
                    <Package className="w-4 h-4 text-white" />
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
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 hover:bg-[#252530] text-left text-white/90 hover:text-white font-semibold cursor-pointer"
                  >
                    <FileDown className="w-4 h-4 text-white/75" />
                    Xuất tệp kịch bản (.fdx)
                  </button>
                  <button
                    onClick={async () => {
                      setShowRightMenu(false);
                      if (busyTask) return;
                      setBusyTask({
                        stage: 'XUẤT VECTOR SVG',
                        title: 'Đang xuất hình vẽ nét toàn dự án (.svg)...',
                        status: 'Đang chuẩn bị các lớp vector...',
                        percent: 5,
                        stepLabel: `0/${activeProject.shots.length}`,
                        accent: 'white',
                      });
                      try {
                        await exportProjectToVectorSvg(activeProject, (cur, total, label) => {
                          setBusyTask({
                            stage: 'XUẤT VECTOR SVG',
                            title: 'Đang xuất hình vẽ nét toàn dự án (.svg)...',
                            status: label,
                            percent: Math.round((cur / Math.max(1, total)) * 100),
                            stepLabel: `${cur}/${total}`,
                            accent: 'white',
                          });
                        });
                        setExportProgress('Đã xuất xong tệp vector toàn dự án (.svg).');
                        window.setTimeout(() => setExportProgress(null), 2600);
                      } catch (err) {
                        setExportProgress(
                          err instanceof Error ? err.message : 'Lỗi khi xuất vector SVG.'
                        );
                        window.setTimeout(() => setExportProgress(null), 3200);
                      } finally {
                        setBusyTask(null);
                      }
                    }}
                    disabled={Boolean(busyTask)}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 hover:bg-[#252530] text-left text-white/90 hover:text-white font-semibold disabled:opacity-50 cursor-pointer"
                  >
                    <FileCode2 className="w-4 h-4 text-white/75" />
                    Xuất hình vẽ nét vector (.svg)
                  </button>
                  <div className="my-1 h-px bg-[#282834]" />
                  <button
                    onClick={() => {
                      setShowRightMenu(false);
                      exportProjectJson(activeProject);
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 hover:bg-[#252530] text-left text-white/75 hover:text-white cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-white/55" />
                    Sao lưu dự án (.json)
                  </button>
                  <button
                    onClick={() => {
                      setShowRightMenu(false);
                      importJsonRef.current?.click();
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 hover:bg-[#252530] text-left text-white/75 hover:text-white cursor-pointer"
                  >
                    <Upload className="w-4 h-4 text-white/55" />
                    Mở bản sao lưu (.json)
                  </button>
                  <button
                    onClick={() => {
                      setShowRightMenu(false);
                      handleExportWorkspaceZip();
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 hover:bg-[#252530] text-left text-emerald-300 hover:text-emerald-200 font-semibold cursor-pointer"
                  >
                    <Package className="w-4 h-4 text-emerald-400" />
                    Sao lưu toàn bộ (.zip)
                  </button>
                  <button
                    onClick={() => {
                      setShowRightMenu(false);
                      importBackupZipRef.current?.click();
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 hover:bg-[#252530] text-left text-white/85 hover:text-white cursor-pointer"
                  >
                    <Upload className="w-4 h-4 text-white/60" />
                    Khôi phục từ (.zip)
                  </button>
                  <button
                    onClick={() => {
                      setShowRightMenu(false);
                      handleDuplicateProject(activeProject.id);
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 hover:bg-[#252530] text-left text-white/75 hover:text-white cursor-pointer"
                  >
                    <Copy className="w-4 h-4 text-white/55" />
                    Nhân bản dự án
                  </button>
                  <button
                    onClick={() => {
                      setShowRightMenu(false);
                      setView('video');
                      setPrintRequestNonce((n) => n + 1);
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 hover:bg-[#252530] text-left text-white/75 hover:text-white cursor-pointer"
                  >
                    <Printer className="w-4 h-4 text-white/55" />
                    In bảng phân cảnh
                  </button>
                  <PWAInstallButton
                    variant="menu"
                    onAction={() => setShowRightMenu(false)}
                  />
                </div>
              </>
            )}
          </div>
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
              updateActiveProject(
                (proj) => ({
                  ...proj,
                  shots: proj.shots.map((s) => (s.id === shotId ? updater(s) : s)),
                }),
                'debounce'
              )
            }
            onUpdateSceneTitle={(sceneId, title) =>
              updateActiveProject(
                (proj) => ({
                  ...proj,
                  scenes: proj.scenes.map((sc) => (sc.id === sceneId ? { ...sc, title } : sc)),
                }),
                'debounce'
              )
            }
            onToggleSceneCollapse={(sceneId) =>
              updateActiveProject(
                (proj) => ({
                  ...proj,
                  scenes: proj.scenes.map((sc) =>
                    sc.id === sceneId ? { ...sc, collapsed: !sc.collapsed } : sc
                  ),
                }),
                true
              )
            }
            onReorderShots={handleReorderShots}
          />
        )}

        <React.Suspense
          fallback={
            <div className="flex-1 flex items-center justify-center bg-[#121214] font-mono text-xs uppercase tracking-[0.12em] text-white/55">
              Đang tải giao diện...
            </div>
          }
        >
          {view === 'canvas' && activeShot && (
            <CanvasEditor
              project={activeProject}
              shot={activeShot}
              shots={activeProject.shots}
              previousShot={previousShot}
              shotIndex={activeShotIndex}
              totalShots={activeProject.shots.length}
              canUndo={history.past.length > 0}
              canRedo={history.future.length > 0}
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
              headerToolsSlot={canvasHeaderSlotEl}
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
                updateActiveProject(
                  (proj) => ({
                    ...proj,
                    scenes: proj.scenes.map((sc) => (sc.id === sceneId ? { ...sc, title } : sc)),
                  }),
                  'debounce'
                )
              }
              onDeleteScene={handleDeleteScene}
              onUpdateShot={(shotId, updater) =>
                updateActiveProject(
                  (proj) => ({
                    ...proj,
                    shots: proj.shots.map((s) => (s.id === shotId ? updater(s) : s)),
                  }),
                  'debounce'
                )
              }
              onDeleteShot={handleDeleteShot}
            />
          )}

          {view === 'bible' && (
            <StoryBibleView
              project={activeProject}
              onUpdateProject={(updater) => updateActiveProject(updater, 'debounce')}
            />
          )}

          {view === 'video' && (
            <VideoView
              project={activeProject}
              onUpdateProject={(updater) => updateActiveProject(updater, true)}
              onUpdateShot={(shotId, updater) =>
                updateActiveProject(
                  (proj) => ({
                    ...proj,
                    shots: proj.shots.map((s) => (s.id === shotId ? updater(s) : s)),
                  }),
                  'debounce'
                )
              }
              onEditShot={(id) => {
                setActiveShotId(id);
                setView('canvas');
              }}
              openPrintSignal={printRequestNonce}
            />
          )}
        </React.Suspense>
      </main>

      {view !== 'canvas' && view !== 'screenplay' && (
        <footer className="no-print h-[36px] sm:h-[38px] bg-[#0D0D10] border-t-2 border-[#282832] text-white/70 flex items-center justify-between px-3 sm:px-8 font-mono text-[10px] sm:text-[11px] tracking-[0.08em] sm:tracking-[0.1em] uppercase shrink-0 gap-3">
          <span className="truncate">
            Phân Cảnh VN — {activeProject.title || 'Chưa có tiêu đề'}
          </span>
          <span className="whitespace-nowrap shrink-0 tabular-nums text-white font-bold">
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
          allowInsertIntoActiveProject={route === 'editor'}
          activeProjectTitle={activeProject?.title}
        />
      )}

      {exportProgress && !busyTask && (
        <div className="fixed bottom-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 bg-[#181820] text-white border-2 border-[#363644] shadow-[4px_4px_0_#000000] font-mono text-xs font-bold whitespace-nowrap">
          {exportProgress}
        </div>
      )}

      <ProcessingOverlay
        open={Boolean(busyTask)}
        stage={busyTask?.stage}
        title={busyTask?.title || ''}
        status={busyTask?.status}
        percent={busyTask?.percent}
        stepLabel={busyTask?.stepLabel}
        accent={busyTask?.accent}
        zIndexClass="z-[98]"
      />
    </div>
  );
}
