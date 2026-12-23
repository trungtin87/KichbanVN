import React from 'react';
import {
  MouthAnchor,
  MouthVariant,
} from '../../types/mouthRig';

interface MouthGraphicGProps {
  variant: MouthVariant;
  anchor?: MouthAnchor;
  inkColor?: string;
  paperColor?: string;
  strokeWidth?: number;
  baseY?: number;
}

function resolveColorToken(
  token: string | undefined,
  inkColor: string,
  paperColor: string
): string {
  if (!token || token === 'none') return 'none';
  if (token === 'ink') return inkColor;
  if (token === 'paper') return paperColor;
  return token;
}

/**
 * Pure SVG <g> renderer for a MouthVariant + optional background patch/mask.
 * Safe inside both live DOM React SVG and react-dom/server renderToStaticMarkup.
 */
export const MouthGraphicG: React.FC<MouthGraphicGProps> = ({
  variant,
  anchor,
  inkColor = '#14171A',
  paperColor = '#FFFFFF',
  strokeWidth = 1.85,
  baseY = 0,
}) => {
  const ox = anchor?.x ?? 0;
  const oy = baseY + (anchor?.y ?? 0);
  const scale = Math.max(0.2, Math.min(4, anchor?.scale ?? 1));
  const rotation = anchor?.rotation ?? 0;
  const patchShape = anchor?.patchShape ?? 'none';
  const patchColor = anchor?.patchColor || paperColor;
  const patchSX = Math.max(0.3, Math.min(4, anchor?.patchScaleX ?? 1.25));
  const patchSY = Math.max(0.3, Math.min(4, anchor?.patchScaleY ?? 1.15));

  const transform = `translate(${ox.toFixed(2)} ${oy.toFixed(2)}) rotate(${rotation.toFixed(1)}) scale(${scale.toFixed(3)})`;
  const rx = 8.4 * patchSX;
  const ry = 6.2 * patchSY;

  const renderPatch = () => {
    if (patchShape === 'none') return null;
    if (patchShape === 'rect') {
      return (
        <rect
          x={(-rx).toFixed(2)}
          y={(-ry).toFixed(2)}
          width={(rx * 2).toFixed(2)}
          height={(ry * 2).toFixed(2)}
          rx="2.6"
          fill={patchColor}
          stroke="none"
        />
      );
    }
    return (
      <ellipse
        cx="0"
        cy="0.6"
        rx={rx.toFixed(2)}
        ry={ry.toFixed(2)}
        fill={patchColor}
        stroke="none"
      />
    );
  };

  if (variant.svgOrDataUrl) {
    const imgW = variant.fullFrame ? 20 : 18;
    const imgH = variant.fullFrame ? 20 : 12;
    const imgY = variant.fullFrame ? -imgH / 2 : -imgH / 2 + 0.5;
    return (
      <g transform={transform}>
        {renderPatch()}
        <image
          href={variant.svgOrDataUrl}
          xlinkHref={variant.svgOrDataUrl}
          x={-imgW / 2}
          y={imgY}
          width={imgW}
          height={imgH}
          preserveAspectRatio="xMidYMid meet"
        />
      </g>
    );
  }

  const fillResolved = resolveColorToken(variant.fill, inkColor, paperColor);
  const accentStrokeResolved = resolveColorToken(variant.accentStroke, inkColor, paperColor);
  const accentFillResolved = resolveColorToken(variant.accentFill, inkColor, paperColor);

  return (
    <g transform={transform}>
      {renderPatch()}
      {variant.pathD && (
        <path
          d={variant.pathD}
          fill={fillResolved}
          stroke={inkColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {variant.accentFillPathD && accentFillResolved !== 'none' && (
        <path
          d={variant.accentFillPathD}
          fill={accentFillResolved}
          stroke="none"
        />
      )}
      {variant.accentPathD && accentStrokeResolved !== 'none' && (
        <path
          d={variant.accentPathD}
          fill="none"
          stroke={accentStrokeResolved}
          strokeWidth={variant.accentStrokeWidth ?? 1.25}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </g>
  );
};

interface MouthGraphicProps {
  variant: MouthVariant;
  anchor?: Pick<MouthAnchor, 'patchShape' | 'patchColor' | 'patchScaleX' | 'patchScaleY' | 'rotation' | 'scale'>;
  inkColor?: string;
  paperColor?: string;
  strokeWidth?: number;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Standalone SVG element rendering a single MouthVariant (used on uploaded images,
 * pack thumbnails, anchor editor, and narrator badge).
 */
export const MouthGraphic: React.FC<MouthGraphicProps> = React.memo(({
  variant,
  anchor,
  inkColor = '#14171A',
  paperColor = '#FFFFFF',
  strokeWidth = 1.85,
  className = '',
  style,
}) => {
  const vb = variant.viewBox || '-12 -8 24 16';
  return (
    <svg
      viewBox={vb}
      className={className}
      style={style}
      overflow="visible"
      preserveAspectRatio="xMidYMid meet"
    >
      <MouthGraphicG
        variant={variant}
        anchor={
          anchor
            ? {
                x: 0,
                y: 0,
                scale: 1,
                rotation: anchor.rotation ?? 0,
                zOrder: 'above_overlay',
                patchColor: anchor.patchColor,
                patchShape: anchor.patchShape ?? 'none',
                patchScaleX: anchor.patchScaleX,
                patchScaleY: anchor.patchScaleY,
              }
            : undefined
        }
        inkColor={inkColor}
        paperColor={paperColor}
        strokeWidth={strokeWidth}
      />
    </svg>
  );
});
MouthGraphic.displayName = 'MouthGraphic';
