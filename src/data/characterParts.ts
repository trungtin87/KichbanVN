import {
  CharacterExpression,
  CharacterId,
  CharacterParts,
  CharacterPartTab,
  CharacterPose,
  FaceStyleId,
} from '../types/storyboard';
import { getStickPoseMeta } from './stickPoses';

export interface PartFilterOption {
  id: string;
  label: string;
}

export interface PartOptionMeta<T extends string = string> {
  id: T;
  label: string;
  categories: string[];
  keywords?: string[];
}

export interface PartTabConfig {
  id: CharacterPartTab;
  label: string;
  filters: PartFilterOption[];
  items: PartOptionMeta[];
}

// Kept as empty compatibility export for any legacy consumers
export const CHARACTER_PART_TABS: PartTabConfig[] = [];

export const DEFAULT_PARTS_BY_CHARACTER: Record<CharacterId, CharacterParts> = {
  'adult-male': {
    isKid: false,
    hasBow: false,
    bowColor: '#14171A',
    strokeWeight: 1,
  },
  'adult-female': {
    isKid: false,
    hasBow: true,
    bowColor: '#14171A',
    strokeWeight: 1,
  },
  'kid-male': {
    isKid: true,
    hasBow: false,
    bowColor: '#14171A',
    strokeWeight: 1,
  },
  'kid-female': {
    isKid: true,
    hasBow: true,
    bowColor: '#14171A',
    strokeWeight: 1,
  },
  // Legacy character mappings -> automatically render as Stick Figures
  jim: { isKid: false, hasBow: false, bowColor: '#14171A', strokeWeight: 1 },
  alex: { isKid: false, hasBow: false, bowColor: '#14171A', strokeWeight: 1 },
  niko: { isKid: true, hasBow: false, bowColor: '#14171A', strokeWeight: 1 },
  trixcy: { isKid: false, hasBow: true, bowColor: '#14171A', strokeWeight: 1 },
  luna: { isKid: false, hasBow: true, bowColor: '#14171A', strokeWeight: 1 },
  maya: { isKid: false, hasBow: true, bowColor: '#14171A', strokeWeight: 1 },
  mina: { isKid: false, hasBow: true, bowColor: '#14171A', strokeWeight: 1 },
  'meo-map': {
    isKid: true,
    hasBow: false,
    bowColor: '#E11D2E',
    strokeWeight: 1,
    isCat: true,
    catHoodieColor: '#E11D2E',
    lockBoneLength: true,
    lockTailLength: true,
    eyewear: 'sunglasses',
    accessoryColor: '#1E2024',
  },
};

export function resolveCharacterParts(
  characterId: CharacterId,
  pose?: CharacterPose,
  _expression?: CharacterExpression,
  overrideParts?: CharacterParts
): CharacterParts {
  const base =
    DEFAULT_PARTS_BY_CHARACTER[characterId] || DEFAULT_PARTS_BY_CHARACTER['adult-male'];

  // When loading old saved projects, infer isKid / hasBow from characterId if overrideParts lacked them
  const merged: CharacterParts = {
    ...base,
    ...(overrideParts || {}),
  };

  if (overrideParts && overrideParts.isKid === undefined) {
    merged.isKid = base.isKid;
  }
  if (overrideParts && overrideParts.hasBow === undefined) {
    merged.hasBow = base.hasBow;
  }
  if (overrideParts && overrideParts.isCat === undefined) {
    merged.isCat = base.isCat;
  }
  if (!merged.catHoodieColor && base.catHoodieColor) {
    merged.catHoodieColor = base.catHoodieColor;
  }
  if (overrideParts && overrideParts.lockBoneLength === undefined && base.lockBoneLength !== undefined) {
    merged.lockBoneLength = base.lockBoneLength;
  }
  if (overrideParts && overrideParts.lockTailLength === undefined && base.lockTailLength !== undefined) {
    merged.lockTailLength = base.lockTailLength;
  }
  if (merged.limbStyle === undefined && pose) {
    merged.limbStyle = getStickPoseMeta(pose).defaultLimbStyle || 'curved';
  }

  return merged;
}

export function poseToParts(
  pose: CharacterPose,
  current: CharacterParts
): Partial<CharacterParts> {
  // Switching pose clears custom joint drag overrides and aligns limb style with pose default,
  // while keeping all equipped accessories (glasses, hats, hand props) intact.
  const meta = getStickPoseMeta(pose);
  return {
    ...current,
    customRig: undefined,
    limbStyle: meta.defaultLimbStyle || 'curved',
  };
}

export function expressionToFace(expression: CharacterExpression): FaceStyleId {
  const map: Record<CharacterExpression, FaceStyleId> = {
    none: 'none',
    neutral: 'calm',
    happy: 'happy',
    laugh: 'laugh',
    'smile-blush': 'happy',
    smirk: 'smirk',
    love: 'happy',
    starry: 'happy',
    wink: 'wink',
    surprised: 'surprised',
    shocked: 'surprised',
    scared: 'sad',
    sad: 'sad',
    cry: 'sad',
    angry: 'angry',
    furious: 'angry',
    think: 'think',
    confused: 'think',
    sleepy: 'calm',
    dizzy: 'surprised',
    talk: 'talk',
  };
  return map[expression] || 'none';
}

export function isTopDark(): boolean {
  return false;
}
