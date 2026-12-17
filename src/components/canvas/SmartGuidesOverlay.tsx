import React from 'react';
import { ShotGuides } from '../../types/storyboard';
import { SmartSnapLine } from '../../utils/canvasTools';

interface SmartGuidesOverlayProps {
  canvasWidth: number;
  canvasHeight: number;
  scale: number;
  snapLines: SmartSnapLine[];
  showRulers: boolean;
  guides?: ShotGuides;
  marqueeRect?: { x: number; y: number; width: number; height: number } | null;
  onAddGuide?: (axis: 'x' | 'y', pos: number) => void;
  onRemoveGuide?: (axis: 'x' | 'y', index: number) => void;
}

export const SmartGuidesOverlay: React.FC<SmartGuidesOverlayProps> = ({
  canvasWidth,
  canvasHeight,
  scale,
  snapLines,
  showRulers,
  guides,
  marqueeRect,
  onAddGuide,
  onRemoveGuide,
}) => {
  const sw = Math.max(1.2, 1.5 / scale);
  const invScale = 1 / scale;

  const handleHorizontalRulerClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!onAddGuide) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPos = Math.round(((e.clientX - rect.left) / rect.width) * canvasWidth);
    if (xPos > 8 && xPos < canvasWidth - 8) {
      onAddGuide('x', xPos);
    }
  };

  const handleVerticalRulerClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!onAddGuide) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const yPos = Math.round(((e.clientY - rect.top) / rect.height) * canvasHeight);
    if (yPos > 8 && yPos < canvasHeight - 8) {
      onAddGuide('y', yPos);
    }
  };

  return (
    <>
      {/* Inside-Artboard Smart Snap Lines, User Guides & Marquee */}
      <svg
        data-export-exclude="true"
        viewBox={`0 0 ${canvasWidth} ${canvasHeight}`}
        className="absolute inset-0 w-full h-full pointer-events-none z-40"
      >
        {/* User Ruler Guides */}
        {showRulers &&
          guides?.x.map((gx, i) => (
            <line
              key={`gx-${i}`}
              x1={gx}
              y1={0}
              x2={gx}
              y2={canvasHeight}
              stroke="#06B6D4"
              strokeWidth={sw}
              strokeDasharray={`${8 / scale} ${4 / scale}`}
            />
          ))}
        {showRulers &&
          guides?.y.map((gy, i) => (
            <line
              key={`gy-${i}`}
              x1={0}
              y1={gy}
              x2={canvasWidth}
              y2={gy}
              stroke="#06B6D4"
              strokeWidth={sw}
              strokeDasharray={`${8 / scale} ${4 / scale}`}
            />
          ))}

        {/* Active Smart Snap Lines */}
        {snapLines.map((line, idx) => {
          const stroke =
            line.source === 'guide'
              ? '#06B6D4'
              : line.source === 'thirds'
                ? '#F59E0B'
                : '#EC4899';
          return line.orientation === 'x' ? (
            <line
              key={`snap-${idx}`}
              x1={line.pos}
              y1={0}
              x2={line.pos}
              y2={canvasHeight}
              stroke={stroke}
              strokeWidth={sw * 1.2}
            />
          ) : (
            <line
              key={`snap-${idx}`}
              x1={0}
              y1={line.pos}
              x2={canvasWidth}
              y2={line.pos}
              stroke={stroke}
              strokeWidth={sw * 1.2}
            />
          );
        })}

        {/* Marquee Multi-Select Box */}
        {marqueeRect && (
          <rect
            x={marqueeRect.x}
            y={marqueeRect.y}
            width={marqueeRect.width}
            height={marqueeRect.height}
            fill="rgba(56, 189, 248, 0.14)"
            stroke="#38BDF8"
            strokeWidth={sw * 1.2}
            strokeDasharray={`${6 / scale} ${4 / scale}`}
          />
        )}
      </svg>

      {/* Interactive Top & Left Rulers (outside clip border when Rulers are ON) */}
      {showRulers && (
        <div
          data-export-exclude="true"
          className="pointer-events-none absolute top-0 left-0 origin-top-left z-30"
          style={{
            width: `${canvasWidth}px`,
            height: `${canvasHeight}px`,
            transform: `scale(${scale})`,
          }}
        >
          {/* Top Horizontal Ruler (click to place vertical guide) */}
          <div
            onClick={handleHorizontalRulerClick}
            onPointerDown={(e) => e.stopPropagation()}
            title="Nhấn lên thước ngang để đặt đường gióng dọc (nhấn nhãn trên thước để xóa)"
            className="pointer-events-auto absolute left-0 right-0 bg-[#141418]/95 border-b border-[#363644] cursor-crosshair flex items-end"
            style={{
              top: `${-22 * invScale}px`,
              height: `${22 * invScale}px`,
            }}
          >
            {[0, 0.25, 0.5, 0.75, 1].map((t) => (
              <span
                key={t}
                className="absolute font-mono text-white/55 leading-none pointer-events-none"
                style={{
                  left: `${t * 100}%`,
                  bottom: `${3 * invScale}px`,
                  fontSize: `${9 * invScale}px`,
                  transform:
                    t === 0
                      ? 'translateX(2px)'
                      : t === 1
                        ? 'translateX(-100%)'
                        : 'translateX(-50%)',
                }}
              >
                {Math.round(t * canvasWidth)}
              </span>
            ))}

            {guides?.x.map((gx, i) => (
              <button
                key={`gx-pin-${i}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onRemoveGuide?.('x', i);
                }}
                title={`Xóa đường gióng X=${gx}px`}
                className="absolute bottom-0 bg-cyan-400 text-[#0c0c0e] font-mono font-bold px-1 hover:bg-red-400 cursor-pointer"
                style={{
                  left: `${gx}px`,
                  transform: `translateX(-50%) scale(${invScale})`,
                  transformOrigin: 'center bottom',
                  fontSize: '9px',
                }}
              >
                {gx} ×
              </button>
            ))}
          </div>

          {/* Left Vertical Ruler (click to place horizontal guide) */}
          <div
            onClick={handleVerticalRulerClick}
            onPointerDown={(e) => e.stopPropagation()}
            title="Nhấn lên thước dọc để đặt đường gióng ngang (nhấn nhãn trên thước để xóa)"
            className="pointer-events-auto absolute top-0 bottom-0 bg-[#141418]/95 border-r border-[#363644] cursor-crosshair"
            style={{
              left: `${-22 * invScale}px`,
              width: `${22 * invScale}px`,
            }}
          >
            {guides?.y.map((gy, i) => (
              <button
                key={`gy-pin-${i}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onRemoveGuide?.('y', i);
                }}
                title={`Xóa đường gióng Y=${gy}px`}
                className="absolute right-0 bg-cyan-400 text-[#0c0c0e] font-mono font-bold px-1 hover:bg-red-400 cursor-pointer whitespace-nowrap"
                style={{
                  top: `${gy}px`,
                  transform: `translateY(-50%) scale(${invScale})`,
                  transformOrigin: 'right center',
                  fontSize: '9px',
                }}
              >
                {gy}×
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
};
