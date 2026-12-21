import {
  CharacterElement,
  CharacterLimbStyle,
  CharacterParts,
  CharacterPose,
  HeadTurnValue,
  ModularPosePartKind,
  SavedArmsPoseData,
  SavedHeadPoseData,
  SavedLegsPoseData,
  SavedModularPose,
  SavedTorsoPoseData,
  StickJointPoint,
  StickRigPose,
} from '../types/storyboard';
import { resolveCharacterParts } from '../data/characterParts';
import { getStickPoseMeta } from '../data/stickPoses';
import { createId } from '../data/presets';

export const MODULAR_POSES_STORAGE_KEY = 'sb_modular_poses_v1';
const MODULAR_POSES_EVENT = 'sb-modular-poses-changed';

export const MODULAR_PART_LABELS: Record<ModularPosePartKind, string> = {
  head: 'Tư thế đầu',
  arms: 'Tư thế tay',
  legs: 'Tư thế chân',
  torso: 'Dáng người',
};

export const MODULAR_PART_SHORT_LABELS: Record<ModularPosePartKind, string> = {
  head: 'Đầu',
  arms: 'Tay',
  legs: 'Chân',
  torso: 'Dáng người',
};

const round1 = (n: number) => Math.round(n * 10) / 10;

const roundPt = (pt: StickJointPoint): StickJointPoint => [round1(pt[0]), round1(pt[1])];

const subPt = (a: StickJointPoint, b: StickJointPoint): StickJointPoint => [
  round1(a[0] - b[0]),
  round1(a[1] - b[1]),
];

const addPt = (a: StickJointPoint, b: StickJointPoint): StickJointPoint => [
  round1(a[0] + b[0]),
  round1(a[1] + b[1]),
];

export function resolveMergedRig(
  pose: CharacterPose,
  parts?: CharacterParts
): StickRigPose {
  const base = getStickPoseMeta(pose).rig;
  const custom = parts?.customRig || {};
  return {
    hip: custom.hip ? [...custom.hip] : [...base.hip],
    shoulder: custom.shoulder ? [...custom.shoulder] : [...base.shoulder],
    spineBend: custom.spineBend ?? base.spineBend,
    headDx: custom.headDx ?? base.headDx ?? 0,
    headDy: custom.headDy ?? base.headDy ?? 0,
    lElbow: custom.lElbow ? [...custom.lElbow] : [...base.lElbow],
    lHand: custom.lHand ? [...custom.lHand] : [...base.lHand],
    rElbow: custom.rElbow ? [...custom.rElbow] : [...base.rElbow],
    rHand: custom.rHand ? [...custom.rHand] : [...base.rHand],
    lKnee: custom.lKnee ? [...custom.lKnee] : [...base.lKnee],
    lFoot: custom.lFoot ? [...custom.lFoot] : [...base.lFoot],
    rKnee: custom.rKnee ? [...custom.rKnee] : [...base.rKnee],
    rFoot: custom.rFoot ? [...custom.rFoot] : [...base.rFoot],
    lToe: custom.lToe ?? base.lToe ?? -1,
    rToe: custom.rToe ?? base.rToe ?? 1,
  };
}

export function extractHeadPoseData(character: CharacterElement): SavedHeadPoseData {
  const parts = resolveCharacterParts(
    character.characterId,
    character.pose,
    character.expression,
    character.parts
  );
  const rig = resolveMergedRig(character.pose, parts);
  return {
    headDx: round1(rig.headDx ?? 0),
    headDy: round1(rig.headDy ?? 0),
    headTurn: character.headTurn,
  };
}

export function extractArmsPoseData(character: CharacterElement): SavedArmsPoseData {
  const parts = resolveCharacterParts(
    character.characterId,
    character.pose,
    character.expression,
    character.parts
  );
  const rig = resolveMergedRig(character.pose, parts);
  const meta = getStickPoseMeta(character.pose);
  return {
    lElbowOffset: subPt(rig.lElbow, rig.shoulder),
    lHandOffset: subPt(rig.lHand, rig.shoulder),
    rElbowOffset: subPt(rig.rElbow, rig.shoulder),
    rHandOffset: subPt(rig.rHand, rig.shoulder),
    limbStyle: parts.limbStyle || meta.defaultLimbStyle || 'curved',
  };
}

export function extractLegsPoseData(character: CharacterElement): SavedLegsPoseData {
  const parts = resolveCharacterParts(
    character.characterId,
    character.pose,
    character.expression,
    character.parts
  );
  const rig = resolveMergedRig(character.pose, parts);
  const meta = getStickPoseMeta(character.pose);
  return {
    lKneeOffset: subPt(rig.lKnee, rig.hip),
    lFootOffset: subPt(rig.lFoot, rig.hip),
    rKneeOffset: subPt(rig.rKnee, rig.hip),
    rFootOffset: subPt(rig.rFoot, rig.hip),
    lToe: rig.lToe ?? -1,
    rToe: rig.rToe ?? 1,
    limbStyle: parts.limbStyle || meta.defaultLimbStyle || 'curved',
  };
}

