import React from 'react';
import {
  Film,
  Hand,
  Keyboard,
  Maximize2,
  MessageSquare,
  Minus,
  MousePointer2,
  PanelLeftOpen,
  PanelRightOpen,
  Plus,
  Type,
} from 'lucide-react';

interface FloatingQuickBarProps {
  handPanActive: boolean;
  zoomPct: number;
  filmstripOpen: boolean;
  showLeftRestore: boolean;
  showRightRestore: boolean;
  onSelectTool: () => void;
  onToggleHand: () => void;
  onAddText: () => void;
  onAddSpeechBubble: () => void;
  onZoomOut: () => void;
  onZoomIn: () => void;
  onZoomFit: () => void;
  onToggleFilmstrip: () => void;
  onOpenShortcuts: () => void;
  onRestoreLeft: () => void;
  onRestoreRight: () => void;
}

export const FloatingQuickBar: React.FC<FloatingQuickBarProps> = React.memo(
  ({
    handPanActive,
    zoomPct,
    filmstripOpen,
    showLeftRestore,
    showRightRestore,
    onSelectTool,
    onToggleHand,
    onAddText,
    onAddSpeechBubble,
    onZoomOut,
    onZoomIn,
    onZoomFit,
    onToggleFilmstrip,
    onOpenShortcuts,
    onRestoreLeft,
    onRestoreRight,
  }) => {
    const btnCls = (active?: boolean) =>
      `h-7 px-2 inline-flex items-center justify-center gap-1 text-[10px] font-mono font-bold uppercase transition-colors cursor-pointer whitespace-nowrap ${
        active
          ? 'bg-white text-[#121214]'
          : 'text-white/75 hover:bg-[#2a2a38] hover:text-white'
      }`;

    return (
      <div
        data-export-exclude="true"
        onPointerDown={(e) => e.stopPropagation()}
        className="hidden md:flex items-center gap-0.5 bg-[#16161e]/95 backdrop-blur-sm border border-[#3a3a4a] shadow-[0_6px_20px_rgba(0,0,0,0.45)] px-1 py-1 pointer-events-auto mx-auto mb-2.5 select-none"
      >
        {showLeftRestore && (
          <>
            <button
              type="button"
              onClick={onRestoreLeft}
              title="Mở bảng Thư viện bên trái"
              className={btnCls(false)}
            >
              <PanelLeftOpen className="w-3.5 h-3.5" />
            </button>
            <div className="w-px h-4 bg-[#2e2e3c] mx-0.5" />
          </>
        )}

        <button
          type="button"
          onClick={onSelectTool}
          title="Chọn & Di chuyển (V)"
          className={btnCls(!handPanActive)}
        >
          <MousePointer2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onToggleHand}
          title="Kéo khung vẽ (H hoặc giữ Space)"
          className={btnCls(handPanActive)}
        >
          <Hand className="w-3.5 h-3.5" />
        </button>

        <div className="w-px h-4 bg-[#2e2e3c] mx-0.5" />

        <button
          type="button"
          onClick={onAddText}
          title="Thêm văn bản nhanh"
          className={btnCls(false)}
        >
          <Type className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onAddSpeechBubble}
          title="Thêm bóng thoại nhanh"
          className={btnCls(false)}
        >
          <MessageSquare className="w-3.5 h-3.5" />
        </button>

        <div className="w-px h-4 bg-[#2e2e3c] mx-0.5" />

        <button
          type="button"
          onClick={onZoomOut}
          title="Thu nhỏ (Ctrl -)"
          className={btnCls(false)}
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onZoomFit}
          title="Nhấp để vừa khung (Ctrl + 0)"
          className="h-7 min-w-[48px] px-1.5 font-mono text-[10px] font-bold tabular-nums text-white/90 hover:bg-[#2a2a38] hover:text-white cursor-pointer"
        >
          {zoomPct}%
        </button>
        <button
          type="button"
          onClick={onZoomIn}
          title="Phóng to (Ctrl +)"
          className={btnCls(false)}
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onZoomFit}
          title="Vừa khít khung hình (Ctrl + 0)"
          className={btnCls(false)}
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>

        <div className="w-px h-4 bg-[#2e2e3c] mx-0.5" />

        <button
          type="button"
          onClick={onToggleFilmstrip}
          title={filmstripOpen ? 'Ẩn dải cảnh dưới' : 'Hiện dải cảnh dưới (Filmstrip)'}
          className={btnCls(filmstripOpen)}
        >
          <Film className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onOpenShortcuts}
          title="Phím tắt (?)"
          className={btnCls(false)}
        >
          <Keyboard className="w-3.5 h-3.5" />
        </button>

        {showRightRestore && (
          <>
            <div className="w-px h-4 bg-[#2e2e3c] mx-0.5" />
            <button
              type="button"
              onClick={onRestoreRight}
              title="Mở bảng Thuộc tính bên phải"
              className={btnCls(false)}
            >
              <PanelRightOpen className="w-3.5 h-3.5" />
            </button>
          </>
        )}
      </div>
    );
  }
);
FloatingQuickBar.displayName = 'FloatingQuickBar';
