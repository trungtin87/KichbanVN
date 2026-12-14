import React from 'react';
import {
  BubbleElement,
  CanvasElement,
  PathElement,
  ShapeElement,
} from '../../types/storyboard';
import { VectorCharacter } from './VectorCharacter';
import { VectorPropSvg, VectorTemplateSvg } from './VectorAssets';

export const renderBubbleSvg = (el: BubbleElement) => {
  const s = el.strokeColor || '#14171A';
  const f = el.fillColor || '#FFFFFF';
  const tailX = el.tailSide === 'left' ? 52 : el.tailSide === 'right' ? 148 : 100;

  switch (el.bubble) {
    case 'speech-rect':
      return (
        <svg viewBox="0 0 200 120" className="w-full h-full" preserveAspectRatio="none">
          <path
            d={`M16 12 H184 A10 10 0 0 1 194 22 V80 A10 10 0 0 1 184 90 H${tailX + 12} L${tailX - 6} 112 L${tailX - 10} 90 H16 A10 10 0 0 1 6 80 V22 A10 10 0 0 1 16 12 Z`}
            fill={f}
            stroke={s}
            strokeWidth="3.2"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      );
    case 'speech-oval':
      return (
        <svg viewBox="0 0 200 120" className="w-full h-full" preserveAspectRatio="none">
          <path
            d={`M100 10 C154 10 192 29 192 53 C192 75 160 92 118 95 L${tailX - 6} 113 L${tailX - 12} 95 C44 93 8 76 8 53 C8 29 46 10 100 10 Z`}
            fill={f}
            stroke={s}
            strokeWidth="3.2"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      );
    case 'thought':
      return (
        <svg viewBox="0 0 200 126" className="w-full h-full" preserveAspectRatio="none">
          <path
            d="M36 42 C18 40 16 16 40 16 C48 4 82 2 94 14 C112 2 146 6 150 22 C176 20 186 44 170 58 C184 74 168 96 142 92 C130 104 94 106 82 94 C54 104 24 92 26 72 C10 66 12 46 36 42 Z"
            fill={f}
            stroke={s}
            strokeWidth="3"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
          <circle cx={tailX} cy="106" r="7" fill={f} stroke={s} strokeWidth="2.8" vectorEffect="non-scaling-stroke" />
          <circle cx={tailX - 10} cy="118" r="4" fill={f} stroke={s} strokeWidth="2.4" vectorEffect="non-scaling-stroke" />
        </svg>
      );
    case 'shout':
    default:
      return (
        <svg viewBox="0 0 200 120" className="w-full h-full" preserveAspectRatio="none">
          <polygon
            points="100,4 118,22 148,10 152,32 188,26 174,50 196,66 170,76 184,102 148,94 134,114 106,96 76,114 66,92 26,102 38,76 8,66 32,48 16,24 54,32 64,8 88,22"
            fill={f}
            stroke={s}
            strokeWidth="3"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      );
  }
};

export const renderShapeSvg = (el: ShapeElement) => {
  const s = el.strokeColor || '#14171A';
  const f = el.fillColor || 'transparent';
  const sw = el.strokeWidth || 3;

  switch (el.shape) {
    case 'rect':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full" preserveAspectRatio="none">
          <rect
            x="4"
            y="4"
            width="112"
            height="112"
            rx="4"
            fill={f}
            stroke={s}
            strokeWidth={sw}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      );
    case 'circle':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full" preserveAspectRatio="none">
          <ellipse
            cx="60"
            cy="60"
            rx="55"
            ry="55"
            fill={f}
            stroke={s}
            strokeWidth={sw}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      );
    case 'line':
      return (
        <svg viewBox="0 0 160 40" className="w-full h-full" preserveAspectRatio="none">
          <line
            x1="4"
            y1="20"
            x2="156"
            y2="20"
            stroke={s}
            strokeWidth={sw}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      );
    case 'arrow':
      return (
        <svg viewBox="0 0 160 40" className="w-full h-full" preserveAspectRatio="none">
          <line
            x1="6"
            y1="20"
            x2="148"
            y2="20"
            stroke={s}
            strokeWidth={sw}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
          <polyline
            points="134,8 152,20 134,32"
            fill="none"
            stroke={s}
            strokeWidth={sw}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      );
    case 'double-arrow':
      return (
        <svg viewBox="0 0 160 40" className="w-full h-full" preserveAspectRatio="none">
          <line
            x1="12"
            y1="20"
            x2="148"
            y2="20"
            stroke={s}
            strokeWidth={sw}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
          <polyline
            points="26,8 8,20 26,32"
            fill="none"
            stroke={s}
            strokeWidth={sw}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
          <polyline
            points="134,8 152,20 134,32"
            fill="none"
            stroke={s}
            strokeWidth={sw}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      );
  }
};

