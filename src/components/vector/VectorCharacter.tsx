import React from 'react';
import {
  CharacterCrop,
  CharacterCropBox,
  CharacterExpression,
  CharacterId,
  CharacterParts,
  CharacterPose,
  HeadTurnValue,
  StickJointPoint,
  StickMouthViseme,
  StickRigPose,
} from '../../types/storyboard';
import { resolveCharacterParts } from '../../data/characterParts';
import { getStickPoseMeta } from '../../data/stickPoses';

export type StickExpressionGroup = 'all' | 'positive' | 'intense' | 'reactive';

export interface StickExpressionMeta {
  id: CharacterExpression;
  label: string;
  group: Exclude<StickExpressionGroup, 'all'>;
}

export const STICK_EXPRESSION_CATALOG: StickExpressionMeta[] = [
  { id: 'none', label: 'Mặt trơn', group: 'positive' },
  { id: 'neutral', label: 'Bình thường', group: 'positive' },
  { id: 'happy', label: 'Vui vẻ', group: 'positive' },
  { id: 'laugh', label: 'Cười lớn', group: 'positive' },
  { id: 'smile-blush', label: 'Ngượng ngùng', group: 'positive' },
  { id: 'smirk', label: 'Nhếch mép', group: 'positive' },
  { id: 'wink', label: 'Nháy mắt', group: 'positive' },
  { id: 'talk', label: 'Đang nói', group: 'positive' },
  { id: 'love', label: 'Yêu thích', group: 'reactive' },
  { id: 'starry', label: 'Háo hức', group: 'reactive' },
  { id: 'think', label: 'Suy nghĩ', group: 'reactive' },
  { id: 'confused', label: 'Bối rối', group: 'reactive' },
  { id: 'surprised', label: 'Ngạc nhiên', group: 'reactive' },
  { id: 'shocked', label: 'Sốc nặng', group: 'reactive' },
  { id: 'scared', label: 'Sợ hãi', group: 'intense' },
  { id: 'sad', label: 'Buồn bã', group: 'intense' },
  { id: 'cry', label: 'Khóc lóc', group: 'intense' },
  { id: 'angry', label: 'Tức giận', group: 'intense' },
  { id: 'furious', label: 'Nổi điên', group: 'intense' },
  { id: 'sleepy', label: 'Buồn ngủ', group: 'intense' },
  { id: 'dizzy', label: 'Choáng váng', group: 'intense' },
];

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
    id: 'adult-male',
    name: 'Người lớn (Nam)',
    role: 'Không nơ · Tỷ lệ người lớn',
    defaultShirt: '#14171A',
    defaultPose: 'stand',
    heightRatio: 0.96,
    aspect: 0.56,
  },
  {
    id: 'adult-female',
    name: 'Người lớn (Nữ)',
    role: 'Có nơ · Tỷ lệ người lớn',
    defaultShirt: '#14171A',
    defaultPose: 'wave',
    heightRatio: 0.95,
    aspect: 0.56,
  },
  {
    id: 'kid-male',
    name: 'Trẻ con (Bé trai)',
    role: 'Không nơ · Tỷ lệ trẻ em',
    defaultShirt: '#14171A',
    defaultPose: 'run',
    heightRatio: 0.76,
    aspect: 0.62,
  },
  {
    id: 'kid-female',
    name: 'Trẻ con (Bé gái)',
    role: 'Có nơ · Tỷ lệ trẻ em',
    defaultShirt: '#14171A',
    defaultPose: 'cheer',
    heightRatio: 0.75,
    aspect: 0.62,
  },
];

export type StickJointKey =
  | 'head'
  | 'shoulder'
  | 'hip'
  | 'lElbow'
  | 'lHand'
  | 'rElbow'
  | 'rHand'
  | 'lKnee'
  | 'lFoot'
  | 'rKnee'
  | 'rFoot';

export interface ComputedStickSkeleton {
  isKid: boolean;
  hasBow: boolean;
  headR: number;
  head: StickJointPoint;
  neckTop: StickJointPoint;
  shoulder: StickJointPoint;
  hip: StickJointPoint;
  spineCtrl: StickJointPoint;
  lElbow: StickJointPoint;
  lHand: StickJointPoint;
  rElbow: StickJointPoint;
  rHand: StickJointPoint;
  lKnee: StickJointPoint;
  lFoot: StickJointPoint;
  rKnee: StickJointPoint;
  rFoot: StickJointPoint;
  lToe: -1 | 0 | 1;
  rToe: -1 | 0 | 1;
  headAngleDeg: number;
  isBackBody: boolean;
  isBackHead: boolean;
  headTurn: HeadTurnValue;
  bodyScaleX: number;
  xAnchor: number;
  yAnchor: number;
  kidScaleX: number;
  kidScaleY: number;
}

const FLOOR_Y = 236;

/**
 * Computes exact SVG-space skeleton coordinates for a Stick Figure given pose,
 * custom joint overrides, kid/adult proportion flag, bodyTurn, and headTurn.
 */
