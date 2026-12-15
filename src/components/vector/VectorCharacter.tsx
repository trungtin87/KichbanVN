import React from 'react';
import {
  CharacterCrop,
  CharacterCropBox,
  CharacterExpression,
  CharacterId,
  CharacterParts,
  CharacterPose,
  HeadTurnValue,
} from '../../types/storyboard';
import { isTopDark, resolveCharacterParts } from '../../data/characterParts';
import {
  InkRenderCtx,
  renderFace,
  renderFacialHair,
  renderGlasses,
  renderHairBack,
  renderHairFront,
  renderHeadBase,
  renderLegs,
  renderUnifiedTopAndArms,
  renderWrinkles,
} from './characterPaths';

export interface CharacterMeta {
  id: CharacterId;
  name: string;
  role: string;
  defaultShirt: string;
  defaultPose: CharacterPose;
  heightRatio: number;
  aspect: number; // width / height for full view
}

export const CHARACTER_CATALOG: CharacterMeta[] = [
  {
    id: 'trixcy',
    name: 'Trixcy',
    role: 'Áo khoác · Đa góc 8 lớp',
    defaultShirt: '#14171A',
    defaultPose: 'wave',
    heightRatio: 0.96,
    aspect: 0.39,
  },
  {
    id: 'jim',
    name: 'Jim',
    role: 'Âu phục đen · Công sở',
    defaultShirt: '#14171A',
    defaultPose: 'walk',
    heightRatio: 1,
    aspect: 0.37,
  },
  {
    id: 'alex',
    name: 'Alex',
    role: 'Áo gi-lê · Kính cận',
    defaultShirt: '#14171A',
    defaultPose: 'phone',
    heightRatio: 0.99,
    aspect: 0.37,
  },
  {
    id: 'luna',
    name: 'Luna',
    role: 'Tóc sóng · Đầm đen',
    defaultShirt: '#14171A',
    defaultPose: 'stand',
    heightRatio: 0.96,
    aspect: 0.37,
  },
  {
    id: 'maya',
    name: 'Maya',
    role: 'Đuôi ngựa · Váy đen',
    defaultShirt: '#FFFFFF',
    defaultPose: 'wave',
    heightRatio: 0.95,
    aspect: 0.37,
  },
  {
    id: 'mina',
    name: 'Mina',
    role: 'Tóc ngắn ngang cằm · Áo cổ lọ',
    defaultShirt: '#14171A',
    defaultPose: 'think',
    heightRatio: 0.92,
    aspect: 0.37,
  },
  {
    id: 'niko',
    name: 'Niko',
    role: 'Cậu bé · Đang chạy',
    defaultShirt: '#FFFFFF',
    defaultPose: 'run',
    heightRatio: 0.8,
    aspect: 0.42,
  },
];

/**
 * Computes pose-aware SVG bounding box so outstretched arms/legs are never
 * hard-clipped by a rigid fixed viewBox. Manual `cropBox` overrides everything.
 */
export function getCharacterBounds(
  parts: CharacterParts,
  crop: CharacterCrop = 'full',
  cropBox?: CharacterCropBox
): CharacterCropBox {
  if (cropBox) {
    const left = Math.min(cropBox.left, cropBox.right - 32);
    const right = Math.max(cropBox.right, left + 32);
    const top = Math.min(cropBox.top, cropBox.bottom - 32);
    const bottom = Math.max(cropBox.bottom, top + 32);
    return { left, top, right, bottom };
  }

  if (crop === 'closeup') {
    return { left: 46, top: 12, right: 154, bottom: 132 };
  }

  let left = 4;
  let right = 196;

  // Expand horizontally for expressive arms
  switch (parts.arms) {
    case 'point':
      left = Math.min(left, -4);
      right = Math.max(right, 260);
      break;
    case 'wave':
      left = Math.min(left, 6);
      right = Math.max(right, 212);
      break;
    case 'peace':
      left = Math.min(left, 0);
      right = Math.max(right, 212);
      break;
    case 'explain':
      left = Math.min(left, -16);
      right = Math.max(right, 218);
      break;
    case 'run':
      left = Math.min(left, -18);
      right = Math.max(right, 220);
      break;
    case 'hip':
      left = Math.min(left, 0);
      break;
    default:
      break;
  }

  // Account for wide hair silhouettes
  if (parts.hair === 'wavyLong' || parts.hair === 'ponytail' || parts.hair === 'afro') {
    left = Math.min(left, 0);
    right = Math.max(right, 200);
  }

  if (crop === 'medium') {
    return {
      left: Math.min(left, 6),
      top: 10,
      right: Math.max(right, 194),
      bottom: 292,
    };
  }

  // Expand horizontally for dynamic legs in full-body framing
  if (parts.legs === 'runShorts' || parts.legs === 'runPants') {
    left = Math.min(left, -16);
    right = Math.max(right, 208);
  } else if (parts.legs === 'sitWhite' || parts.legs === 'sitBlack') {
    right = Math.max(right, 206);
  } else if (parts.legs === 'walkWhite' || parts.legs === 'walkBlack') {
    left = Math.min(left, -2);
    right = Math.max(right, 202);
  }

  return {
    left,
    top: 4,
    right,
    bottom: parts.isKid ? 524 : 536,
  };
}

