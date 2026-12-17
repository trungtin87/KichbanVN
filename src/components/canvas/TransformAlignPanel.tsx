import React, { useState } from 'react';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalSpaceAround,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalSpaceAround,
  Clipboard,
  Copy,
  Group,
  Lock,
  SlidersHorizontal,
  Ungroup,
  Unlock,
  X,
} from 'lucide-react';
import { CanvasElement } from '../../types/storyboard';
import { AlignMode, DistributeAxis } from '../../utils/canvasTools';

interface TransformAlignPanelProps {
  selectedElements: CanvasElement[];
  canvasWidth: number;
  canvasHeight: number;
  hasClipboard: boolean;
  onAlign: (mode: AlignMode) => void;
  onDistribute: (axis: DistributeAxis) => void;
  onGroup: () => void;
  onUngroup: () => void;
  onCopy: () => void;
  onPaste: () => void;
  onUpdateTransform: (
    id: string,
    patch: Partial<Pick<CanvasElement, 'x' | 'y' | 'width' | 'height' | 'rotation' | 'opacity'>>,
    recordHistory?: boolean
  ) => void;
  onClose: () => void;
}

export const TransformAlignPanel: React.FC<TransformAlignPanelProps> = ({
  selectedElements,
  hasClipboard,
  onAlign,
  onDistribute,
  onGroup,
  onUngroup,
  onCopy,
  onPaste,
  onUpdateTransform,
  onClose,
}) => {
  const [lockAspect, setLockAspect] = useState(true);
  const single = selectedElements.length === 1 ? selectedElements[0] : null;
  const hasGroup = selectedElements.some((el) => Boolean(el.groupId));
  const avgOpacity =
    selectedElements.length > 0
      ? Math.round(
          (selectedElements.reduce((sum, el) => sum + (el.opacity ?? 1), 0) /
            selectedElements.length) *
            100
        )
      : 100;

  const handleSizeChange = (axis: 'width' | 'height', rawVal: number) => {
    if (!single) return;
    const clamped = Math.max(16, Math.round(rawVal || 16));
    if (lockAspect) {
      const ratio = single.width / Math.max(1, single.height);
      if (axis === 'width') {
        onUpdateTransform(single.id, {
          width: clamped,
          height: Math.max(16, Math.round(clamped / Math.max(0.05, ratio))),
        });
      } else {
        onUpdateTransform(single.id, {
          height: clamped,
          width: Math.max(16, Math.round(clamped * ratio)),
        });
      }
    } else {
      onUpdateTransform(single.id, { [axis]: clamped });
    }
  };

  return (
    <div
      data-export-exclude="true"
      onPointerDown={(e) => e.stopPropagation()}
      className="pointer-events-auto bg-[#181820] border-t-2 border-[#363644] shadow-[0_-6px_0_rgba(0,0,0,0.45)] px-3.5 sm:px-4 py-3 text-white"
    >
      <div className="max-w-2xl mx-auto space-y-3">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <SlidersHorizontal className="w-4 h-4 text-white shrink-0" />
            <span className="font-mono text-xs font-bold uppercase tracking-[0.06em] truncate">
              {selectedElements.length > 1
                ? `Biến đổi & Căn lề (${selectedElements.length} đối tượng)`
                : single
                  ? `Biến đổi: ${single.name}`
                  : 'Căn lề & Dán đối tượng'}
            </span>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center border border-[#363644] bg-[#1c1c24] hover:bg-white hover:text-[#121214] cursor-pointer shrink-0"
            title="Đóng"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Group / Copy / Paste Quick Row */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {selectedElements.length >= 2 && (
            <button
              onClick={onGroup}
              className="px-2.5 py-1.5 border border-[#363644] bg-[#1c1c24] hover:border-white font-mono text-[10px] font-bold uppercase inline-flex items-center gap-1.5 cursor-pointer"
              title="Nhóm các đối tượng đã chọn (Ctrl+G)"
            >
              <Group className="w-3.5 h-3.5" />
              Nhóm
            </button>
          )}
          {hasGroup && (
            <button
              onClick={onUngroup}
              className="px-2.5 py-1.5 border border-[#363644] bg-[#1c1c24] hover:border-white font-mono text-[10px] font-bold uppercase inline-flex items-center gap-1.5 cursor-pointer"
              title="Tách nhóm (Ctrl+Shift+G)"
            >
              <Ungroup className="w-3.5 h-3.5" />
              Bỏ nhóm
            </button>
          )}
          {selectedElements.length > 0 && (
            <button
              onClick={onCopy}
              className="px-2.5 py-1.5 border border-[#363644] bg-[#1c1c24] hover:border-white font-mono text-[10px] font-bold uppercase inline-flex items-center gap-1.5 cursor-pointer"
              title="Sao chép sang cảnh khác (Ctrl+C)"
            >
              <Copy className="w-3.5 h-3.5" />
              Chép ({selectedElements.length})
            </button>
          )}
          {hasClipboard && (
            <button
              onClick={onPaste}
              className="px-2.5 py-1.5 border border-white bg-white text-[#121214] font-mono text-[10px] font-bold uppercase inline-flex items-center gap-1.5 cursor-pointer"
              title="Dán giữ nguyên tọa độ vào cảnh này (Ctrl+V)"
            >
              <Clipboard className="w-3.5 h-3.5" />
              Dán vào cảnh
            </button>
          )}
        </div>

        {/* Align & Distribute */}
        {selectedElements.length > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between font-mono text-[10px] uppercase text-white/55">
              <span>
                {selectedElements.length === 1
                  ? 'Căn lề theo khung hình'
                  : 'Căn lề & Phân bổ đều vùng chọn'}
              </span>
            </div>
            <div className="grid grid-cols-8 gap-1">
              {(
                [
                  { mode: 'left', icon: <AlignStartVertical className="w-4 h-4" />, title: 'Căn trái' },
                  { mode: 'centerX', icon: <AlignCenterVertical className="w-4 h-4" />, title: 'Căn giữa ngang' },
                  { mode: 'right', icon: <AlignEndVertical className="w-4 h-4" />, title: 'Căn phải' },
                  { mode: 'top', icon: <AlignStartHorizontal className="w-4 h-4" />, title: 'Căn trên' },
                  { mode: 'centerY', icon: <AlignCenterHorizontal className="w-4 h-4" />, title: 'Căn giữa dọc' },
                  { mode: 'bottom', icon: <AlignEndHorizontal className="w-4 h-4" />, title: 'Căn dưới' },
                ] as const
              ).map((btn) => (
                <button
                  key={btn.mode}
                  onClick={() => onAlign(btn.mode)}
                  title={btn.title}
                  className="h-8 flex items-center justify-center border border-[#363644] bg-[#1c1c24] hover:bg-white hover:text-[#121214] hover:border-white cursor-pointer"
                >
                  {btn.icon}
                </button>
              ))}
              <button
                onClick={() => onDistribute('horizontal')}
                disabled={selectedElements.length < 3}
                title="Phân bổ đều theo chiều ngang (chọn >= 3 đối tượng)"
                className="h-8 flex items-center justify-center border border-[#363644] bg-[#1c1c24] hover:bg-white hover:text-[#121214] disabled:opacity-30 cursor-pointer"
              >
                <AlignHorizontalSpaceAround className="w-4 h-4" />
              </button>
              <button
                onClick={() => onDistribute('vertical')}
                disabled={selectedElements.length < 3}
                title="Phân bổ đều theo chiều dọc (chọn >= 3 đối tượng)"
                className="h-8 flex items-center justify-center border border-[#363644] bg-[#1c1c24] hover:bg-white hover:text-[#121214] disabled:opacity-30 cursor-pointer"
              >
                <AlignVerticalSpaceAround className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Opacity Slider (works for single or multi-select) */}
        {selectedElements.length > 0 && (
          <div className="flex items-center gap-2.5 pt-1 border-t border-dashed border-[#363644]">
            <span className="font-mono text-[10px] uppercase text-white/65 w-16 shrink-0">
              Độ mờ
            </span>
            <input
              type="range"
              min={5}
              max={100}
              step={1}
              value={avgOpacity}
              onChange={(e) => {
                const nextOp = Number(e.target.value) / 100;
                selectedElements.forEach((el) =>
                  onUpdateTransform(el.id, { opacity: nextOp }, false)
                );
              }}
              className="flex-1 accent-white h-5"
            />
            <span className="font-mono text-[11px] tabular-nums text-white w-10 text-right">
              {avgOpacity}%
            </span>
          </div>
        )}

        {/* Exact X, Y, W, H, Rotation (when single element selected) */}
        {single && (
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 pt-1 border-t border-dashed border-[#363644]">
            <label className="flex items-center gap-1 bg-[#121214] border border-[#363644] px-2 py-1">
              <span className="font-mono text-[10px] text-white/50">X</span>
              <input
                type="number"
                value={Math.round(single.x)}
                onChange={(e) => onUpdateTransform(single.id, { x: Math.round(Number(e.target.value) || 0) })}
                className="w-full bg-transparent font-mono text-xs text-white text-right outline-none tabular-nums"
              />
            </label>
            <label className="flex items-center gap-1 bg-[#121214] border border-[#363644] px-2 py-1">
              <span className="font-mono text-[10px] text-white/50">Y</span>
              <input
                type="number"
                value={Math.round(single.y)}
                onChange={(e) => onUpdateTransform(single.id, { y: Math.round(Number(e.target.value) || 0) })}
                className="w-full bg-transparent font-mono text-xs text-white text-right outline-none tabular-nums"
              />
            </label>
            <label className="flex items-center gap-1 bg-[#121214] border border-[#363644] px-2 py-1">
              <span className="font-mono text-[10px] text-white/50">R</span>
              <input
                type="number"
                min={16}
                value={Math.round(single.width)}
                onChange={(e) => handleSizeChange('width', Number(e.target.value))}
                className="w-full bg-transparent font-mono text-xs text-white text-right outline-none tabular-nums"
              />
            </label>
            <label className="flex items-center gap-1 bg-[#121214] border border-[#363644] px-2 py-1">
              <span className="font-mono text-[10px] text-white/50">C</span>
              <input
                type="number"
                min={16}
                value={Math.round(single.height)}
                onChange={(e) => handleSizeChange('height', Number(e.target.value))}
                className="w-full bg-transparent font-mono text-xs text-white text-right outline-none tabular-nums"
              />
            </label>
            <label className="flex items-center gap-1 bg-[#121214] border border-[#363644] px-2 py-1">
              <span className="font-mono text-[10px] text-white/50">°</span>
              <input
                type="number"
                value={Math.round(single.rotation || 0)}
                onChange={(e) =>
                  onUpdateTransform(single.id, { rotation: Math.round(Number(e.target.value) || 0) })
                }
                className="w-full bg-transparent font-mono text-xs text-white text-right outline-none tabular-nums"
              />
            </label>
            <button
              onClick={() => setLockAspect((v) => !v)}
              title={lockAspect ? 'Đang khóa tỷ lệ R/C' : 'Đang mở khóa tỷ lệ tự do'}
              className={`flex items-center justify-center gap-1 border font-mono text-[10px] font-bold uppercase cursor-pointer ${
                lockAspect
                  ? 'bg-white text-[#121214] border-white'
                  : 'bg-[#1c1c24] text-white/75 border-[#363644]'
              }`}
            >
              {lockAspect ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
              Tỷ lệ
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