export function computeStickSkeleton(
  parts: CharacterParts,
  pose: CharacterPose = 'stand',
  bodyTurn = 0,
  headTurn: HeadTurnValue = 0
): ComputedStickSkeleton {
  const meta = getStickPoseMeta(pose);
  const baseRig = meta.rig;
  const custom = parts.customRig || {};

  const merged: StickRigPose = {
    hip: custom.hip || baseRig.hip,
    shoulder: custom.shoulder || baseRig.shoulder,
    spineBend: custom.spineBend ?? baseRig.spineBend,
    headDx: custom.headDx ?? baseRig.headDx ?? 0,
    headDy: custom.headDy ?? baseRig.headDy ?? 0,
    lElbow: custom.lElbow || baseRig.lElbow,
    lHand: custom.lHand || baseRig.lHand,
    rElbow: custom.rElbow || baseRig.rElbow,
    rHand: custom.rHand || baseRig.rHand,
    lKnee: custom.lKnee || baseRig.lKnee,
    lFoot: custom.lFoot || baseRig.lFoot,
    rKnee: custom.rKnee || baseRig.rKnee,
    rFoot: custom.rFoot || baseRig.rFoot,
    lToe: custom.lToe ?? baseRig.lToe ?? -1,
    rToe: custom.rToe ?? baseRig.rToe ?? 1,
  };

  const isKid = Boolean(parts.isKid);
  const hasBow = Boolean(parts.hasBow);

  const isBackBody = bodyTurn <= -65;
  const isBackHead = Math.abs(headTurn) === 3 || (isBackBody && headTurn === 0);

  // bodyTurn (-100..100) smoothly rotates/foreshortens X width around the hip/spine X
  // 0 = natural pose silhouette, ±45 = foreshortened profile, -100 = back view mirrored slightly
  const effectiveTurn = isBackBody ? 0 : bodyTurn;
  const turnRad = (effectiveTurn * Math.PI) / 180;
  const bodyScaleX = Math.max(0.45, Math.abs(Math.cos(turnRad * 0.72))) * (effectiveTurn < -55 ? -1 : 1);

  const kidScaleX = isKid ? 0.76 : 1;
  const kidScaleY = isKid ? 0.71 : 1;
  const xAnchor = merged.hip[0];
  const yAnchor = FLOOR_Y;

  const xf = (pt: StickJointPoint): StickJointPoint => {
    const dx = (pt[0] - xAnchor) * kidScaleX * bodyScaleX;
    const dy = (pt[1] - yAnchor) * kidScaleY;
    return [xAnchor + dx, yAnchor + dy];
  };

  const hip = xf(merged.hip);
  const shoulder = xf(merged.shoulder);
  const lElbow = xf(merged.lElbow);
  const lHand = xf(merged.lHand);
  const rElbow = xf(merged.rElbow);
  const rHand = xf(merged.rHand);
  const lKnee = xf(merged.lKnee);
  const lFoot = xf(merged.lFoot);
  const rKnee = xf(merged.rKnee);
  const rFoot = xf(merged.rFoot);

  // Spine normal & Bezier control point
  const sdx = shoulder[0] - hip[0];
  const sdy = shoulder[1] - hip[1];
  const sLen = Math.max(1, Math.hypot(sdx, sdy));
  const nx = -sdy / sLen; // perpendicular pointing right when standing upright (sdx=0, sdy=-66 -> nx=1, ny=0)
  const ny = sdx / sLen;
  const bend = merged.spineBend * kidScaleY * (bodyScaleX < 0 ? -1 : 1);
  const spineCtrl: StickJointPoint = [
    (hip[0] + shoulder[0]) / 2 + nx * bend,
    (hip[1] + shoulder[1]) / 2 + ny * bend,
  ];

  // Natural neck & head center projected along upper spine direction
  const headR = isKid ? 18.6 : 16.2;
  const neckGap = isKid ? 24.5 : 26.5;
  const ux = sdx / sLen;
  const uy = sdy / sLen;
  const head: StickJointPoint = [
    shoulder[0] + ux * neckGap + (merged.headDx || 0) * kidScaleX * (bodyScaleX < 0 ? -1 : 1),
    shoulder[1] + uy * neckGap + (merged.headDy || 0) * kidScaleY,
  ];

  // Neck top attaches cleanly to bottom edge of head circle
  const hdx = head[0] - shoulder[0];
  const hdy = head[1] - shoulder[1];
  const hLen = Math.max(1, Math.hypot(hdx, hdy));
  const neckTop: StickJointPoint = [
    head[0] - (hdx / hLen) * (headR - 1),
    head[1] - (hdy / hLen) * (headR - 1),
  ];

  const headAngleDeg = (Math.atan2(hdx, -hdy) * 180) / Math.PI;
  const flipDir = bodyScaleX < 0 ? -1 : 1;

  return {
    isKid,
    hasBow,
    headR,
    head,
    neckTop,
    shoulder,
    hip,
    spineCtrl,
    lElbow,
    lHand,
    rElbow,
    rHand,
    lKnee,
    lFoot,
    rKnee,
    rFoot,
    lToe: ((merged.lToe ?? -1) * flipDir) as -1 | 0 | 1,
    rToe: ((merged.rToe ?? 1) * flipDir) as -1 | 0 | 1,
    headAngleDeg,
    isBackBody,
    isBackHead,
    headTurn,
    bodyScaleX,
    xAnchor,
    yAnchor,
    kidScaleX,
    kidScaleY,
  };
}

/**
 * Converts a delta in rendered SVG viewBox units back into normalized rig delta
 * so dragging joint pins on canvas moves joints 1:1 with cursor/finger.
 */
export function viewDeltaToRigDelta(
  dvx: number,
  dvy: number,
  skel: ComputedStickSkeleton
): StickJointPoint {
  const denomX = (skel.kidScaleX * skel.bodyScaleX) || 1;
  const denomY = skel.kidScaleY || 1;
  return [dvx / denomX, dvy / denomY];
}

