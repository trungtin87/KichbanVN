import React from 'react';
import { Crosshair, Play, RotateCcw, Square, Video, X } from 'lucide-react';
import {
  CameraEasing,
  ShotCameraMotion,
  ShotTransition,
  ShotTransitionType,
} from '../../types/storyboard';
import {
  buildCameraMotionFromPreset,
  CAMERA_EASING_OPTIONS,
  CAMERA_MOTION_PRESETS,
  clampCameraRect,
  SHOT_TRANSITION_OPTIONS,
} from '../../utils/cameraMotion';

interface CameraControlPanelProps {
  shotIndex: number;
  motion: ShotCameraMotion;
  transition: ShotTransition;
  activeKeyframe: 'start' | 'end';
  previewRatio: number | null;
  isPreviewPlaying: boolean;
  hasSelectedElement: boolean;
  onSelectKeyframe: (kf: 'start' | 'end') => void;
  onChangeMotion: (next: ShotCameraMotion, recordHistory?: boolean) => void;
  onChangeTransition: (next: ShotTransition) => void;
  onCaptureViewportToKeyframe: (kf: 'start' | 'end') => void;
  onFrameSelectedElement: (kf: 'start' | 'end') => void;
  onScrubPreview: (ratio: number | null) => void;
  onTogglePreviewPlay: () => void;
  onClose: () => void;
}

