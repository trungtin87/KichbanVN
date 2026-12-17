import React from 'react';
import { Compass, Lock, Unlock } from 'lucide-react';
import {
  PerspectiveGridMode,
  PerspectivePlane,
  ShotPerspectiveGrid,
} from '../../types/storyboard';
import { PERSPECTIVE_PRESETS } from '../../utils/perspective';

interface PerspectiveHudProps {
  perspectiveGrid: ShotPerspectiveGrid;
  perspectiveToolActive: boolean;
  activePerspectivePlane: PerspectivePlane;
  expanded: boolean;
  onToggleTool: () => void;
  onSelectPlane: (plane: PerspectivePlane) => void;
  onUpdateGrid: (patch: Partial<ShotPerspectiveGrid>, recordHistory?: boolean) => void;
  onToggleExpanded: () => void;
  onDisableGrid: () => void;
}

export const PerspectiveHud: React.FC<PerspectiveHudProps> = ({
  perspectiveGrid,
  perspectiveToolActive,
  activePerspectivePlane,
  expanded,
  onToggleTool,
  onSelectPlane,
  onUpdateGrid,
  onToggleExpanded,
  onDisableGrid,
}) => {
  return (
    <div
      data-export-exclude="true"
      className="absolute left-2.5 sm:left-3 top-2.5 sm:top-3 z-20 max-w-[calc(100vw-20px)] bg-[#141418]/95 border-2 border-[#363644] shadow-[4px_4px_0_#000000] text-white"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="flex items-center gap-1 p-1 flex-wrap">
        <button
          onClick={onToggleTool}
          className={`h-7 px-2 border font-mono text-[10px] font-bold uppercase inline-flex items-center gap-1 cursor-pointer transition-colors ${
            perspectiveToolActive
              ? 'bg-sky-400 text-[#121214] border-sky-300 shadow-[1px_1px_0_#000]'
              : 'bg-[#1c1c24] text-white/80 border-[#363644] hover:border-white/70'
          }`}
          title="Bật Công cụ phối cảnh: Kéo vật thể/nhân vật sẽ tự thu phóng xa–gần và áp vào mặt phẳng"
        >
          <Compass className="w-3.5 h-3.5 shrink-0" />
          <span>{perspectiveToolActive ? 'Công cụ: BẬT' : 'Công cụ: TẮT'}</span>
        </button>

        <div className="flex items-center border border-[#363644] bg-[#101014]">
          {(
            [
              { id: 'depth', label: 'Xa-Gần', activeCls: 'bg-white text-[#121214]' },
              { id: 'left', label: 'Trái', activeCls: 'bg-sky-500 text-[#0c0c0e]' },
              { id: 'right', label: 'Phải', activeCls: 'bg-orange-500 text-[#0c0c0e]' },
              { id: 'floor', label: 'Sàn', activeCls: 'bg-emerald-500 text-[#0c0c0e]' },
            ] as const
          ).map((pl) => {
            const active = activePerspectivePlane === pl.id;
            return (
              <button
                key={pl.id}
                onClick={() => onSelectPlane(pl.id)}
                className={`h-7 px-2 font-mono text-[10px] font-bold uppercase cursor-pointer transition-colors ${
                  active ? pl.activeCls : 'text-white/70 hover:text-white hover:bg-[#1c1c24]'
                }`}
              >
                {pl.label}
              </button>
            );
          })}
        </div>

        <button
          onClick={() => onUpdateGrid({ locked: !perspectiveGrid.locked })}
          className={`w-7 h-7 border flex items-center justify-center cursor-pointer ${
            perspectiveGrid.locked
              ? 'bg-amber-400 text-[#121214] border-amber-300'
              : 'bg-[#1c1c24] text-white/75 border-[#363644] hover:border-white/70'
          }`}
          title={perspectiveGrid.locked ? 'Mở khóa điểm tụ' : 'Khóa lưới điểm tụ'}
        >
          {perspectiveGrid.locked ? (
            <Lock className="w-3.5 h-3.5" />
          ) : (
            <Unlock className="w-3.5 h-3.5" />
          )}
        </button>

        <button
          onClick={onToggleExpanded}
          className={`h-7 px-2 border font-mono text-[10px] font-bold uppercase cursor-pointer ${
            expanded
              ? 'bg-white text-[#121214] border-white'
              : 'bg-[#1c1c24] text-white/80 border-[#363644] hover:border-white/70'
          }`}
          title="Cài đặt số điểm tụ, góc máy & mật độ lưới"
        >
          {perspectiveGrid.mode === '1-point'
            ? '1 điểm'
            : perspectiveGrid.mode === '2-point'
              ? '2 điểm'
              : '3 điểm'}
          {' ▾'}
        </button>
      </div>

      {expanded && (
        <div className="p-2.5 border-t border-[#2e2e38] bg-[#181820] space-y-2.5 w-[290px] sm:w-[340px]">
          <div className="grid grid-cols-3 gap-1">
            {(
              [
                { id: '1-point', label: '1 Điểm tụ' },
                { id: '2-point', label: '2 Điểm tụ' },
                { id: '3-point', label: '3 Điểm tụ' },
              ] as { id: PerspectiveGridMode; label: string }[]
            ).map((m) => (
              <button
                key={m.id}
                onClick={() => onUpdateGrid({ mode: m.id })}
                className={`py-1.5 border font-mono text-[10px] font-bold uppercase cursor-pointer ${
                  perspectiveGrid.mode === m.id
                    ? 'bg-white text-[#121214] border-white'
                    : 'bg-[#1c1c24] text-white/75 border-[#363644] hover:border-white/70'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="space-y-1">
            <span className="font-mono text-[9px] uppercase tracking-wider text-white/50">
              Mẫu góc máy nhanh
            </span>
            <div className="grid grid-cols-2 gap-1">
              {PERSPECTIVE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => onUpdateGrid(preset.patch)}
                  className="px-2 py-1 text-left border border-[#363644] bg-[#141418] hover:border-white/80 hover:bg-[#252530] font-mono text-[10px] text-white/85 truncate cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5 pt-1 border-t border-dashed border-[#363644]">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] text-white/60 w-16 shrink-0">Mật độ</span>
              <input
                type="range"
                min={6}
                max={24}
                step={2}
                value={perspectiveGrid.density}
                onChange={(e) => onUpdateGrid({ density: Number(e.target.value) }, false)}
                className="flex-1 accent-sky-400 h-5"
              />
              <span className="font-mono text-[10px] tabular-nums text-white/80 w-7 text-right">
                {perspectiveGrid.density}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] text-white/60 w-16 shrink-0">Độ đậm</span>
              <input
                type="range"
                min={0.2}
                max={0.95}
                step={0.05}
                value={perspectiveGrid.opacity}
                onChange={(e) => onUpdateGrid({ opacity: Number(e.target.value) }, false)}
                className="flex-1 accent-sky-400 h-5"
              />
              <span className="font-mono text-[10px] tabular-nums text-white/80 w-7 text-right">
                {Math.round(perspectiveGrid.opacity * 100)}%
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1 border-t border-[#2e2e38]">
            <span className="text-[10px] text-white/50">
              Kéo kim cương VP trên khung hình để chỉnh tụ
            </span>
            <button
              onClick={onDisableGrid}
              className="px-2 py-1 border border-red-500/40 bg-red-950/30 text-red-300 hover:bg-red-950/60 font-mono text-[10px] font-bold uppercase cursor-pointer"
            >
              Tắt lưới
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
