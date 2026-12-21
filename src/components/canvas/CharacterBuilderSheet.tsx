import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  BookmarkPlus,
  Eraser,
  FlipHorizontal2,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import {
  CharacterElement,
  CharacterEyewearId,
  CharacterHandPropId,
  CharacterHeadwearId,
  CharacterLimbStyle,
  CharacterParts,
  HeadTurnValue,
  ModularPosePartKind,
  SavedModularPose,
} from '../../types/storyboard';
import { resolveCharacterParts } from '../../data/characterParts';
import { getStickPoseMeta } from '../../data/stickPoses';
import {
  ACCESSORY_COLORS,
  ACCESSORY_GENDER_FILTERS,
  AccessoryGenderFilter,
  countEquippedAccessories,
  EYEWEAR_CATALOG,
  HAND_PROP_CATALOG,
  HAND_PROP_CATEGORIES,
  HandPropCategory,
  HEADWEAR_CATALOG,
} from '../../data/characterAccessories';
import { VectorCharacter } from '../vector/VectorCharacter';
import {
  applyModularPoseDataToCharacter,
  buildPreviewPropsForModularPose,
  deleteSavedModularPose,
  loadSavedModularPoses,
  MODULAR_PART_LABELS,
  MODULAR_PART_SHORT_LABELS,
  resetCharacterPartToPoseDefault,
  resolveMergedRig,
  saveModularPosePreset,
  subscribeSavedModularPoses,
} from '../../utils/savedModularPoses';

export type BuilderSheetTab = 'rig' | 'accessories';
export type RigDragMode = 'ik' | 'free';
export type RigPartFocus = 'all' | ModularPosePartKind;
type AccessorySlotTab = 'eyewear' | 'headwear' | 'rightHand' | 'leftHand';

interface CharacterBuilderSheetProps {
  character: CharacterElement;
  activeTab: BuilderSheetTab;
  rigDragMode: RigDragMode;
  rigPartFocus?: RigPartFocus;
  onChangeRigPartFocus?: (part: RigPartFocus) => void;
  onChangeTab: (tab: BuilderSheetTab) => void;
  onChangeRigDragMode: (mode: RigDragMode) => void;
  onUpdateParts: (nextParts: CharacterParts) => void;
  onApplyCharacterPatch?: (patch: {
    parts: CharacterParts;
    headTurn?: HeadTurnValue;
    bodyTurn?: number;
  }) => void;
  onToggleFlipX?: () => void;
  onClose: () => void;
}

const BOW_COLORS = [
  { label: 'Mực đen', value: '#14171A' },
  { label: 'Trắng viền đen', value: '#FFFFFF' },
  { label: 'Đỏ đô', value: '#B91C1C' },
  { label: 'Xanh biển', value: '#1D4ED8' },
  { label: 'Tím', value: '#7C3AED' },
  { label: 'Xanh lá', value: '#047857' },
];

const STROKE_WEIGHTS = [
  { label: 'Mảnh', value: 0.75 },
  { label: 'Vừa', value: 1 },
  { label: 'Đậm', value: 1.35 },
];

const RIG_FOCUS_TABS: { id: RigPartFocus; label: string }[] = [
  { id: 'all', label: 'Tổng quan' },
  { id: 'head', label: 'Đầu' },
  { id: 'arms', label: 'Tay' },
  { id: 'legs', label: 'Chân' },
  { id: 'torso', label: 'Dáng người' },
];

const HEAD_TURN_STEPS: { val: HeadTurnValue; label: string }[] = [
  { val: -3, label: 'Sau T' },
  { val: -2, label: 'Nghiêng T' },
  { val: -1, label: '3/4 T' },
  { val: 0, label: 'Thẳng' },
  { val: 1, label: '3/4 P' },
  { val: 2, label: 'Nghiêng P' },
  { val: 3, label: 'Sau P' },
];

const TOE_OPTIONS: { val: -1 | 0 | 1; label: string }[] = [
  { val: -1, label: 'Trái' },
  { val: 0, label: 'Thẳng' },
  { val: 1, label: 'Phải' },
];

