import React from 'react';
import {
  CharacterCrop,
  CharacterCropBox,
  CharacterExpression,
  CharacterEyewearId,
  CharacterHandPropId,
  CharacterHeadwearId,
  CharacterId,
  CharacterLimbStyle,
  CharacterParts,
  CharacterPose,
  HeadTurnValue,
  MouthAnchor,
  MouthAngleKey,
  MouthPack,
  StickJointPoint,
  StickMouthViseme,
  StickRigPose,
} from '../../types/storyboard';
import { resolveCharacterParts } from '../../data/characterParts';
import { getStickPoseMeta } from '../../data/stickPoses';
import {
  BUILTIN_MOUTH_PACKS,
  mapHeadTurnToMouthAngle,
  resolveMouthVariant,
} from '../../utils/mouthPacks';
import { MouthGraphicG } from './MouthGraphic';
import {
  MEO_MAP_MOUTH_PACK,
  MEO_MAP_MOUTH_PACK_ID,
} from '../../data/meoMapCharacter';
import {
  CatArmG,
  CatHeadBaseG,
  CatHoodieTorsoG,
  CatLegG,
  CatStaticMouthG,
  CatTailG,
  CatUpperFaceG,
} from './MeoMapRigLayers';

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
  {
    id: 'meo-map',
    name: 'Mèo Mập (Hoodie đỏ)',
    role: 'Khớp Chibi · 12 khẩu hình',
    defaultShirt: '#E11D2E',
    defaultPose: 'wave',
    heightRatio: 0.72,
    aspect: 0.86,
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
  | 'rFoot'
  | 'tailMid'
  | 'tailTip';

/** Fixed bone lengths for Chibi Mèo Mập to prevent rubbery stretching across all poses and drags. */
export const CAT_BONE_LENGTHS = {
  upperArm: 16.5,
  forearm: 15.0,
  thigh: 16.5,
  calf: 16.5,
  tailSeg1: 18.0,
  tailSeg2: 17.0,
} as const;

export interface CatTailPreset {
  id: string;
  label: string;
  tailMid: StickJointPoint;
  tailTip: StickJointPoint;
}

/** Local offsets from tailBase (assuming default facing right, tail behind to the left). */
export const CAT_TAIL_PRESETS: CatTailPreset[] = [
  { id: 'happy', label: 'Vểnh vui', tailMid: [-16, -6], tailTip: [-22, -22] },
  { id: 'upright', label: 'Dựng đứng', tailMid: [-14, -11], tailTip: [-13, -28] },
  { id: 'curl', label: 'Uốn cong', tailMid: [-17, -5], tailTip: [-10, -20] },
  { id: 'flat', label: 'Duỗi ngang', tailMid: [-18, 0], tailTip: [-35, -3] },
  { id: 'droop', label: 'Rũ buồn', tailMid: [-15, 10], tailTip: [-24, 24] },
  { id: 'wag-right', label: 'Vẫy phải', tailMid: [15, -10], tailTip: [25, -24] },
];

export function getDefaultCatTailOffsets(pose?: CharacterPose): {
  tailMid: StickJointPoint;
  tailTip: StickJointPoint;
} {
  if (pose && (pose.includes('sad') || pose.includes('cry') || pose.includes('tired') || pose.includes('sleep'))) {
    return { tailMid: [-15, 10], tailTip: [-24, 24] };
  }
  if (pose && (pose.includes('angry') || pose.includes('furious') || pose.includes('shock'))) {
    return { tailMid: [-14, -11], tailTip: [-13, -28] };
  }
  if (pose && (pose.includes('run') || pose.includes('walk') || pose.includes('sprint'))) {
    return { tailMid: [-18, -1], tailTip: [-34, -6] };
  }
  return { tailMid: [-16, -6], tailTip: [-22, -22] };
}

/**
 * Projects `child` onto the circle of exact radius `length` around `parent`,
 * keeping the joint rotation angle while guaranteeing fixed bone length (no stretch).
 */
export function constrainBoneLength(
  parent: StickJointPoint,
  child: StickJointPoint,
  length: number,
  fallbackDir: StickJointPoint = [0, 1]
): StickJointPoint {
  const dx = child[0] - parent[0];
  const dy = child[1] - parent[1];
  const d = Math.hypot(dx, dy);
  if (d < 0.001) {
    const fl = Math.hypot(fallbackDir[0], fallbackDir[1]) || 1;
    return [
      parent[0] + (fallbackDir[0] / fl) * length,
      parent[1] + (fallbackDir[1] / fl) * length,
    ];
  }
  const s = length / d;
  return [parent[0] + dx * s, parent[1] + dy * s];
}

export interface ComputedStickSkeleton {
  isKid: boolean;
  hasBow: boolean;
  isCat: boolean;
  headR: number;
  head: StickJointPoint;
  neckTop: StickJointPoint;
  shoulder: StickJointPoint;
  lShoulder: StickJointPoint;
  rShoulder: StickJointPoint;
  hip: StickJointPoint;
  lHip: StickJointPoint;
  rHip: StickJointPoint;
  tailBase: StickJointPoint;
  tailMid: StickJointPoint;
  tailTip: StickJointPoint;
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
  legScaleX: number;
  legScaleY: number;
  armScale: number;
  torsoScale: number;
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
  const isCat = Boolean(parts.isCat);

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

  let hip: StickJointPoint;
  let lHip: StickJointPoint;
  let rHip: StickJointPoint;
  let shoulder: StickJointPoint;
  let lShoulder: StickJointPoint;
  let rShoulder: StickJointPoint;
  let lElbow: StickJointPoint;
  let lHand: StickJointPoint;
  let rElbow: StickJointPoint;
  let rHand: StickJointPoint;
  let lKnee: StickJointPoint;
  let lFoot: StickJointPoint;
  let rKnee: StickJointPoint;
  let rFoot: StickJointPoint;
  let legScaleX: number;
  let legScaleY: number;
  let armScale: number;
  let torsoScale: number;
  let spineCtrl: StickJointPoint;
  let head: StickJointPoint;
  let neckTop: StickJointPoint;
  let headR: number;
  let headAngleDeg: number;

  if (isCat) {
    // True Chibi 2-head-tall proportions for Mèo Mập (Head ≈ 45–50% of total height)
    legScaleX = 0.50;
    legScaleY = 0.36;
    torsoScale = 0.50;
    armScale = 0.44;
    headR = 29.0;
    const neckGap = 24.5;

    hip = [xAnchor, yAnchor + (merged.hip[1] - yAnchor) * legScaleY];

    // Short, plump torso vector from hip -> collar center
    const rawSdx = merged.shoulder[0] - merged.hip[0];
    const rawSdy = merged.shoulder[1] - merged.hip[1];
    shoulder = [
      hip[0] + rawSdx * torsoScale * bodyScaleX,
      hip[1] + rawSdy * torsoScale,
    ];

    const sdx = shoulder[0] - hip[0];
    const sdy = shoulder[1] - hip[1];
    const sLen = Math.max(1, Math.hypot(sdx, sdy));
    const ux = sdx / sLen;
    const uy = sdy / sLen;
    const nx = -uy; // right perpendicular when upright (0,-1 -> 1,0)
    const ny = ux;

    const bend = merged.spineBend * torsoScale * (bodyScaleX < 0 ? -1 : 1);
    spineCtrl = [
      (hip[0] + shoulder[0]) / 2 + nx * bend,
      (hip[1] + shoulder[1]) / 2 + ny * bend,
    ];

    // Lowered & widened shoulder pivots on the red hoodie chest sides (NOT at the neck!)
    const shoulderDrop = 10.5;
    const shoulderHalfW = 19.5 * bodyScaleX;
    lShoulder = [
      shoulder[0] - ux * shoulderDrop - nx * shoulderHalfW,
      shoulder[1] - uy * shoulderDrop - ny * shoulderHalfW,
    ];
    rShoulder = [
      shoulder[0] - ux * shoulderDrop + nx * shoulderHalfW,
      shoulder[1] - uy * shoulderDrop + ny * shoulderHalfW,
    ];

    // Widened hip sockets for stubby chubby legs
    const hipHalfW = 8.5 * bodyScaleX;
    lHip = [hip[0] - nx * hipHalfW, hip[1] - ny * hipHalfW];
    rHip = [hip[0] + nx * hipHalfW, hip[1] + ny * hipHalfW];

    const lockBoneLength = parts.lockBoneLength !== false;

    // Short stubby arms projected from the lowered/widened hoodie shoulders
    const mapArm = (pt: StickJointPoint, pivot: StickJointPoint): StickJointPoint => [
      pivot[0] + (pt[0] - merged.shoulder[0]) * armScale * bodyScaleX,
      pivot[1] + (pt[1] - merged.shoulder[1]) * armScale,
    ];
    const lElbowRaw = mapArm(merged.lElbow, lShoulder);
    const lHandRaw = mapArm(merged.lHand, lShoulder);
    lElbow = lockBoneLength
      ? constrainBoneLength(lShoulder, lElbowRaw, CAT_BONE_LENGTHS.upperArm, [-0.5, 0.86])
      : lElbowRaw;
    lHand = lockBoneLength
      ? constrainBoneLength(lElbow, lHandRaw, CAT_BONE_LENGTHS.forearm, [-0.15, 0.98])
      : lHandRaw;

    const rElbowRaw = mapArm(merged.rElbow, rShoulder);
    const rHandRaw = mapArm(merged.rHand, rShoulder);
    rElbow = lockBoneLength
      ? constrainBoneLength(rShoulder, rElbowRaw, CAT_BONE_LENGTHS.upperArm, [0.5, 0.86])
      : rElbowRaw;
    rHand = lockBoneLength
      ? constrainBoneLength(rElbow, rHandRaw, CAT_BONE_LENGTHS.forearm, [0.15, 0.98])
      : rHandRaw;

    // Short stubby legs projected from widened hip sockets
    const mapLeg = (pt: StickJointPoint, pivot: StickJointPoint): StickJointPoint => [
      pivot[0] + (pt[0] - merged.hip[0]) * legScaleX * bodyScaleX,
      pivot[1] + (pt[1] - merged.hip[1]) * legScaleY,
    ];
    const lKneeRaw = mapLeg(merged.lKnee, lHip);
    const lFootRaw = mapLeg(merged.lFoot, lHip);
    lKnee = lockBoneLength
      ? constrainBoneLength(lHip, lKneeRaw, CAT_BONE_LENGTHS.thigh, [-0.25, 0.96])
      : lKneeRaw;
    lFoot = lockBoneLength
      ? constrainBoneLength(lKnee, lFootRaw, CAT_BONE_LENGTHS.calf, [-0.08, 0.99])
      : lFootRaw;

    const rKneeRaw = mapLeg(merged.rKnee, rHip);
    const rFootRaw = mapLeg(merged.rFoot, rHip);
    rKnee = lockBoneLength
      ? constrainBoneLength(rHip, rKneeRaw, CAT_BONE_LENGTHS.thigh, [0.25, 0.96])
      : rKneeRaw;
    rFoot = lockBoneLength
      ? constrainBoneLength(rKnee, rFootRaw, CAT_BONE_LENGTHS.calf, [0.08, 0.99])
      : rFootRaw;

    // Enlarged Chibi head seated snugly onto the red hoodie collar
    head = [
      shoulder[0] + ux * neckGap + (merged.headDx || 0) * 0.65 * (bodyScaleX < 0 ? -1 : 1),
      shoulder[1] + uy * neckGap + (merged.headDy || 0) * 0.65,
    ];

    const hdx = head[0] - shoulder[0];
    const hdy = head[1] - shoulder[1];
    const hLen = Math.max(1, Math.hypot(hdx, hdy));
    neckTop = [
      head[0] - (hdx / hLen) * (headR - 2),
      head[1] - (hdy / hLen) * (headR - 2),
    ];
    headAngleDeg = (Math.atan2(hdx, -hdy) * 180) / Math.PI;
  } else {
    legScaleX = kidScaleX;
    legScaleY = kidScaleY;
    armScale = kidScaleX;
    torsoScale = kidScaleY;

    const xf = (pt: StickJointPoint): StickJointPoint => {
      const dx = (pt[0] - xAnchor) * kidScaleX * bodyScaleX;
      const dy = (pt[1] - yAnchor) * kidScaleY;
      return [xAnchor + dx, yAnchor + dy];
    };

    hip = xf(merged.hip);
    lHip = hip;
    rHip = hip;
    shoulder = xf(merged.shoulder);
    lShoulder = shoulder;
    rShoulder = shoulder;
    lElbow = xf(merged.lElbow);
    lHand = xf(merged.lHand);
    rElbow = xf(merged.rElbow);
    rHand = xf(merged.rHand);
    lKnee = xf(merged.lKnee);
    lFoot = xf(merged.lFoot);
    rKnee = xf(merged.rKnee);
    rFoot = xf(merged.rFoot);

    // Spine normal & Bezier control point
    const sdx = shoulder[0] - hip[0];
    const sdy = shoulder[1] - hip[1];
    const sLen = Math.max(1, Math.hypot(sdx, sdy));
    const nx = -sdy / sLen;
    const ny = sdx / sLen;
    const bend = merged.spineBend * kidScaleY * (bodyScaleX < 0 ? -1 : 1);
    spineCtrl = [
      (hip[0] + shoulder[0]) / 2 + nx * bend,
      (hip[1] + shoulder[1]) / 2 + ny * bend,
    ];

    // Natural neck & head center projected along upper spine direction
    headR = isKid ? 18.6 : 16.2;
    const neckGap = isKid ? 24.5 : 26.5;
    const ux = sdx / sLen;
    const uy = sdy / sLen;
    head = [
      shoulder[0] + ux * neckGap + (merged.headDx || 0) * kidScaleX * (bodyScaleX < 0 ? -1 : 1),
      shoulder[1] + uy * neckGap + (merged.headDy || 0) * kidScaleY,
    ];

    // Neck top attaches cleanly to bottom edge of head circle
    const hdx = head[0] - shoulder[0];
    const hdy = head[1] - shoulder[1];
    const hLen = Math.max(1, Math.hypot(hdx, hdy));
    neckTop = [
      head[0] - (hdx / hLen) * (headR - 1),
      head[1] - (hdy / hLen) * (headR - 1),
    ];

    headAngleDeg = (Math.atan2(hdx, -hdy) * 180) / Math.PI;
  }

  const flipDir = bodyScaleX < 0 ? -1 : 1;

  // Articulated 3-point tail chain anchored to back of hip (fixed or free length per user toggle)
  const lockTailLength = parts.lockTailLength !== false;
  const tailDefaults = getDefaultCatTailOffsets(pose);
  const rawTailMid = custom.tailMid || baseRig.tailMid || tailDefaults.tailMid;
  const rawTailTip = custom.tailTip || baseRig.tailTip || tailDefaults.tailTip;
  const tailBase: StickJointPoint = isCat
    ? [hip[0] + (flipDir < 0 ? 13 : -13), hip[1] + 1]
    : hip;
  const rawTailMidPt: StickJointPoint = [
    tailBase[0] + rawTailMid[0] * flipDir,
    tailBase[1] + rawTailMid[1],
  ];
  const rawTailTipPt: StickJointPoint = [
    tailBase[0] + rawTailTip[0] * flipDir,
    tailBase[1] + rawTailTip[1],
  ];
  const tailMid: StickJointPoint = isCat
    ? lockTailLength
      ? constrainBoneLength(
          tailBase,
          rawTailMidPt,
          CAT_BONE_LENGTHS.tailSeg1,
          [flipDir < 0 ? 1 : -1, -0.35]
        )
      : rawTailMidPt
    : hip;
  const tailTip: StickJointPoint = isCat
    ? lockTailLength
      ? constrainBoneLength(
          tailMid,
          rawTailTipPt,
          CAT_BONE_LENGTHS.tailSeg2,
          [flipDir < 0 ? 0.35 : -0.35, -0.94]
        )
      : rawTailTipPt
    : hip;

  return {
    isKid,
    hasBow,
    isCat,
    headR,
    head,
    neckTop,
    shoulder,
    lShoulder,
    rShoulder,
    hip,
    lHip,
    rHip,
    tailBase,
    tailMid,
    tailTip,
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
    legScaleX,
    legScaleY,
    armScale,
    torsoScale,
  };
}

/**
 * Converts a delta in rendered SVG viewBox units back into normalized rig delta
 * so dragging joint pins on canvas moves joints 1:1 with cursor/finger.
 */
export function viewDeltaToRigDelta(
  dvx: number,
  dvy: number,
  skel: ComputedStickSkeleton,
  jointKey?: StickJointKey
): StickJointPoint {
  const signX = skel.bodyScaleX < 0 ? -1 : 1;
  const absBodyX = Math.max(0.45, Math.abs(skel.bodyScaleX));
  if (skel.isCat && jointKey) {
    if (jointKey === 'tailMid' || jointKey === 'tailTip') {
      return [dvx * signX, dvy];
    }
    if (
      jointKey === 'lHand' ||
      jointKey === 'rHand' ||
      jointKey === 'lElbow' ||
      jointKey === 'rElbow'
    ) {
      return [dvx / (skel.armScale * absBodyX * signX), dvy / skel.armScale];
    }
    if (
      jointKey === 'lFoot' ||
      jointKey === 'rFoot' ||
      jointKey === 'lKnee' ||
      jointKey === 'rKnee' ||
      jointKey === 'hip'
    ) {
      return [dvx / (skel.legScaleX * absBodyX * signX), dvy / skel.legScaleY];
    }
    if (jointKey === 'shoulder') {
      return [dvx / (skel.torsoScale * absBodyX * signX), dvy / skel.torsoScale];
    }
    if (jointKey === 'head') {
      return [dvx / (0.65 * signX), dvy / 0.65];
    }
  }
  const denomX = (skel.kidScaleX * skel.bodyScaleX) || 1;
  const denomY = skel.kidScaleY || 1;
  return [dvx / denomX, dvy / denomY];
}

/**
 * Solves 2-bone planar inverse kinematics (shoulder->elbow->hand or hip->knee->foot)
 * preserving the natural bend side of the previous mid-joint.
 */
export function computeTwoBoneIK(
  root: StickJointPoint,
  target: StickJointPoint,
  prevMid: StickJointPoint,
  l1: number,
  l2: number
): StickJointPoint {
  const dx = target[0] - root[0];
  const dy = target[1] - root[1];
  const d = Math.hypot(dx, dy);
  if (d < 1) return prevMid;

  const total = Math.max(2, l1 + l2);
  if (d >= total - 0.5) {
    const t = l1 / total;
    return [
      Math.round((root[0] + dx * t) * 10) / 10,
      Math.round((root[1] + dy * t) * 10) / 10,
    ];
  }

  const dEff = Math.max(Math.abs(l1 - l2) + 0.5, d);
  const a = (l1 * l1 - l2 * l2 + dEff * dEff) / (2 * dEff);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const ux = dx / d;
  const uy = dy / d;
  const px = -uy;
  const py = ux;
  const side = (prevMid[0] - root[0]) * px + (prevMid[1] - root[1]) * py >= 0 ? 1 : -1;

  return [
    Math.round((root[0] + a * ux + side * h * px) * 10) / 10,
    Math.round((root[1] + a * uy + side * h * py) * 10) / 10,
  ];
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
    const pad = skel.headR + (skel.isCat ? 16 : 18);
    return {
      left: Math.round(skel.head[0] - pad),
      top: Math.round(skel.head[1] - pad - (skel.hasBow || skel.isCat ? 10 : 0)),
      right: Math.round(skel.head[0] + pad),
      bottom: Math.round(skel.head[1] + pad + (skel.isCat ? 10 : 14)),
    };
  }

  if (crop === 'medium') {
    const pts: StickJointPoint[] = [
      skel.hip,
      skel.shoulder,
      skel.lShoulder,
      skel.rShoulder,
      skel.lElbow,
      skel.lHand,
      skel.rElbow,
      skel.rHand,
      [
        skel.head[0] - skel.headR - (skel.isCat ? 10 : 8),
        skel.head[1] - skel.headR - (skel.hasBow || skel.isCat ? 12 : 4),
      ],
      [skel.head[0] + skel.headR + (skel.isCat ? 10 : 8), skel.head[1] + skel.headR],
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

  const propScale = Math.max(0.75, Math.min(1.4, parts.propScale ?? 1));
  const eyewear = parts.eyewear || 'none';
  const headwear = parts.headwear || 'none';
  const rProp = parts.rightHandProp || 'none';
  const lProp = parts.leftHandProp || 'none';

  const allPts: StickJointPoint[] = [
    skel.hip,
    skel.lHip,
    skel.rHip,
    skel.shoulder,
    skel.lShoulder,
    skel.rShoulder,
    skel.spineCtrl,
    skel.lElbow,
    skel.lHand,
    skel.rElbow,
    skel.rHand,
    skel.lKnee,
    skel.lFoot,
    skel.rKnee,
    skel.rFoot,
    [skel.head[0] - skel.headR - (skel.isCat ? 12 : 6), skel.head[1] - skel.headR - (skel.hasBow || skel.isCat ? 12 : 4)],
    [skel.head[0] + skel.headR + (skel.isCat ? 12 : 6), skel.head[1] + skel.headR + 4],
    ...(skel.isCat
      ? ([
          skel.tailBase,
          [skel.tailMid[0] - 9, skel.tailMid[1] - 9],
          [skel.tailMid[0] + 9, skel.tailMid[1] + 9],
          [skel.tailTip[0] - 9, skel.tailTip[1] - 9],
          [skel.tailTip[0] + 9, skel.tailTip[1] + 9],
          [skel.hip[0] - 32, skel.hip[1] - 20],
          [skel.hip[0] + 32, skel.hip[1] + 12],
        ] as StickJointPoint[])
      : []),
  ];

  if (headwear !== 'none') {
    const hatTop =
      headwear === 'nonla' || headwear === 'chef' || headwear === 'crown'
        ? 24
        : headwear === 'cowboy' || headwear === 'sunhat' || headwear === 'fedora'
          ? 20
          : 15;
    const hatSide =
      headwear === 'sunhat' || headwear === 'nonla'
        ? 30
        : headwear === 'cowboy' || headwear === 'fedora'
          ? 24
          : 20;
    allPts.push(
      [skel.head[0] - hatSide, skel.head[1] - skel.headR - hatTop],
      [skel.head[0] + hatSide, skel.head[1] - skel.headR - hatTop]
    );
  }
  if (eyewear !== 'none') {
    allPts.push([skel.head[0] - skel.headR - 7, skel.head[1]], [skel.head[0] + skel.headR + 7, skel.head[1]]);
  }

  const pushPropPts = (prop: CharacterHandPropId, hand: StickJointPoint, elbow: StickJointPoint) => {
    if (prop === 'none') return;
    const dx = hand[0] - elbow[0];
    const dy = hand[1] - elbow[1];
    const len = Math.max(1, Math.hypot(dx, dy));
    const ux = dx / len;
    const uy = dy / len;
    const s = propScale * (skel.isKid ? 0.85 : 1);

    if (prop === 'umbrella') {
      allPts.push([hand[0] - 34 * s, hand[1] - 66 * s], [hand[0] + 34 * s, hand[1] - 66 * s]);
    } else if (prop === 'cane') {
      allPts.push([hand[0] - 10 * s, hand[1] + 54 * s], [hand[0] + 10 * s, hand[1] + 54 * s]);
    } else if (prop === 'briefcase' || prop === 'bag') {
      allPts.push([hand[0] - 16 * s, hand[1] + 26 * s], [hand[0] + 16 * s, hand[1] + 26 * s]);
    } else if (prop === 'barbell') {
      const bdx = skel.rHand[0] - skel.lHand[0];
      const bdy = skel.rHand[1] - skel.lHand[1];
      const blen = Math.max(1, Math.hypot(bdx, bdy));
      const bux = bdx / blen;
      const buy = bdy / blen;
      allPts.push(
        [skel.lHand[0] - bux * 26 * s, skel.lHand[1] - buy * 26 * s - 14 * s],
        [skel.rHand[0] + bux * 26 * s, skel.rHand[1] + buy * 26 * s + 14 * s]
      );
    } else {
      const reach =
        prop === 'sword' || prop === 'rifle'
          ? 44 * s
          : prop === 'baton' || prop === 'gun' || prop === 'flashlight'
            ? 28 * s
            : 20 * s;
      allPts.push(
        [hand[0] + ux * reach, hand[1] + uy * reach],
        [hand[0] - 12 * s, hand[1] - 12 * s],
        [hand[0] + 12 * s, hand[1] + 12 * s]
      );
    }
  };
  pushPropPts(lProp, skel.lHand, skel.lElbow);
  pushPropPts(rProp, skel.rHand, skel.rElbow);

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
 * Generates either a smooth curved Bezier limb (organic cartoon feel) or a crisp
 * straight-segmented bent limb (for workouts, lifting weights, push-ups, martial arts).
 */
function limbPath(
  p0: StickJointPoint,
  joint: StickJointPoint,
  p2: StickJointPoint,
  limbStyle: CharacterLimbStyle = 'curved'
): string {
  if (limbStyle === 'angled') {
    return `M ${p0[0].toFixed(1)} ${p0[1].toFixed(1)} L ${joint[0].toFixed(1)} ${joint[1].toFixed(1)} L ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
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

export type CharacterFocusPart = 'head' | 'arms' | 'legs' | 'torso';

export function getFocusedPartBounds(
  skel: ComputedStickSkeleton,
  focusPart: CharacterFocusPart
): CharacterCropBox {
  const pts: StickJointPoint[] = [];
  let pad = 16;
  let minW = 68;
  let minH = 56;

  if (focusPart === 'head') {
    const r = skel.headR + 14;
    return {
      left: Math.round(skel.head[0] - r - 6),
      top: Math.round(skel.head[1] - r - (skel.hasBow ? 10 : 6)),
      right: Math.round(skel.head[0] + r + 6),
      bottom: Math.round(skel.head[1] + r + 14),
    };
  }
  if (focusPart === 'arms') {
    pts.push(skel.shoulder, skel.lElbow, skel.lHand, skel.rElbow, skel.rHand);
    pad = 16;
    minW = 76;
    minH = 62;
  } else if (focusPart === 'legs') {
    pts.push(skel.hip, skel.lKnee, skel.lFoot, skel.rKnee, skel.rFoot);
    pad = 16;
    minW = 72;
    minH = 68;
  } else {
    pts.push(skel.hip, skel.shoulder, skel.spineCtrl, [
      (skel.hip[0] + skel.shoulder[0]) / 2,
      (skel.hip[1] + skel.shoulder[1]) / 2,
    ]);
    pad = 22;
    minW = 76;
    minH = 82;
  }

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

  let left = Math.floor(minX - pad);
  let right = Math.ceil(maxX + pad);
  let top = Math.floor(minY - pad);
  let bottom = Math.ceil(maxY + pad);

  if (right - left < minW) {
    const cx = (left + right) / 2;
    left = Math.floor(cx - minW / 2);
    right = Math.ceil(cx + minW / 2);
  }
  if (bottom - top < minH) {
    const cy = (top + bottom) / 2;
    top = Math.floor(cy - minH / 2);
    bottom = Math.ceil(cy + minH / 2);
  }
  return { left, top, right, bottom };
}

interface VectorCharacterProps {
  characterId: CharacterId;
  pose?: CharacterPose;
  bodyTurn?: number;
  headTurn?: HeadTurnValue;
  expression?: CharacterExpression;
  mouthViseme?: StickMouthViseme;
  mouthPack?: MouthPack;
  mouthAngleOverride?: MouthAngleKey;
  mouthAnchor?: MouthAnchor;
  crop?: CharacterCrop;
  cropBox?: CharacterCropBox;
  focusPart?: CharacterFocusPart;
  zoomToFocusPart?: boolean;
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
export const VectorCharacter: React.FC<VectorCharacterProps> = React.memo(({
  characterId,
  pose = 'stand',
  bodyTurn = 0,
  headTurn = 0,
  expression = 'none',
  mouthViseme,
  mouthPack,
  mouthAngleOverride,
  mouthAnchor,
  crop = 'full',
  cropBox,
  focusPart,
  zoomToFocusPart = false,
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
  const accColor = parts.accessoryColor || '#14171A';
  const limbStyle: CharacterLimbStyle = parts.limbStyle || 'curved';
  const propScale = Math.max(0.75, Math.min(1.4, parts.propScale ?? 1)) * (parts.isKid ? 0.86 : 1);

  const skel = computeStickSkeleton(parts, pose, bodyTurn, headTurn);
  const b =
    zoomToFocusPart && focusPart
      ? getFocusedPartBounds(skel, focusPart)
      : getCharacterBounds(parts, crop, cropBox, pose, bodyTurn, headTurn);
  const viewBox = `${b.left} ${b.top} ${b.right - b.left} ${b.bottom - b.top}`;
  const allowOverflow = !cropBox && crop === 'full' && !(zoomToFocusPart && focusPart);

  const focusAccent = '#0284C7';
  const isDimmed = (part: CharacterFocusPart) => Boolean(focusPart && focusPart !== part);
  const partColor = (part: CharacterFocusPart) => (focusPart === part ? focusAccent : ink);
  const partOpacity = (part: CharacterFocusPart) => (isDimmed(part) ? 0.16 : 1);
  const partStrokeMul = (part: CharacterFocusPart) => (focusPart === part ? 1.18 : 1);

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
      const effectiveAngle =
        mouthAngleOverride ?? mapHeadTurnToMouthAngle(headTurn, skel.isBackHead);
      if (effectiveAngle === 'back') return null;

      const activePack = mouthPack || BUILTIN_MOUTH_PACKS[0];
      const variant = resolveMouthVariant(activePack, effectiveAngle, v);
      if (!variant) return null;

      const needsFlip = effectiveAngle !== 'front' && headTurn < 0;
      const content = (
        <MouthGraphicG
          variant={variant}
          anchor={mouthAnchor}
          inkColor={ink}
          paperColor={paper}
          strokeWidth={1.85}
          baseY={mouthAnchor ? mouthY : mouthY + 0.1}
        />
      );
      if (needsFlip) {
        return <g transform="scale(-1 1)">{content}</g>;
      }
      return content;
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

  // Eyewear anchored to head center + face shift
  const renderEyewear = () => {
    const eyewear: CharacterEyewearId = parts.eyewear || 'none';
    if (eyewear === 'none' || skel.isBackHead) return null;
    const faceShiftX = Math.max(-9, Math.min(9, headTurn * (skel.isCat ? 3.4 : 2.8)));
    const scaleX = (Math.abs(headTurn) === 2 ? 0.72 : Math.abs(headTurn) === 1 ? 0.9 : 1) * (skel.isCat ? 1.56 : 1);
    const scaleY = skel.isCat ? 1.48 : 1;
    const templeDir = headTurn > 0 ? -1 : 1;
    const eyeY = skel.isCat ? -5.4 : -2.2;
    const lensFill = accColor.toLowerCase() === '#ffffff' ? '#14171A' : accColor;

    return (
      <g
        transform={`translate(${skel.head[0].toFixed(1)} ${skel.head[1].toFixed(1)}) rotate(${skel.headAngleDeg.toFixed(1)}) translate(${faceShiftX.toFixed(1)} ${eyeY}) scale(${scaleX.toFixed(2)} ${scaleY.toFixed(2)})`}
        stroke={ink}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      >
        {eyewear === 'glasses-rect' && (
          <>
            <rect x="-10.5" y="-3.4" width="8.5" height="6.4" rx="1.3" fill="#FFFFFF" fillOpacity="0.45" />
            <rect x="2.0" y="-3.4" width="8.5" height="6.4" rx="1.3" fill="#FFFFFF" fillOpacity="0.45" />
            <line x1="-2" y1="-0.8" x2="2" y2="-0.8" />
            <line x1={templeDir * 10.5} y1="-1" x2={templeDir * 15} y2="-2" strokeWidth="1.5" />
          </>
        )}
        {eyewear === 'browline' && (
          <>
            <path d="M -10.8 -2.8 Q -6.4 -4.4 -1.8 -2.4 L -2.2 2.4 Q -6.2 3.8 -10.2 2.2 Z" fill="#FFFFFF" fillOpacity="0.38" strokeWidth="1.3" />
            <path d="M 1.8 -2.4 Q 6.4 -4.4 10.8 -2.8 L 10.2 2.2 Q 6.2 3.8 2.2 2.4 Z" fill="#FFFFFF" fillOpacity="0.38" strokeWidth="1.3" />
            <path d="M -11.2 -2.8 Q -6.4 -4.8 -1.8 -2.5" strokeWidth="2.7" />
            <path d="M 1.8 -2.5 Q 6.4 -4.8 11.2 -2.8" strokeWidth="2.7" />
            <line x1="-1.8" y1="-2.2" x2="1.8" y2="-2.2" strokeWidth="1.8" />
          </>
        )}
        {eyewear === 'glasses-round' && (
          <>
            <circle cx="-6" cy="0" r="4.3" fill="#FFFFFF" fillOpacity="0.4" />
            <circle cx="6" cy="0" r="4.3" fill="#FFFFFF" fillOpacity="0.4" />
            <path d="M -1.7 -0.4 Q 0 -1.8 1.7 -0.4" />
            <line x1={templeDir * 10.3} y1="-0.5" x2={templeDir * 15} y2="-1.8" strokeWidth="1.5" />
          </>
        )}
        {eyewear === 'sunglasses' && (
          <>
            <rect x="-11" y="-3.8" width="9.2" height="6.8" rx="1.6" fill={lensFill} />
            <rect x="1.8" y="-3.8" width="9.2" height="6.8" rx="1.6" fill={lensFill} />
            <line x1="-1.8" y1="-1.6" x2="1.8" y2="-1.6" strokeWidth="2.1" />
            <line x1="-9.2" y1="-2.2" x2="-6.2" y2="1.4" stroke="#FFFFFF" strokeWidth="1.1" opacity="0.7" />
            <line x1="3.6" y1="-2.2" x2="6.6" y2="1.4" stroke="#FFFFFF" strokeWidth="1.1" opacity="0.7" />
          </>
        )}
        {eyewear === 'aviator' && (
          <>
            <path d="M -10.8 -3.4 H -2.0 Q -1.8 3.8 -6.4 4.2 Q -10.8 3.8 -10.8 -3.4 Z" fill={lensFill} fillOpacity="0.82" />
            <path d="M 2.0 -3.4 H 10.8 Q 10.8 3.8 6.4 4.2 Q 1.8 3.8 2.0 -3.4 Z" fill={lensFill} fillOpacity="0.82" />
            <line x1="-2.4" y1="-3.2" x2="2.4" y2="-3.2" strokeWidth="1.4" />
            <line x1="-2.0" y1="-1.0" x2="2.0" y2="-1.0" strokeWidth="1.4" />
          </>
        )}
        {eyewear === 'visor' && (
          <>
            <path
              d="M -12.5 -4.2 H 12.5 Q 13.5 1.8 9.5 3.4 L 2.2 2.4 L 0 1.4 L -2.2 2.4 L -9.5 3.4 Q -13.5 1.8 -12.5 -4.2 Z"
              fill={lensFill}
              fillOpacity="0.88"
            />
            <line x1="-9" y1="-1.5" x2="7" y2="-1.5" stroke="#FFFFFF" strokeWidth="1.3" opacity="0.8" />
          </>
        )}
        {eyewear === 'cat-eye' && (
          <>
            <path d="M -12.4 -4.4 L -2.0 -2.0 Q -2.2 3.2 -6.8 3.2 Q -10.8 3.0 -12.4 -4.4 Z" fill="#FFFFFF" fillOpacity="0.45" strokeWidth="1.9" />
            <path d="M 12.4 -4.4 L 2.0 -2.0 Q 2.2 3.2 6.8 3.2 Q 10.8 3.0 12.4 -4.4 Z" fill="#FFFFFF" fillOpacity="0.45" strokeWidth="1.9" />
            <line x1="-2.0" y1="-1.8" x2="2.0" y2="-1.8" strokeWidth="1.6" />
          </>
        )}
        {eyewear === 'oval-chic' && (
          <>
            <ellipse cx="-6.3" cy="0" rx="4.5" ry="3.1" fill="#FFFFFF" fillOpacity="0.42" strokeWidth="1.6" />
            <ellipse cx="6.3" cy="0" rx="4.5" ry="3.1" fill="#FFFFFF" fillOpacity="0.42" strokeWidth="1.6" />
            <path d="M -1.8 -0.4 Q 0 -1.5 1.8 -0.4" strokeWidth="1.5" />
          </>
        )}
        {eyewear === 'oversized-shades' && (
          <>
            <rect x="-12.4" y="-4.6" width="10.6" height="8.4" rx="3.4" fill={lensFill} fillOpacity="0.9" />
            <rect x="1.8" y="-4.6" width="10.6" height="8.4" rx="3.4" fill={lensFill} fillOpacity="0.9" />
            <line x1="-1.8" y1="-1.6" x2="1.8" y2="-1.6" strokeWidth="2.0" />
            <path d="M -9.8 -2.6 L -6.2 1.8 M 4.4 -2.6 L 8.0 1.8" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.72" />
          </>
        )}
        {eyewear === 'heart-glasses' && (
          <>
            <path
              d="M -6.2 -1.2 C -6.2 -3.4, -10.5 -3.4, -10.5 -0.6 C -10.5 2.0, -6.2 4.2, -6.2 4.2 C -6.2 4.2, -1.9 2.0, -1.9 -0.6 C -1.9 -3.4, -6.2 -3.4, -6.2 -1.2 Z"
              fill={lensFill}
              fillOpacity="0.78"
              strokeWidth="1.6"
            />
            <path
              d="M 6.2 -1.2 C 6.2 -3.4, 1.9 -3.4, 1.9 -0.6 C 1.9 2.0, 6.2 4.2, 6.2 4.2 C 6.2 4.2, 10.5 2.0, 10.5 -0.6 C 10.5 -3.4, 6.2 -3.4, 6.2 -1.2 Z"
              fill={lensFill}
              fillOpacity="0.78"
              strokeWidth="1.6"
            />
            <line x1="-1.9" y1="-1.2" x2="1.9" y2="-1.2" strokeWidth="1.5" />
          </>
        )}
      </g>
    );
  };

  // Headwear anchored to crown of head
  const renderHeadwear = () => {
    const headwear: CharacterHeadwearId = parts.headwear || 'none';
    if (headwear === 'none') return null;
    const faceDir = headTurn < 0 ? -1 : 1;
    const r = skel.headR;
    const fillMain = accColor;
    const isLightFill = fillMain.toLowerCase() === '#ffffff';

    return (
      <g
        transform={`translate(${skel.head[0].toFixed(1)} ${skel.head[1].toFixed(1)}) rotate(${skel.headAngleDeg.toFixed(1)})${skel.isCat ? ' translate(0 -5)' : ''}`}
        stroke={ink}
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {headwear === 'cap' && (
          <g transform={`scale(${faceDir} 1)`}>
            <path d={`M ${-r + 1} -5 C ${-r + 1} ${-r - 6}, ${r - 1} ${-r - 6}, ${r - 1} -5 Z`} fill={fillMain} />
            <path d={`M -2 -5 H ${r + 12} Q ${r + 13} -2 ${r - 1} -2 H -2 Z`} fill={fillMain} />
            <circle cx="0" cy={-r - 1.5} r="1.8" fill={isLightFill ? ink : paper} />
          </g>
        )}
        {headwear === 'fedora' && (
          <>
            <path d={`M ${-r + 4} -6 L ${-r + 6} ${-r - 5} Q 0 ${-r - 8} ${r - 6} ${-r - 5} L ${r - 4} -6 Z`} fill={fillMain} />
            <line x1={-r + 4.8} y1="-9.5" x2={r - 4.8} y2="-9.5" stroke={isLightFill ? ink : '#FFFFFF'} strokeWidth="2.2" />
            <path d={`M ${-r - 8} -5.5 Q 0 -3 ${r + 8} -5.5`} strokeWidth="2.8" fill="none" />
          </>
        )}
        {headwear === 'cowboy' && (
          <>
            <path d={`M ${-r + 3.5} -6 L ${-r + 5.5} ${-r - 6} Q -3 ${-r - 9} 0 ${-r - 5.5} Q 3 ${-r - 9} ${r - 5.5} ${-r - 6} L ${r - 3.5} -6 Z`} fill={fillMain} />
            <line x1={-r + 4} y1="-9" x2={r - 4} y2="-9" stroke={isLightFill ? ink : '#FBBF24'} strokeWidth="2.1" />
            <path d={`M ${-r - 11} -9 Q ${-r - 4} -2.5 0 -4 Q ${r + 4} -2.5 ${r + 11} -9`} strokeWidth="2.8" fill="none" />
          </>
        )}
        {headwear === 'newsboy' && (
          <g transform={`scale(${faceDir} 1)`}>
            <path d={`M ${-r} -5 C ${-r - 2} ${-r - 5}, ${r + 4} ${-r - 6}, ${r + 2} -5 Z`} fill={fillMain} />
            <path d={`M 2 -5 L ${r + 11} -4 Q ${r + 9} -1.5 2 -2.5 Z`} fill={fillMain} />
            <circle cx="-2" cy={-r - 1} r="1.6" fill={isLightFill ? ink : paper} />
          </g>
        )}
        {headwear === 'beanie' && (
          <>
            <path d={`M ${-r + 1} -5 C ${-r} ${-r - 7}, ${r} ${-r - 7}, ${r - 1} -5 Z`} fill={fillMain} />
            <rect x={-r} y="-8.5" width={r * 2} height="5.2" rx="2.4" fill={paper} />
            <circle cx="0" cy={-r - 4} r="3.4" fill={paper} />
          </>
        )}
        {headwear === 'helmet' && (
          <>
            <path d={`M ${-r - 2} -1 C ${-r - 2} ${-r - 8}, ${r + 2} ${-r - 8}, ${r + 2} -1 Q 0 1.5 ${-r - 2} -1 Z`} fill={fillMain} />
            <path d={`M ${-r + 3} ${-r * 0.55} Q ${-r + 5} ${-r * 0.88} -3 ${-r * 0.92}`} stroke={isLightFill ? ink : '#FFFFFF'} strokeWidth="1.6" fill="none" opacity="0.7" />
          </>
        )}
        {headwear === 'sunhat' && (
          <>
            <path d={`M ${-r + 3} -6 C ${-r + 3} ${-r - 5}, ${r - 3} ${-r - 5}, ${r - 3} -6 Z`} fill={isLightFill ? '#FEF3C7' : fillMain} />
            <line x1={-r + 3.2} y1="-8.2" x2={r - 3.2} y2="-8.2" stroke={isLightFill ? ink : '#FFFFFF'} strokeWidth="2.1" />
            <path d={`M ${-r - 14} -3.5 Q 0 -9.5 ${r + 14} -3.5 Q 0 -1.5 ${-r - 14} -3.5 Z`} fill={isLightFill ? '#FEF3C7' : fillMain} />
          </>
        )}
        {headwear === 'beret' && (
          <g transform={`rotate(${faceDir * -10})`}>
            <path d={`M ${-r - 2} -6 C ${-r - 5} ${-r - 6}, ${r + 5} ${-r - 6}, ${r + 1} -6 Q 0 -4 ${-r - 2} -6 Z`} fill={fillMain} />
            <line x1="0" y1={-r - 2} x2="2" y2={-r - 5.5} strokeWidth="2.1" />
          </g>
        )}
        {headwear === 'cloche' && (
          <>
            <path d={`M ${-r - 1} -3 C ${-r - 1} ${-r - 6}, ${r + 1} ${-r - 6}, ${r + 1} -3 Q ${r + 4} -1.5 ${r + 3} -1 H ${-r - 3} Q ${-r - 4} -1.5 ${-r - 1} -3 Z`} fill={fillMain} />
            <line x1={-r} y1="-5" x2={r} y2="-5" stroke={isLightFill ? ink : '#FFFFFF'} strokeWidth="2" />
            <circle cx={r - 3} cy="-5" r="2.3" fill={isLightFill ? ink : '#FFFFFF'} />
          </>
        )}
        {headwear === 'nonla' && (
          <>
            <path d={`M ${-r - 11} -5 L 0 ${-r - 14} L ${r + 11} -5 Q 0 -1.5 ${-r - 11} -5 Z`} fill="#FEF3C7" />
            <line x1="-11" y1="-5" x2="0" y2={-r - 13} strokeWidth="1.1" opacity="0.45" />
            <line x1="11" y1="-5" x2="0" y2={-r - 13} strokeWidth="1.1" opacity="0.45" />
          </>
        )}
        {headwear === 'crown' && (
          <path
            d={`M -11 ${-r + 3} L -13 ${-r - 9} L -5 ${-r - 2} L 0 ${-r - 12} L 5 ${-r - 2} L 13 ${-r - 9} L 11 ${-r + 3} Z`}
            fill="#FBBF24"
          />
        )}
        {headwear === 'chef' && (
          <>
            <path
              d={`M -11 -7 C -19 -11, -18 -24, -7 -22 C -5 -29, 5 -29, 7 -22 C 18 -24, 19 -11, 11 -7 Z`}
              fill="#FFFFFF"
            />
            <rect x="-11" y="-10" width="22" height="5.5" rx="1" fill="#FFFFFF" />
          </>
        )}
      </g>
    );
  };

  // Renders a handheld prop anchored at the hand joint and rotated naturally by forearm/gravity
  const renderHandProp = (
    propId: CharacterHandPropId | undefined,
    hand: StickJointPoint,
    elbow: StickJointPoint
  ) => {
    if (!propId || propId === 'none' || propId === 'barbell') return null;
    const dx = hand[0] - elbow[0];
    const dy = hand[1] - elbow[1];
    const armLen = Math.hypot(dx, dy);
    const rawDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
    const flipFacing = skel.bodyScaleX < 0 ? -1 : 1;
    const pointingLeft = armLen > 2 ? dx < -1 : flipFacing < 0;
    const fillAccent = accColor;
    const isDark = fillAccent.toLowerCase() === '#14171a';

    // Gravity-aligned props stay upright regardless of forearm angle
    const tiltClamp = Math.max(-20, Math.min(20, dx * 0.35));

    let transform = `translate(${hand[0].toFixed(1)} ${hand[1].toFixed(1)}) scale(${propScale})`;
    if (
      propId === 'sword' ||
      propId === 'gun' ||
      propId === 'rifle' ||
      propId === 'baton' ||
      propId === 'flashlight' ||
      propId === 'mic'
    ) {
      transform = `translate(${hand[0].toFixed(1)} ${hand[1].toFixed(1)}) rotate(${rawDeg.toFixed(1)}) scale(${propScale} ${pointingLeft ? -propScale : propScale})`;
    } else if (propId === 'dumbbell') {
      transform = `translate(${hand[0].toFixed(1)} ${hand[1].toFixed(1)}) rotate(${(rawDeg + 90).toFixed(1)}) scale(${propScale})`;
    } else if (propId === 'umbrella' || propId === 'cane' || propId === 'briefcase' || propId === 'bag' || propId === 'cup') {
      transform = `translate(${hand[0].toFixed(1)} ${hand[1].toFixed(1)}) rotate(${tiltClamp.toFixed(1)}) scale(${propScale})`;
    } else if (propId === 'phone' || propId === 'book' || propId === 'camera' || propId === 'shield') {
      const dir = pointingLeft ? -1 : 1;
      transform = `translate(${hand[0].toFixed(1)} ${hand[1].toFixed(1)}) rotate(${(dir * -12).toFixed(1)}) scale(${dir * propScale} ${propScale})`;
    }

    return (
      <g
        transform={transform}
        stroke={ink}
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {propId === 'phone' && (
          <>
            <rect x="-5" y="-11" width="11" height="19" rx="2" fill={fillAccent} />
            <rect x="-3.4" y="-8.8" width="7.8" height="13.5" rx="1" fill="#E0F2FE" />
            <line x1="-1.5" y1="6.4" x2="2.5" y2="6.4" stroke={isDark ? '#FFFFFF' : ink} strokeWidth="1.2" />
          </>
        )}
        {propId === 'umbrella' && (
          <>
            <path d="M 0 0 V -54" strokeWidth="2.4" fill="none" />
            <path d="M 0 0 Q 0 6 4 6 Q 7 6 7 2.5" fill="none" strokeWidth="2.2" />
            <path d="M -33 -37 C -28 -61, 28 -61, 33 -37 Q 22 -42 11 -37 Q 0 -42 -11 -37 Q -22 -42 -33 -37 Z" fill={isDark ? '#FFFFFF' : fillAccent} />
            <path d="M 0 -58 V -62" strokeWidth="2.5" fill="none" />
            <path d="M 0 -57 Q -10 -48 -11 -37 M 0 -57 Q 10 -48 11 -37" strokeWidth="1.3" fill="none" opacity="0.65" />
          </>
        )}
        {propId === 'cane' && (
          <>
            <path d="M -5 5 Q -5 -3 1 -3 Q 6 -3 6 4 V 52" fill="none" strokeWidth="2.8" />
            <line x1="3.5" y1="52" x2="8.5" y2="52" strokeWidth="3.2" />
          </>
        )}
        {propId === 'baton' && (
          <>
            <rect x="-6" y="-2.4" width="32" height="4.8" rx="2" fill={fillAccent} />
            <line x1="3" y1="-2.4" x2="3" y2="2.4" stroke={isDark ? '#FFFFFF' : ink} strokeWidth="1.4" />
          </>
        )}
        {propId === 'sword' && (
          <>
            <rect x="-8" y="-1.8" width="11" height="3.6" rx="1" fill={fillAccent} />
            <line x1="3.5" y1="-6.8" x2="3.5" y2="6.8" strokeWidth="2.8" />
            <path d="M 3.5 -2.2 L 38 -2.2 L 45 0 L 38 2.2 L 3.5 2.2 Z" fill="#F8FAFC" />
            <line x1="6" y1="0" x2="36" y2="0" strokeWidth="1.1" opacity="0.55" />
          </>
        )}
        {propId === 'gun' && (
          <>
            <path d="M -4 -1 L -7 10 L -1 10 L 2 0 Z" fill={fillAccent} />
            <path d="M -5 -6 H 17 V -1 H -5 Z" fill={fillAccent} />
            <path d="M 2 -1 Q 5 4 8 -1" fill="none" strokeWidth="1.4" />
          </>
        )}
        {propId === 'rifle' && (
          <>
            <path d="M -16 1 L -6 -2 L 18 -2 V 2 L 2 3 L -15 7 Z" fill={fillAccent} />
            <line x1="18" y1="-0.5" x2="36" y2="-0.5" strokeWidth="2.6" />
            <path d="M 4 2 L 7 10 L 11 9 L 8 2 Z" fill={fillAccent} />
            <rect x="0" y="-6" width="11" height="3" rx="1" fill="#E2E8F0" />
          </>
        )}
        {propId === 'shield' && (
          <>
            <path d="M -7 -16 L 10 -13 V 2 C 10 12 2 18 -7 20 Z" fill={isDark ? '#E2E8F0' : fillAccent} />
            <path d="M -3 -10 L 6 -8 V 1 C 6 7 1 11 -3 13 Z" fill="#FFFFFF" opacity="0.55" />
          </>
        )}
        {propId === 'briefcase' && (
          <>
            <path d="M -5 0 V -4 H 5 V 0" fill="none" strokeWidth="2" />
            <rect x="-14" y="0" width="28" height="20" rx="2.5" fill={isDark ? '#FFFFFF' : fillAccent} />
            <line x1="-14" y1="8" x2="14" y2="8" strokeWidth="1.6" />
            <rect x="-2.5" y="6.5" width="5" height="3.5" fill={isDark ? ink : '#FFFFFF'} />
          </>
        )}
        {propId === 'bag' && (
          <>
            <path d="M -5 2 Q 0 -5 5 2" fill="none" strokeWidth="2" />
            <path d="M -10 2 H 10 L 12 20 H -12 Z" fill={isDark ? '#FFFFFF' : fillAccent} />
            <line x1="-6" y1="9" x2="6" y2="9" strokeWidth="1.4" />
          </>
        )}
        {propId === 'cup' && (
          <>
            <path d="M -6 -8 H 6 L 4.5 7 H -4.5 Z" fill="#FFFFFF" />
            <path d="M -7 -8 H 7 V -10.5 H -7 Z" fill={fillAccent} />
            <rect x="-5" y="-3" width="10" height="5" fill={fillAccent} opacity="0.3" />
          </>
        )}
        {propId === 'mic' && (
          <>
            <rect x="-2" y="-1.5" width="12" height="3.4" rx="1" fill={fillAccent} />
            <circle cx="13" cy="0.2" r="4.8" fill="#E2E8F0" />
            <line x1="11" y1="-3.5" x2="15" y2="3.5" strokeWidth="1.1" />
          </>
        )}
        {propId === 'book' && (
          <>
            <rect x="-9" y="-11" width="18" height="14" rx="1.5" fill={isDark ? '#FFFFFF' : fillAccent} />
            <line x1="0" y1="-11" x2="0" y2="3" strokeWidth="1.8" />
            <line x1="-6" y1="-6" x2="-2" y2="-6" strokeWidth="1.2" />
            <line x1="2" y1="-6" x2="6" y2="-6" strokeWidth="1.2" />
          </>
        )}
        {propId === 'camera' && (
          <>
            <rect x="-8" y="-7" width="17" height="12" rx="2" fill={fillAccent} />
            <rect x="-3" y="-10" width="6" height="3" rx="0.8" fill={fillAccent} />
            <circle cx="1" cy="-1" r="4.2" fill="#E0F2FE" />
          </>
        )}
        {propId === 'flashlight' && (
          <>
            <rect x="-5" y="-2.8" width="13" height="5.6" rx="1" fill={fillAccent} />
            <polygon points="8,-4.5 14,-5.5 14,5.5 8,4.5" fill="#FDE047" />
            <line x1="17" y1="-4" x2="25" y2="-7" stroke="#F59E0B" strokeWidth="1.4" strokeDasharray="2 2" />
            <line x1="17" y1="0" x2="27" y2="0" stroke="#F59E0B" strokeWidth="1.4" strokeDasharray="2 2" />
            <line x1="17" y1="4" x2="25" y2="7" stroke="#F59E0B" strokeWidth="1.4" strokeDasharray="2 2" />
          </>
        )}
        {propId === 'dumbbell' && (
          <>
            <line x1="-9" y1="0" x2="9" y2="0" strokeWidth="3.2" />
            <rect x="-13" y="-6.5" width="4.5" height="13" rx="1.2" fill={fillAccent} />
            <rect x="8.5" y="-6.5" width="4.5" height="13" rx="1.2" fill={fillAccent} />
          </>
        )}
      </g>
    );
  };

  // Renders a full 2-hand barbell connecting lHand and rHand automatically
  const renderBarbell = () => {
    const hasBarbell = parts.rightHandProp === 'barbell' || parts.leftHandProp === 'barbell';
    if (!hasBarbell) return null;
    const lx = skel.lHand[0];
    const ly = skel.lHand[1];
    const rx = skel.rHand[0];
    const ry = skel.rHand[1];
    const cx = (lx + rx) / 2;
    const cy = (ly + ry) / 2;
    const span = Math.hypot(rx - lx, ry - ly);
    const barHalf = Math.max(36 * propScale, span / 2 + 22 * propScale);
    const ang = span > 2 ? (Math.atan2(ry - ly, rx - lx) * 180) / Math.PI : 0;
    const plateFill = accColor.toLowerCase() === '#ffffff' ? '#334155' : accColor;

    return (
      <g
        transform={`translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${ang.toFixed(1)})`}
        stroke={ink}
        strokeWidth="2.1"
        strokeLinejoin="round"
      >
        <line x1={-barHalf} y1="0" x2={barHalf} y2="0" strokeWidth={3.2 * propScale} strokeLinecap="round" />
        <rect x={-barHalf + 2} y={-11 * propScale} width={5.5 * propScale} height={22 * propScale} rx="1.5" fill={plateFill} />
        <rect x={-barHalf + 8.5 * propScale} y={-8 * propScale} width={4 * propScale} height={16 * propScale} rx="1" fill="#E2E8F0" />
        <rect x={barHalf - 7.5 * propScale} y={-11 * propScale} width={5.5 * propScale} height={22 * propScale} rx="1.5" fill={plateFill} />
        <rect x={barHalf - 12.5 * propScale} y={-8 * propScale} width={4 * propScale} height={16 * propScale} rx="1" fill="#E2E8F0" />
      </g>
    );
  };

  const spinePath =
    limbStyle === 'angled' && Math.abs((parts.customRig?.spineBend ?? getStickPoseMeta(pose).rig.spineBend) || 0) < 1
      ? `M ${skel.hip[0].toFixed(1)} ${skel.hip[1].toFixed(1)} L ${skel.shoulder[0].toFixed(1)} ${skel.shoulder[1].toFixed(1)} L ${skel.neckTop[0].toFixed(1)} ${skel.neckTop[1].toFixed(1)}`
      : `M ${skel.hip[0].toFixed(1)} ${skel.hip[1].toFixed(1)} Q ${skel.spineCtrl[0].toFixed(1)} ${skel.spineCtrl[1].toFixed(1)} ${skel.shoulder[0].toFixed(1)} ${skel.shoulder[1].toFixed(1)} L ${skel.neckTop[0].toFixed(1)} ${skel.neckTop[1].toFixed(1)}`;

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
      {showGroundShadow && !zoomToFocusPart && (
        <ellipse
          cx={skel.hip[0]}
          cy={FLOOR_Y + 3}
          rx={Math.max(18, Math.min(44, Math.abs(skel.rFoot[0] - skel.lFoot[0]) * 0.55 + 14))}
          ry="4.2"
          fill={ink}
          opacity={focusPart ? '0.04' : '0.09'}
        />
      )}

      {skel.isCat ? (
        (() => {
          const hoodieColor = parts.catHoodieColor || shirtColor || '#E11D2E';
          const faceShiftX = Math.max(-9, Math.min(9, headTurn * 3.4));
          const eyeGap = Math.abs(headTurn) === 2 ? 5.8 : 8.6;
          const eyeY = -5.4;
          const mouthY = 7.6;
          const activeLipSync = mouthViseme !== undefined;
          const effectiveAngle =
            mouthAngleOverride ?? mapHeadTurnToMouthAngle(headTurn, skel.isBackHead);
          const activePack = mouthPack || MEO_MAP_MOUTH_PACK;
          const isMeoSpeaking =
            activeLipSync &&
            mouthViseme !== 'closed' &&
            effectiveAngle !== 'back' &&
            activePack.id === MEO_MAP_MOUTH_PACK_ID;
          const mouthVariant =
            activeLipSync && effectiveAngle !== 'back'
              ? resolveMouthVariant(activePack, effectiveAngle, mouthViseme)
              : null;
          const needsMouthFlip = effectiveAngle !== 'front' && headTurn < 0;
          const defaultCatMouthScale = activePack.id === MEO_MAP_MOUTH_PACK_ID ? 1.15 : 1.18;
          const defaultCatMouthBaseY = activePack.id === MEO_MAP_MOUTH_PACK_ID ? 9.8 : mouthY + 3.0;

          const chestCenter: StickJointPoint = [
            (skel.hip[0] + skel.shoulder[0]) / 2,
            (skel.hip[1] + skel.shoulder[1]) / 2,
          ];

          const renderTail = (
            <CatTailG
              tailBase={skel.tailBase}
              tailMid={skel.tailMid}
              tailTip={skel.tailTip}
              limbStyle={limbStyle}
              ink={partColor('torso')}
              opacity={partOpacity('torso')}
            />
          );
          const renderLegs = (
            <>
              <CatLegG
                hip={skel.lHip}
                knee={skel.lKnee}
                foot={skel.lFoot}
                toe={skel.lToe}
                limbStyle={limbStyle}
                ink={partColor('legs')}
                opacity={partOpacity('legs')}
              />
              <CatLegG
                hip={skel.rHip}
                knee={skel.rKnee}
                foot={skel.rFoot}
                toe={skel.rToe}
                limbStyle={limbStyle}
                ink={partColor('legs')}
                opacity={partOpacity('legs')}
              />
            </>
          );
          const renderArms = (inFront: boolean) => (
            <>
              <CatArmG
                shoulder={skel.lShoulder}
                elbow={skel.lElbow}
                hand={skel.lHand}
                limbStyle={limbStyle}
                hoodieColor={hoodieColor}
                ink={partColor('arms')}
                opacity={partOpacity('arms')}
                blendToChest={inFront ? chestCenter : undefined}
              />
              {!focusPart && renderHandProp(parts.leftHandProp, skel.lHand, skel.lElbow)}
              <CatArmG
                shoulder={skel.rShoulder}
                elbow={skel.rElbow}
                hand={skel.rHand}
                limbStyle={limbStyle}
                hoodieColor={hoodieColor}
                ink={partColor('arms')}
                opacity={partOpacity('arms')}
                blendToChest={inFront ? chestCenter : undefined}
              />
              {!focusPart && renderHandProp(parts.rightHandProp, skel.rHand, skel.rElbow)}
              {!focusPart && renderBarbell()}
            </>
          );
          const renderTorso = (
            <CatHoodieTorsoG
              hip={skel.hip}
              shoulder={skel.shoulder}
              bodyScaleX={skel.bodyScaleX}
              isBackBody={skel.isBackBody}
              hoodieColor={hoodieColor}
              ink={partColor('torso')}
              opacity={partOpacity('torso')}
            />
          );
          const renderHead = (
            <g opacity={partOpacity('head')}>
              <CatHeadBaseG
                head={skel.head}
                headAngleDeg={skel.headAngleDeg}
                headTurn={headTurn}
                isBackHead={skel.isBackHead}
                hoodieColor={hoodieColor}
                ink={partColor('head')}
                hideStaticNose={isMeoSpeaking}
              />
              {!skel.isBackHead && (
                <g
                  transform={`translate(${skel.head[0].toFixed(1)} ${skel.head[1].toFixed(1)}) rotate(${skel.headAngleDeg.toFixed(1)}) translate(${faceShiftX.toFixed(1)} 0)`}
                >
                  <CatUpperFaceG
                    expression={expression}
                    eyeGap={eyeGap}
                    eyeY={eyeY}
                  />
                  {activeLipSync && mouthVariant && mouthViseme !== 'closed' ? (
                    needsMouthFlip ? (
                      <g transform="scale(-1 1)">
                        <MouthGraphicG
                          variant={mouthVariant}
                          anchor={
                            mouthAnchor
                              ? mouthAnchor
                              : {
                                  x: 0,
                                  y: 0,
                                  scale: defaultCatMouthScale,
                                  rotation: 0,
                                  zOrder: 'above_overlay',
                                  patchShape: 'none',
                                }
                          }
                          inkColor={ink}
                          paperColor={paper}
                          baseY={defaultCatMouthBaseY}
                        />
                      </g>
                    ) : (
                      <MouthGraphicG
                        variant={mouthVariant}
                        anchor={
                          mouthAnchor
                            ? mouthAnchor
                            : {
                                x: 0,
                                y: 0,
                                scale: defaultCatMouthScale,
                                rotation: 0,
                                zOrder: 'above_overlay',
                                patchShape: 'none',
                              }
                        }
                        inkColor={ink}
                        paperColor={paper}
                        baseY={defaultCatMouthBaseY}
                      />
                    )
                  ) : (
                    <CatStaticMouthG expression={expression} mouthY={mouthY} ink={ink} />
                  )}
                </g>
              )}
              {renderEyewear()}
              {renderHeadwear()}
            </g>
          );

          // Back view: arms go behind torso, tail renders in front of back hoodie/hip.
          // Front / 3-4 / profile view: BOTH arms (shoulder, elbow, sleeve, paw) render in front of torso & head!
          return skel.isBackBody ? (
            <>
              {renderHead}
              {renderLegs}
              {renderArms(false)}
              {renderTorso}
              {renderTail}
            </>
          ) : (
            <>
              {renderTail}
              {renderLegs}
              {renderTorso}
              {renderHead}
              {renderArms(true)}
            </>
          );
        })()
      ) : (
        <>
          {/* Back leg */}
          <g
            stroke={partColor('legs')}
            strokeWidth={strokeW * partStrokeMul('legs')}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            opacity={partOpacity('legs')}
          >
            <path d={limbPath(skel.hip, skel.lKnee, skel.lFoot, limbStyle)} />
            {lFootTick && <path d={lFootTick} strokeWidth={strokeW * 0.9 * partStrokeMul('legs')} />}
          </g>

          {/* Back arm */}
          <g
            stroke={partColor('arms')}
            strokeWidth={strokeW * partStrokeMul('arms')}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            opacity={partOpacity('arms')}
          >
            <path d={limbPath(skel.shoulder, skel.lElbow, skel.lHand, limbStyle)} />
          </g>

          {/* Left-hand attached prop */}
          {!focusPart && renderHandProp(parts.leftHandProp, skel.lHand, skel.lElbow)}

          {/* Spine & Neck */}
          <path
            d={spinePath}
            stroke={partColor('torso')}
            strokeWidth={strokeW * 1.04 * partStrokeMul('torso')}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            opacity={partOpacity('torso')}
          />

          {/* Front leg */}
          <g
            stroke={partColor('legs')}
            strokeWidth={strokeW * partStrokeMul('legs')}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            opacity={partOpacity('legs')}
          >
            <path d={limbPath(skel.hip, skel.rKnee, skel.rFoot, limbStyle)} />
            {rFootTick && <path d={rFootTick} strokeWidth={strokeW * 0.9 * partStrokeMul('legs')} />}
          </g>

          {/* Head group */}
          <g opacity={partOpacity('head')}>
            <circle
              cx={skel.head[0]}
              cy={skel.head[1]}
              r={skel.headR}
              fill={paper}
              stroke={partColor('head')}
              strokeWidth={headStrokeW * partStrokeMul('head')}
            />
            {renderStickFace()}
            {renderEyewear()}
            {renderBow()}
            {renderHeadwear()}
          </g>

          {/* Front arm drawn after head so hands touching chin/head/salute read cleanly */}
          <path
            d={limbPath(skel.shoulder, skel.rElbow, skel.rHand, limbStyle)}
            stroke={partColor('arms')}
            strokeWidth={strokeW * partStrokeMul('arms')}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            opacity={partOpacity('arms')}
          />

          {/* Right-hand attached prop & optional 2-hand barbell */}
          {!focusPart && renderHandProp(parts.rightHandProp, skel.rHand, skel.rElbow)}
          {!focusPart && renderBarbell()}
        </>
      )}

      {/* Crisp joint dots highlighting the active modular part in thumbnails */}
      {focusPart === 'arms' && (
        <g fill={focusAccent} stroke={paper} strokeWidth="1.4">
          <circle cx={skel.shoulder[0]} cy={skel.shoulder[1]} r="3.4" />
          <circle cx={skel.lElbow[0]} cy={skel.lElbow[1]} r="3.4" />
          <circle cx={skel.lHand[0]} cy={skel.lHand[1]} r="4.0" />
          <circle cx={skel.rElbow[0]} cy={skel.rElbow[1]} r="3.4" />
          <circle cx={skel.rHand[0]} cy={skel.rHand[1]} r="4.0" />
        </g>
      )}
      {focusPart === 'legs' && (
        <g fill={focusAccent} stroke={paper} strokeWidth="1.4">
          <circle cx={skel.hip[0]} cy={skel.hip[1]} r="3.4" />
          <circle cx={skel.lKnee[0]} cy={skel.lKnee[1]} r="3.4" />
          <circle cx={skel.lFoot[0]} cy={skel.lFoot[1]} r="4.0" />
          <circle cx={skel.rKnee[0]} cy={skel.rKnee[1]} r="3.4" />
          <circle cx={skel.rFoot[0]} cy={skel.rFoot[1]} r="4.0" />
        </g>
      )}
      {focusPart === 'torso' && (
        <g fill={focusAccent} stroke={paper} strokeWidth="1.4">
          <circle cx={skel.shoulder[0]} cy={skel.shoulder[1]} r="4.2" />
          <circle cx={skel.hip[0]} cy={skel.hip[1]} r="4.2" />
        </g>
      )}
      {focusPart === 'head' && (
        <circle
          cx={skel.head[0]}
          cy={skel.head[1]}
          r={skel.headR + 4.5}
          fill="none"
          stroke="#38BDF8"
          strokeWidth="1.8"
          strokeDasharray="4 3"
          opacity="0.85"
        />
      )}
    </svg>
  );
});
VectorCharacter.displayName = 'VectorCharacter';
