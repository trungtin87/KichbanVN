import React, { useLayoutEffect, useRef, useState } from 'react';
import { Shot, StickMouthViseme } from '../../types/storyboard';
import { ElementVisual } from '../vector/ElementRenderer';
import { buildElementTransformCss } from '../../utils/perspective';

interface ShotArtboardPreviewProps {
  shot: Shot;
  canvasWidth: number;
  canvasHeight: number;
  strokeColor?: string;
  lipSyncVisemes?: Record<string, StickMouthViseme>;
  className?: string;
}

/**
 * Renders a Shot's exact full-resolution artboard and uniformly scales it with CSS transform
 * so text, speech bubbles, font sizes, wrapping, and vector strokes stay 100% faithful at any preview size.
 */
export const ShotArtboardPreview: React.FC<ShotArtboardPreviewProps> = ({
  shot,
  canvasWidth,
  canvasHeight,
  strokeColor,
  lipSyncVisemes,
  className = '',
}) => {
  const outerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState<number>(0);

  useLayoutEffect(() => {
    const el = outerRef.current;
    if (!el || canvasWidth <= 0) return;

    const update = () => {
      const w = el.getBoundingClientRect().width;
      if (w > 0) setScale(w / canvasWidth);
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [canvasWidth]);

  return (
    <div
      ref={outerRef}
      className={`relative w-full overflow-hidden select-none ${className}`}
      style={{
        aspectRatio: `${canvasWidth} / ${canvasHeight}`,
        backgroundColor: shot.background || '#FFFFFF',
      }}
    >
      <div
        className="absolute top-0 left-0 origin-top-left pointer-events-none"
        style={{
          width: `${canvasWidth}px`,
          height: `${canvasHeight}px`,
          transform: `scale(${scale || 0.25})`,
          opacity: scale > 0 ? 1 : 0,
        }}
      >
        {shot.elements
          .filter((el) => !el.hidden)
          .map((el) => {
            const isBg = el.type === 'template' || (el.type === 'image' && el.isBackground);
            const flip = `${el.flipX ? 'scaleX(-1)' : ''} ${el.flipY ? 'scaleY(-1)' : ''}`.trim();

            return (
              <div
                key={el.id}
                className="absolute origin-center"
                style={{
                  left: `${el.x}px`,
                  top: `${el.y}px`,
                  width: `${el.width}px`,
                  height: `${el.height}px`,
                  opacity: el.opacity ?? 1,
                  transform: buildElementTransformCss(el),
                  zIndex: isBg ? 1 : 10,
                }}
              >
                <div className="w-full h-full" style={{ transform: flip || undefined }}>
                  <ElementVisual
                    element={el}
                    strokeColor={strokeColor}
                    mouthViseme={el.type === 'character' ? lipSyncVisemes?.[el.id] : undefined}
                  />
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
};

