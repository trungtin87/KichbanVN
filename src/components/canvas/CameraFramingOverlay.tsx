import React, { useEffect, useState } from 'react';
import { CameraKeyframeRect, ShotCameraMotion } from '../../types/storyboard';
import {
  cameraRectToViewportBox,
  clampCameraRect,
  evaluateCameraAtRatio,
  viewportBoxToCameraRect,
} from '../../utils/cameraMotion';

interface CameraFramingOverlayProps {
  canvasWidth: number;
  canvasHeight: number;
  scale: number;
  motion: ShotCameraMotion;
  activeKeyframe: 'start' | 'end';
  previewRatio: number | null;
  onSelectKeyframe: (kf: 'start' | 'end') => void;
  onChangeMotion: (next: ShotCameraMotion, recordHistory?: boolean) => void;
}

type CamDragState =
  | {
      type: 'move';
      kf: 'start' | 'end';
      pointerId: number;
      startClientX: number;
      startClientY: number;
      origBox: { left: number; top: number; width: number; height: number };
    }
  | {
      type: 'resize';
      kf: 'start' | 'end';
      corner: 'nw' | 'ne' | 'sw' | 'se';
      pointerId: number;
      startClientX: number;
      startClientY: number;
      origBox: { left: number; top: number; width: number; height: number };
    };

