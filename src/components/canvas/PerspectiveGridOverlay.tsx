import React from 'react';
import { PerspectivePlane, ShotPerspectiveGrid } from '../../types/storyboard';

interface PerspectiveGridOverlayProps {
  grid: ShotPerspectiveGrid;
  activePlane: PerspectivePlane;
  canvasWidth: number;
  canvasHeight: number;
  scale: number;
}

/**
 * Crisp Illustrator-style 1-point, 2-point, and 3-point Perspective Grid overlay.
 * Excluded from final PNG/SVG/Video exports via data-export-exclude="true".
 */
export const PerspectiveGridOverlay: React.FC<PerspectiveGridOverlayProps> = ({
  grid,
  activePlane,
  canvasWidth,
  canvasHeight,
  scale,
}) => {
  if (!grid.enabled) return null;

  const hy = grid.horizonY * canvasHeight;
  const vp1X = grid.vp1X * canvasWidth;
  const vp2X = (grid.mode === '1-point' ? grid.vp1X : grid.vp2X) * canvasWidth;
  const vp3X = grid.vp3X * canvasWidth;
  const vp3Y = grid.vp3Y * canvasHeight;

  const sw = Math.max(0.9, 1.35 / Math.max(0.15, scale));
  const boldSw = sw * 1.65;
  const count = Math.max(6, Math.min(24, grid.density || 14));
  const alpha = Math.max(0.18, Math.min(0.95, grid.opacity ?? 0.72));

  // Emphasize active plane lines (just like Illustrator's active plane focus)
  const leftAlpha = activePlane === 'left' ? alpha * 0.92 : alpha * 0.45;
  const rightAlpha = activePlane === 'right' ? alpha * 0.92 : alpha * 0.45;
  const floorAlpha = activePlane === 'floor' || activePlane === 'depth' ? alpha * 0.85 : alpha * 0.35;

  const leftRays: { x1: number; y1: number; x2: number; y2: number }[] = [];
  const rightRays: { x1: number; y1: number; x2: number; y2: number }[] = [];
  const floorLines: { x1: number; y1: number; x2: number; y2: number }[] = [];
  const verticalLines: { x1: number; y1: number; x2: number; y2: number }[] = [];

  // 1. Rays radiating from VP1 (Left plane & 1-point center rays)
  const reachX1 = vp1X < canvasWidth * 0.5 ? canvasWidth * 1.35 : -canvasWidth * 0.35;
  const maxSpanY = Math.max(hy + canvasHeight * 0.35, canvasHeight - hy + canvasHeight * 0.35);
  for (let i = -count; i <= count; i++) {
    if (i === 0) continue;
    const t = i / count;
    const targetY = hy + t * maxSpanY * 1.45;
    if (grid.mode === '1-point') {
      // Fan all around 360deg from single VP1
      const angle = (i / count) * Math.PI;
      const dist = Math.max(canvasWidth, canvasHeight) * 1.8;
      leftRays.push({
        x1: vp1X,
        y1: hy,
        x2: vp1X + Math.cos(angle) * dist,
        y2: hy + Math.sin(angle) * dist,
      });
      leftRays.push({
        x1: vp1X,
        y1: hy,
        x2: vp1X - Math.cos(angle) * dist,
        y2: hy - Math.sin(angle) * dist,
      });
    } else {
      leftRays.push({
        x1: vp1X,
        y1: hy,
        x2: reachX1,
        y2: targetY,
      });
    }
  }

  // 2. Rays radiating from VP2 (Right plane in 2-point & 3-point)
  if (grid.mode !== '1-point') {
    const reachX2 = vp2X > canvasWidth * 0.5 ? -canvasWidth * 0.35 : canvasWidth * 1.35;
    for (let i = -count; i <= count; i++) {
      if (i === 0) continue;
      const t = i / count;
      const targetY = hy + t * maxSpanY * 1.45;
      rightRays.push({
        x1: vp2X,
        y1: hy,
        x2: reachX2,
        y2: targetY,
      });
    }
  }

  // 3. Perspective floor horizontal depth lines (exponential foreshortening toward horizon)
  const floorSteps = 7;
  const bottomEdge = Math.max(canvasHeight, hy + 180);
  const topEdge = Math.min(0, hy - 180);
  for (let s = 1; s <= floorSteps; s++) {
    const k = Math.pow(s / floorSteps, 1.85);
    const fyDown = hy + (bottomEdge - hy) * k;
    floorLines.push({ x1: 0, y1: fyDown, x2: canvasWidth, y2: fyDown });
    if (hy > canvasHeight * 0.25) {
      const fyUp = hy - (hy - topEdge) * k;
      floorLines.push({ x1: 0, y1: fyUp, x2: canvasWidth, y2: fyUp });
    }
  }

  // 4. Vertical grid lines (straight vertical in 1pt/2pt; converging to VP3 in 3-point)
  const vCols = Math.max(6, Math.round(count * 0.75));
  for (let c = 0; c <= vCols; c++) {
    const vx = (c / vCols) * canvasWidth;
    if (grid.mode === '3-point') {
      // Extend line through (vx, hy) and (vp3X, vp3Y) across entire canvas
      const dirX = vx - vp3X;
      const dirY = hy - vp3Y;
      const len = Math.hypot(dirX, dirY) || 1;
      const ux = dirX / len;
      const uy = dirY / len;
      const span = Math.max(canvasWidth, canvasHeight) * 2.2;
      verticalLines.push({
        x1: vp3X - ux * span,
        y1: vp3Y - uy * span,
        x2: vp3X + ux * span,
        y2: vp3Y + uy * span,
      });
    } else {
      verticalLines.push({
        x1: vx,
        y1: 0,
        x2: vx,
        y2: canvasHeight,
      });
    }
  }

  return (
    <svg
      data-export-exclude="true"
      viewBox={`0 0 ${canvasWidth} ${canvasHeight}`}
      className="absolute inset-0 w-full h-full pointer-events-none z-20"
    >
      {/* Floor horizontal depth rungs */}
      <g stroke={`rgba(5, 150, 105, ${floorAlpha.toFixed(2)})`} strokeWidth={sw} fill="none">
        {floorLines.map((ln, idx) => (
          <line key={`fl_${idx}`} x1={ln.x1} y1={ln.y1} x2={ln.x2} y2={ln.y2} />
        ))}
      </g>

      {/* Verticals (or 3-point VP3 converging rays) */}
      <g
        stroke={
          grid.mode === '3-point'
            ? `rgba(124, 58, 237, ${(alpha * 0.52).toFixed(2)})`
            : `rgba(71, 85, 105, ${(alpha * 0.25).toFixed(2)})`
        }
        strokeWidth={sw}
        fill="none"
      >
        {verticalLines.map((ln, idx) => (
          <line key={`vl_${idx}`} x1={ln.x1} y1={ln.y1} x2={ln.x2} y2={ln.y2} />
        ))}
      </g>

      {/* Left Plane (VP1) rays */}
      <g stroke={`rgba(2, 132, 199, ${leftAlpha.toFixed(2)})`} strokeWidth={sw} fill="none">
        {leftRays.map((ln, idx) => (
          <line key={`lr_${idx}`} x1={ln.x1} y1={ln.y1} x2={ln.x2} y2={ln.y2} />
        ))}
      </g>

      {/* Right Plane (VP2) rays */}
      {rightRays.length > 0 && (
        <g stroke={`rgba(234, 88, 12, ${rightAlpha.toFixed(2)})`} strokeWidth={sw} fill="none">
          {rightRays.map((ln, idx) => (
            <line key={`rr_${idx}`} x1={ln.x1} y1={ln.y1} x2={ln.x2} y2={ln.y2} />
          ))}
        </g>
      )}

      {/* Horizon Line (Đường chân trời) */}
      <line
        x1={0}
        y1={hy}
        x2={canvasWidth}
        y2={hy}
        stroke="rgba(255,255,255,0.75)"
        strokeWidth={boldSw * 1.5}
      />
      <line
        x1={0}
        y1={hy}
        x2={canvasWidth}
        y2={hy}
        stroke={`rgba(14, 165, 233, ${Math.min(0.98, alpha + 0.2).toFixed(2)})`}
        strokeWidth={boldSw}
        strokeDasharray={`${10 / Math.max(0.2, scale)} ${6 / Math.max(0.2, scale)}`}
      />
    </svg>
  );
};
