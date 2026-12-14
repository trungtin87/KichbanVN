import React, { useEffect, useMemo, useState } from 'react';
import {
  Pause,
  Play,
  Printer,
  Repeat,
  SkipBack,
  SkipForward,
  Subtitles,
} from 'lucide-react';
import { Project, Shot } from '../../types/storyboard';
import { LOOK_STYLES } from '../../data/presets';
import { ShotArtboardPreview } from '../canvas/ShotArtboardPreview';
import { getShotPrimaryText } from '../../utils/export';

interface VideoViewProps {
  project: Project;
  onUpdateShot: (shotId: string, updater: (shot: Shot) => Shot) => void;
  onEditShot: (shotId: string) => void;
}

export const VideoView: React.FC<VideoViewProps> = ({
  project,
  onUpdateShot,
  onEditShot,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loop, setLoop] = useState(true);
  const [showSubtitles, setShowSubtitles] = useState(true);
  const [speed, setSpeed] = useState(1);

  const lookStroke = LOOK_STYLES.find((s) => s.id === project.style)?.stroke || '#14171A';
  const totalDuration = useMemo(
    () => project.shots.reduce((sum, s) => sum + (s.properties.duration || 2), 0),
    [project.shots]
  );

  const safeIdx = Math.min(currentIndex, Math.max(0, project.shots.length - 1));
  const activeShot = project.shots[safeIdx];

  useEffect(() => {
    if (!isPlaying || !activeShot) return;
    const ms = ((activeShot.properties.duration || 2) * 1000) / speed;
    const timer = window.setTimeout(() => {
      if (safeIdx < project.shots.length - 1) {
        setCurrentIndex(safeIdx + 1);
      } else if (loop) {
        setCurrentIndex(0);
      } else {
        setIsPlaying(false);
      }
    }, ms);
    return () => window.clearTimeout(timer);
  }, [isPlaying, safeIdx, activeShot, project.shots.length, loop, speed]);

  if (!activeShot) {
    return (
      <div className="flex-1 flex items-center justify-center text-sm text-neutral-500">
        Chưa có cảnh quay nào để xem trước.
      </div>
    );
  }

  const subtitle = getShotPrimaryText(activeShot);

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#F5F6F8] overflow-y-auto studio-scroll">
      <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-5 space-y-5">
        {/* Stage Monitor */}
        <div className="relative bg-white rounded-2xl shadow-lg ring-1 ring-black/[0.08] overflow-hidden">
          <div className="mx-auto max-h-[56vh] flex items-center justify-center bg-[#14171A]">
            <div
              className="relative w-full"
              style={{
                maxWidth: `${Math.round((project.canvasWidth / project.canvasHeight) * 52)}vh`,
              }}
            >
              <ShotArtboardPreview
                shot={activeShot}
                canvasWidth={project.canvasWidth}
                canvasHeight={project.canvasHeight}
                strokeColor={lookStroke}
              />
              {showSubtitles && subtitle && (
                <div className="absolute inset-x-4 bottom-4 flex justify-center pointer-events-none">
                  <div className="px-4 py-2 rounded-lg bg-black/75 text-white text-xs sm:text-sm text-center max-w-[90%] leading-snug backdrop-blur-sm">
                    {subtitle}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Transport Controls */}
          <div className="px-4 py-3 bg-white border-t border-black/[0.06] flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                className="p-2 rounded-lg hover:bg-neutral-100 text-neutral-700"
                title="Cảnh trước"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsPlaying((p) => !p)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#14171A] text-white text-xs font-semibold hover:bg-neutral-800 transition-colors"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {isPlaying ? 'Tạm dừng' : 'Phát animatic'}
              </button>
              <button
                onClick={() => setCurrentIndex((i) => (i + 1) % project.shots.length)}
                className="p-2 rounded-lg hover:bg-neutral-100 text-neutral-700"
                title="Cảnh tiếp"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs font-mono tabular-nums text-neutral-600">
              Cảnh {safeIdx + 1}/{project.shots.length} · Tổng {totalDuration.toFixed(1)}s
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setShowSubtitles((v) => !v)}
                className={`p-2 rounded-lg transition-colors ${
                  showSubtitles ? 'bg-violet-50 text-violet-700' : 'text-neutral-500 hover:bg-neutral-100'
                }`}
                title="Bật/tắt phụ đề"
              >
                <Subtitles className="w-4 h-4" />
              </button>
              <button
                onClick={() => setLoop((v) => !v)}
                className={`p-2 rounded-lg transition-colors ${
                  loop ? 'bg-violet-50 text-violet-700' : 'text-neutral-500 hover:bg-neutral-100'
                }`}
                title="Lặp lại"
              >
                <Repeat className="w-4 h-4" />
              </button>
              <select
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
                className="px-2 py-1.5 text-xs font-mono bg-neutral-100 rounded-lg outline-none"
              >
                <option value={0.5}>0.5x</option>
                <option value={1}>1.0x</option>
                <option value={1.5}>1.5x</option>
                <option value={2}>2.0x</option>
              </select>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-neutral-100 hover:bg-neutral-200 rounded-lg whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" />
                In PDF
              </button>
            </div>
          </div>
        </div>

        {/* Horizontal Timeline Strip */}
        <div className="bg-white rounded-2xl border border-black/[0.08] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-neutral-700">Dòng thời gian (Timeline)</span>
            <button
              onClick={() => onEditShot(activeShot.id)}
              className="text-xs font-medium text-violet-700 hover:underline"
            >
              Chỉnh sửa cảnh {safeIdx + 1} trong Canvas
            </button>
          </div>
          <div className="flex items-stretch gap-3 overflow-x-auto pb-2 studio-scroll">
            {project.shots.map((shot, idx) => {
              const active = idx === safeIdx;
              const widthPx = Math.max(118, Math.round((shot.properties.duration || 2) * 44));
              return (
                <div
                  key={shot.id}
                  onClick={() => {
                    setCurrentIndex(idx);
                    setIsPlaying(false);
                  }}
                  className={`shrink-0 rounded-xl p-1.5 cursor-pointer transition-all border ${
                    active
                      ? 'border-violet-600 bg-violet-50/40 ring-1 ring-violet-500/30'
                      : 'border-black/10 hover:border-black/25 bg-white'
                  }`}
                  style={{ width: `${widthPx}px` }}
                >
                  <div className="rounded-lg overflow-hidden border border-black/[0.06] bg-white">
                    <ShotArtboardPreview
                      shot={shot}
                      canvasWidth={project.canvasWidth}
                      canvasHeight={project.canvasHeight}
                      strokeColor={lookStroke}
                    />
                  </div>
                  <div
                    className="flex items-center justify-between gap-1 mt-1.5 px-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span className="text-[11px] font-mono font-semibold text-neutral-700">
                      #{idx + 1}
                    </span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min={0.5}
                        max={20}
                        step={0.5}
                        value={shot.properties.duration}
                        onChange={(e) =>
                          onUpdateShot(shot.id, (prev) => ({
                            ...prev,
                            properties: {
                              ...prev.properties,
                              duration: Math.max(0.5, Number(e.target.value) || 1),
                            },
                          }))
                        }
                        className="w-11 px-1 py-0.5 text-[11px] font-mono tabular-nums text-right bg-neutral-100 rounded outline-none"
                      />
                      <span className="text-[10px] text-neutral-500">s</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Printable Storyboard Sheet */}
      <div className="hidden print-only p-8 space-y-6">
        <div className="border-b pb-4">
          <h1 className="text-2xl font-bold">{project.title}</h1>
          {project.synopsis && <p className="text-sm text-neutral-600 mt-1">{project.synopsis}</p>}
        </div>
        <div className="grid grid-cols-2 gap-6">
          {project.shots.map((shot, i) => (
            <div key={shot.id} className="border rounded-lg overflow-hidden break-inside-avoid">
              <ShotArtboardPreview
                shot={shot}
                canvasWidth={project.canvasWidth}
                canvasHeight={project.canvasHeight}
                strokeColor={lookStroke}
              />
              <div className="p-3 border-t text-xs space-y-1">
                <div className="font-bold">
                  Cảnh {i + 1} · {shot.properties.duration}s {shot.properties.shotSize ? `· ${shot.properties.shotSize}` : ''}
                </div>
                <div>{getShotPrimaryText(shot) || '—'}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
