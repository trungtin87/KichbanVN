import React, { useLayoutEffect, useRef, useState } from 'react';
import {
  CameraKeyframeRect,
  CharacterMouthConfig,
  MouthPack,
  Shot,
  StickMouthViseme,
} from '../../types/storyboard';
import { ElementVisual } from '../vector/ElementRenderer';
import { buildElementTransformCss } from '../../utils/perspective';
import { cameraRectToViewportBox } from '../../utils/cameraMotion';
import {
  findMouthPack,
  getCharacterMouthAnchor,
  mapHeadTurnToMouthAngle,
} from '../../utils/mouthPacks';
import {
  MEO_MAP_CHARACTER_ID,
  MEO_MAP_MOUTH_PACK_ID,
  findMeoMapPose,
} from '../../data/meoMapCharacter';

interface ShotArtboardPreviewProps {
  shot: Shot;
  canvasWidth: number;
  canvasHeight: number;
  strokeColor?: string;
  lipSyncVisemes?: Record<string, StickMouthViseme>;
  lipSyncPackOverrides?: Record<string, string>;
  mouthPacks?: MouthPack[];
  characterMouthConfigs?: Record<string, CharacterMouthConfig>;
  cameraRect?: CameraKeyframeRect;
  className?: string;
}

/**
 * Renders a Shot's exact full-resolution artboard and uniformly scales it with CSS transform
 * so text, speech bubbles, font sizes, wrapping, and vector strokes stay 100% faithful at any preview size.
 */
export const ShotArtboardPreview: React.FC<ShotArtboardPreviewProps> = React.memo(({
  shot,
  canvasWidth,
  canvasHeight,
  strokeColor,
  lipSyncVisemes,
  lipSyncPackOverrides,
  mouthPacks,
  characterMouthConfigs,
  cameraRect,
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

  const baseScale = scale || 0.25;
  const camBox = cameraRect
    ? cameraRectToViewportBox(cameraRect, canvasWidth, canvasHeight)
    : null;
  const camZoom = cameraRect ? Math.max(1, cameraRect.zoom) : 1;
  const artboardTransform = camBox
    ? `scale(${baseScale * camZoom}) translate(${-camBox.left}px, ${-camBox.top}px)`
    : `scale(${baseScale})`;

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
          transform: artboardTransform,
          opacity: scale > 0 ? 1 : 0,
        }}
      >
        {shot.elements
          .filter((el) => !el.hidden)
          .map((el) => {
            const isBg = el.type === 'template' || (el.type === 'image' && el.isBackground);
            const flip = `${el.flipX ? 'scaleX(-1)' : ''} ${el.flipY ? 'scaleY(-1)' : ''}`.trim();

            const isMeoMap = el.type === 'image' && el.characterPackId === MEO_MAP_CHARACTER_ID;
            const meoPose = isMeoMap ? findMeoMapPose(el.characterPoseId) : null;
            const meoLipEnabled = isMeoMap
              ? el.lipSyncEnabled ?? meoPose?.lipSyncDefault ?? true
              : false;
            const cfg =
              el.type === 'character'
                ? characterMouthConfigs?.[el.id] || characterMouthConfigs?.[el.characterId]
                : el.type === 'image'
                  ? characterMouthConfigs?.[el.id]
                  : undefined;

            const activeOverridePackId = lipSyncPackOverrides?.[el.id];
            const packId =
              activeOverridePackId ||
              cfg?.mouthPackId ||
              (isMeoMap && meoLipEnabled ? MEO_MAP_MOUTH_PACK_ID : undefined);
            const resolvedPack =
              el.type === 'character'
                ? packId
                  ? findMouthPack(packId, mouthPacks)
                  : undefined
                : el.type === 'image' && (cfg || (isMeoMap && meoLipEnabled))
                  ? findMouthPack(packId, mouthPacks)
                  : undefined;

            const angle =
              el.type === 'character'
                ? mapHeadTurnToMouthAngle(el.headTurn, Math.abs(el.headTurn) >= 3 || Math.abs(el.bodyTurn) >= 90)
                : 'front';
            const anchor = cfg
              ? getCharacterMouthAnchor(cfg, angle, el.type === 'image')
              : isMeoMap && meoLipEnabled && meoPose
                ? meoPose.anchor
                : undefined;
            const viseme =
              el.type === 'character' ||
              (el.type === 'image' && (cfg || (isMeoMap && meoLipEnabled)))
                ? lipSyncVisemes?.[el.id]
                : undefined;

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
                    mouthViseme={viseme}
                    mouthPack={resolvedPack}
                    mouthAnchor={anchor}
                    mouthAngle={angle}
                  />
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
});
ShotArtboardPreview.displayName = 'ShotArtboardPreview';
