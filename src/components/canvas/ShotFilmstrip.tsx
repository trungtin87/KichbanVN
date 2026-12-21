import React, { useEffect, useRef } from 'react';
import { Plus, X } from 'lucide-react';
import { Project, Shot } from '../../types/storyboard';
import { ShotArtboardPreview } from './ShotArtboardPreview';

interface ShotFilmstripProps {
  project: Project;
  shots: Shot[];
  activeShotIndex: number;
  onSelectShotByIndex: (index: number) => void;
  onAddNewShot: () => void;
  onClose: () => void;
}

export const ShotFilmstrip: React.FC<ShotFilmstripProps> = React.memo(
  ({ project, shots, activeShotIndex, onSelectShotByIndex, onAddNewShot, onClose }) => {
    const activeRef = useRef<HTMLButtonElement | null>(null);

    useEffect(() => {
      activeRef.current?.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
    }, [activeShotIndex]);

    return (
      <div
        className="hidden md:flex items-center gap-1.5 h-[84px] px-2.5 py-1.5 bg-[#121217] border-t border-[#2b2b36] shrink-0 overflow-hidden select-none z-20"
        aria-label="Dải cảnh nhanh (Shot Filmstrip)"
      >
        <div className="flex flex-col items-center justify-center pr-1.5 border-r border-[#2b2b36] h-full shrink-0 gap-1">
          <span className="font-mono text-[9px] font-bold uppercase tracking-[0.06em] text-white/50">
            Cảnh
          </span>
          <span className="font-mono text-[10px] font-bold tabular-nums text-white/85">
            {String(activeShotIndex + 1).padStart(2, '0')}/{String(shots.length).padStart(2, '0')}
          </span>
        </div>

        <div className="flex-1 min-w-0 h-full flex items-center gap-2 overflow-x-auto studio-scroll py-0.5 px-0.5">
          {shots.map((s, idx) => {
            const active = idx === activeShotIndex;
            return (
              <button
                key={s.id}
                ref={active ? activeRef : undefined}
                type="button"
                onClick={() => onSelectShotByIndex(idx)}
                title={s.properties?.notes || s.scriptLines?.[0]?.text || `Cảnh ${idx + 1}`}
                className={`relative shrink-0 h-full aspect-video border overflow-hidden cursor-pointer transition-colors group ${
                  active
                    ? 'border-sky-400 ring-1 ring-sky-400/70'
                    : 'border-[#363644] hover:border-white/75 opacity-80 hover:opacity-100'
                }`}
              >
                <div className="w-full h-full bg-white pointer-events-none">
                  <ShotArtboardPreview
                    shot={s}
                    canvasWidth={project.canvasWidth}
                    canvasHeight={project.canvasHeight}
                  />
                </div>
                <span
                  className={`absolute left-0.5 top-0.5 px-1 py-[1px] font-mono text-[9px] font-bold tabular-nums leading-none ${
                    active ? 'bg-sky-400 text-[#09131c]' : 'bg-[#121217]/85 text-white/85'
                  }`}
                >
                  {String(idx + 1).padStart(2, '0')}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={onAddNewShot}
            title="Thêm cảnh mới"
            className="shrink-0 h-full w-11 border border-dashed border-[#444455] hover:border-white bg-[#1a1a22] text-white/65 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          title="Ẩn dải cảnh (Filmstrip)"
          className="w-6 h-6 shrink-0 flex items-center justify-center text-white/45 hover:text-white hover:bg-[#22222e] cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }
);
ShotFilmstrip.displayName = 'ShotFilmstrip';