export const renderPathSvg = (el: PathElement) => {
  if (el.points.length < 2) return null;
  const d = el.points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
    .join(' ');
  return (
    <svg
      viewBox={`0 0 ${Math.max(1, el.width)} ${Math.max(1, el.height)}`}
      className="w-full h-full overflow-visible"
      preserveAspectRatio="none"
    >
      <path
        d={d}
        fill="none"
        stroke={el.strokeColor}
        strokeWidth={el.strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

interface ElementVisualProps {
  element: CanvasElement;
  strokeColor?: string;
}

export const ElementVisual: React.FC<ElementVisualProps> = ({ element, strokeColor }) => {
  switch (element.type) {
    case 'character':
      return (
        <VectorCharacter
          characterId={element.characterId}
          pose={element.pose}
          bodyTurn={element.bodyTurn}
          headTurn={element.headTurn}
          expression={element.expression}
          crop={element.crop}
          cropBox={element.cropBox}
          shirtColor={element.shirtColor}
          parts={element.parts}
          strokeColor={strokeColor || '#14171A'}
          className="w-full h-full block pointer-events-none select-none"
        />
      );
    case 'prop':
      return (
        <VectorPropSvg
          propId={element.propId}
          strokeColor={element.strokeColor || strokeColor || '#14171A'}
          fillColor={element.fillColor || '#FFFFFF'}
          className="w-full h-full block pointer-events-none select-none"
        />
      );
    case 'template':
      return (
        <VectorTemplateSvg
          templateId={element.templateId}
          strokeColor={strokeColor || '#2A2F36'}
          className="w-full h-full block pointer-events-none select-none"
        />
      );
    case 'shape':
      return <div className="w-full h-full pointer-events-none">{renderShapeSvg(element)}</div>;
    case 'bubble':
      return (
        <div className="relative w-full h-full pointer-events-none">
          {renderBubbleSvg(element)}
          <div
            className="absolute inset-0 flex items-center justify-center text-center px-[16%] pt-[12%] pb-[26%] leading-snug font-medium text-[#14171A] break-words overflow-hidden"
            style={{ fontSize: `${element.fontSize}px` }}
          >
            {element.text}
          </div>
        </div>
      );
    case 'text':
      return (
        <div
          className="w-full h-full flex items-center px-2 leading-tight whitespace-pre-wrap break-words pointer-events-none select-none"
          style={{
            fontSize: `${element.fontSize}px`,
            color: element.color,
            justifyContent:
              element.align === 'center'
                ? 'center'
                : element.align === 'right'
                  ? 'flex-end'
                  : 'flex-start',
            textAlign: element.align,
            fontWeight: element.bold ? 700 : 500,
            fontStyle: element.italic ? 'italic' : 'normal',
          }}
        >
          {element.text}
        </div>
      );
    case 'path':
      return <div className="w-full h-full pointer-events-none">{renderPathSvg(element)}</div>;
    case 'image': {
      const crop = element.cropMode || 'full';
      // Real visible zoom-in crop so Full / Medium / Close-up frames unmistakably change
      const cropTransform =
        crop === 'closeup'
          ? 'scale(2.8) translateY(2%)'
          : crop === 'medium'
            ? 'scale(1.75) translateY(1%)'
            : 'none';

      return (
        <div className="w-full h-full overflow-hidden pointer-events-none select-none">
          <img
            src={element.src}
            alt={element.name}
            draggable={false}
            referrerPolicy="no-referrer"
            className="w-full h-full pointer-events-none select-none"
            style={{
              objectFit: element.objectFit === 'cover' ? 'cover' : 'contain',
              objectPosition: '50% 4%',
              transform: cropTransform,
              transformOrigin: '50% 4%',
            }}
          />
        </div>
      );
    }
  }
};
