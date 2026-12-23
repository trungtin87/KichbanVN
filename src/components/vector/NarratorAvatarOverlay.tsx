import React from 'react';
import {
  CharacterId,
  MouthPack,
  NarratorAvatarConfig,
  VisemeKey,
} from '../../types/storyboard';
import {
  findMouthPack,
  resolveMouthVariant,
} from '../../utils/mouthPacks';
import { MouthGraphic } from './MouthGraphic';
import { VectorCharacter } from './VectorCharacter';

const BUILTIN_CHAR_IDS = new Set<string>([
  'adult-male',
  'adult-female',
  'kid-male',
  'kid-female',
  'trixcy',
  'jim',
  'niko',
  'luna',
  'alex',
  'maya',
  'mina',
  'meo-map',
]);

interface NarratorAvatarOverlayProps {
  config: NarratorAvatarConfig;
  mouthPacks: MouthPack[];
  activeViseme?: VisemeKey;
  packOverrideId?: string;
  isSpeaking?: boolean;
  /** Scales the overlay proportionally inside small previews vs Full HD monitor. */
  containerScale?: number;
}

export const NarratorAvatarOverlay: React.FC<NarratorAvatarOverlayProps> = React.memo(({
  config,
  mouthPacks,
  activeViseme = 'closed',
  packOverrideId,
  isSpeaking = false,
  containerScale = 1,
}) => {
  if (!config.enabled) return null;

  const packId = packOverrideId || config.mouthPackId;
  const pack = findMouthPack(packId, mouthPacks);
  const variant = resolveMouthVariant(pack, 'front', activeViseme);

  const posClass =
    config.position === 'top-left'
      ? 'top-3 left-3'
      : config.position === 'top-right'
        ? 'top-3 right-3'
        : config.position === 'bottom-right'
          ? 'bottom-3 right-3'
          : 'bottom-3 left-3';

  const baseSize = Math.round(74 * Math.max(0.5, Math.min(2, config.scale || 1)) * containerScale);
  const isCustomImg = config.characterOrPackId === 'custom-image' && Boolean(config.customImageDataUrl);
  const isChar = BUILTIN_CHAR_IDS.has(config.characterOrPackId);
  const ringClass = isSpeaking
    ? 'ring-2 ring-emerald-400 shadow-lg shadow-emerald-950/30'
    : 'ring-1 ring-white/30 shadow-md';

  return (
    <div
      className={`pointer-events-none select-none absolute z-30 flex flex-col items-center gap-1 ${posClass}`}
    >
      <div
        className={`relative rounded-full bg-white/95 overflow-hidden transition-shadow ${ringClass}`}
        style={{ width: `${baseSize}px`, height: `${baseSize}px` }}
      >
        {isCustomImg && config.customImageDataUrl ? (
          <>
            <img
              src={config.customImageDataUrl}
              alt={config.label || 'Người dẫn'}
              draggable={false}
              className="w-full h-full object-cover"
            />
            {variant && (
              <div
                className="absolute pointer-events-none"
                style={{
                  left: `${config.anchor.x}%`,
                  top: `${config.anchor.y}%`,
                  width: `${Math.round(32 * Math.max(0.3, Math.min(3, config.anchor.scale || 1)))}%`,
                  transform: `translate(-50%, -50%) rotate(${config.anchor.rotation || 0}deg)`,
                  zIndex: config.anchor.zOrder === 'behind_overlay' ? 0 : 10,
                }}
              >
                <MouthGraphic
                  variant={variant}
                  anchor={{
                    patchShape: config.anchor.patchShape,
                    patchColor: config.anchor.patchColor,
                    patchScaleX: config.anchor.patchScaleX,
                    patchScaleY: config.anchor.patchScaleY,
                    rotation: 0,
                    scale: 1,
                  }}
                  className="w-full h-auto block"
                />
              </div>
            )}
          </>
        ) : isChar ? (
          <div className="w-full h-full pt-1 bg-[#FAF8F4]">
            <VectorCharacter
              characterId={config.characterOrPackId as CharacterId}
              pose="stand"
              expression="happy"
              headTurn={0}
              crop="closeup"
              mouthViseme={activeViseme}
              mouthPack={pack}
              mouthAnchor={{
                x: 0,
                y: 0,
                scale: 1,
                rotation: config.anchor.rotation || 0,
                zOrder: 'above_overlay',
                patchShape: 'none',
              }}
              className="w-full h-full block"
            />
          </div>
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-[#FAF8F4] p-2">
            {variant && (
              <MouthGraphic
                variant={variant}
                anchor={{
                  patchShape: 'none',
                  rotation: config.anchor.rotation || 0,
                  scale: 1,
                }}
                className="w-[82%] h-[82%] block"
              />
            )}
          </div>
        )}
      </div>

      {config.label && (
        <span className="px-2 py-0.5 rounded-full bg-zinc-950/75 text-white text-[10px] font-medium leading-none tracking-wide backdrop-blur-sm">
          {config.label}
        </span>
      )}
    </div>
  );
});
NarratorAvatarOverlay.displayName = 'NarratorAvatarOverlay';
