import {
  BaseCanvasElement,
  ElementPerspective,
  PerspectiveGridMode,
  PerspectivePlane,
  ShotPerspectiveGrid,
} from '../types/storyboard';

export const DEFAULT_PERSPECTIVE_GRID: ShotPerspectiveGrid = {
  enabled: false,
  locked: false,
  mode: '2-point',
  horizonY: 0.44,
  vp1X: 0.08,
  vp2X: 0.92,
  vp3X: 0.5,
  vp3Y: -0.45,
  groundY: 0.88,
  density: 14,
  opacity: 0.72,
  snapToGrid: true,
};

export interface PerspectivePresetMeta {
  id: string;
  label: string;
  mode: PerspectiveGridMode;
  patch: Partial<ShotPerspectiveGrid>;
}

export const PERSPECTIVE_PRESETS: PerspectivePresetMeta[] = [
  {
    id: '2pt-eye',
    label: '2 điểm · Ngang mắt',
    mode: '2-point',
    patch: { mode: '2-point', horizonY: 0.45, vp1X: 0.06, vp2X: 0.94, vp3X: 0.5, vp3Y: -0.45 },
  },
  {
    id: '1pt-hall',
    label: '1 điểm · Hành lang',
    mode: '1-point',
    patch: { mode: '1-point', horizonY: 0.46, vp1X: 0.5, vp2X: 0.5, vp3X: 0.5, vp3Y: -0.45 },
  },
  {
    id: '1pt-low',
    label: '1 điểm · Góc thấp',
    mode: '1-point',
    patch: { mode: '1-point', horizonY: 0.72, vp1X: 0.5, vp2X: 0.5, vp3X: 0.5, vp3Y: -0.45 },
  },
  {
    id: '2pt-high',
    label: '2 điểm · Góc cao',
    mode: '2-point',
    patch: { mode: '2-point', horizonY: 0.24, vp1X: -0.06, vp2X: 1.06, vp3X: 0.5, vp3Y: 1.55 },
  },
  {
    id: '3pt-bird',
    label: '3 điểm · Mắt chim',
    mode: '3-point',
    patch: { mode: '3-point', horizonY: 0.22, vp1X: 0.02, vp2X: 0.98, vp3X: 0.5, vp3Y: 1.48 },
  },
  {
    id: '3pt-worm',
    label: '3 điểm · Mắt kiến',
    mode: '3-point',
    patch: { mode: '3-point', horizonY: 0.76, vp1X: 0.02, vp2X: 0.98, vp3X: 0.5, vp3Y: -0.42 },
  },
];