export function extractTorsoPoseData(character: CharacterElement): SavedTorsoPoseData {
  const parts = resolveCharacterParts(
    character.characterId,
    character.pose,
    character.expression,
    character.parts
  );
  const rig = resolveMergedRig(character.pose, parts);
  const meta = getStickPoseMeta(character.pose);
  return {
    hip: roundPt(rig.hip),
    shoulder: roundPt(rig.shoulder),
    spineBend: round1(rig.spineBend),
    bodyTurn: character.bodyTurn,
    limbStyle: parts.limbStyle || meta.defaultLimbStyle || 'curved',
    isKid: Boolean(parts.isKid),
    hasBow: Boolean(parts.hasBow),
  };
}

export interface ModularPosePatchPayload {
  head?: SavedHeadPoseData;
  arms?: SavedArmsPoseData;
  legs?: SavedLegsPoseData;
  torso?: SavedTorsoPoseData;
}

export function applyModularPoseDataToCharacter(
  character: CharacterElement,
  kind: ModularPosePartKind,
  payload: ModularPosePatchPayload
): {
  parts: CharacterParts;
  headTurn: HeadTurnValue;
  bodyTurn: number;
} {
  const currParts = resolveCharacterParts(
    character.characterId,
    character.pose,
    character.expression,
    character.parts
  );
  const currRig = resolveMergedRig(character.pose, currParts);
  const nextCustom: Partial<StickRigPose> = { ...(currParts.customRig || {}) };
  let nextHeadTurn: HeadTurnValue = character.headTurn;
  let nextBodyTurn: number = character.bodyTurn;
  let nextLimbStyle: CharacterLimbStyle | undefined = currParts.limbStyle;

  if (kind === 'head' && payload.head) {
    nextCustom.headDx = round1(payload.head.headDx);
    nextCustom.headDy = round1(payload.head.headDy);
    nextHeadTurn = payload.head.headTurn;
  } else if (kind === 'arms' && payload.arms) {
    const anchor = currRig.shoulder;
    nextCustom.lElbow = addPt(anchor, payload.arms.lElbowOffset);
    nextCustom.lHand = addPt(anchor, payload.arms.lHandOffset);
    nextCustom.rElbow = addPt(anchor, payload.arms.rElbowOffset);
    nextCustom.rHand = addPt(anchor, payload.arms.rHandOffset);
    if (payload.arms.limbStyle) {
      nextLimbStyle = payload.arms.limbStyle;
    }
  } else if (kind === 'legs' && payload.legs) {
    const anchor = currRig.hip;
    nextCustom.lKnee = addPt(anchor, payload.legs.lKneeOffset);
    nextCustom.lFoot = addPt(anchor, payload.legs.lFootOffset);
    nextCustom.rKnee = addPt(anchor, payload.legs.rKneeOffset);
    nextCustom.rFoot = addPt(anchor, payload.legs.rFootOffset);
    nextCustom.lToe = payload.legs.lToe;
    nextCustom.rToe = payload.legs.rToe;
    if (payload.legs.limbStyle) {
      nextLimbStyle = payload.legs.limbStyle;
    }
  } else if (kind === 'torso' && payload.torso) {
    const newShoulder = roundPt(payload.torso.shoulder);
    const newHip = roundPt(payload.torso.hip);
    const dShoulder = subPt(newShoulder, currRig.shoulder);
    const dHip = subPt(newHip, currRig.hip);

    // Keep existing arms attached to the new shoulder and existing legs attached to the new hip
    nextCustom.shoulder = newShoulder;
    nextCustom.hip = newHip;
    nextCustom.spineBend = round1(payload.torso.spineBend);
    nextCustom.lElbow = addPt(currRig.lElbow, dShoulder);
    nextCustom.lHand = addPt(currRig.lHand, dShoulder);
    nextCustom.rElbow = addPt(currRig.rElbow, dShoulder);
    nextCustom.rHand = addPt(currRig.rHand, dShoulder);
    nextCustom.lKnee = addPt(currRig.lKnee, dHip);
    nextCustom.lFoot = addPt(currRig.lFoot, dHip);
    nextCustom.rKnee = addPt(currRig.rKnee, dHip);
    nextCustom.rFoot = addPt(currRig.rFoot, dHip);
    nextCustom.lToe = currRig.lToe;
    nextCustom.rToe = currRig.rToe;

    nextBodyTurn = payload.torso.bodyTurn;
    nextLimbStyle = payload.torso.limbStyle;
  }

  return {
    parts: {
      ...currParts,
      limbStyle: nextLimbStyle,
      customRig: nextCustom,
    },
    headTurn: nextHeadTurn,
    bodyTurn: nextBodyTurn,
  };
}