/**
 * Computes pose-aware SVG bounding box so extreme poses (kicks, lying flat, jumps,
 * bows, custom dragged limbs) stay cleanly framed without awkward clipping.
 */
export function getCharacterBounds(
  parts: CharacterParts,
  crop: CharacterCrop = 'full',
  cropBox?: CharacterCropBox,
  pose: CharacterPose = 'stand',
  bodyTurn = 0,
  headTurn: HeadTurnValue = 0
): CharacterCropBox {
  if (cropBox) {
    const left = Math.min(cropBox.left, cropBox.right - 28);
    const right = Math.max(cropBox.right, left + 28);
    const top = Math.min(cropBox.top, cropBox.bottom - 28);
    const bottom = Math.max(cropBox.bottom, top + 28);
    return { left, top, right, bottom };
  }

  const skel = computeStickSkeleton(parts, pose, bodyTurn, headTurn);

  if (crop === 'closeup') {
    const pad = skel.headR + 18;
    return {
      left: Math.round(skel.head[0] - pad),
      top: Math.round(skel.head[1] - pad - (skel.hasBow ? 8 : 0)),
      right: Math.round(skel.head[0] + pad),
      bottom: Math.round(skel.head[1] + pad + 14),
    };
  }

  if (crop === 'medium') {
    const pts: StickJointPoint[] = [
      skel.hip,
      skel.shoulder,
      skel.lElbow,
      skel.lHand,
      skel.rElbow,
      skel.rHand,
      [skel.head[0] - skel.headR - 8, skel.head[1] - skel.headR - (skel.hasBow ? 10 : 4)],
      [skel.head[0] + skel.headR + 8, skel.head[1] + skel.headR],
    ];
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const [px, py] of pts) {
      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
    }
    return {
      left: Math.floor(minX - 14),
      top: Math.floor(minY - 12),
      right: Math.ceil(maxX + 14),
      bottom: Math.ceil(Math.max(maxY + 12, skel.hip[1] + 18)),
    };
  }

  const allPts: StickJointPoint[] = [
    skel.hip,
    skel.shoulder,
    skel.spineCtrl,
    skel.lElbow,
    skel.lHand,
    skel.rElbow,
    skel.rHand,
    skel.lKnee,
    skel.lFoot,
    skel.rKnee,
    skel.rFoot,
    [skel.head[0] - skel.headR - 6, skel.head[1] - skel.headR - (skel.hasBow ? 10 : 4)],
    [skel.head[0] + skel.headR + 6, skel.head[1] + skel.headR + 4],
  ];

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [px, py] of allPts) {
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (py < minY) minY = py;
    if (py > maxY) maxY = py;
  }

  // Ensure a clean comfortable minimum aspect width so vertical standing characters don't look paper-thin
  const padX = 18;
  const padTop = 12;
  const padBottom = 14;
  let left = Math.floor(minX - padX);
  let right = Math.ceil(maxX + padX);
  const top = Math.floor(minY - padTop);
  const bottom = Math.ceil(maxY + padBottom);

  const minWidth = 104;
  if (right - left < minWidth) {
    const cx = (left + right) / 2;
    left = Math.floor(cx - minWidth / 2);
    right = Math.ceil(cx + minWidth / 2);
  }

  return { left, top, right, bottom };
}

/**
 * Generates smooth curved Bezier limb path passing gracefully near the elbow/knee joint
 * (gives organic hand-drawn stick figure curves instead of stiff sharp corners).
 */