export function resolvePerspectiveGrid(grid?: ShotPerspectiveGrid): ShotPerspectiveGrid {
  if (!grid) return { ...DEFAULT_PERSPECTIVE_GRID };
  return {
    ...DEFAULT_PERSPECTIVE_GRID,
    ...grid,
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function getPerspectivePlaneLabel(plane: PerspectivePlane): string {
  switch (plane) {
    case 'depth':
      return 'Xa–Gần';
    case 'left':
      return 'Mặt trái';
    case 'right':
      return 'Mặt phải';
    case 'floor':
      return 'Mặt sàn';
    default:
      return 'Phẳng';
  }
}

/**
 * Computes Illustrator-style perspective angles (rotateX, rotateY, skewX, skewY)
 * for an element at canvas coordinates (cx, cy) snapped onto a given grid plane.
 */
export function computeElementPerspectiveForPlane(
  plane: PerspectivePlane,
  cx: number,
  cy: number,
  grid: ShotPerspectiveGrid,
  canvasWidth: number,
  canvasHeight: number
): ElementPerspective | undefined {
  if (plane === 'none' || plane === 'depth') {
    return plane === 'depth'
      ? { plane: 'depth', rotateX: 0, rotateY: 0, skewX: 0, skewY: 0, focalLength: 720 }
      : undefined;
  }

  const hy = grid.horizonY * canvasHeight;
  const vp1X = grid.vp1X * canvasWidth;
  const vp2X = (grid.mode === '1-point' ? grid.vp1X : grid.vp2X) * canvasWidth;
  const vp3X = grid.vp3X * canvasWidth;
  const vp3Y = grid.vp3Y * canvasHeight;

  // Optional subtle 3rd-point vertical convergence lean
  let thirdPointSkewX = 0;
  if (grid.mode === '3-point') {
    const dy3 = vp3Y - cy;
    if (Math.abs(dy3) > 40) {
      const leanDeg = (Math.atan2(vp3X - cx, Math.abs(dy3)) * 180) / Math.PI;
      thirdPointSkewX = clamp(dy3 < 0 ? -leanDeg * 0.42 : leanDeg * 0.42, -26, 26);
    }
  }

  if (plane === 'left') {
    const dx = Math.max(40, Math.abs(cx - vp1X));
    const slopeRad = Math.atan2(cy - hy, cx - vp1X);
    const slopeDeg = clamp((slopeRad * 180) / Math.PI, -34, 34);
    const foreshorten = clamp(24 + (1 - Math.min(1, dx / (canvasWidth * 0.95))) * 32, 18, 56);
    return {
      plane: 'left',
      rotateX: 0,
      rotateY: Math.round(foreshorten * 10) / 10,
      skewX: Math.round(thirdPointSkewX * 10) / 10,
      skewY: Math.round((-slopeDeg * 0.48) * 10) / 10,
      focalLength: 760,
    };
  }

  if (plane === 'right') {
    const dx = Math.max(40, Math.abs(vp2X - cx));
    const slopeRad = Math.atan2(cy - hy, vp2X - cx);
    const slopeDeg = clamp((slopeRad * 180) / Math.PI, -34, 34);
    const foreshorten = clamp(24 + (1 - Math.min(1, dx / (canvasWidth * 0.95))) * 32, 18, 56);
    return {
      plane: 'right',
      rotateX: 0,
      rotateY: Math.round(-foreshorten * 10) / 10,
      skewX: Math.round(thirdPointSkewX * 10) / 10,
      skewY: Math.round((slopeDeg * 0.48) * 10) / 10,
      focalLength: 760,
    };
  }

  // Floor / ground horizontal plane
  const focalVpX =
    grid.mode === '1-point' ? vp1X : (vp1X + vp2X) * 0.5;
  const dy = cy - hy;
  const distNorm = clamp(Math.abs(dy) / Math.max(120, canvasHeight * 0.55), 0.12, 1);
  const tiltX = dy >= 0 ? clamp(66 - distNorm * 24, 36, 68) : -clamp(66 - distNorm * 24, 36, 68);
  const shearRad = Math.atan2(focalVpX - cx, Math.max(90, Math.abs(dy)));
  const shearDeg = clamp(((shearRad * 180) / Math.PI) * 0.55, -36, 36);

  return {
    plane: 'floor',
    rotateX: Math.round(tiltX * 10) / 10,
    rotateY: 0,
    skewX: Math.round((dy >= 0 ? shearDeg : -shearDeg) * 10) / 10,
    skewY: 0,
    focalLength: 640,
  };
}

/**
 * Computes smooth, reversible perspective depth scale relative to drag origin
 * so objects dragged closer to the horizon / vanishing point shrink naturally.
 */
export function computePerspectiveDepthScale(
  origAnchorX: number,
  origAnchorY: number,
  nextAnchorX: number,
  nextAnchorY: number,
  grid: ShotPerspectiveGrid,
  canvasWidth: number,
  canvasHeight: number,
  plane: PerspectivePlane
): number {
  const hy = grid.horizonY * canvasHeight;
  const minDepth = Math.max(60, canvasHeight * 0.085);

  const measureDepth = (ax: number, ay: number): number => {
    if (plane === 'left') {
      const vp1X = grid.vp1X * canvasWidth;
      const distX = Math.max(minDepth, Math.abs(ax - vp1X));
      const distY = Math.abs(ay - hy) * 0.45;
      return Math.max(minDepth, Math.hypot(distX, distY));
    }
    if (plane === 'right') {
      const vp2X = (grid.mode === '1-point' ? grid.vp1X : grid.vp2X) * canvasWidth;
      const distX = Math.max(minDepth, Math.abs(vp2X - ax));
      const distY = Math.abs(ay - hy) * 0.45;
      return Math.max(minDepth, Math.hypot(distX, distY));
    }
    // 'depth', 'floor', or 'none' -> vertical distance from horizon line
    return Math.max(minDepth, Math.abs(ay - hy));
  };

  const dOrig = measureDepth(origAnchorX, origAnchorY);
  const dNext = measureDepth(nextAnchorX, nextAnchorY);
  return clamp(dNext / dOrig, 0.22, 3.2);
}

/**
 * Builds combined CSS transform string for an element (rotation + 3D/2D perspective).
 */
export function buildElementTransformCss(el: Pick<BaseCanvasElement, 'rotation' | 'perspective'>): string {
  const parts: string[] = [];
  const p = el.perspective;
  if (p && p.plane !== 'none') {
    const has3d = Math.abs(p.rotateX || 0) > 0.1 || Math.abs(p.rotateY || 0) > 0.1;
    if (has3d) {
      parts.push(`perspective(${Math.round(p.focalLength || 720)}px)`);
    }
  }
  if (el.rotation) {
    parts.push(`rotate(${el.rotation}deg)`);
  }
  if (p && p.plane !== 'none') {
    if (Math.abs(p.rotateY || 0) > 0.1) parts.push(`rotateY(${p.rotateY}deg)`);
    if (Math.abs(p.rotateX || 0) > 0.1) parts.push(`rotateX(${p.rotateX}deg)`);
    if (Math.abs(p.skewX || 0) > 0.1 || Math.abs(p.skewY || 0) > 0.1) {
      parts.push(`skew(${p.skewX || 0}deg, ${p.skewY || 0}deg)`);
    }
  }
  return parts.join(' ') || 'none';
}

/**
 * Builds SVG 1.1 affine transform operations around element center so layered SVG exports
 * and Video exports mirror perspective slant and foreshortening reliably.
 */
export function buildElementSvgPerspectiveTransforms(
  el: Pick<BaseCanvasElement, 'width' | 'height' | 'perspective'>
): string[] {
  const p = el.perspective;
  if (!p || p.plane === 'none') return [];

  const rxRad = ((p.rotateX || 0) * Math.PI) / 180;
  const ryRad = ((p.rotateY || 0) * Math.PI) / 180;
  const sxScale = clamp(Math.cos(ryRad), 0.25, 1);
  const syScale = clamp(Math.cos(rxRad), 0.25, 1);
  const effSkewX = clamp((p.skewX || 0) - (p.rotateX || 0) * 0.25, -48, 48);
  const effSkewY = clamp((p.skewY || 0) + (p.rotateY || 0) * 0.22, -48, 48);

  if (
    Math.abs(sxScale - 1) < 0.01 &&
    Math.abs(syScale - 1) < 0.01 &&
    Math.abs(effSkewX) < 0.1 &&
    Math.abs(effSkewY) < 0.1
  ) {
    return [];
  }

  const cx = el.width / 2;
  const cy = el.height / 2;
  const ops: string[] = [`translate(${cx.toFixed(1)} ${cy.toFixed(1)})`];
  if (Math.abs(effSkewX) >= 0.1) ops.push(`skewX(${effSkewX.toFixed(2)})`);
  if (Math.abs(effSkewY) >= 0.1) ops.push(`skewY(${effSkewY.toFixed(2)})`);
  if (Math.abs(sxScale - 1) >= 0.01 || Math.abs(syScale - 1) >= 0.01) {
    ops.push(`scale(${sxScale.toFixed(3)} ${syScale.toFixed(3)})`);
  }
  ops.push(`translate(${(-cx).toFixed(1)} ${(-cy).toFixed(1)})`);
  return ops;
}
