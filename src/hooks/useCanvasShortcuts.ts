import { useEffect, useRef } from 'react';

export interface CanvasShortcutHandlers {
  disabled?: boolean;
  hasSelection: boolean;
  selectionCount: number;
  hasClipboard: boolean;
  onSetSpacePressed: (pressed: boolean) => void;
  onToggleHand: () => void;
  onActivateSelect: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomFit: () => void;
  onZoom100: () => void;
  onCopy: () => void;
  onPaste: () => void;
  onDuplicate: () => void;
  onGroup: () => void;
  onUngroup: () => void;
  onSelectAll: () => void;
  onToggleLock: () => void;
  onToggleHide: () => void;
  onFlipX: () => void;
  onFlipY: () => void;
  onMoveLayer: (dir: 'up' | 'down' | 'front' | 'back') => void;
  onDelete: () => void;
  onNudge: (dx: number, dy: number) => void;
  onEscape: () => void;
  onPrevShot: () => void;
  onNextShot: () => void;
  onToggleShortcutsModal: () => void;
}

/**
 * Industrial creative-app keyboard shortcut manager for CanvasEditor.
 * Uses a ref-backed handler snapshot to avoid stale closures & eslint-disable pragmas.
 * Also clears Space pan state on window blur so panning never sticks after Alt-Tab.
 */
export function useCanvasShortcuts(handlers: CanvasShortcutHandlers) {
  const ref = useRef<CanvasShortcutHandlers>(handlers);
  ref.current = handlers;

  useEffect(() => {
    const isEditable = (target: EventTarget | null) => {
      const el = target as HTMLElement | null;
      if (!el) return false;
      const tag = el.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const h = ref.current;
      if (h.disabled || isEditable(e.target)) return;

      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();

      // Open keyboard shortcuts reference modal
      if (!mod && !e.altKey && (e.key === '?' || (e.shiftKey && key === '/'))) {
        e.preventDefault();
        h.onToggleShortcutsModal();
        return;
      }

      if (e.code === 'Space' && !mod && !e.altKey) {
        e.preventDefault();
        h.onSetSpacePressed(true);
        return;
      }

      if (!mod && !e.altKey && !e.shiftKey && key === 'h') {
        h.onToggleHand();
        return;
      }
      if (!mod && !e.altKey && !e.shiftKey && key === 'v') {
        h.onActivateSelect();
        return;
      }

      // Shot switching (PageUp / PageDown)
      if (!mod && e.key === 'PageUp') {
        e.preventDefault();
        h.onPrevShot();
        return;
      }
      if (!mod && e.key === 'PageDown') {
        e.preventDefault();
        h.onNextShot();
        return;
      }

      // Zoom
      if (mod && (key === '=' || key === '+')) {
        e.preventDefault();
        h.onZoomIn();
        return;
      }
      if (mod && key === '-') {
        e.preventDefault();
        h.onZoomOut();
        return;
      }
      if (mod && key === '0') {
        e.preventDefault();
        h.onZoomFit();
        return;
      }
      if (mod && key === '1') {
        e.preventDefault();
        h.onZoom100();
        return;
      }

      // Select All
      if (mod && key === 'a') {
        e.preventDefault();
        h.onSelectAll();
        return;
      }

      // Clipboard & Duplicate
      if (mod && key === 'c' && h.hasSelection) {
        e.preventDefault();
        h.onCopy();
        return;
      }
      if (mod && key === 'v' && h.hasClipboard) {
        e.preventDefault();
        h.onPaste();
        return;
      }
      if (mod && key === 'd' && h.hasSelection) {
        e.preventDefault();
        h.onDuplicate();
        return;
      }

      // Group / Ungroup
      if (mod && key === 'g' && !e.shiftKey && h.selectionCount >= 2) {
        e.preventDefault();
        h.onGroup();
        return;
      }
      if (mod && key === 'g' && e.shiftKey && h.hasSelection) {
        e.preventDefault();
        h.onUngroup();
        return;
      }

      // Lock / Hide
      if (mod && key === 'l' && h.hasSelection) {
        e.preventDefault();
        h.onToggleLock();
        return;
      }
      if (!mod && e.altKey && key === 'h' && h.hasSelection) {
        e.preventDefault();
        h.onToggleHide();
        return;
      }

      // Flip Horizontal / Vertical
      if (!mod && !e.altKey && e.shiftKey && key === 'h' && h.hasSelection) {
        e.preventDefault();
        h.onFlipX();
        return;
      }
      if (!mod && !e.altKey && e.shiftKey && key === 'v' && h.hasSelection) {
        e.preventDefault();
        h.onFlipY();
        return;
      }

      // Layer ordering: [ / ] (step), Ctrl/Cmd + [ / ] (front / back)
      if ((e.key === '[' || e.key === ']') && h.hasSelection) {
        e.preventDefault();
        if (mod) {
          h.onMoveLayer(e.key === ']' ? 'front' : 'back');
        } else {
          h.onMoveLayer(e.key === ']' ? 'up' : 'down');
        }
        return;
      }

      if (e.key === 'Escape') {
        h.onEscape();
        return;
      }

      if ((e.key === 'Delete' || e.key === 'Backspace') && h.hasSelection) {
        e.preventDefault();
        h.onDelete();
        return;
      }

      if (h.hasSelection && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        const step = e.shiftKey ? 16 : 4;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        h.onNudge(dx, dy);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        ref.current.onSetSpacePressed(false);
      }
    };

    const onWindowBlur = () => {
      ref.current.onSetSpacePressed(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
    };
  }, []);
}