interface VectorCharacterProps {
  characterId: CharacterId;
  pose?: CharacterPose;
  bodyTurn?: number; // -100 (back) to 100 (3/4 right / side)
  headTurn?: HeadTurnValue; // -3 to 3
  expression?: CharacterExpression;
  crop?: CharacterCrop;
  cropBox?: CharacterCropBox;
  shirtColor?: string;
  strokeColor?: string;
  parts?: CharacterParts;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Pure 100% Vector SVG modular editorial ink character system.
 * Features seamless 2-pass union clothing (no exposed shoulder/hip seams),
 * real-time Body Turn, 7-angle Head Turn, pose-aware dynamic framing,
 * and optional custom cropBox framing.
 */
export const VectorCharacter: React.FC<VectorCharacterProps> = ({
  characterId,
  pose = 'stand',
  bodyTurn = 0,
  headTurn = 0,
  expression = 'neutral',
  crop = 'full',
  cropBox,
  shirtColor,
  strokeColor = '#14171A',
  parts: overrideParts,
  className = '',
  style,
}) => {
  const parts = resolveCharacterParts(characterId, pose, expression, overrideParts);
  const ink = strokeColor;
  const paper = '#FFFFFF';

  const isBackBody = bodyTurn <= -65;
  const isBackHead = Math.abs(headTurn) === 3 || (isBackBody && headTurn === 0);
  const bodyShift = Math.max(-1, Math.min(1, bodyTurn / 50));
  const torsoWidthScale = isBackBody ? 1 : 1 - Math.abs(bodyShift) * 0.14;
  const headOffsetX = Math.max(-13, Math.min(13, headTurn * 4.8));
  const isProfileHead = Math.abs(headTurn) === 2;
  const headDir = headTurn < 0 ? -1 : 1;

  const isKid = Boolean(parts.isKid);
  const isDressTop = parts.top === 'dressBlack' || parts.top === 'dressWhite';
  const topDark = isTopDark(parts.top);

  const sleeveFill = shirtColor
    ? isDressTop
      ? paper
      : shirtColor
    : topDark && !isDressTop && parts.top !== 'vestBlack'
      ? ink
      : paper;
  const sleeveIsDark = sleeveFill.toLowerCase() !== '#ffffff';

  const b = getCharacterBounds(parts, crop, cropBox);
  const viewBox = `${b.left} ${b.top} ${b.right - b.left} ${b.bottom - b.top}`;
  const allowOverflow = !cropBox && crop === 'full';

  const ctx: InkRenderCtx = {
    ink,
    paper,
    headCx: 100 + bodyShift * 2.5,
    headCy: isKid ? 84 : 66,
    headRx: isKid ? 24 : 22,
    headRy: isKid ? 27 : 27,
    headOffsetX,
    headDir,
    isBackHead,
    isProfileHead,
    torsoCx: 100,
    shoulderY: isKid ? 132 : 118,
    waistY: isKid ? 246 : 238,
    hipY: isKid ? 272 : 266,
    halfShoulder: (isKid ? 35 : isDressTop ? 36 : 42) * torsoWidthScale,
    halfWaist: (isKid ? 30 : isDressTop ? 30 : 30) * torsoWidthScale,
    bodyShift,
    isBackBody,
    sleeveFill,
    sleeveIsDark,
    sleeveDetail: sleeveIsDark ? paper : ink,
    isDressTop,
    isKid,
  };

  return (
    <svg
      viewBox={viewBox}
      className={className}
      style={{ overflow: allowOverflow ? 'visible' : 'hidden', ...style }}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      preserveAspectRatio="xMidYMid meet"
    >
      {/* Subtle ground anchor shadow */}
      {b.bottom >= (isKid ? 495 : 505) && (
        <ellipse
          cx="100"
          cy={isKid ? 506 : 514}
          rx={parts.legs === 'runShorts' || parts.legs === 'runPants' ? 54 : 42}
          ry="5.5"
          fill={ink}
          opacity="0.09"
        />
      )}

      {/* Layer 1: Unified seamless Legs & Shoes */}
      {renderLegs(parts.legs, ctx)}

      {/* Layer 2: 2-Pass Seamless Union Torso + Arms (no exposed shoulder/armpit seams!) */}
      {renderUnifiedTopAndArms(parts.top, parts.arms, ctx)}

      {/* Layer 3: Sculpted Neck */}
      <path
        d={`M ${ctx.headCx - 7} ${ctx.headCy + ctx.headRy - 6}
            L ${ctx.headCx - 8.5} ${ctx.shoulderY + 2}
            Q ${ctx.headCx} ${ctx.shoulderY + 8} ${ctx.headCx + 8.5} ${ctx.shoulderY + 2}
            L ${ctx.headCx + 7} ${ctx.headCy + ctx.headRy - 6} Z`}
        fill={paper}
        stroke={ink}
        strokeWidth="2.1"
        strokeLinejoin="round"
      />

      {/* Layer 4: Hair Back */}
      {renderHairBack(parts.hair, ctx)}

      {/* Layer 5: Head Base + Ears */}
      {renderHeadBase(ctx)}

      {/* Layer 6: Hair Front */}
      {renderHairFront(parts.hair, ctx)}

      {/* Layer 7: Face, Wrinkles, Facial Hair, Glasses */}
      {renderFace(parts.face, ctx)}
      {renderWrinkles(parts.wrinkles, ctx)}
      {renderFacialHair(parts.facialHair, ctx)}
      {renderGlasses(parts.glasses, ctx)}
    </svg>
  );
};