export function applyCatalogPosePartToCharacter(
  character: CharacterElement,
  sourcePoseId: CharacterPose,
  kind: ModularPosePartKind
): {
  parts: CharacterParts;
  headTurn: HeadTurnValue;
  bodyTurn: number;
} {
  const sourceDummy: CharacterElement = {
    ...character,
    pose: sourcePoseId,
    headTurn: kind === 'head' ? 0 : character.headTurn,
    bodyTurn: kind === 'torso' ? 0 : character.bodyTurn,
    parts: {
      ...resolveCharacterParts(character.characterId, sourcePoseId, character.expression),
      customRig: undefined,
      limbStyle: getStickPoseMeta(sourcePoseId).defaultLimbStyle || 'curved',
    },
  };

  if (kind === 'head') {
    const data = extractHeadPoseData(sourceDummy);
    return applyModularPoseDataToCharacter(character, 'head', {
      head: { ...data, headTurn: character.headTurn },
    });
  }
  if (kind === 'arms') {
    return applyModularPoseDataToCharacter(character, 'arms', {
      arms: extractArmsPoseData(sourceDummy),
    });
  }
  if (kind === 'legs') {
    return applyModularPoseDataToCharacter(character, 'legs', {
      legs: extractLegsPoseData(sourceDummy),
    });
  }
  return applyModularPoseDataToCharacter(character, 'torso', {
    torso: {
      ...extractTorsoPoseData(sourceDummy),
      bodyTurn: character.bodyTurn,
    },
  });
}

export function resetCharacterPartToPoseDefault(
  character: CharacterElement,
  kind: ModularPosePartKind
): {
  parts: CharacterParts;
  headTurn: HeadTurnValue;
  bodyTurn: number;
} {
  const currParts = resolveCharacterParts(
    character.characterId,
    character.pose,
    character.expression,
    character.parts
  );
  const currRig = resolveMergedRig(character.pose, currParts);
  const baseRig = getStickPoseMeta(character.pose).rig;
  const nextCustom: Partial<StickRigPose> = { ...(currParts.customRig || {}) };

  if (kind === 'head') {
    delete nextCustom.headDx;
    delete nextCustom.headDy;
    const cleaned = Object.keys(nextCustom).length > 0 ? nextCustom : undefined;
    return {
      parts: { ...currParts, customRig: cleaned },
      headTurn: 0,
      bodyTurn: character.bodyTurn,
    };
  }

  if (kind === 'arms') {
    // Anchor default arms cleanly to current shoulder
    const armSource: CharacterElement = {
      ...character,
      parts: { ...currParts, customRig: undefined },
    };
    const res = applyModularPoseDataToCharacter(character, 'arms', {
      arms: extractArmsPoseData(armSource),
    });
    const customAfter = { ...(res.parts.customRig || {}) };
    if (
      Math.hypot(currRig.shoulder[0] - baseRig.shoulder[0], currRig.shoulder[1] - baseRig.shoulder[1]) < 0.2
    ) {
      delete customAfter.lElbow;
      delete customAfter.lHand;
      delete customAfter.rElbow;
      delete customAfter.rHand;
    }
    return {
      parts: {
        ...res.parts,
        customRig: Object.keys(customAfter).length > 0 ? customAfter : undefined,
      },
      headTurn: res.headTurn,
      bodyTurn: res.bodyTurn,
    };
  }

  if (kind === 'legs') {
    const legSource: CharacterElement = {
      ...character,
      parts: { ...currParts, customRig: undefined },
    };
    const res = applyModularPoseDataToCharacter(character, 'legs', {
      legs: extractLegsPoseData(legSource),
    });
    const customAfter = { ...(res.parts.customRig || {}) };
    if (
      Math.hypot(currRig.hip[0] - baseRig.hip[0], currRig.hip[1] - baseRig.hip[1]) < 0.2
    ) {
      delete customAfter.lKnee;
      delete customAfter.lFoot;
      delete customAfter.rKnee;
      delete customAfter.rFoot;
      delete customAfter.lToe;
      delete customAfter.rToe;
    }
    return {
      parts: {
        ...res.parts,
        customRig: Object.keys(customAfter).length > 0 ? customAfter : undefined,
      },
      headTurn: res.headTurn,
      bodyTurn: res.bodyTurn,
    };
  }

  // torso reset
  const dShoulder = subPt(baseRig.shoulder, currRig.shoulder);
  const dHip = subPt(baseRig.hip, currRig.hip);
  delete nextCustom.hip;
  delete nextCustom.shoulder;
  delete nextCustom.spineBend;
  if (nextCustom.lElbow) nextCustom.lElbow = addPt(nextCustom.lElbow, dShoulder);
  if (nextCustom.lHand) nextCustom.lHand = addPt(nextCustom.lHand, dShoulder);
  if (nextCustom.rElbow) nextCustom.rElbow = addPt(nextCustom.rElbow, dShoulder);
  if (nextCustom.rHand) nextCustom.rHand = addPt(nextCustom.rHand, dShoulder);
  if (nextCustom.lKnee) nextCustom.lKnee = addPt(nextCustom.lKnee, dHip);
  if (nextCustom.lFoot) nextCustom.lFoot = addPt(nextCustom.lFoot, dHip);
  if (nextCustom.rKnee) nextCustom.rKnee = addPt(nextCustom.rKnee, dHip);
  if (nextCustom.rFoot) nextCustom.rFoot = addPt(nextCustom.rFoot, dHip);

  return {
    parts: {
      ...currParts,
      limbStyle: getStickPoseMeta(character.pose).defaultLimbStyle || 'curved',
      customRig: Object.keys(nextCustom).length > 0 ? nextCustom : undefined,
    },
    headTurn: character.headTurn,
    bodyTurn: 0,
  };
}