const AccessoryMiniIcon: React.FC<{
  kind: 'eyewear' | 'headwear' | 'hand';
  id: string;
}> = ({ kind, id }) => {
  if (id === 'none') {
    return (
      <svg viewBox="0 0 32 32" className="w-6 h-6 text-current" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="16" cy="16" r="9" strokeDasharray="3 3" opacity="0.6" />
        <line x1="10" y1="22" x2="22" y2="10" opacity="0.7" />
      </svg>
    );
  }
  if (kind === 'eyewear') {
    return (
      <svg viewBox="0 0 36 24" className="w-7 h-5 text-current" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {id === 'glasses-rect' && (
          <>
            <rect x="3" y="7" width="12" height="9" rx="1.5" />
            <rect x="21" y="7" width="12" height="9" rx="1.5" />
            <line x1="15" y1="11" x2="21" y2="11" />
          </>
        )}
        {id === 'browline' && (
          <>
            <path d="M3 8 Q9 6 15 9 L14 16 Q9 18 4 16 Z" strokeWidth="1.5" />
            <path d="M21 9 Q27 6 33 8 L32 16 Q27 18 22 16 Z" strokeWidth="1.5" />
            <path d="M2.5 8 Q9 5.5 15 8.5" strokeWidth="3" />
            <path d="M21 8.5 Q27 5.5 33.5 8" strokeWidth="3" />
            <line x1="15" y1="9" x2="21" y2="9" />
          </>
        )}
        {id === 'glasses-round' && (
          <>
            <circle cx="10" cy="12" r="5.5" />
            <circle cx="26" cy="12" r="5.5" />
            <path d="M15.5 11.5 Q18 9.5 20.5 11.5" />
          </>
        )}
        {id === 'sunglasses' && (
          <>
            <rect x="3" y="7" width="12.5" height="9.5" rx="2" fill="currentColor" fillOpacity="0.85" />
            <rect x="20.5" y="7" width="12.5" height="9.5" rx="2" fill="currentColor" fillOpacity="0.85" />
            <line x1="15.5" y1="10" x2="20.5" y2="10" strokeWidth="2.4" />
          </>
        )}
        {id === 'aviator' && (
          <>
            <path d="M3 8 H15 Q14.5 17 9 17.5 Q3 17 3 8 Z" fill="currentColor" fillOpacity="0.65" />
            <path d="M21 8 H33 Q33 17 27 17.5 Q21.5 17 21 8 Z" fill="currentColor" fillOpacity="0.65" />
            <line x1="15" y1="8.5" x2="21" y2="8.5" />
            <line x1="15" y1="11" x2="21" y2="11" />
          </>
        )}
        {id === 'visor' && (
          <path d="M3 8 H33 Q34 15.5 27 17 L18 14 L9 17 Q2 15.5 3 8 Z" fill="currentColor" fillOpacity="0.8" />
        )}
        {id === 'cat-eye' && (
          <>
            <path d="M2 6 L15 9.5 Q14.5 17 8.5 17 Q4 16.5 2 6 Z" />
            <path d="M34 6 L21 9.5 Q21.5 17 27.5 17 Q32 16.5 34 6 Z" />
            <line x1="15" y1="10" x2="21" y2="10" />
          </>
        )}
        {id === 'oval-chic' && (
          <>
            <ellipse cx="9.5" cy="12" rx="6" ry="4.2" />
            <ellipse cx="26.5" cy="12" rx="6" ry="4.2" />
            <path d="M15.5 11.5 Q18 10 20.5 11.5" />
          </>
        )}
        {id === 'oversized-shades' && (
          <>
            <rect x="2.5" y="5.5" width="13.5" height="12" rx="4.5" fill="currentColor" fillOpacity="0.82" />
            <rect x="20" y="5.5" width="13.5" height="12" rx="4.5" fill="currentColor" fillOpacity="0.82" />
            <line x1="16" y1="9.5" x2="20" y2="9.5" strokeWidth="2.2" />
          </>
        )}
        {id === 'heart-glasses' && (
          <>
            <path d="M9.5 10 C9.5 7, 3.5 7, 3.5 11 C3.5 14.5, 9.5 18, 9.5 18 C9.5 18, 15.5 14.5, 15.5 11 C15.5 7, 9.5 7, 9.5 10 Z" fill="currentColor" fillOpacity="0.6" />
            <path d="M26.5 10 C26.5 7, 20.5 7, 20.5 11 C20.5 14.5, 26.5 18, 26.5 18 C26.5 18, 32.5 14.5, 32.5 11 C32.5 7, 26.5 7, 26.5 10 Z" fill="currentColor" fillOpacity="0.6" />
            <line x1="15.5" y1="10" x2="20.5" y2="10" />
          </>
        )}
      </svg>
    );
  }
  if (kind === 'headwear') {
    return (
      <svg viewBox="0 0 36 28" className="w-7 h-5 text-current" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {id === 'cap' && (
          <>
            <path d="M6 19 C6 9, 25 9, 25 19 Z" fill="currentColor" fillOpacity="0.22" />
            <path d="M16 19 H33 Q33 22 25 22 H16 Z" fill="currentColor" fillOpacity="0.45" />
          </>
        )}
        {id === 'fedora' && (
          <>
            <path d="M9 18 L11 8 Q18 6 25 8 L27 18 Z" fill="currentColor" fillOpacity="0.22" />
            <line x1="3" y1="19" x2="33" y2="19" strokeWidth="2.4" />
          </>
        )}
        {id === 'cowboy' && (
          <>
            <path d="M10 18 L12 8 Q15 6 18 9.5 Q21 6 24 8 L26 18 Z" fill="currentColor" fillOpacity="0.24" />
            <path d="M3 14 Q9 22 18 20 Q27 22 33 14" strokeWidth="2.5" />
          </>
        )}
        {id === 'newsboy' && (
          <>
            <path d="M6 18 C4 10, 29 9, 27 18 Z" fill="currentColor" fillOpacity="0.24" />
            <path d="M17 18 L33 19 Q31 22 17 21 Z" fill="currentColor" fillOpacity="0.45" />
          </>
        )}
        {id === 'beanie' && (
          <>
            <path d="M8 17 C8 8, 28 8, 28 17 Z" fill="currentColor" fillOpacity="0.25" />
            <rect x="7" y="16.5" width="22" height="5" rx="2" />
            <circle cx="18" cy="7" r="2.8" />
          </>
        )}
        {id === 'helmet' && (
          <path d="M6 20 C6 7, 30 7, 30 20 Q18 22 6 20 Z" fill="currentColor" fillOpacity="0.28" />
        )}
        {id === 'sunhat' && (
          <>
            <path d="M11 17 C11 9, 25 9, 25 17 Z" fill="currentColor" fillOpacity="0.24" />
            <path d="M2 20 Q18 14 34 20 Q18 23 2 20 Z" fill="currentColor" fillOpacity="0.18" />
          </>
        )}
        {id === 'beret' && (
          <>
            <path d="M6 18 C4 9, 32 9, 28 18 Q17 20 6 18 Z" fill="currentColor" fillOpacity="0.26" />
            <line x1="18" y1="10" x2="21" y2="6" />
          </>
        )}
        {id === 'cloche' && (
          <>
            <path d="M8 18 C8 8, 28 8, 28 18 Q31 21 29 22 H7 Q5 21 8 18 Z" fill="currentColor" fillOpacity="0.25" />
            <circle cx="24" cy="17" r="2" fill="currentColor" />
          </>
        )}
        {id === 'nonla' && (
          <path d="M3 20 L18 6 L33 20 Q18 23 3 20 Z" fill="currentColor" fillOpacity="0.2" />
        )}
        {id === 'crown' && (
          <path d="M6 21 L5 9 L12 15 L18 6 L24 15 L31 9 L30 21 Z" fill="currentColor" fillOpacity="0.32" />
        )}
        {id === 'chef' && (
          <>
            <path d="M9 17 C4 14, 5 6, 13 8 C15 4, 21 4, 23 8 C31 6, 32 14, 27 17 Z" />
            <rect x="9" y="17" width="18" height="4.5" />
          </>
        )}
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 36 28" className="w-7 h-5 text-current" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {id === 'phone' && (
        <>
          <rect x="12" y="4" width="12" height="20" rx="2" />
          <line x1="16" y1="21" x2="20" y2="21" />
        </>
      )}
      {id === 'umbrella' && (
        <>
          <path d="M5 13 C7 4, 29 4, 31 13 Q18 11 5 13 Z" fill="currentColor" fillOpacity="0.2" />
          <path d="M18 12 V23 Q18 26 21 26" />
        </>
      )}
      {id === 'cane' && <path d="M13 8 Q13 4 17 4 Q21 4 21 9 V25" strokeWidth="2.4" />}
      {id === 'baton' && <line x1="6" y1="22" x2="30" y2="6" strokeWidth="3.4" />}
      {id === 'sword' && (
        <>
          <path d="M8 22 L28 4 L30 6 L10 24 Z" fill="currentColor" fillOpacity="0.22" />
          <line x1="7" y1="17" x2="14" y2="24" strokeWidth="2.4" />
        </>
      )}
      {id === 'gun' && (
        <path d="M7 9 H27 V14 H16 L13 23 H8 L10 14 H7 Z" fill="currentColor" fillOpacity="0.25" />
      )}
      {id === 'rifle' && (
        <>
          <path d="M3 16 L10 12 H24 V16 H14 L6 20 Z" fill="currentColor" fillOpacity="0.25" />
          <line x1="24" y1="13" x2="34" y2="13" strokeWidth="2.2" />
          <line x1="17" y1="16" x2="19" y2="22" strokeWidth="2.2" />
        </>
      )}
      {id === 'shield' && <path d="M10 5 H26 V14 C26 20 18 24 18 24 C18 24 10 20 10 14 Z" fill="currentColor" fillOpacity="0.22" />}
      {id === 'briefcase' && (
        <>
          <path d="M14 9 V6 H22 V9" />
          <rect x="7" y="9" width="22" height="14" rx="2" fill="currentColor" fillOpacity="0.2" />
        </>
      )}
      {id === 'bag' && (
        <>
          <path d="M13 10 Q18 4 23 10" />
          <path d="M10 10 H26 L28 24 H8 Z" fill="currentColor" fillOpacity="0.2" />
        </>
      )}
      {id === 'cup' && (
        <>
          <path d="M12 9 H24 L22 23 H14 Z" />
          <line x1="11" y1="8" x2="25" y2="8" strokeWidth="2.4" />
        </>
      )}
      {id === 'mic' && (
        <>
          <circle cx="22" cy="9" r="4.5" fill="currentColor" fillOpacity="0.25" />
          <line x1="19" y1="12" x2="10" y2="23" strokeWidth="2.6" />
        </>
      )}
      {id === 'book' && (
        <>
          <rect x="8" y="6" width="20" height="16" rx="1.5" />
          <line x1="18" y1="6" x2="18" y2="22" />
        </>
      )}
      {id === 'camera' && (
        <>
          <rect x="7" y="8" width="22" height="14" rx="2" />
          <circle cx="18" cy="15" r="4" />
        </>
      )}
      {id === 'flashlight' && (
        <>
          <rect x="5" y="12" width="13" height="5" rx="1" />
          <polygon points="18,11 24,9 24,20 18,18" fill="currentColor" fillOpacity="0.28" />
          <line x1="27" y1="11" x2="32" y2="9" />
          <line x1="27" y1="14.5" x2="33" y2="14.5" />
          <line x1="27" y1="18" x2="32" y2="20" />
        </>
      )}
      {id === 'dumbbell' && (
        <>
          <line x1="9" y1="14" x2="27" y2="14" strokeWidth="2.6" />
          <rect x="6" y="8" width="4" height="12" rx="1" fill="currentColor" fillOpacity="0.4" />
          <rect x="26" y="8" width="4" height="12" rx="1" fill="currentColor" fillOpacity="0.4" />
        </>
      )}
      {id === 'barbell' && (
        <>
          <line x1="3" y1="14" x2="33" y2="14" strokeWidth="2.4" />
          <rect x="4" y="6" width="3.5" height="16" rx="1" fill="currentColor" fillOpacity="0.45" />
          <rect x="8.5" y="8.5" width="2.5" height="11" rx="0.5" />
          <rect x="28.5" y="6" width="3.5" height="16" rx="1" fill="currentColor" fillOpacity="0.45" />
          <rect x="25" y="8.5" width="2.5" height="11" rx="0.5" />
        </>
      )}
    </svg>
  );
};