function curvedLimbPath(
  p0: StickJointPoint,
  joint: StickJointPoint,
  p2: StickJointPoint
): string {
  const cx = 1.62 * joint[0] - 0.31 * (p0[0] + p2[0]);
  const cy = 1.62 * joint[1] - 0.31 * (p0[1] + p2[1]);
  return `M ${p0[0].toFixed(1)} ${p0[1].toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
}

function footTickPath(
  ankle: StickJointPoint,
  toe: -1 | 0 | 1,
  len = 7.5
): string | null {
  if (toe === 0) return null;
  const dir = toe > 0 ? 1 : -1;
  return `M ${ankle[0].toFixed(1)} ${ankle[1].toFixed(1)} Q ${(ankle[0] + dir * len * 0.5).toFixed(1)} ${(ankle[1] + 0.8).toFixed(1)} ${(ankle[0] + dir * len).toFixed(1)} ${(ankle[1] - 0.5).toFixed(1)}`;
}

interface VectorCharacterProps {
  characterId: CharacterId;
  pose?: CharacterPose;
  bodyTurn?: number;
  headTurn?: HeadTurnValue;
  expression?: CharacterExpression;
  mouthViseme?: StickMouthViseme;
  crop?: CharacterCrop;
  cropBox?: CharacterCropBox;
  shirtColor?: string;
  strokeColor?: string;
  parts?: CharacterParts;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Pure Vector SVG Articulated Stick Figure System.
 * Supports Adult & Child proportions, Female Bow / Male No-Bow distinction,
 * 70 expressive poses, 21 facial expressions, lip-sync mouth visemes, and live joint dragging.
 */
export const VectorCharacter: React.FC<VectorCharacterProps> = ({
  characterId,
  pose = 'stand',
  bodyTurn = 0,
  headTurn = 0,
  expression = 'none',
  mouthViseme,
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
  const weightMul = Math.max(0.6, Math.min(1.6, parts.strokeWeight ?? 1));
  const strokeW = (parts.isKid ? 4.8 : 5.0) * weightMul;
  const headStrokeW = Math.max(3.6, strokeW * 0.9);
  const bowFill = parts.bowColor || shirtColor || ink;

  const skel = computeStickSkeleton(parts, pose, bodyTurn, headTurn);
  const b = getCharacterBounds(parts, crop, cropBox, pose, bodyTurn, headTurn);
  const viewBox = `${b.left} ${b.top} ${b.right - b.left} ${b.bottom - b.top}`;
  const allowOverflow = !cropBox && crop === 'full';

  const lFootTick = footTickPath(skel.lFoot, skel.lToe, skel.isKid ? 6.2 : 7.5);
  const rFootTick = footTickPath(skel.rFoot, skel.rToe, skel.isKid ? 6.2 : 7.5);

  const groundY = Math.max(skel.lFoot[1], skel.rFoot[1]) + 3;
  const showGroundShadow = crop === 'full' && groundY >= FLOOR_Y - 12;

  // Bow placement on upper crown of head (rotates gently with headAngleDeg and shifts slightly with headTurn)
  const bowSideOffset = skel.isBackHead
    ? 0
    : Math.max(-7, Math.min(7, -headTurn * 2.2)) + (skel.isKid ? 5.5 : 5);
  const bowAngle = skel.headAngleDeg + (skel.isBackHead ? 0 : 18);

  // Expressive stick face with 21 presets + optional dynamic lip-sync mouth override
  const renderStickFace = () => {
    if (skel.isBackHead) return null;
    const activeLipSync = mouthViseme !== undefined;
    if (expression === 'none' && !activeLipSync) return null;

    const faceShiftX = Math.max(-8, Math.min(8, headTurn * 2.8));
    const eyeGap = Math.abs(headTurn) === 2 ? 3.2 : 4.8;
    const eyeY = -2.2;
    const mouthY = 5.4;

    const renderLipSyncMouth = (v: StickMouthViseme) => {
      switch (v) {
        case 'closed':
          return <path d={`M -4 ${mouthY + 0.3} Q 0 ${mouthY + 0.9} 4 ${mouthY + 0.3}`} />;
        case 'slight':
          return (
            <path
              d={`M -4.2 ${mouthY - 0.6} Q 0 ${mouthY - 0.9} 4.2 ${mouthY - 0.6} Q 3.2 ${mouthY + 2.0} 0 ${mouthY + 2.0} Q -3.2 ${mouthY + 2.0} -4.2 ${mouthY - 0.6} Z`}
              fill={paper}
            />
          );
        case 'open':
          return (
            <g>
              <path
                d={`M -4.8 ${mouthY - 1.2} Q 0 ${mouthY - 1.6} 4.8 ${mouthY - 1.2} Q 4.3 ${mouthY + 4.0} 0 ${mouthY + 4.2} Q -4.3 ${mouthY + 4.0} -4.8 ${mouthY - 1.2} Z`}
                fill={ink}
              />
              <path
                d={`M -2.2 ${mouthY + 2.7} Q 0 ${mouthY + 1.5} 2.2 ${mouthY + 2.7}`}
                stroke={paper}
                strokeWidth="1.2"
              />
            </g>
          );
        case 'wide':
          return (
            <g>
              <path
                d={`M -6 ${mouthY - 1.8} Q 0 ${mouthY - 2.3} 6 ${mouthY - 1.8} Q 5.5 ${mouthY + 5.2} 0 ${mouthY + 5.5} Q -5.5 ${mouthY + 5.2} -6 ${mouthY - 1.8} Z`}
                fill={ink}
              />
              <path
                d={`M -2.8 ${mouthY + 3.6} Q 0 ${mouthY + 2.0} 2.8 ${mouthY + 3.6}`}
                stroke={paper}
                strokeWidth="1.4"
              />
            </g>
          );
        case 'round':
          return <ellipse cx="0" cy={mouthY + 1.2} rx="3.2" ry="3.7" fill={ink} />;
      }
    };

    const renderUpperFeatures = () => {
      switch (expression) {
        case 'none':
        case 'neutral':
        case 'happy':
        case 'talk':
          return (
            <>
              <circle cx={-eyeGap} cy={eyeY} r="1.4" fill={ink} stroke="none" />
              <circle cx={eyeGap} cy={eyeY} r="1.4" fill={ink} stroke="none" />
            </>
          );
        case 'laugh':
          return (
            <>
              <path d={`M ${-eyeGap - 1.9} ${eyeY + 0.6} Q ${-eyeGap} ${eyeY - 2.2} ${-eyeGap + 1.9} ${eyeY + 0.6}`} />
              <path d={`M ${eyeGap - 1.9} ${eyeY + 0.6} Q ${eyeGap} ${eyeY - 2.2} ${eyeGap + 1.9} ${eyeY + 0.6}`} />
            </>
          );
        case 'smile-blush':
          return (
            <>
              <path d={`M ${-eyeGap - 1.7} ${eyeY + 0.4} Q ${-eyeGap} ${eyeY - 1.6} ${-eyeGap + 1.7} ${eyeY + 0.4}`} />
              <path d={`M ${eyeGap - 1.7} ${eyeY + 0.4} Q ${eyeGap} ${eyeY - 1.6} ${eyeGap + 1.7} ${eyeY + 0.4}`} />
              <g stroke="#E11D48" strokeWidth="1.2" opacity="0.75">
                <line x1={-eyeGap - 2.4} y1={eyeY + 3.2} x2={-eyeGap - 1.1} y2={eyeY + 4.8} />
                <line x1={-eyeGap - 0.6} y1={eyeY + 3.2} x2={-eyeGap + 0.7} y2={eyeY + 4.8} />
                <line x1={eyeGap - 0.7} y1={eyeY + 3.2} x2={eyeGap + 0.6} y2={eyeY + 4.8} />
                <line x1={eyeGap + 1.1} y1={eyeY + 3.2} x2={eyeGap + 2.4} y2={eyeY + 4.8} />
              </g>
            </>
          );
        case 'smirk':
          return (
            <>
              <line x1={-eyeGap - 2.0} y1={eyeY - 2.6} x2={-eyeGap + 1.6} y2={eyeY - 3.6} strokeWidth="1.5" />
              <line x1={eyeGap - 1.6} y1={eyeY - 3.0} x2={eyeGap + 2.2} y2={eyeY - 4.2} strokeWidth="1.5" />
              <circle cx={-eyeGap + 0.5} cy={eyeY} r="1.4" fill={ink} stroke="none" />
              <circle cx={eyeGap + 0.5} cy={eyeY} r="1.4" fill={ink} stroke="none" />
            </>
          );
        case 'love':
          return (
            <g fill="#E11D48" stroke="none">
              <path
                d={`M ${-eyeGap} ${eyeY + 2.0} C ${-eyeGap - 2.8} ${eyeY + 0.1}, ${-eyeGap - 2.6} ${eyeY - 2.6}, ${-eyeGap} ${eyeY - 0.9} C ${-eyeGap + 2.6} ${eyeY - 2.6}, ${-eyeGap + 2.8} ${eyeY + 0.1}, ${-eyeGap} ${eyeY + 2.0} Z`}
              />
              <path
                d={`M ${eyeGap} ${eyeY + 2.0} C ${eyeGap - 2.8} ${eyeY + 0.1}, ${eyeGap - 2.6} ${eyeY - 2.6}, ${eyeGap} ${eyeY - 0.9} C ${eyeGap + 2.6} ${eyeY - 2.6}, ${eyeGap + 2.8} ${eyeY + 0.1}, ${eyeGap} ${eyeY + 2.0} Z`}
              />
            </g>
          );
        case 'starry':
          return (
            <g stroke={ink} strokeWidth="1.5">
              <line x1={-eyeGap} y1={eyeY - 2.6} x2={-eyeGap} y2={eyeY + 2.6} />
              <line x1={-eyeGap - 2.6} y1={eyeY} x2={-eyeGap + 2.6} y2={eyeY} />
              <line x1={-eyeGap - 1.5} y1={eyeY - 1.5} x2={-eyeGap + 1.5} y2={eyeY + 1.5} strokeWidth="1.1" />
              <line x1={-eyeGap + 1.5} y1={eyeY - 1.5} x2={-eyeGap - 1.5} y2={eyeY + 1.5} strokeWidth="1.1" />
              <line x1={eyeGap} y1={eyeY - 2.6} x2={eyeGap} y2={eyeY + 2.6} />
              <line x1={eyeGap - 2.6} y1={eyeY} x2={eyeGap + 2.6} y2={eyeY} />
              <line x1={eyeGap - 1.5} y1={eyeY - 1.5} x2={eyeGap + 1.5} y2={eyeY + 1.5} strokeWidth="1.1" />
              <line x1={eyeGap + 1.5} y1={eyeY - 1.5} x2={eyeGap - 1.5} y2={eyeY + 1.5} strokeWidth="1.1" />
            </g>
          );
        case 'wink':
          return (
            <>
              <circle cx={-eyeGap} cy={eyeY} r="1.4" fill={ink} stroke="none" />
              <path d={`M ${eyeGap - 2.1} ${eyeY + 0.2} Q ${eyeGap} ${eyeY - 2.2} ${eyeGap + 2.1} ${eyeY + 0.2}`} />
            </>
          );
        case 'surprised':
          return (
            <>
              <path d={`M ${-eyeGap - 1.6} ${eyeY - 3.8} Q ${-eyeGap} ${eyeY - 5.2} ${-eyeGap + 1.6} ${eyeY - 3.8}`} strokeWidth="1.4" />
              <path d={`M ${eyeGap - 1.6} ${eyeY - 3.8} Q ${eyeGap} ${eyeY - 5.2} ${eyeGap + 1.6} ${eyeY - 3.8}`} strokeWidth="1.4" />
              <circle cx={-eyeGap} cy={eyeY - 0.3} r="1.8" fill={ink} stroke="none" />
              <circle cx={eyeGap} cy={eyeY - 0.3} r="1.8" fill={ink} stroke="none" />
            </>
          );
        case 'shocked':
          return (
            <>
              <path d={`M ${-eyeGap - 1.8} ${eyeY - 4.4} Q ${-eyeGap} ${eyeY - 6.0} ${-eyeGap + 1.8} ${eyeY - 4.4}`} strokeWidth="1.5" />
              <path d={`M ${eyeGap - 1.8} ${eyeY - 4.4} Q ${eyeGap} ${eyeY - 6.0} ${eyeGap + 1.8} ${eyeY - 4.4}`} strokeWidth="1.5" />
              <circle cx={-eyeGap} cy={eyeY - 0.2} r="2.7" fill={paper} strokeWidth="1.5" />
              <circle cx={eyeGap} cy={eyeY - 0.2} r="2.7" fill={paper} strokeWidth="1.5" />
              <circle cx={-eyeGap} cy={eyeY - 0.2} r="0.9" fill={ink} stroke="none" />
              <circle cx={eyeGap} cy={eyeY - 0.2} r="0.9" fill={ink} stroke="none" />
            </>
          );
        case 'scared':
          return (
            <>
              <path d={`M ${-eyeGap - 2.1} ${eyeY - 2.6} Q ${-eyeGap} ${eyeY - 4.4} ${-eyeGap + 1.5} ${eyeY - 4.0}`} strokeWidth="1.5" />
              <path d={`M ${eyeGap - 1.5} ${eyeY - 4.0} Q ${eyeGap} ${eyeY - 4.4} ${eyeGap + 2.1} ${eyeY - 2.6}`} strokeWidth="1.5" />
              <circle cx={-eyeGap} cy={eyeY} r="2.2" fill={paper} strokeWidth="1.4" />
              <circle cx={eyeGap} cy={eyeY} r="2.2" fill={paper} strokeWidth="1.4" />
              <circle cx={-eyeGap} cy={eyeY} r="0.9" fill={ink} stroke="none" />
              <circle cx={eyeGap} cy={eyeY} r="0.9" fill={ink} stroke="none" />
              <path
                d={`M ${eyeGap + 4.4} ${eyeY - 5.2} Q ${eyeGap + 6.0} ${eyeY - 2.4} ${eyeGap + 4.4} ${eyeY - 1.6} Q ${eyeGap + 2.8} ${eyeY - 2.4} ${eyeGap + 4.4} ${eyeY - 5.2} Z`}
                fill="#38BDF8"
                stroke={ink}
                strokeWidth="1.0"
              />
            </>
          );
        case 'sad':
          return (
            <>
              <path d={`M ${-eyeGap - 2.0} ${eyeY - 2.2} L ${-eyeGap + 1.6} ${eyeY - 4.0}`} strokeWidth="1.5" />
              <path d={`M ${eyeGap - 1.6} ${eyeY - 4.0} L ${eyeGap + 2.0} ${eyeY - 2.2}`} strokeWidth="1.5" />
              <circle cx={-eyeGap} cy={eyeY + 0.2} r="1.4" fill={ink} stroke="none" />
              <circle cx={eyeGap} cy={eyeY + 0.2} r="1.4" fill={ink} stroke="none" />
            </>
          );
        case 'cry':
          return (
            <>
              <path d={`M ${-eyeGap - 2.0} ${eyeY - 2.2} L ${-eyeGap + 1.5} ${eyeY - 3.8}`} strokeWidth="1.5" />
              <path d={`M ${eyeGap - 1.5} ${eyeY - 3.8} L ${eyeGap + 2.0} ${eyeY - 2.2}`} strokeWidth="1.5" />
              <path d={`M ${-eyeGap - 1.8} ${eyeY + 0.2} Q ${-eyeGap} ${eyeY - 1.4} ${-eyeGap + 1.8} ${eyeY + 0.2}`} />
              <path d={`M ${eyeGap - 1.8} ${eyeY + 0.2} Q ${eyeGap} ${eyeY - 1.4} ${eyeGap + 1.8} ${eyeY + 0.2}`} />
              <path
                d={`M ${-eyeGap - 0.5} ${eyeY + 1.2} Q ${-eyeGap - 1.2} ${eyeY + 5.2} ${-eyeGap - 0.8} ${eyeY + 7.4}`}
                stroke="#0284C7"
                strokeWidth="1.8"
              />
              <path
                d={`M ${eyeGap + 0.5} ${eyeY + 1.2} Q ${eyeGap + 1.2} ${eyeY + 5.2} ${eyeGap + 0.8} ${eyeY + 7.4}`}
                stroke="#0284C7"
                strokeWidth="1.8"
              />
            </>
          );
        case 'angry':
          return (
            <>
              <path d={`M ${-eyeGap - 2.2} ${eyeY - 4.0} L ${-eyeGap + 1.8} ${eyeY - 2.0}`} strokeWidth="1.8" />
              <path d={`M ${eyeGap - 1.8} ${eyeY - 2.0} L ${eyeGap + 2.2} ${eyeY - 4.0}`} strokeWidth="1.8" />
              <circle cx={-eyeGap} cy={eyeY + 0.2} r="1.4" fill={ink} stroke="none" />
              <circle cx={eyeGap} cy={eyeY + 0.2} r="1.4" fill={ink} stroke="none" />
            </>
          );
        case 'furious':
          return (
            <>
              <path d={`M ${-eyeGap - 2.5} ${eyeY - 4.4} L ${-eyeGap + 2.0} ${eyeY - 1.4}`} strokeWidth="2.0" />
              <path d={`M ${eyeGap - 2.0} ${eyeY - 1.4} L ${eyeGap + 2.5} ${eyeY - 4.4}`} strokeWidth="2.0" />
              <circle cx={-eyeGap} cy={eyeY + 0.4} r="1.6" fill={ink} stroke="none" />
              <circle cx={eyeGap} cy={eyeY + 0.4} r="1.6" fill={ink} stroke="none" />
              <g stroke="#DC2626" strokeWidth="1.3">
                <path d={`M ${eyeGap + 2.4} ${eyeY - 6.6} Q ${eyeGap + 3.8} ${eyeY - 5.2} ${eyeGap + 5.2} ${eyeY - 6.4}`} />
                <path d={`M ${eyeGap + 2.6} ${eyeY - 3.6} Q ${eyeGap + 4.0} ${eyeY - 4.8} ${eyeGap + 5.4} ${eyeY - 3.8}`} />
              </g>
            </>
          );
        case 'think':
          return (
            <>
              <line x1={-eyeGap - 1.8} y1={eyeY - 3.2} x2={-eyeGap + 1.8} y2={eyeY - 3.2} strokeWidth="1.5" />
              <line x1={eyeGap - 1.8} y1={eyeY - 4.6} x2={eyeGap + 1.8} y2={eyeY - 4.6} strokeWidth="1.5" />
              <circle cx={-eyeGap + 0.9} cy={eyeY} r="1.3" fill={ink} stroke="none" />
              <circle cx={eyeGap + 0.9} cy={eyeY} r="1.3" fill={ink} stroke="none" />
            </>
          );
        case 'confused':
          return (
            <>
              <path d={`M ${-eyeGap - 1.8} ${eyeY - 3.0} L ${-eyeGap + 1.8} ${eyeY - 3.4}`} strokeWidth="1.5" />
              <path d={`M ${eyeGap - 1.6} ${eyeY - 4.4} Q ${eyeGap} ${eyeY - 6.0} ${eyeGap + 1.8} ${eyeY - 4.4}`} strokeWidth="1.5" />
              <circle cx={-eyeGap} cy={eyeY} r="1.3" fill={ink} stroke="none" />
              <circle cx={eyeGap} cy={eyeY - 0.5} r="1.6" fill={ink} stroke="none" />
            </>
          );
        case 'sleepy':
          return (
            <>
              <path d={`M ${-eyeGap - 2.0} ${eyeY - 0.2} Q ${-eyeGap} ${eyeY + 1.6} ${-eyeGap + 2.0} ${eyeY - 0.2}`} />
              <path d={`M ${eyeGap - 2.0} ${eyeY - 0.2} Q ${eyeGap} ${eyeY + 1.6} ${eyeGap + 2.0} ${eyeY - 0.2}`} />
            </>
          );
        case 'dizzy':
          return (
            <g stroke={ink} strokeWidth="1.6">
              <line x1={-eyeGap - 1.8} y1={eyeY - 1.8} x2={-eyeGap + 1.8} y2={eyeY + 1.8} />
              <line x1={-eyeGap + 1.8} y1={eyeY - 1.8} x2={-eyeGap - 1.8} y2={eyeY + 1.8} />
              <line x1={eyeGap - 1.8} y1={eyeY - 1.8} x2={eyeGap + 1.8} y2={eyeY + 1.8} />
              <line x1={eyeGap + 1.8} y1={eyeY - 1.8} x2={eyeGap - 1.8} y2={eyeY + 1.8} />
            </g>
          );
      }
    };

    const renderStaticMouth = () => {
      switch (expression) {
        case 'none':
          return null;
        case 'neutral':
          return <line x1="-3.2" y1={mouthY} x2="3.2" y2={mouthY} />;
        case 'happy':
        case 'wink':
        case 'smile-blush':
          return <path d={`M -4.2 ${mouthY - 0.8} Q 0 ${mouthY + 4.2} 4.2 ${mouthY - 0.8}`} />;
        case 'smirk':
          return <path d={`M -3.5 ${mouthY + 0.6} Q 1 ${mouthY + 2.4} 4.6 ${mouthY - 1.2}`} />;
        case 'laugh':
        case 'love':
        case 'starry':
          return (
            <path
              d={`M -5 ${mouthY - 1.0} Q 0 ${mouthY + 5.6} 5 ${mouthY - 1.0} Z`}
              fill={ink}
            />
          );
        case 'talk':
          return (
            <path
              d={`M -4.4 ${mouthY - 1.0} Q 0 ${mouthY - 1.4} 4.4 ${mouthY - 1.0} Q 3.8 ${mouthY + 3.8} 0 ${mouthY + 3.8} Q -3.8 ${mouthY + 3.8} -4.4 ${mouthY - 1.0} Z`}
              fill={ink}
            />
          );
        case 'surprised':
          return <ellipse cx="0" cy={mouthY + 1.0} rx="2.6" ry="3.2" />;
        case 'shocked':
          return <ellipse cx="0" cy={mouthY + 1.2} rx="3.6" ry="4.5" fill={ink} />;
        case 'scared':
          return (
            <path
              d={`M -4.6 ${mouthY + 1.6} L -2.3 ${mouthY + 0.1} L 0 ${mouthY + 1.8} L 2.3 ${mouthY + 0.1} L 4.6 ${mouthY + 1.6}`}
            />
          );
        case 'sad':
        case 'cry':
          return <path d={`M -4 ${mouthY + 2.6} Q 0 ${mouthY - 1.8} 4 ${mouthY + 2.6}`} />;
        case 'angry':
          return <path d={`M -4.2 ${mouthY + 2.2} Q 0 ${mouthY - 1.6} 4.2 ${mouthY + 2.2}`} />;
        case 'furious':
          return (
            <path
              d={`M -5.2 ${mouthY + 3.4} Q 0 ${mouthY - 2.6} 5.2 ${mouthY + 3.4} Q 0 ${mouthY + 2.0} -5.2 ${mouthY + 3.4} Z`}
              fill={ink}
            />
          );
        case 'think':
          return <path d={`M -3.2 ${mouthY + 0.5} Q 0 ${mouthY - 0.6} 3.2 ${mouthY + 0.8}`} />;
        case 'confused':
          return (
            <path
              d={`M -4.2 ${mouthY + 0.8} Q -2 ${mouthY - 0.9} 0 ${mouthY + 0.8} Q 2 ${mouthY + 2.4} 4.2 ${mouthY + 0.5}`}
            />
          );
        case 'sleepy':
          return <ellipse cx="0" cy={mouthY + 0.8} rx="1.9" ry="2.2" fill={ink} />;
        case 'dizzy':
          return (
            <path
              d={`M -4.2 ${mouthY + 1.0} Q -2 ${mouthY + 2.6} 0 ${mouthY + 0.8} Q 2 ${mouthY - 1.0} 4.2 ${mouthY + 1.0}`}
            />
          );
      }
    };

    return (
      <g
        transform={`translate(${skel.head[0].toFixed(1)} ${skel.head[1].toFixed(1)}) rotate(${skel.headAngleDeg.toFixed(1)}) translate(${faceShiftX.toFixed(1)} 0)`}
        stroke={ink}
        strokeWidth={1.85}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      >
        {renderUpperFeatures()}
        {activeLipSync ? renderLipSyncMouth(mouthViseme) : renderStaticMouth()}
      </g>
    );
  };

  // Hair bow distinguishing Female (Adult or Child)
  const renderBow = () => {
    if (!skel.hasBow) return null;
    const isDarkBow = bowFill.toLowerCase() !== '#ffffff';
    const bowScale = skel.isKid ? 1.02 : 0.96;
    const rad = (bowAngle * Math.PI) / 180;
    const bx = skel.head[0] + Math.sin(rad) * (skel.headR - 1.5) + bowSideOffset * Math.cos(rad);
    const by = skel.head[1] - Math.cos(rad) * (skel.headR - 1.5) + bowSideOffset * Math.sin(rad);

    return (
      <g
        transform={`translate(${bx.toFixed(1)} ${by.toFixed(1)}) rotate(${bowAngle.toFixed(1)}) scale(${bowScale})`}
      >
        {/* Ribbon tails */}
        <path
          d="M -1.5 1.5 L -5.5 8.5 M 1.5 1.5 L 5.5 8.5"
          stroke={isDarkBow ? bowFill : ink}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* Left & right bow loops */}
        <path
          d="M -1.5 0 C -8.5 -8.5, -14.5 -3, -12.5 3 C -10.5 7, -4.5 3.5, -1.5 1 Z"
          fill={bowFill}
          stroke={ink}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M 1.5 0 C 8.5 -8.5, 14.5 -3, 12.5 3 C 10.5 7, 4.5 3.5, 1.5 1 Z"
          fill={bowFill}
          stroke={ink}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Center knot */}
        <circle
          cx="0"
          cy="0.5"
          r="2.8"
          fill={isDarkBow ? paper : bowFill}
          stroke={ink}
          strokeWidth="1.9"
        />
      </g>
    );
  };

  const spinePath = `M ${skel.hip[0].toFixed(1)} ${skel.hip[1].toFixed(1)} Q ${skel.spineCtrl[0].toFixed(1)} ${skel.spineCtrl[1].toFixed(1)} ${skel.shoulder[0].toFixed(1)} ${skel.shoulder[1].toFixed(1)} L ${skel.neckTop[0].toFixed(1)} ${skel.neckTop[1].toFixed(1)}`;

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
      {showGroundShadow && (
        <ellipse
          cx={skel.hip[0]}
          cy={FLOOR_Y + 3}
          rx={Math.max(18, Math.min(44, Math.abs(skel.rFoot[0] - skel.lFoot[0]) * 0.55 + 14))}
          ry="4.2"
          fill={ink}
          opacity="0.09"
        />
      )}

      {/* Back limbs (left arm & left leg) */}
      <g stroke={ink} strokeWidth={strokeW} strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d={curvedLimbPath(skel.hip, skel.lKnee, skel.lFoot)} />
        {lFootTick && <path d={lFootTick} strokeWidth={strokeW * 0.9} />}
        <path d={curvedLimbPath(skel.shoulder, skel.lElbow, skel.lHand)} />
      </g>

      {/* Spine & Neck */}
      <path
        d={spinePath}
        stroke={ink}
        strokeWidth={strokeW * 1.04}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      {/* Front leg */}
      <g stroke={ink} strokeWidth={strokeW} strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d={curvedLimbPath(skel.hip, skel.rKnee, skel.rFoot)} />
        {rFootTick && <path d={rFootTick} strokeWidth={strokeW * 0.9} />}
      </g>

      {/* Head circle (clean white interior so limbs crossing behind look crisp) */}
      <circle
        cx={skel.head[0]}
        cy={skel.head[1]}
        r={skel.headR}
        fill={paper}
        stroke={ink}
        strokeWidth={headStrokeW}
      />

      {/* Optional expression & Hair bow */}
      {renderStickFace()}
      {renderBow()}

      {/* Front arm drawn after head so hands touching chin/head/salute read cleanly */}
      <path
        d={curvedLimbPath(skel.shoulder, skel.rElbow, skel.rHand)}
        stroke={ink}
        strokeWidth={strokeW}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
};
