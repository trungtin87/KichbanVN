import React from 'react';
import { Box, X } from 'lucide-react';
import {
  CanvasElement,
  ElementPerspective,
  PerspectivePlane,
} from '../../types/storyboard';
import { getPerspectivePlaneLabel } from '../../utils/perspective';

interface ElementPerspectivePanelProps {
  element: CanvasElement;
  onApplyPlane: (plane: PerspectivePlane) => void;
  onChangeField: (patch: Partial<ElementPerspective>, recordHistory?: boolean) => void;
  onClose: () => void;
}

export const ElementPerspectivePanel: React.FC<ElementPerspectivePanelProps> = ({
  element,
  onApplyPlane,
  onChangeField,
  onClose,
}) => {
  const currPersp: ElementPerspective = element.perspective || {
    plane: 'none',
    rotateX: 0,
    rotateY: 0,
    skewX: 0,
    skewY: 0,
    focalLength: 720,
  };

  return (
    <div
      data-export-exclude="true"
      onPointerDown={(e) => e.stopPropagation()}
      className="pointer-events-auto bg-[#181820] border-t-2 border-[#363644] shadow-[0_-6px_0_rgba(0,0,0,0.45)] px-4 py-3 text-white"
    >
      <div className="max-w-2xl mx-auto space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Box className="w-4 h-4 text-sky-400" />
            <span className="font-mono text-xs font-bold uppercase tracking-[0.06em]">
              Phối cảnh: {element.name}
            </span>
            {currPersp.plane !== 'none' && (
              <span className="px-1.5 py-0.5 bg-sky-400 text-[#121214] font-mono text-[10px] font-bold uppercase">
                {getPerspectivePlaneLabel(currPersp.plane)}
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center border border-[#363644] bg-[#1c1c24] hover:bg-white hover:text-[#121214] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 studio-scroll">
          {(
            [
              { id: 'left', label: 'Áp Mặt trái' },
              { id: 'right', label: 'Áp Mặt phải' },
              { id: 'floor', label: 'Đặt Mặt sàn' },
              { id: 'depth', label: 'Chỉ Xa–Gần' },
              { id: 'none', label: 'Phẳng (Reset)' },
            ] as const
          ).map((btn) => {
            const active = currPersp.plane === btn.id;
            return (
              <button
                key={btn.id}
                onClick={() => onApplyPlane(btn.id)}
                className={`px-2.5 py-1.5 border-[1.5px] font-mono text-[10px] font-bold uppercase whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-sky-400 text-[#121214] border-sky-300 shadow-[2px_2px_0_#000]'
                    : 'bg-[#1c1c24] text-white/80 border-[#363644] hover:border-white/75'
                }`}
              >
                {btn.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] text-white/60 w-24 shrink-0">Xoay sâu (Y)</span>
            <input
              type="range"
              min={-70}
              max={70}
              step={1}
              value={currPersp.rotateY}
              onChange={(e) => onChangeField({ rotateY: Number(e.target.value) })}
              className="flex-1 accent-sky-400 h-5"
            />
            <span className="font-mono text-[10px] tabular-nums w-9 text-right">
              {currPersp.rotateY}°
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] text-white/60 w-24 shrink-0">Dốc sàn (X)</span>
            <input
              type="range"
              min={-70}
              max={70}
              step={1}
              value={currPersp.rotateX}
              onChange={(e) => onChangeField({ rotateX: Number(e.target.value) })}
              className="flex-1 accent-emerald-400 h-5"
            />
            <span className="font-mono text-[10px] tabular-nums w-9 text-right">
              {currPersp.rotateX}°
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] text-white/60 w-24 shrink-0">Nghiêng dọc</span>
            <input
              type="range"
              min={-45}
              max={45}
              step={1}
              value={currPersp.skewY}
              onChange={(e) => onChangeField({ skewY: Number(e.target.value) })}
              className="flex-1 accent-orange-400 h-5"
            />
            <span className="font-mono text-[10px] tabular-nums w-9 text-right">
              {currPersp.skewY}°
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] text-white/60 w-24 shrink-0">Nghiêng ngang</span>
            <input
              type="range"
              min={-45}
              max={45}
              step={1}
              value={currPersp.skewX}
              onChange={(e) => onChangeField({ skewX: Number(e.target.value) })}
              className="flex-1 accent-violet-400 h-5"
            />
            <span className="font-mono text-[10px] tabular-nums w-9 text-right">
              {currPersp.skewX}°
            </span>
          </div>
          <div className="flex items-center gap-2 sm:col-span-2">
            <span className="font-mono text-[10px] text-white/60 w-24 shrink-0">Tiêu cự (3D)</span>
            <input
              type="range"
              min={260}
              max={1500}
              step={20}
              value={currPersp.focalLength || 720}
              onChange={(e) => onChangeField({ focalLength: Number(e.target.value) })}
              className="flex-1 accent-white h-5"
            />
            <span className="font-mono text-[10px] tabular-nums w-12 text-right">
              {currPersp.focalLength || 720}px
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