export function buildPreviewPropsForModularPose(
  preset: SavedModularPose,
  baseParts?: CharacterParts
): {
  pose: CharacterPose;
  parts: CharacterParts;
  headTurn: HeadTurnValue;
  bodyTurn: number;
} {
  const neutralChar: CharacterElement = {
    id: 'preview',
    type: 'character',
    name: 'Preview',
    x: 0,
    y: 0,
    width: 100,
    height: 180,
    rotation: 0,
    characterId: 'adult-male',
    pose: 'stand',
    bodyTurn: 0,
    headTurn: 0,
    expression: preset.kind === 'head' ? 'neutral' : 'none',
    crop: preset.kind === 'head' ? 'closeup' : 'full',
    parts: {
      ...(baseParts || {}),
      customRig: undefined,
      limbStyle: 'curved',
      rightHandProp: 'none',
      leftHandProp: 'none',
    },
  };
  const applied = applyModularPoseDataToCharacter(neutralChar, preset.kind, preset);
  return {
    pose: 'stand',
    parts: applied.parts,
    headTurn: applied.headTurn,
    bodyTurn: applied.bodyTurn,
  };
}

export function loadSavedModularPoses(): SavedModularPose[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(MODULAR_POSES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedModularPose =>
        Boolean(
          item &&
            typeof item.id === 'string' &&
            typeof item.name === 'string' &&
            (item.kind === 'head' ||
              item.kind === 'arms' ||
              item.kind === 'legs' ||
              item.kind === 'torso')
        )
    );
  } catch {
    return [];
  }
}

function writeSavedModularPoses(items: SavedModularPose[]): SavedModularPose[] {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(MODULAR_POSES_STORAGE_KEY, JSON.stringify(items));
      window.dispatchEvent(new CustomEvent(MODULAR_POSES_EVENT));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }
  return items;
}

export function saveModularPosePreset(
  character: CharacterElement,
  kind: ModularPosePartKind,
  rawName?: string
): { created: SavedModularPose; all: SavedModularPose[] } {
  const existing = loadSavedModularPoses();
  const sameKindCount = existing.filter((p) => p.kind === kind).length;
  const trimmed = (rawName || '').trim();
  const defaultPrefix =
    kind === 'head'
      ? 'Đầu'
      : kind === 'arms'
        ? 'Tay'
        : kind === 'legs'
          ? 'Chân'
          : 'Dáng người';
  const name = trimmed || `${defaultPrefix} #${sameKindCount + 1}`;

  const created: SavedModularPose = {
    id: createId('mpose'),
    kind,
    name,
    createdAt: Date.now(),
    ...(kind === 'head' ? { head: extractHeadPoseData(character) } : {}),
    ...(kind === 'arms' ? { arms: extractArmsPoseData(character) } : {}),
    ...(kind === 'legs' ? { legs: extractLegsPoseData(character) } : {}),
    ...(kind === 'torso' ? { torso: extractTorsoPoseData(character) } : {}),
  };

  const next = [created, ...existing];
  writeSavedModularPoses(next);
  return { created, all: next };
}

export function deleteSavedModularPose(id: string): SavedModularPose[] {
  const existing = loadSavedModularPoses();
  const next = existing.filter((item) => item.id !== id);
  return writeSavedModularPoses(next);
}

export function subscribeSavedModularPoses(listener: (items: SavedModularPose[]) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => listener(loadSavedModularPoses());
  window.addEventListener(MODULAR_POSES_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(MODULAR_POSES_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}