export const CameraControlPanel: React.FC<CameraControlPanelProps> = ({
  shotIndex,
  motion,
  transition,
  activeKeyframe,
  previewRatio,
  isPreviewPlaying,
  hasSelectedElement,
  onSelectKeyframe,
  onChangeMotion,
  onChangeTransition,
  onCaptureViewportToKeyframe,
  onFrameSelectedElement,
  onScrubPreview,
  onTogglePreviewPlay,
  onClose,
}) => {
  const activeRect = activeKeyframe === 'start' ? motion.start : motion.end;

  return (
    <div
      data-export-exclude="true"
      onPointerDown={(e) => e.stopPropagation()}
      className="pointer-events-auto bg-[#181820] border-t-2 border-[#363644] shadow-[0_-6px_0_rgba(0,0,0,0.45)] px-3 sm:px-5 py-3 text-white"
    >
      <div className="max-w-5xl mx-auto space-y-2.5">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Video className="w-4 h-4 text-sky-400 shrink-0" />
            <span className="font-mono text-xs font-bold uppercase tracking-[0.06em]">
              Camera 2D & Chuyển cảnh · Cảnh #{String(shotIndex + 1).padStart(2, '0')}
            </span>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              onClick={onTogglePreviewPlay}
              className={`h-7 px-2.5 border font-mono text-[10px] font-bold uppercase inline-flex items-center gap-1 cursor-pointer ${
                isPreviewPlaying
                  ? 'bg-emerald-400 text-[#121214] border-emerald-300'
                  : 'bg-[#1c1c24] text-white border-[#363644] hover:border-white'
              }`}
              title="Xem nhanh chuyển động camera A → B ngay trên bàn dựng"
            >
              {isPreviewPlaying ? <Square className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              <span>{isPreviewPlaying ? 'Dừng thử' : 'Xem thử A→B'}</span>
            </button>
            <button
              onClick={() => {
                onScrubPreview(null);
                onChangeMotion(buildCameraMotionFromPreset('still'), true);
              }}
              className="h-7 px-2 border border-[#363644] bg-[#1c1c24] hover:border-white font-mono text-[10px] font-bold uppercase inline-flex items-center gap-1 text-white/80 hover:text-white cursor-pointer"
              title="Đặt lại camera đứng yên"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Still</span>
            </button>
            <button
              onClick={onClose}
              className="w-7 h-7 border border-[#363644] bg-[#1c1c24] hover:bg-white hover:text-[#121214] inline-flex items-center justify-center cursor-pointer"
              title="Đóng bảng Camera 2D"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Camera Motion Presets */}
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5 studio-scroll">
          {CAMERA_MOTION_PRESETS.filter((p) => p.id !== 'custom').map((preset) => {
            const active = motion.preset === preset.id;
            return (
              <button
                key={preset.id}
                onClick={() => {
                  onScrubPreview(null);
                  onChangeMotion(buildCameraMotionFromPreset(preset.id), true);
                }}
                title={preset.description}
                className={`h-7 px-2.5 border font-mono text-[10px] font-bold uppercase whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-white text-[#121214] border-white'
                    : 'bg-[#121214] text-white/80 border-[#363644] hover:border-white/70 hover:text-white'
                }`}
              >
                {preset.shortLabel}
              </button>
            );
          })}
        </div>

        {/* Keyframes A/B, Zoom, Viewport Capture, Easing & Transition Out */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 pt-1 border-t border-dashed border-[#363644]">
          {/* Active Keyframe A / B + Zoom */}
          <div className="lg:col-span-6 flex flex-wrap items-center gap-2">
            <div className="inline-flex border border-[#363644] bg-[#121214]">
              <button
                onClick={() => onSelectKeyframe('start')}
                className={`h-7 px-2.5 font-mono text-[10px] font-bold uppercase cursor-pointer ${
                  activeKeyframe === 'start'
                    ? 'bg-sky-400 text-[#121214]'
                    : 'text-sky-300/80 hover:text-white'
                }`}
              >
                Khung A ({motion.start.zoom.toFixed(2)}×)
              </button>
              <button
                onClick={() => onSelectKeyframe('end')}
                className={`h-7 px-2.5 border-l border-[#363644] font-mono text-[10px] font-bold uppercase cursor-pointer ${
                  activeKeyframe === 'end'
                    ? 'bg-amber-400 text-[#121214]'
                    : 'text-amber-300/80 hover:text-white'
                }`}
              >
                Khung B ({motion.end.zoom.toFixed(2)}×)
              </button>
            </div>

            <div className="flex items-center gap-1.5 min-w-[140px]">
              <span className="font-mono text-[10px] text-white/60 uppercase">Zoom</span>
              <input
                type="range"
                min={1}
                max={4}
                step={0.05}
                value={activeRect.zoom}
                onChange={(e) => {
                  const nextZoom = Number(e.target.value) || 1;
                  onChangeMotion(
                    {
                      ...motion,
                      preset: 'custom',
                      [activeKeyframe]: clampCameraRect({
                        ...activeRect,
                        zoom: nextZoom,
                      }),
                    },
                    false
                  );
                }}
                className="w-24 accent-white cursor-pointer"
              />
              <span className="font-mono text-[11px] font-bold tabular-nums w-10 text-right">
                {activeRect.zoom.toFixed(2)}×
              </span>
            </div>

            <button
              onClick={() => onCaptureViewportToKeyframe(activeKeyframe)}
              className="h-7 px-2 border border-[#363644] bg-[#1c1c24] hover:bg-white hover:text-[#121214] font-mono text-[10px] font-bold uppercase inline-flex items-center gap-1 cursor-pointer"
              title="Lấy đúng vùng đang zoom trên canvas làm khung hình này"
            >
              <Crosshair className="w-3 h-3" />
              <span>Lấy góc đang zoom</span>
            </button>

            {hasSelectedElement && (
              <button
                onClick={() => onFrameSelectedElement(activeKeyframe)}
                className="h-7 px-2 border border-sky-400/50 bg-sky-500/15 hover:bg-sky-400 hover:text-[#121214] text-sky-200 font-mono text-[10px] font-bold uppercase cursor-pointer"
                title="Đặt khung cận cảnh tập trung vào đối tượng đang chọn"
              >
                Cận cảnh vật chọn
              </button>
            )}
          </div>

          {/* Easing, Preview Scrub & Shot Transition */}
          <div className="lg:col-span-6 flex flex-wrap items-center gap-2 lg:justify-end">
            <select
              aria-label="Kiểu chuyển động Camera"
              value={motion.easing || 'ease-in-out'}
              onChange={(e) =>
                onChangeMotion(
                  {
                    ...motion,
                    easing: e.target.value as CameraEasing,
                  },
                  true
                )
              }
              className="h-7 px-2 font-mono text-[10px] bg-[#121214] border border-[#363644] text-white outline-none focus:border-white"
            >
              {CAMERA_EASING_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  Nhịp: {opt.label}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1.5">
              <span className="font-mono text-[10px] text-white/60 uppercase">Thử</span>
              <input
                type="range"
                min={0}
                max={100}
                value={previewRatio === null ? 0 : Math.round(previewRatio * 100)}
                onChange={(e) => onScrubPreview(Number(e.target.value) / 100)}
                aria-label="Kéo xem thử chuyển động camera"
                className="w-20 accent-emerald-400 cursor-pointer"
              />
              {previewRatio !== null && (
                <button
                  onClick={() => onScrubPreview(null)}
                  className="text-[10px] font-mono text-emerald-300 hover:text-white cursor-pointer"
                  title="Tắt khung xem thử"
                >
                  Ẩn
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 border-l border-[#363644] pl-2">
              <span className="font-mono text-[10px] text-white/60 uppercase">Chuyển cảnh:</span>
              <select
                aria-label="Hiệu ứng chuyển cảnh sau cảnh này"
                value={transition.type}
                onChange={(e) =>
                  onChangeTransition({
                    ...transition,
                    type: e.target.value as ShotTransitionType,
                  })
                }
                className="h-7 px-2 font-mono text-[10px] bg-[#121214] border border-[#363644] text-white outline-none focus:border-white"
              >
                {SHOT_TRANSITION_OPTIONS.map((tr) => (
                  <option key={tr.id} value={tr.id}>
                    {tr.label}
                  </option>
                ))}
              </select>
              {transition.type !== 'cut' && (
                <select
                  aria-label="Thời gian chuyển cảnh"
                  value={transition.durationSec}
                  onChange={(e) =>
                    onChangeTransition({
                      ...transition,
                      durationSec: Number(e.target.value) || 0.5,
                    })
                  }
                  className="h-7 px-1.5 font-mono text-[10px] bg-[#121214] border border-[#363644] text-white outline-none tabular-nums focus:border-white"
                >
                  <option value={0.3}>0.3s</option>
                  <option value={0.5}>0.5s</option>
                  <option value={0.8}>0.8s</option>
                  <option value={1.0}>1.0s</option>
                  <option value={1.5}>1.5s</option>
                </select>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
