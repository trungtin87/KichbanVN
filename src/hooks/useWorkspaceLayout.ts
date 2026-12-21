import { useCallback, useEffect, useRef, useState } from 'react';

export type SidebarTabId = 'search' | 'add' | 'elements' | 'more';

export interface WorkspaceLayoutState {
  leftCollapsed: boolean;
  leftWidth: number;
  leftTab: SidebarTabId;
  rightCollapsed: boolean;
  rightWidth: number;
  filmstripOpen: boolean;
}

const STORAGE_KEY = 'phancanhvn_workspace_v1';
const LEGACY_RIGHT_COLLAPSED_KEY = 'phancanhvn_right_sidebar_collapsed';
const LEGACY_TAB_KEY = 'phancanhvn_sidebar_tab';

export const DEFAULT_LEFT_WIDTH = 312;
export const DEFAULT_RIGHT_WIDTH = 324;
export const MIN_LEFT_WIDTH = 240;
export const MAX_LEFT_WIDTH = 440;
export const MIN_RIGHT_WIDTH = 264;
export const MAX_RIGHT_WIDTH = 440;

const VALID_TABS: readonly SidebarTabId[] = ['search', 'add', 'elements', 'more'];

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(n)));
}

function readInitialWorkspaceState(): WorkspaceLayoutState {
  const defaults: WorkspaceLayoutState = {
    leftCollapsed: false,
    leftWidth: DEFAULT_LEFT_WIDTH,
    leftTab: 'search',
    rightCollapsed: false,
    rightWidth: DEFAULT_RIGHT_WIDTH,
    filmstripOpen: true,
  };
  if (typeof window === 'undefined') return defaults;

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<WorkspaceLayoutState>;
      return {
        leftCollapsed: typeof parsed.leftCollapsed === 'boolean' ? parsed.leftCollapsed : defaults.leftCollapsed,
        leftWidth:
          typeof parsed.leftWidth === 'number'
            ? clamp(parsed.leftWidth, MIN_LEFT_WIDTH, MAX_LEFT_WIDTH)
            : defaults.leftWidth,
        leftTab:
          parsed.leftTab && VALID_TABS.includes(parsed.leftTab)
            ? parsed.leftTab
            : defaults.leftTab,
        rightCollapsed:
          typeof parsed.rightCollapsed === 'boolean' ? parsed.rightCollapsed : defaults.rightCollapsed,
        rightWidth:
          typeof parsed.rightWidth === 'number'
            ? clamp(parsed.rightWidth, MIN_RIGHT_WIDTH, MAX_RIGHT_WIDTH)
            : defaults.rightWidth,
        filmstripOpen:
          typeof parsed.filmstripOpen === 'boolean' ? parsed.filmstripOpen : defaults.filmstripOpen,
      };
    }

    // Backward-compatible migration from legacy keys
    const legacyRight = localStorage.getItem(LEGACY_RIGHT_COLLAPSED_KEY);
    const legacyTab = localStorage.getItem(LEGACY_TAB_KEY) as SidebarTabId | null;
    return {
      ...defaults,
      leftTab: legacyTab && VALID_TABS.includes(legacyTab) ? legacyTab : defaults.leftTab,
      rightCollapsed: legacyRight === '1',
    };
  } catch {
    return defaults;
  }
}

export function useWorkspaceLayout() {
  const [layout, setLayout] = useState<WorkspaceLayoutState>(readInitialWorkspaceState);
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? !window.matchMedia('(min-width: 768px)').matches : false
  );
  const [isWideDesktop, setIsWideDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1280px)').matches : false
  );
  const [resizingSide, setResizingSide] = useState<'left' | 'right' | null>(null);
  const resizeStartRef = useRef<{ side: 'left' | 'right'; startX: number; startWidth: number } | null>(null);

  // Persist workspace state into single unified key
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(layout));
      localStorage.setItem(LEGACY_RIGHT_COLLAPSED_KEY, layout.rightCollapsed ? '1' : '0');
      localStorage.setItem(LEGACY_TAB_KEY, layout.leftTab);
    } catch {
      // ignore storage quota errors
    }
  }, [layout]);

  // Synchronize JS breakpoints strictly with Tailwind md (768px) and xl (1280px)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mdMq = window.matchMedia('(min-width: 768px)');
    const xlMq = window.matchMedia('(min-width: 1280px)');
    const sync = () => {
      setIsMobileViewport(!mdMq.matches);
      setIsWideDesktop(xlMq.matches);
    };
    sync();
    mdMq.addEventListener('change', sync);
    xlMq.addEventListener('change', sync);
    return () => {
      mdMq.removeEventListener('change', sync);
      xlMq.removeEventListener('change', sync);
    };
  }, []);

  // Global pointer drag for resizable splitters
  useEffect(() => {
    if (!resizingSide) return;
    const handleMove = (e: PointerEvent) => {
      const start = resizeStartRef.current;
      if (!start) return;
      const dx = e.clientX - start.startX;
      if (start.side === 'left') {
        const nextW = clamp(start.startWidth + dx, MIN_LEFT_WIDTH, MAX_LEFT_WIDTH);
        setLayout((prev) => (prev.leftWidth === nextW ? prev : { ...prev, leftWidth: nextW }));
      } else {
        const nextW = clamp(start.startWidth - dx, MIN_RIGHT_WIDTH, MAX_RIGHT_WIDTH);
        setLayout((prev) => (prev.rightWidth === nextW ? prev : { ...prev, rightWidth: nextW }));
      }
    };
    const handleUp = () => {
      resizeStartRef.current = null;
      setResizingSide(null);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [resizingSide]);

  const startResize = useCallback(
    (side: 'left' | 'right', e: React.PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      resizeStartRef.current = {
        side,
        startX: e.clientX,
        startWidth: side === 'left' ? layout.leftWidth : layout.rightWidth,
      };
      setResizingSide(side);
    },
    [layout.leftWidth, layout.rightWidth]
  );

  const resetWidth = useCallback((side: 'left' | 'right') => {
    setLayout((prev) =>
      side === 'left'
        ? { ...prev, leftWidth: DEFAULT_LEFT_WIDTH }
        : { ...prev, rightWidth: DEFAULT_RIGHT_WIDTH }
    );
  }, []);

  const toggleLeftCollapsed = useCallback((next?: boolean) => {
    setLayout((prev) => ({
      ...prev,
      leftCollapsed: typeof next === 'boolean' ? next : !prev.leftCollapsed,
    }));
  }, []);

  const toggleRightCollapsed = useCallback((next?: boolean) => {
    setLayout((prev) => ({
      ...prev,
      rightCollapsed: typeof next === 'boolean' ? next : !prev.rightCollapsed,
    }));
  }, []);

  const setLeftTab = useCallback((tab: SidebarTabId) => {
    setLayout((prev) => ({
      ...prev,
      leftTab: tab,
    }));
  }, []);

  const toggleFilmstrip = useCallback((next?: boolean) => {
    setLayout((prev) => ({
      ...prev,
      filmstripOpen: typeof next === 'boolean' ? next : !prev.filmstripOpen,
    }));
  }, []);

  return {
    layout,
    isMobileViewport,
    isWideDesktop,
    resizingSide,
    startResize,
    resetWidth,
    toggleLeftCollapsed,
    toggleRightCollapsed,
    setLeftTab,
    toggleFilmstrip,
  };
}
