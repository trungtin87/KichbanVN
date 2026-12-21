import {
  CameraEasing,
  CameraKeyframeRect,
  CameraMotionPreset,
  Shot,
  ShotCameraMotion,
  ShotTransition,
  ShotTransitionType,
} from '../types/storyboard';

export interface CameraPresetMeta {
  id: CameraMotionPreset;
  label: string;
  shortLabel: string;
  movementLabel: string;
  description: string;
  start: CameraKeyframeRect;
  end: CameraKeyframeRect;
  easing: CameraEasing;
}

export const CAMERA_MOTION_PRESETS: CameraPresetMeta[] = [
  {
    id: 'still',
    label: 'Đứng yên (Still)',
    shortLabel: 'Still',
    movementLabel: 'Máy đứng yên',
    description: 'Giữ cố định toàn bộ khung hình',
    start: { x: 0.5, y: 0.5, zoom: 1 },
    end: { x: 0.5, y: 0.5, zoom: 1 },
    easing: 'ease-in-out',
  },
  {
    id: 'pan-right',
    label: 'Li máy phải (Pan Right)',
    shortLabel: 'Pan →',
    movementLabel: 'Quay ngang trái hoặc phải',
    description: 'Quét khung hình mượt từ trái sang phải',
    start: { x: 0.42, y: 0.5, zoom: 1.2 },
    end: { x: 0.58, y: 0.5, zoom: 1.2 },
    easing: 'ease-in-out',
  },
  {
    id: 'pan-left',
    label: 'Li máy trái (Pan Left)',
    shortLabel: 'Pan ←',
    movementLabel: 'Quay ngang trái hoặc phải',
    description: 'Quét khung hình mượt từ phải sang trái',
    start: { x: 0.58, y: 0.5, zoom: 1.2 },
    end: { x: 0.42, y: 0.5, zoom: 1.2 },
    easing: 'ease-in-out',
  },
  {
    id: 'tilt-up',
    label: 'Ngước máy lên (Tilt Up)',
    shortLabel: 'Tilt ↑',
    movementLabel: 'Quay dọc lên hoặc xuống',
    description: 'Kéo khung hình từ dưới lên trên',
    start: { x: 0.5, y: 0.58, zoom: 1.2 },
    end: { x: 0.5, y: 0.42, zoom: 1.2 },
    easing: 'ease-in-out',
  },
  {
    id: 'tilt-down',
    label: 'Cúi máy xuống (Tilt Down)',
    shortLabel: 'Tilt ↓',
    movementLabel: 'Quay dọc lên hoặc xuống',
    description: 'Kéo khung hình từ trên xuống dưới',
    start: { x: 0.5, y: 0.42, zoom: 1.2 },
    end: { x: 0.5, y: 0.58, zoom: 1.2 },
    easing: 'ease-in-out',
  },
  {
    id: 'zoom-in',
    label: 'Đẩy máy vào (Push-In / Zoom In)',
    shortLabel: 'Push-In',
    movementLabel: 'Đẩy máy tiến gần nhân vật',
    description: 'Tiến dần từ khung rộng vào cận cảnh',
    start: { x: 0.5, y: 0.5, zoom: 1 },
    end: { x: 0.5, y: 0.47, zoom: 1.42 },
    easing: 'ease-out',
  },
  {
    id: 'zoom-out',
    label: 'Lùi máy ra (Pull-Back / Zoom Out)',
    shortLabel: 'Pull-Out',
    movementLabel: 'Kéo máy lùi xa nhân vật',
    description: 'Mở dần từ cận cảnh ra toàn khung',
    start: { x: 0.5, y: 0.47, zoom: 1.42 },
    end: { x: 0.5, y: 0.5, zoom: 1 },
    easing: 'ease-out',
  },
  {
    id: 'custom',
    label: 'Tự chỉnh khung A → B',
    shortLabel: 'Tùy chỉnh',
    movementLabel: 'Di chuyển máy theo nhân vật',
    description: 'Kéo khung đầu (A) và khung cuối (B) trực tiếp trên canvas',
    start: { x: 0.5, y: 0.5, zoom: 1 },
    end: { x: 0.5, y: 0.5, zoom: 1.5 },
    easing: 'ease-in-out',
  },
];

export const CAMERA_EASING_OPTIONS: { id: CameraEasing; label: string }[] = [
  { id: 'ease-in-out', label: 'Mượt hai đầu' },
  { id: 'ease-out', label: 'Chậm dần cuối' },
  { id: 'ease-in', label: 'Nhanh dần' },
  { id: 'linear', label: 'Đều (Linear)' },
];

export interface ShotTransitionMeta {
  id: ShotTransitionType;
  label: string;
  shortLabel: string;
}

export const SHOT_TRANSITION_OPTIONS: ShotTransitionMeta[] = [
  { id: 'cut', label: 'Cắt thẳng (Cut)', shortLabel: 'Cut' },
  { id: 'dissolve', label: 'Hòa tan (Dissolve)', shortLabel: 'Dissolve' },
  { id: 'fade-black', label: 'Mờ đen (Fade Black)', shortLabel: 'Fade Đen' },
  { id: 'fade-white', label: 'Mờ trắng (Fade White)', shortLabel: 'Fade Trắng' },
  { id: 'slide-left', label: 'Trượt trái (Slide)', shortLabel: 'Slide ←' },
  { id: 'slide-right', label: 'Trượt phải (Slide)', shortLabel: 'Slide →' },
  { id: 'wipe-left', label: 'Quét màn (Wipe)', shortLabel: 'Wipe' },
];