export const CameraFramingOverlay: React.FC<CameraFramingOverlayProps> = ({
  canvasWidth,
  canvasHeight,
  scale,
  motion,
  activeKeyframe,
  previewRatio,
  onSelectKeyframe,
  onChangeMotion,
}) => {
  const [drag, setDrag] = useState<CamDragState | null>(null);

  useEffect(() => {
    if (!drag) return;

    const handleMove = (e: PointerEvent) => {
      if (e.pointerId !== drag.pointerId) return;
      const dx = (e.clientX - drag.startClientX) / scale;
      const dy = (e.clientY - drag.startClientY) / scale;
      const ob = drag.origBox;

      let nextBox = { ...ob };
      if (drag.type === 'move') {
        const maxLeft = Math.max(0, canvasWidth - ob.width);
        const maxTop = Math.max(0, canvasHeight - ob.height);
        nextBox.left = Math.max(0, Math.min(maxLeft, ob.left + dx));
        nextBox.top = Math.max(0, Math.min(maxTop, ob.top + dy));
      } else {
        const minW = canvasWidth / 4.5;
        const maxW = canvasWidth;
        let targetW = ob.width;
        if (drag.corner === 'se' || drag.corner === 'ne') {
          targetW = ob.width + dx;
        } else {
          targetW = ob.width - dx;
        }
        targetW = Math.max(minW, Math.min(maxW, targetW));
        const targetH = targetW * (canvasHeight / Math.max(1, canvasWidth));

        let nextLeft = ob.left;
        let nextTop = ob.top;
        if (drag.corner === 'nw' || drag.corner === 'sw') {
          nextLeft = ob.left + (ob.width - targetW);
        }
        if (drag.corner === 'nw' || drag.corner === 'ne') {
          nextTop = ob.top + (ob.height - targetH);
        }
        nextLeft = Math.max(0, Math.min(canvasWidth - targetW, nextLeft));
        nextTop = Math.max(0, Math.min(canvasHeight - targetH, nextTop));
        nextBox = { left: nextLeft, top: nextTop, width: targetW, height: targetH };
      }

      const nextRect: CameraKeyframeRect = viewportBoxToCameraRect(nextBox, canvasWidth, canvasHeight);
      onChangeMotion(
        {
          ...motion,
          preset: 'custom',
          [drag.kf]: clampCameraRect(nextRect),
        },
        false
      );
    };

    const handleUp = (e: PointerEvent) => {
      if (e.pointerId !== drag.pointerId) return;
      setDrag(null);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [drag, scale, canvasWidth, canvasHeight, motion, onChangeMotion]);

  const startBox = cameraRectToViewportBox(motion.start, canvasWidth, canvasHeight);
  const endBox = cameraRectToViewportBox(motion.end, canvasWidth, canvasHeight);
  const previewBox =
    previewRatio !== null
      ? cameraRectToViewportBox(evaluateCameraAtRatio(motion, previewRatio), canvasWidth, canvasHeight)
      : null;

  const invScale = 1 / Math.max(0.15, scale);
  const sw = Math.max(1.5, 2.2 / scale);

  const aCenterX = startBox.left + startBox.width / 2;
  const aCenterY = startBox.top + startBox.height / 2;
  const bCenterX = endBox.left + endBox.width / 2;
  const bCenterY = endBox.top + endBox.height / 2;
  const distAB = Math.hypot(bCenterX - aCenterX, bCenterY - aCenterY);

  const renderBox = (
    kf: 'start' | 'end',
    box: { left: number; top: number; width: number; height: number },
    zoom: number
  ) => {
    const isStart = kf === 'start';
    const isActive = activeKeyframe === kf;
    const strokeHex = isStart ? '#38bdf8' : '#fbbf24';
    const badgeBg = isStart ? 'bg-sky-400 text-[#121214]' : 'bg-amber-400 text-[#121214]';
    const label = isStart ? `A · Bắt đầu · ${zoom.toFixed(2)}×` : `B · Kết thúc · ${zoom.toFixed(2)}×`;
    const handleSize = 13 / scale;

    return (
      <div
        key={kf}
        onPointerDown={(e) => {
          e.stopPropagation();
          onSelectKeyframe(kf);
          setDrag({
            type: 'move',
            kf,
            pointerId: e.pointerId,
            startClientX: e.clientX,
            startClientY: e.clientY,
            origBox: box,
          });
        }}
        className="absolute cursor-move touch-none pointer-events-auto"
        style={{
          left: `${box.left}px`,
          top: `${box.top}px`,
          width: `${box.width}px`,
          height: `${box.height}px`,
          border: `${sw}px ${isActive ? 'solid' : 'dashed'} ${strokeHex}`,
          backgroundColor: isActive
            ? isStart
              ? 'rgba(56, 189, 248, 0.05)'
              : 'rgba(251, 191, 36, 0.05)'
            : 'transparent',
          zIndex: isActive ? 45 : 43,
        }}
      >
        <div
          className={`absolute left-0 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase whitespace-nowrap shadow-[2px_2px_0_#000] pointer-events-none ${badgeBg}`}
          style={{
            top: isStart ? `${4 / scale}px` : undefined,
            bottom: isStart ? undefined : `${4 / scale}px`,
            left: `${4 / scale}px`,
            transform: `scale(${invScale})`,
            transformOrigin: isStart ? 'top left' : 'bottom left',
          }}
        >
          {label}
        </div>

        {/* Center reticle */}
        <div
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
          style={{
            width: `${14 / scale}px`,
            height: `${14 / scale}px`,
            border: `${Math.max(1, 1.5 / scale)}px solid ${strokeHex}`,
            borderRadius: '9999px',
          }}
        />

        {/* Corner resize handles */}
        {(['nw', 'ne', 'sw', 'se'] as const).map((corner) => (
          <div
            key={corner}
            onPointerDown={(e) => {
              e.stopPropagation();
              onSelectKeyframe(kf);
              setDrag({
                type: 'resize',
                kf,
                corner,
                pointerId: e.pointerId,
                startClientX: e.clientX,
                startClientY: e.clientY,
                origBox: box,
              });
            }}
            className="absolute bg-[#121214] cursor-nwse-resize"
            style={{
              width: `${handleSize}px`,
              height: `${handleSize}px`,
              border: `${Math.max(1.5, 2 / scale)}px solid ${strokeHex}`,
              left: corner.includes('w') ? `${-handleSize / 2}px` : undefined,
              right: corner.includes('e') ? `${-handleSize / 2}px` : undefined,
              top: corner.includes('n') ? `${-handleSize / 2}px` : undefined,
              bottom: corner.includes('s') ? `${-handleSize / 2}px` : undefined,
            }}
            title="Kéo để thu/phóng khung camera"
          />
        ))}
      </div>
    );
  };

  return (
    <div
      data-export-exclude="true"
      className="absolute inset-0 pointer-events-none z-40"
      style={{
        width: `${canvasWidth}px`,
        height: `${canvasHeight}px`,
        transformOrigin: 'top left',
        transform: `scale(${scale})`,
      }}
    >
      {/* Motion vector line A -> B */}
      {distAB > 8 && (
        <svg
          viewBox={`0 0 ${canvasWidth} ${canvasHeight}`}
          className="absolute inset-0 w-full h-full pointer-events-none z-42"
        >
          <defs>
            <marker
              id="cam-arrow-head"
              markerWidth="10"
              markerHeight="8"
              refX="8"
              refY="4"
              orient="auto"
            >
              <polygon points="0 0, 10 4, 0 8" fill="#fbbf24" />
            </marker>
          </defs>
          <line
            x1={aCenterX}
            y1={aCenterY}
            x2={bCenterX}
            y2={bCenterY}
            stroke="#fbbf24"
            strokeWidth={Math.max(1.5, 2.5 / scale)}
            strokeDasharray={`${8 / scale} ${5 / scale}`}
            markerEnd="url(#cam-arrow-head)"
          />
        </svg>
      )}

      {renderBox('start', startBox, motion.start.zoom)}
      {renderBox('end', endBox, motion.end.zoom)}

      {/* Live interpolated camera preview frame when scrubbing */}
      {previewBox && (
        <div
          className="absolute pointer-events-none z-50"
          style={{
            left: `${previewBox.left}px`,
            top: `${previewBox.top}px`,
            width: `${previewBox.width}px`,
            height: `${previewBox.height}px`,
            border: `${Math.max(2, 3 / scale)}px solid #10b981`,
            boxShadow: `0 0 0 9999px rgba(0, 0, 0, 0.35)`,
          }}
        >
          <div
            className="absolute right-1 top-1 px-1.5 py-0.5 bg-emerald-400 text-[#121214] font-mono text-[10px] font-bold uppercase"
            style={{
              transform: `scale(${invScale})`,
              transformOrigin: 'top right',
            }}
          >
            Xem trước Camera
          </div>
        </div>
      )}
    </div>
  );
};