export const CharacterBuilderSheet: React.FC<CharacterBuilderSheetProps> = ({
  character,
  activeTab,
  rigDragMode,
  rigPartFocus: controlledFocus,
  onChangeRigPartFocus,
  onChangeTab,
  onChangeRigDragMode,
  onUpdateParts,
  onApplyCharacterPatch,
  onToggleFlipX,
  onClose,
}) => {
  const [accSlot, setAccSlot] = useState<AccessorySlotTab>('rightHand');
  const [handCategory, setHandCategory] = useState<HandPropCategory>('all');
  const [eyewearGender, setEyewearGender] = useState<AccessoryGenderFilter>('all');
  const [headwearGender, setHeadwearGender] = useState<AccessoryGenderFilter>('all');
  const [internalFocus, setInternalFocus] = useState<RigPartFocus>('all');
  const [savedPoses, setSavedPoses] = useState<SavedModularPose[]>(() => loadSavedModularPoses());
  const [saveNameInput, setSaveNameInput] = useState('');
  const [justSavedKind, setJustSavedKind] = useState<ModularPosePartKind | null>(null);

  const rigFocus = controlledFocus ?? internalFocus;
  const setRigFocus = (part: RigPartFocus) => {
    if (onChangeRigPartFocus) onChangeRigPartFocus(part);
    else setInternalFocus(part);
  };

  useEffect(() => {
    return subscribeSavedModularPoses(setSavedPoses);
  }, []);

  const currentParts = useMemo(
    () =>
      resolveCharacterParts(
        character.characterId,
        character.pose,
        character.expression,
        character.parts
      ),
    [character.characterId, character.pose, character.expression, character.parts]
  );

  const mergedRig = useMemo(
    () => resolveMergedRig(character.pose, currentParts),
    [character.pose, currentParts]
  );

  const poseMeta = useMemo(() => getStickPoseMeta(character.pose), [character.pose]);
  const isKid = Boolean(currentParts.isKid);
  const hasBow = Boolean(currentParts.hasBow);
  const bowColor = currentParts.bowColor || '#14171A';
  const strokeWeight = currentParts.strokeWeight ?? 1;
  const limbStyle: CharacterLimbStyle = currentParts.limbStyle || poseMeta.defaultLimbStyle || 'curved';
  const spineBend = mergedRig.spineBend;
  const headDx = mergedRig.headDx ?? 0;
  const headDy = mergedRig.headDy ?? 0;
  const lToe = mergedRig.lToe ?? -1;
  const rToe = mergedRig.rToe ?? 1;
  const hasCustomRig = Boolean(currentParts.customRig && Object.keys(currentParts.customRig).length > 0);

  const eyewear: CharacterEyewearId = currentParts.eyewear || 'none';
  const headwear: CharacterHeadwearId = currentParts.headwear || 'none';
  const rightHandProp: CharacterHandPropId = currentParts.rightHandProp || 'none';
  const leftHandProp: CharacterHandPropId = currentParts.leftHandProp || 'none';
  const accColor = currentParts.accessoryColor || '#14171A';
  const propScale = currentParts.propScale ?? 1;
  const equippedCount = countEquippedAccessories(currentParts);

  const applyCharPatch = (patch: {
    parts: CharacterParts;
    headTurn?: HeadTurnValue;
    bodyTurn?: number;
  }) => {
    if (onApplyCharacterPatch) {
      onApplyCharacterPatch(patch);
    } else {
      onUpdateParts(patch.parts);
    }
  };

  const updateStickRig = (patch: Partial<NonNullable<CharacterParts['customRig']>>) => {
    onUpdateParts({
      ...currentParts,
      customRig: {
        ...(currentParts.customRig || {}),
        ...patch,
      },
    });
  };

  const handleSavePart = (kind: ModularPosePartKind, customName?: string) => {
    const { all } = saveModularPosePreset(character, kind, customName);
    setSavedPoses(all);
    setSaveNameInput('');
    setJustSavedKind(kind);
    window.setTimeout(() => {
      setJustSavedKind((prev) => (prev === kind ? null : prev));
    }, 1400);
  };

  const handleApplySavedPart = (preset: SavedModularPose) => {
    const res = applyModularPoseDataToCharacter(character, preset.kind, preset);
    applyCharPatch(res);
  };

  const handleMirrorArms = () => {
    const sx = mergedRig.shoulder[0];
    updateStickRig({
      lElbow: [Math.round((2 * sx - mergedRig.rElbow[0]) * 10) / 10, mergedRig.rElbow[1]],
      lHand: [Math.round((2 * sx - mergedRig.rHand[0]) * 10) / 10, mergedRig.rHand[1]],
      rElbow: [Math.round((2 * sx - mergedRig.lElbow[0]) * 10) / 10, mergedRig.lElbow[1]],
      rHand: [Math.round((2 * sx - mergedRig.lHand[0]) * 10) / 10, mergedRig.lHand[1]],
    });
  };

  const handleMirrorLegs = () => {
    const hx = mergedRig.hip[0];
    updateStickRig({
      lKnee: [Math.round((2 * hx - mergedRig.rKnee[0]) * 10) / 10, mergedRig.rKnee[1]],
      lFoot: [Math.round((2 * hx - mergedRig.rFoot[0]) * 10) / 10, mergedRig.rFoot[1]],
      rKnee: [Math.round((2 * hx - mergedRig.lKnee[0]) * 10) / 10, mergedRig.lKnee[1]],
      rFoot: [Math.round((2 * hx - mergedRig.lFoot[0]) * 10) / 10, mergedRig.lFoot[1]],
      lToe: ((rToe * -1) as -1 | 0 | 1),
      rToe: ((lToe * -1) as -1 | 0 | 1),
    });
  };

  const filteredHandProps = useMemo(() => {
    if (handCategory === 'all') return HAND_PROP_CATALOG;
    return HAND_PROP_CATALOG.filter((p) => p.id === 'none' || p.category === handCategory);
  }, [handCategory]);

  const filteredEyewear = useMemo(() => {
    if (eyewearGender === 'all') return EYEWEAR_CATALOG;
    return EYEWEAR_CATALOG.filter(
      (item) => item.id === 'none' || item.gender === eyewearGender || item.gender === 'unisex'
    );
  }, [eyewearGender]);

  const filteredHeadwear = useMemo(() => {
    if (headwearGender === 'all') return HEADWEAR_CATALOG;
    return HEADWEAR_CATALOG.filter(
      (item) => item.id === 'none' || item.gender === headwearGender || item.gender === 'unisex'
    );
  }, [headwearGender]);

  const activeHandProp = accSlot === 'leftHand' ? leftHandProp : rightHandProp;
  const focusedSavedPresets = useMemo(() => {
    if (rigFocus === 'all') return [];
    return savedPoses.filter((p) => p.kind === rigFocus);
  }, [rigFocus, savedPoses]);

  const savedCountsByKind = useMemo(() => {
    const counts: Record<ModularPosePartKind, number> = { head: 0, arms: 0, legs: 0, torso: 0 };
    for (const p of savedPoses) counts[p.kind] += 1;
    return counts;
  }, [savedPoses]);

  return (
    <div className="relative bg-[#181820] border-t-2 border-[#363644] shadow-[0_-6px_0_rgba(0,0,0,0.45)] shrink-0 z-40 px-3 sm:px-4 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-white">
      <div className="w-10 h-1 bg-white/25 mx-auto mb-2" />

      <div className="max-w-3xl mx-auto space-y-2.5">
        {/* Top Tab Header */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="inline-flex items-center bg-[#121216] border border-[#363644] p-0.5 shrink-0">
            <button
              onClick={() => onChangeTab('rig')}
              className={`px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.06em] whitespace-nowrap cursor-pointer transition-colors ${
                activeTab === 'rig'
                  ? 'bg-white text-[#121214]'
                  : 'text-white/70 hover:text-white'
              }`}
            >
              Khớp & Dáng
            </button>
            <button
              onClick={() => onChangeTab('accessories')}
              className={`px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.06em] whitespace-nowrap cursor-pointer transition-colors ${
                activeTab === 'accessories'
                  ? 'bg-white text-[#121214]'
                  : 'text-white/70 hover:text-white'
              }`}
            >
              Phụ kiện{equippedCount > 0 ? ` (${equippedCount})` : ''}
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {onToggleFlipX && (
              <button
                onClick={onToggleFlipX}
                className={`inline-flex items-center gap-1 px-2.5 h-8 border-[1.5px] font-mono text-[10px] font-bold uppercase whitespace-nowrap cursor-pointer ${
                  character.flipX
                    ? 'bg-white text-[#121214] border-white'
                    : 'bg-[#1c1c24] text-white/80 border-[#363644] hover:border-white'
                }`}
                title="Đảo hướng trái/phải"
              >
                <FlipHorizontal2 className="w-3.5 h-3.5" />
                Đổi hướng
              </button>
            )}
            {activeTab === 'rig' && hasCustomRig && (
              <button
                onClick={() =>
                  onUpdateParts({
                    ...currentParts,
                    customRig: undefined,
                  })
                }
                className="inline-flex items-center gap-1 px-2.5 h-8 border-[1.5px] border-[#363644] bg-[#1c1c24] text-amber-300 hover:border-amber-300 font-mono text-[10px] font-bold uppercase whitespace-nowrap cursor-pointer"
                title="Đưa toàn bộ các khớp về đúng tư thế mẫu"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Đặt lại khớp
              </button>
            )}
            {activeTab === 'accessories' && equippedCount > 0 && (
              <button
                onClick={() =>
                  onUpdateParts({
                    ...currentParts,
                    eyewear: 'none',
                    headwear: 'none',
                    rightHandProp: 'none',
                    leftHandProp: 'none',
                  })
                }
                className="inline-flex items-center gap-1 px-2.5 h-8 border-[1.5px] border-[#363644] bg-[#1c1c24] text-amber-300 hover:border-amber-300 font-mono text-[10px] font-bold uppercase whitespace-nowrap cursor-pointer"
                title="Gỡ toàn bộ phụ kiện đang gắn"
              >
                <Eraser className="w-3.5 h-3.5" />
                Gỡ hết
              </button>
            )}
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center bg-[#1c1c24] border-[1.5px] border-[#363644] text-white/80 hover:bg-white hover:text-[#121214] transition-colors cursor-pointer"
              title="Đóng"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {activeTab === 'rig' ? (
          <div className="space-y-2.5">
            {/* Modular Body Part Selector */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1 overflow-x-auto pb-0.5 studio-scroll">
                {RIG_FOCUS_TABS.map((tab) => {
                  const active = rigFocus === tab.id;
                  const savedCount =
                    tab.id === 'all' ? 0 : savedCountsByKind[tab.id];
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setRigFocus(tab.id)}
                      className={`px-2.5 py-1 border font-mono text-[10px] font-bold uppercase whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        active
                          ? 'bg-white text-[#121214] border-white'
                          : 'bg-[#141418] text-white/75 border-[#363644] hover:border-white/70 hover:text-white'
                      }`}
                    >
                      {tab.label}
                      {savedCount > 0 ? ` (${savedCount})` : ''}
                    </button>
                  );
                })}
              </div>

              {rigFocus === 'all' && (
                <div className="flex items-center gap-1 overflow-x-auto">
                  {(['head', 'arms', 'legs', 'torso'] as ModularPosePartKind[]).map((k) => (
                    <button
                      key={k}
                      onClick={() => handleSavePart(k)}
                      className="inline-flex items-center gap-1 px-2 py-1 border border-[#363644] bg-[#141418] hover:border-white font-mono text-[9px] font-bold uppercase text-white/80 whitespace-nowrap shrink-0 cursor-pointer"
                      title={`Lưu nhanh ${MODULAR_PART_LABELS[k]}`}
                    >
                      <BookmarkPlus className="w-3 h-3" />
                      {justSavedKind === k ? `Đã lưu` : `Lưu ${MODULAR_PART_SHORT_LABELS[k]}`}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {rigFocus === 'all' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="flex items-center justify-between gap-2 bg-[#141418] border border-[#2e2e38] px-2.5 py-1.5">
                    <span className="font-mono text-[10px] font-bold uppercase text-white/60 whitespace-nowrap shrink-0">
                      Kiểu khớp
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => onUpdateParts({ ...currentParts, limbStyle: 'curved' })}
                        className={`px-2.5 py-1 border font-mono text-[10px] font-bold uppercase whitespace-nowrap cursor-pointer ${
                          limbStyle === 'curved'
                            ? 'bg-white text-[#121214] border-white'
                            : 'bg-[#1c1c24] text-white/75 border-[#363644] hover:border-white/70'
                        }`}
                      >
                        Cong mềm
                      </button>
                      <button
                        onClick={() => onUpdateParts({ ...currentParts, limbStyle: 'angled' })}
                        className={`px-2.5 py-1 border font-mono text-[10px] font-bold uppercase whitespace-nowrap cursor-pointer ${
                          limbStyle === 'angled'
                            ? 'bg-white text-[#121214] border-white'
                            : 'bg-[#1c1c24] text-white/75 border-[#363644] hover:border-white/70'
                        }`}
                      >
                        Thẳng gập
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 bg-[#141418] border border-[#2e2e38] px-2.5 py-1.5">
                    <span className="font-mono text-[10px] font-bold uppercase text-white/60 whitespace-nowrap shrink-0">
                      Kéo khớp
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => onChangeRigDragMode('ik')}
                        title="Kéo bàn tay/chân tự động gập khuỷu & gối theo tỷ lệ xương"
                        className={`px-2.5 py-1 border font-mono text-[10px] font-bold uppercase whitespace-nowrap cursor-pointer ${
                          rigDragMode === 'ik'
                            ? 'bg-white text-[#121214] border-white'
                            : 'bg-[#1c1c24] text-white/75 border-[#363644] hover:border-white/70'
                        }`}
                      >
                        Khớp nối (IK)
                      </button>
                      <button
                        onClick={() => onChangeRigDragMode('free')}
                        title="Kéo tự do từng chấm tròn độc lập"
                        className={`px-2.5 py-1 border font-mono text-[10px] font-bold uppercase whitespace-nowrap cursor-pointer ${
                          rigDragMode === 'free'
                            ? 'bg-white text-[#121214] border-white'
                            : 'bg-[#1c1c24] text-white/75 border-[#363644] hover:border-white/70'
                        }`}
                      >
                        Tự do
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="flex items-center justify-between gap-2 bg-[#141418] border border-[#2e2e38] px-2.5 py-1.5">
                    <span className="font-mono text-[10px] font-bold uppercase text-white/60 whitespace-nowrap shrink-0">
                      Vóc dáng
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => onUpdateParts({ ...currentParts, isKid: false })}
                        className={`px-2.5 py-1 border font-mono text-[10px] font-bold uppercase whitespace-nowrap cursor-pointer ${
                          !isKid
                            ? 'bg-white text-[#121214] border-white'
                            : 'bg-[#1c1c24] text-white/75 border-[#363644] hover:border-white/70'
                        }`}
                      >
                        Người lớn
                      </button>
                      <button
                        onClick={() => onUpdateParts({ ...currentParts, isKid: true })}
                        className={`px-2.5 py-1 border font-mono text-[10px] font-bold uppercase whitespace-nowrap cursor-pointer ${
                          isKid
                            ? 'bg-white text-[#121214] border-white'
                            : 'bg-[#1c1c24] text-white/75 border-[#363644] hover:border-white/70'
                        }`}
                      >
                        Trẻ con
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 bg-[#141418] border border-[#2e2e38] px-2.5 py-1.5">
                    <span className="font-mono text-[10px] font-bold uppercase text-white/60 whitespace-nowrap shrink-0">
                      Phân biệt
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => onUpdateParts({ ...currentParts, hasBow: false })}
                        className={`px-2.5 py-1 border font-mono text-[10px] font-bold uppercase whitespace-nowrap cursor-pointer ${
                          !hasBow
                            ? 'bg-white text-[#121214] border-white'
                            : 'bg-[#1c1c24] text-white/75 border-[#363644] hover:border-white/70'
                        }`}
                      >
                        Nam
                      </button>
                      <button
                        onClick={() => onUpdateParts({ ...currentParts, hasBow: true })}
                        className={`px-2.5 py-1 border font-mono text-[10px] font-bold uppercase whitespace-nowrap cursor-pointer ${
                          hasBow
                            ? 'bg-white text-[#121214] border-white'
                            : 'bg-[#1c1c24] text-white/75 border-[#363644] hover:border-white/70'
                        }`}
                      >
                        Nữ (Có nơ)
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 items-center">
                  <div className="flex items-center gap-2 bg-[#141418] border border-[#2e2e38] px-2.5 py-1.5">
                    <span className="font-mono text-[10px] font-bold uppercase text-white/60 whitespace-nowrap shrink-0">
                      Cong lưng
                    </span>
                    <input
                      type="range"
                      min={-28}
                      max={28}
                      step={2}
                      value={spineBend}
                      onChange={(e) => updateStickRig({ spineBend: Number(e.target.value) })}
                      className="flex-1 accent-white h-5"
                    />
                    <span className="font-mono text-[10px] tabular-nums text-white/75 w-7 text-right">
                      {spineBend}
                    </span>
                    {spineBend !== 0 && (
                      <button
                        onClick={() => updateStickRig({ spineBend: 0 })}
                        className="px-1.5 py-0.5 border border-[#363644] bg-[#1c1c24] hover:border-white font-mono text-[9px] font-bold uppercase text-white/80 cursor-pointer whitespace-nowrap"
                        title="Đưa cột sống về thẳng (0)"
                      >
                        Thẳng
                      </button>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 bg-[#141418] border border-[#2e2e38] px-2.5 py-1.5">
                    <span className="font-mono text-[10px] font-bold uppercase text-white/60 whitespace-nowrap shrink-0">
                      Độ nét
                    </span>
                    <div className="flex items-center gap-1">
                      {STROKE_WEIGHTS.map((w) => (
                        <button
                          key={w.label}
                          onClick={() => onUpdateParts({ ...currentParts, strokeWeight: w.value })}
                          className={`px-2 py-0.5 border font-mono text-[10px] font-bold uppercase whitespace-nowrap cursor-pointer ${
                            Math.abs(strokeWeight - w.value) < 0.05
                              ? 'bg-white text-[#121214] border-white'
                              : 'bg-[#1c1c24] text-white/75 border-[#363644] hover:border-white/70'
                          }`}
                        >
                          {w.label}
                        </button>
                      ))}
                    </div>
                    {hasBow && (
                      <div className="flex items-center gap-1 pl-1 border-l border-[#2e2e38]">
                        {BOW_COLORS.map((col) => (
                          <button
                            key={col.value}
                            title={`Màu nơ: ${col.label}`}
                            onClick={() => onUpdateParts({ ...currentParts, bowColor: col.value })}
                            className={`w-5 h-5 rounded-full border cursor-pointer ${
                              bowColor.toLowerCase() === col.value.toLowerCase()
                                ? 'ring-2 ring-white ring-offset-1 ring-offset-[#141418] border-white'
                                : 'border-white/35'
                            }`}
                            style={{ backgroundColor: col.value }}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}

            {rigFocus !== 'all' && (
              <div className="space-y-2">
                {/* Per-Part Controls */}
                {rigFocus === 'head' && (
                  <div className="space-y-2 bg-[#141418] border border-[#2e2e38] p-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <label className="flex items-center gap-2">
                        <span className="font-mono text-[10px] font-bold uppercase text-white/60 w-20 shrink-0">
                          Đưa ngang
                        </span>
                        <input
                          type="range"
                          min={-40}
                          max={40}
                          step={1}
                          value={headDx}
                          onChange={(e) => updateStickRig({ headDx: Number(e.target.value) })}
                          className="flex-1 accent-white h-5"
                        />
                        <span className="font-mono text-[10px] tabular-nums text-white/75 w-8 text-right">
                          {headDx}
                        </span>
                      </label>
                      <label className="flex items-center gap-2">
                        <span className="font-mono text-[10px] font-bold uppercase text-white/60 w-20 shrink-0">
                          Ngẩng / Cúi
                        </span>
                        <input
                          type="range"
                          min={-30}
                          max={30}
                          step={1}
                          value={headDy}
                          onChange={(e) => updateStickRig({ headDy: Number(e.target.value) })}
                          className="flex-1 accent-white h-5"
                        />
                        <span className="font-mono text-[10px] tabular-nums text-white/75 w-8 text-right">
                          {headDy}
                        </span>
                      </label>
                    </div>
                    <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                      <span className="font-mono text-[10px] font-bold uppercase text-white/60 mr-1 whitespace-nowrap shrink-0">
                        Hướng mặt
                      </span>
                      {HEAD_TURN_STEPS.map((st) => (
                        <button
                          key={st.val}
                          onClick={() =>
                            applyCharPatch({ parts: currentParts, headTurn: st.val })
                          }
                          className={`px-2 py-1 border font-mono text-[9px] font-bold uppercase whitespace-nowrap shrink-0 cursor-pointer ${
                            character.headTurn === st.val
                              ? 'bg-white text-[#121214] border-white'
                              : 'bg-[#1c1c24] text-white/75 border-[#363644] hover:border-white/70'
                          }`}
                        >
                          {st.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {rigFocus === 'arms' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div className="flex items-center justify-between gap-2 bg-[#141418] border border-[#2e2e38] px-2.5 py-1.5">
                      <span className="font-mono text-[10px] font-bold uppercase text-white/60 whitespace-nowrap shrink-0">
                        Kiểu tay
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => onUpdateParts({ ...currentParts, limbStyle: 'curved' })}
                          className={`px-2 py-1 border font-mono text-[10px] font-bold uppercase whitespace-nowrap cursor-pointer ${
                            limbStyle === 'curved'
                              ? 'bg-white text-[#121214] border-white'
                              : 'bg-[#1c1c24] text-white/75 border-[#363644] hover:border-white/70'
                          }`}
                        >
                          Cong mềm
                        </button>
                        <button
                          onClick={() => onUpdateParts({ ...currentParts, limbStyle: 'angled' })}
                          className={`px-2 py-1 border font-mono text-[10px] font-bold uppercase whitespace-nowrap cursor-pointer ${
                            limbStyle === 'angled'
                              ? 'bg-white text-[#121214] border-white'
                              : 'bg-[#1c1c24] text-white/75 border-[#363644] hover:border-white/70'
                          }`}
                        >
                          Thẳng gập
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 bg-[#141418] border border-[#2e2e38] px-2.5 py-1.5">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => onChangeRigDragMode('ik')}
                          className={`px-2 py-1 border font-mono text-[10px] font-bold uppercase whitespace-nowrap cursor-pointer ${
                            rigDragMode === 'ik'
                              ? 'bg-white text-[#121214] border-white'
                              : 'bg-[#1c1c24] text-white/75 border-[#363644]'
                          }`}
                        >
                          IK
                        </button>
                        <button
                          onClick={() => onChangeRigDragMode('free')}
                          className={`px-2 py-1 border font-mono text-[10px] font-bold uppercase whitespace-nowrap cursor-pointer ${
                            rigDragMode === 'free'
                              ? 'bg-white text-[#121214] border-white'
                              : 'bg-[#1c1c24] text-white/75 border-[#363644]'
                          }`}
                        >
                          Tự do
                        </button>
                      </div>
                      <button
                        onClick={handleMirrorArms}
                        className="inline-flex items-center gap-1 px-2 py-1 border border-[#363644] bg-[#1c1c24] hover:border-white font-mono text-[10px] font-bold uppercase text-white/85 whitespace-nowrap cursor-pointer"
                      >
                        <ArrowLeftRight className="w-3 h-3" />
                        Đổi trái/phải
                      </button>
                    </div>
                  </div>
                )}

                {rigFocus === 'legs' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div className="flex items-center justify-between gap-2 bg-[#141418] border border-[#2e2e38] px-2.5 py-1.5">
                      <span className="font-mono text-[10px] font-bold uppercase text-white/60 whitespace-nowrap">
                        Bàn chân T / P
                      </span>
                      <div className="flex items-center gap-1">
                        <select
                          value={lToe}
                          onChange={(e) =>
                            updateStickRig({ lToe: Number(e.target.value) as -1 | 0 | 1 })
                          }
                          className="bg-[#1c1c24] border border-[#363644] text-white text-[10px] font-mono px-1.5 py-1 outline-none"
                          aria-label="Mũi chân trái"
                        >
                          {TOE_OPTIONS.map((o) => (
                            <option key={o.val} value={o.val}>
                              T: {o.label}
                            </option>
                          ))}
                        </select>
                        <select
                          value={rToe}
                          onChange={(e) =>
                            updateStickRig({ rToe: Number(e.target.value) as -1 | 0 | 1 })
                          }
                          className="bg-[#1c1c24] border border-[#363644] text-white text-[10px] font-mono px-1.5 py-1 outline-none"
                          aria-label="Mũi chân phải"
                        >
                          {TOE_OPTIONS.map((o) => (
                            <option key={o.val} value={o.val}>
                              P: {o.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 bg-[#141418] border border-[#2e2e38] px-2.5 py-1.5">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => onUpdateParts({ ...currentParts, limbStyle: 'curved' })}
                          className={`px-2 py-1 border font-mono text-[10px] font-bold uppercase whitespace-nowrap cursor-pointer ${
                            limbStyle === 'curved'
                              ? 'bg-white text-[#121214] border-white'
                              : 'bg-[#1c1c24] text-white/75 border-[#363644]'
                          }`}
                        >
                          Cong
                        </button>
                        <button
                          onClick={() => onUpdateParts({ ...currentParts, limbStyle: 'angled' })}
                          className={`px-2 py-1 border font-mono text-[10px] font-bold uppercase whitespace-nowrap cursor-pointer ${
                            limbStyle === 'angled'
                              ? 'bg-white text-[#121214] border-white'
                              : 'bg-[#1c1c24] text-white/75 border-[#363644]'
                          }`}
                        >
                          Thẳng gập
                        </button>
                      </div>
                      <button
                        onClick={handleMirrorLegs}
                        className="inline-flex items-center gap-1 px-2 py-1 border border-[#363644] bg-[#1c1c24] hover:border-white font-mono text-[10px] font-bold uppercase text-white/85 whitespace-nowrap cursor-pointer"
                      >
                        <ArrowLeftRight className="w-3 h-3" />
                        Đổi chân T/P
                      </button>
                    </div>
                  </div>
                )}

                {rigFocus === 'torso' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div className="flex items-center gap-2 bg-[#141418] border border-[#2e2e38] px-2.5 py-1.5">
                      <span className="font-mono text-[10px] font-bold uppercase text-white/60 whitespace-nowrap shrink-0">
                        Cong lưng
                      </span>
                      <input
                        type="range"
                        min={-28}
                        max={28}
                        step={2}
                        value={spineBend}
                        onChange={(e) => updateStickRig({ spineBend: Number(e.target.value) })}
                        className="flex-1 accent-white h-5"
                      />
                      <span className="font-mono text-[10px] tabular-nums text-white/75 w-7 text-right">
                        {spineBend}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 bg-[#141418] border border-[#2e2e38] px-2.5 py-1.5">
                      <span className="font-mono text-[10px] font-bold uppercase text-white/60 whitespace-nowrap shrink-0">
                        Xoay thân
                      </span>
                      <input
                        type="range"
                        min={-100}
                        max={60}
                        step={5}
                        value={character.bodyTurn}
                        onChange={(e) =>
                          applyCharPatch({
                            parts: currentParts,
                            bodyTurn: Number(e.target.value),
                          })
                        }
                        className="flex-1 accent-white h-5"
                      />
                      <span className="font-mono text-[10px] tabular-nums text-white/75 w-8 text-right">
                        {character.bodyTurn}°
                      </span>
                    </div>
                  </div>
                )}

                {/* Save & Reset Row for focused body part */}
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={saveNameInput}
                    onChange={(e) => setSaveNameInput(e.target.value)}
                    placeholder={`Đặt tên ${MODULAR_PART_LABELS[rigFocus].toLowerCase()}...`}
                    className="flex-1 min-w-0 h-8 px-2.5 text-xs bg-[#121216] border border-[#363644] text-white placeholder:text-white/35 outline-none focus:border-white"
                  />
                  <button
                    onClick={() => handleSavePart(rigFocus, saveNameInput)}
                    className="inline-flex items-center gap-1.5 px-3 h-8 bg-white text-[#121214] border border-white font-mono text-[10px] font-bold uppercase whitespace-nowrap shrink-0 cursor-pointer hover:bg-white/90"
                  >
                    <BookmarkPlus className="w-3.5 h-3.5" />
                    {justSavedKind === rigFocus
                      ? 'Đã lưu'
                      : `Lưu ${MODULAR_PART_SHORT_LABELS[rigFocus]}`}
                  </button>
                  <button
                    onClick={() => applyCharPatch(resetCharacterPartToPoseDefault(character, rigFocus))}
                    className="inline-flex items-center gap-1 px-2.5 h-8 bg-[#1c1c24] border border-[#363644] text-white/80 hover:border-white font-mono text-[10px] font-bold uppercase whitespace-nowrap shrink-0 cursor-pointer"
                    title={`Đưa ${MODULAR_PART_LABELS[rigFocus]} về mặc định của dáng hiện tại`}
                  >
                    <RotateCcw className="w-3 h-3" />
                    Đặt lại
                  </button>
                </div>

                {/* Saved Modular Presets Strip */}
                {focusedSavedPresets.length === 0 ? (
                  <div className="px-3 py-2 bg-[#141418] border border-dashed border-[#2e2e38] text-[11px] text-white/55">
                    Chưa có mẫu {MODULAR_PART_LABELS[rigFocus].toLowerCase()} đã lưu. Kéo khớp trên khung hình rồi bấm{' '}
                    <span className="text-white font-medium">Lưu {MODULAR_PART_SHORT_LABELS[rigFocus]}</span> để dùng lại nhanh.
                  </div>
                ) : (
                  <div className="flex items-stretch gap-1.5 overflow-x-auto pb-0.5 studio-scroll">
                    {focusedSavedPresets.map((preset) => {
                      const prev = buildPreviewPropsForModularPose(preset, currentParts);
                      return (
                        <div
                          key={preset.id}
                          className="relative group shrink-0 w-24 bg-[#141418] border border-[#363644] hover:border-white transition-colors flex flex-col"
                        >
                          <button
                            onClick={() => handleApplySavedPart(preset)}
                            className="flex flex-col items-center p-1.5 text-left w-full cursor-pointer"
                            title={`Áp dụng ${preset.name}`}
                          >
                            <div className="w-full h-12 bg-white border border-black/10 flex items-center justify-center p-0.5 mb-1">
                              <VectorCharacter
                                characterId={character.characterId}
                                pose={prev.pose}
                                parts={prev.parts}
                                headTurn={prev.headTurn}
                                bodyTurn={prev.bodyTurn}
                                crop={preset.kind === 'head' ? 'closeup' : 'full'}
                                expression={preset.kind === 'head' ? 'neutral' : 'none'}
                                className="w-full h-full"
                              />
                            </div>
                            <span className="text-[10px] font-semibold text-white/90 truncate w-full text-center">
                              {preset.name}
                            </span>
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSavedPoses(deleteSavedModularPose(preset.id));
                            }}
                            className="absolute top-1 right-1 w-5 h-5 flex items-center justify-center bg-[#181820]/90 border border-[#363644] text-white/60 hover:text-rose-400 hover:border-rose-400 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
                            title="Xóa mẫu này"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          /* ACCESSORIES TAB */
          <div className="space-y-2.5">
            {/* Slot selector bar */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                {(
                  [
                    { id: 'rightHand', label: 'Tay phải', activeVal: rightHandProp },
                    { id: 'leftHand', label: 'Tay trái', activeVal: leftHandProp },
                    { id: 'eyewear', label: 'Kính mắt', activeVal: eyewear },
                    { id: 'headwear', label: 'Mũ / Nón', activeVal: headwear },
                  ] as const
                ).map((slot) => {
                  const isSel = accSlot === slot.id;
                  const equipped = slot.activeVal !== 'none';
                  return (
                    <button
                      key={slot.id}
                      onClick={() => setAccSlot(slot.id)}
                      className={`px-2.5 py-1.5 border font-mono text-[10px] font-bold uppercase whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        isSel
                          ? 'bg-white text-[#121214] border-white'
                          : equipped
                            ? 'bg-[#252532] text-sky-300 border-sky-400/50 hover:border-white'
                            : 'bg-[#141418] text-white/75 border-[#363644] hover:border-white/70'
                      }`}
                    >
                      {slot.label}
                      {equipped ? ' ·' : ''}
                    </button>
                  );
                })}
              </div>

              {(rightHandProp !== 'none' || leftHandProp !== 'none') && (
                <button
                  onClick={() =>
                    onUpdateParts({
                      ...currentParts,
                      rightHandProp: leftHandProp,
                      leftHandProp: rightHandProp,
                    })
                  }
                  className="inline-flex items-center gap-1 px-2 py-1 border border-[#363644] bg-[#141418] hover:border-white font-mono text-[10px] font-bold uppercase text-white/80 whitespace-nowrap cursor-pointer"
                  title="Hoán đổi vật cầm giữa tay trái và tay phải"
                >
                  <ArrowLeftRight className="w-3 h-3" />
                  Đổi hai tay
                </button>
              )}
            </div>

            {/* Eyewear with Male / Female filter */}
            {accSlot === 'eyewear' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {ACCESSORY_GENDER_FILTERS.map((gf) => (
                      <button
                        key={gf.id}
                        onClick={() => setEyewearGender(gf.id)}
                        className={`px-2.5 py-1 border font-mono text-[10px] font-bold uppercase whitespace-nowrap shrink-0 cursor-pointer ${
                          eyewearGender === gf.id
                            ? 'bg-white text-[#121214] border-white'
                            : 'bg-[#141418] text-white/70 border-[#2e2e38] hover:border-white/60'
                        }`}
                      >
                        {gf.id === 'all' ? 'Tất cả kính' : `Kính ${gf.label}`}
                      </button>
                    ))}
                  </div>
                  <span className="text-[11px] text-white/50 tabular-nums whitespace-nowrap">
                    {filteredEyewear.length - 1} mẫu
                  </span>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 max-h-[24vh] overflow-y-auto pr-0.5 studio-scroll">
                  {filteredEyewear.map((item) => {
                    const active = eyewear === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => onUpdateParts({ ...currentParts, eyewear: item.id })}
                        className={`flex flex-col items-center justify-center gap-1 py-2 px-1.5 border transition-colors cursor-pointer ${
                          active
                            ? 'bg-white text-[#121214] border-white shadow-[2px_2px_0_#000000]'
                            : 'bg-[#141418] text-white/80 border-[#363644] hover:border-white/75'
                        }`}
                      >
                        <AccessoryMiniIcon kind="eyewear" id={item.id} />
                        <span className="text-[10px] font-semibold leading-tight text-center truncate w-full">
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Headwear with Male / Female filter */}
            {accSlot === 'headwear' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {ACCESSORY_GENDER_FILTERS.map((gf) => (
                      <button
                        key={gf.id}
                        onClick={() => setHeadwearGender(gf.id)}
                        className={`px-2.5 py-1 border font-mono text-[10px] font-bold uppercase whitespace-nowrap shrink-0 cursor-pointer ${
                          headwearGender === gf.id
                            ? 'bg-white text-[#121214] border-white'
                            : 'bg-[#141418] text-white/70 border-[#2e2e38] hover:border-white/60'
                        }`}
                      >
                        {gf.id === 'all' ? 'Tất cả nón' : `Nón ${gf.label}`}
                      </button>
                    ))}
                  </div>
                  <span className="text-[11px] text-white/50 tabular-nums whitespace-nowrap">
                    {filteredHeadwear.length - 1} mẫu
                  </span>
                </div>

                <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5 max-h-[24vh] overflow-y-auto pr-0.5 studio-scroll">
                  {filteredHeadwear.map((item) => {
                    const active = headwear === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => onUpdateParts({ ...currentParts, headwear: item.id })}
                        className={`flex flex-col items-center justify-center gap-1 py-2 px-1 border transition-colors cursor-pointer ${
                          active
                            ? 'bg-white text-[#121214] border-white shadow-[2px_2px_0_#000000]'
                            : 'bg-[#141418] text-white/80 border-[#363644] hover:border-white/75'
                        }`}
                      >
                        <AccessoryMiniIcon kind="headwear" id={item.id} />
                        <span className="text-[10px] font-semibold leading-tight text-center truncate w-full">
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {(accSlot === 'rightHand' || accSlot === 'leftHand') && (
              <div className="space-y-2">
                <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                  {HAND_PROP_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => setHandCategory(cat.id)}
                      className={`px-2 py-0.5 border font-mono text-[9px] font-bold uppercase whitespace-nowrap shrink-0 cursor-pointer ${
                        handCategory === cat.id
                          ? 'bg-white text-[#121214] border-white'
                          : 'bg-[#141418] text-white/65 border-[#2e2e38] hover:border-white/60'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                  <span className="text-[10px] text-white/45 pl-2 truncate">
                    Vật cầm tự xoay theo chuyển động tay
                  </span>
                </div>

                <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5 max-h-[24vh] overflow-y-auto pr-0.5 studio-scroll">
                  {filteredHandProps.map((item) => {
                    const active = activeHandProp === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() =>
                          onUpdateParts({
                            ...currentParts,
                            [accSlot === 'leftHand' ? 'leftHandProp' : 'rightHandProp']: item.id,
                          })
                        }
                        className={`flex flex-col items-center justify-center gap-1 py-1.5 px-1 border transition-colors cursor-pointer ${
                          active
                            ? 'bg-white text-[#121214] border-white shadow-[2px_2px_0_#000000]'
                            : 'bg-[#141418] text-white/80 border-[#363644] hover:border-white/75'
                        }`}
                      >
                        <AccessoryMiniIcon kind="hand" id={item.id} />
                        <span className="text-[10px] font-semibold leading-tight text-center truncate w-full">
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Accessory Color & Scale */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 items-center">
              <div className="flex items-center justify-between gap-2 bg-[#141418] border border-[#2e2e38] px-2.5 py-1.5">
                <span className="font-mono text-[10px] font-bold uppercase text-white/60 whitespace-nowrap shrink-0">
                  Màu phụ kiện
                </span>
                <div className="flex items-center gap-1.5">
                  {ACCESSORY_COLORS.map((col) => (
                    <button
                      key={col.value}
                      title={col.label}
                      onClick={() => onUpdateParts({ ...currentParts, accessoryColor: col.value })}
                      className={`w-5 h-5 rounded-full border cursor-pointer ${
                        accColor.toLowerCase() === col.value.toLowerCase()
                          ? 'ring-2 ring-white ring-offset-1 ring-offset-[#141418] border-white'
                          : 'border-white/35'
                      }`}
                      style={{ backgroundColor: col.value }}
                    />
                  ))}
                </div>
              </div>

              <label className="flex items-center gap-2.5 bg-[#141418] border border-[#2e2e38] px-2.5 py-1.5">
                <span className="font-mono text-[10px] font-bold uppercase text-white/60 whitespace-nowrap shrink-0">
                  Cỡ vật cầm
                </span>
                <input
                  type="range"
                  min={0.75}
                  max={1.4}
                  step={0.05}
                  value={propScale}
                  onChange={(e) => onUpdateParts({ ...currentParts, propScale: Number(e.target.value) })}
                  className="flex-1 accent-white h-5"
                />
                <span className="font-mono text-[10px] tabular-nums text-white/75 w-9 text-right">
                  {propScale.toFixed(2)}×
                </span>
              </label>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