export function clampCameraRect(rect: CameraKeyframeRect): CameraKeyframeRect {
  const zoom = Math.max(1, Math.min(4.5, Number.isFinite(rect.zoom) ? rect.zoom : 1));
  const halfSpan = 0.5 / zoom;
  const x = Math.max(halfSpan, Math.min(1 - halfSpan, Number.isFinite(rect.x) ? rect.x : 0.5));
  const y = Math.max(halfSpan, Math.min(1 - halfSpan, Number.isFinite(rect.y) ? rect.y : 0.5));
  return {
    x: Math.round(x * 1000) / 1000,
    y: Math.round(y * 1000) / 1000,
    zoom: Math.round(zoom * 100) / 100,
  };
}

export function buildCameraMotionFromPreset(preset: CameraMotionPreset): ShotCameraMotion {
  const meta = CAMERA_MOTION_PRESETS.find((p) => p.id === preset) || CAMERA_MOTION_PRESETS[0];
  return {
    preset: meta.id,
    start: { ...meta.start },
    end: { ...meta.end },
    easing: meta.easing,
  };
}

export function getMovementLabelForPreset(preset: CameraMotionPreset): string {
  const meta = CAMERA_MOTION_PRESETS.find((p) => p.id === preset);
  return meta?.movementLabel || 'Máy đứng yên';
}

export function resolveShotCameraMotion(shot: Shot): ShotCameraMotion {
  const cm = shot.properties?.cameraMotion;
  if (cm && cm.start && cm.end) {
    return {
      preset: cm.preset || 'custom',
      start: clampCameraRect(cm.start),
      end: clampCameraRect(cm.end),
      easing: cm.easing || 'ease-in-out',
    };
  }

  // Graceful mapping from descriptive legacy `movement` strings
  const mv = (shot.properties?.movement || '').toLowerCase();
  if (mv.includes('đẩy máy') || mv.includes('push')) {
    return buildCameraMotionFromPreset('zoom-in');
  }
  if (mv.includes('kéo máy') || mv.includes('lùi') || mv.includes('pull')) {
    return buildCameraMotionFromPreset('zoom-out');
  }
  if (mv.includes('ngang') || mv.includes('pan')) {
    return buildCameraMotionFromPreset('pan-right');
  }
  if (mv.includes('dọc') || mv.includes('tilt')) {
    return buildCameraMotionFromPreset('tilt-up');
  }

  return buildCameraMotionFromPreset('still');
}

export function resolveShotTransition(shot: Shot): ShotTransition {
  const tr = shot.properties?.transitionOut;
  if (!tr) {
    return { type: 'cut', durationSec: 0.5 };
  }
  const durationSec = Math.max(0.2, Math.min(2.5, Number(tr.durationSec) || 0.5));
  return {
    type: tr.type || 'cut',
    durationSec,
  };
}

export function applyCameraEasing(t: number, easing: CameraEasing = 'ease-in-out'): number {
  const c = Math.max(0, Math.min(1, t));
  if (easing === 'linear') return c;
  if (easing === 'ease-in') return c * c;
  if (easing === 'ease-out') return 1 - (1 - c) * (1 - c);
  // smooth cubic ease-in-out
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

export function evaluateCameraAtRatio(
  motion: ShotCameraMotion,
  rawRatio: number
): CameraKeyframeRect {
  const t = applyCameraEasing(rawRatio, motion.easing || 'ease-in-out');
  const start = clampCameraRect(motion.start);
  const end = clampCameraRect(motion.end);
  // Interpolate inverse zoom (1/zoom = frame size) so zoom speed feels optically linear!
  const startInvZ = 1 / start.zoom;
  const endInvZ = 1 / end.zoom;
  const invZ = startInvZ + (endInvZ - startInvZ) * t;
  const zoom = 1 / Math.max(0.2, invZ);
  return clampCameraRect({
    x: start.x + (end.x - start.x) * t,
    y: start.y + (end.y - start.y) * t,
    zoom,
  });
}

export function cameraRectToViewportBox(
  rect: CameraKeyframeRect,
  canvasWidth: number,
  canvasHeight: number
): { left: number; top: number; width: number; height: number } {
  const safe = clampCameraRect(rect);
  const width = canvasWidth / safe.zoom;
  const height = canvasHeight / safe.zoom;
  const left = safe.x * canvasWidth - width / 2;
  const top = safe.y * canvasHeight - height / 2;
  return { left, top, width, height };
}

export function viewportBoxToCameraRect(
  box: { left: number; top: number; width: number; height: number },
  canvasWidth: number,
  canvasHeight: number
): CameraKeyframeRect {
  const zoom = Math.max(1, Math.min(4.5, canvasWidth / Math.max(40, box.width)));
  const normW = 1 / zoom;
  const normH = 1 / zoom;
  const cx = (box.left + (normW * canvasWidth) / 2) / Math.max(1, canvasWidth);
  const cy = (box.top + (normH * canvasHeight) / 2) / Math.max(1, canvasHeight);
  return clampCameraRect({ x: cx, y: cy, zoom });
}

export function isCameraMotionAnimated(motion: ShotCameraMotion): boolean {
  return (
    Math.abs(motion.start.x - motion.end.x) > 0.002 ||
    Math.abs(motion.start.y - motion.end.y) > 0.002 ||
    Math.abs(motion.start.zoom - motion.end.zoom) > 0.005 ||
    motion.start.zoom > 1.005
  );
}
