import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  BookmarkPlus,
  Briefcase,
  ChevronDown,
  ChevronUp,
  Crop,
  Eraser,
  FlipHorizontal2,
  Maximize2,
  Move,
  PanelRightClose,
  RotateCcw,
  RotateCw,
  Search,
  Smile,
  Sparkles,
  Trash2,
  UserRound,
  X,
} from 'lucide-react';
import {
  CharacterCrop,
  CharacterCropBox,
  CharacterElement,
  CharacterEyewearId,
  CharacterHandPropId,
  CharacterHeadwearId,
  CharacterLimbStyle,
  CharacterParts,
  CharacterPose,
  HeadTurnValue,
  ModularPosePartKind,
  SavedModularPose,
} from '../../types/storyboard';
import { expressionToFace, poseToParts, resolveCharacterParts } from '../../data/characterParts';
import {
  getStickPoseMeta,
  STICK_POSE_CATALOG,
  STICK_POSE_CATEGORIES,
  StickPoseCategory,
} from '../../data/stickPoses';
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
import {
  CAT_TAIL_PRESETS,
  CHARACTER_CATALOG,
  getCharacterBounds,
  STICK_EXPRESSION_CATALOG,
  StickExpressionGroup,
  VectorCharacter,
} from '../vector/VectorCharacter';
import { BodyTurnIcon, HeadTurnIcon } from './CharacterTurnIcons';
import { normalizeSearchText } from '../../utils/customAssetStore';
import {
  applyCatalogPosePartToCharacter,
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

export type CharacterSidebarTab =
  | 'pose'
  | 'customize'
  | 'accessories'
  | 'bodyTurn'
  | 'headTurn'
  | 'expression'
  | 'crop';

export type RigDragMode = 'ik' | 'free';
export type RigPartFocus = 'all' | ModularPosePartKind;
type AccessorySlotTab = 'rightHand' | 'leftHand' | 'eyewear' | 'headwear';

interface CharacterCustomizerSidebarProps {
  character: CharacterElement;
  activeTab: CharacterSidebarTab;
  rigDragMode: RigDragMode;
  rigPartFocus: RigPartFocus;
  poseComposerTab: 'full' | ModularPosePartKind;
  onChangeTab: (tab: CharacterSidebarTab) => void;
  onChangeRigDragMode: (mode: RigDragMode) => void;
  onChangeRigPartFocus: (part: RigPartFocus) => void;
  onChangePoseComposerTab: (part: 'full' | ModularPosePartKind) => void;
  onUpdateCharacter: (updater: (c: CharacterElement) => CharacterElement, recordHistory?: boolean) => void;
  onChangeCrop: (crop: CharacterCrop, cropBox?: CharacterCropBox) => void;
  onDone: () => void;
  fitCharacterToBounds: (
    el: CharacterElement,
    nextParts: CharacterParts,
    nextCrop: CharacterCrop,
    nextCropBox?: CharacterCropBox,
    nextPose?: CharacterPose
  ) => CharacterElement;
  isMobile?: boolean;
  mobileTransformMode?: 'move' | 'resize' | 'crop';
  onChangeMobileTransformMode?: (mode: 'move' | 'resize' | 'crop') => void;
  onScaleByFactor?: (factor: number) => void;
  onRotateByDeg?: (deg: number) => void;
  onCollapse?: () => void;
}

const BOW_COLORS = [
  { label: 'Mực đen', value: '#14171A' },
  { label: 'Trắng', value: '#FFFFFF' },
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

const EXPRESSION_GROUPS: { id: StickExpressionGroup; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'positive', label: 'Tích cực' },
  { id: 'reactive', label: 'Phản ứng' },
  { id: 'intense', label: 'Mạnh' },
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

const SIDEBAR_TABS: { id: CharacterSidebarTab; label: string; icon: React.ReactNode }[] = [
  { id: 'pose', label: 'Dáng', icon: <UserRound className="w-4 h-4" /> },
  { id: 'customize', label: 'Khớp', icon: <Sparkles className="w-4 h-4" /> },
  { id: 'accessories', label: 'Phụ kiện', icon: <Briefcase className="w-4 h-4" /> },
  { id: 'bodyTurn', label: 'X.Thân', icon: <Maximize2 className="w-4 h-4" /> },
  { id: 'headTurn', label: 'X.Đầu', icon: <RotateCw className="w-4 h-4" /> },
  { id: 'expression', label: 'Mặt', icon: <Smile className="w-4 h-4" /> },
  { id: 'crop', label: 'Khung', icon: <Crop className="w-4 h-4" /> },
];

const AccessoryMiniIcon: React.FC<{
  kind: 'eyewear' | 'headwear' | 'hand';
  id: string;
}> = ({ kind, id }) => {
  if (id === 'none') {
    return (
      <svg viewBox="0 0 32 32" className="w-5 h-5 text-current" fill="none" stroke="currentColor" strokeWidth="2">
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

export const CharacterCustomizerSidebar: React.FC<CharacterCustomizerSidebarProps> = ({
  character,
  activeTab,
  rigDragMode,
  rigPartFocus,
  poseComposerTab,
  onChangeTab,
  onChangeRigDragMode,
  onChangeRigPartFocus,
  onChangePoseComposerTab,
  onUpdateCharacter,
  onChangeCrop,
  onDone,
  fitCharacterToBounds,
  isMobile = false,
  mobileTransformMode = 'move',
  onChangeMobileTransformMode,
  onScaleByFactor,
  onRotateByDeg,
  onCollapse,
}) => {
  const [poseCategory, setPoseCategory] = useState<'all' | StickPoseCategory>('all');
  const [poseSearch, setPoseSearch] = useState('');
  const [expressionGroup, setExpressionGroup] = useState<StickExpressionGroup>('all');
  const [accSlot, setAccSlot] = useState<AccessorySlotTab>('rightHand');
  const [handCategory, setHandCategory] = useState<HandPropCategory>('all');
  const [eyewearGender, setEyewearGender] = useState<AccessoryGenderFilter>('all');
  const [headwearGender, setHeadwearGender] = useState<AccessoryGenderFilter>('all');
  const [savedPoses, setSavedPoses] = useState<SavedModularPose[]>(() => loadSavedModularPoses());
  const [saveNameInput, setSaveNameInput] = useState('');
  const [justSavedKind, setJustSavedKind] = useState<ModularPosePartKind | null>(null);
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState(true);
  const [mobileSheetHeightPct, setMobileSheetHeightPct] = useState(55);
  const [isDraggingSheet, setIsDraggingSheet] = useState(false);
  const asideRef = useRef<HTMLElement>(null);
  const sheetDragRef = useRef<{
    pointerId: number;
    startY: number;
    startPct: number;
    parentH: number;
    moved: boolean;
  } | null>(null);

  const handleSheetPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isMobile) return;
    const parent = asideRef.current?.parentElement;
    const parentH = Math.max(360, parent?.clientHeight || window.innerHeight || 700);
    const startPct = mobileSheetExpanded ? mobileSheetHeightPct : 16;
    e.currentTarget.setPointerCapture(e.pointerId);
    sheetDragRef.current = {
      pointerId: e.pointerId,
      startY: e.clientY,
      startPct,
      parentH,
      moved: false,
    };
    setIsDraggingSheet(true);
  };

  const handleSheetPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = sheetDragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const dy = d.startY - e.clientY;
    if (Math.abs(dy) > 6) d.moved = true;
    if (!d.moved) return;
    const nextPct = Math.max(15, Math.min(58, d.startPct + (dy / d.parentH) * 100));
    setMobileSheetExpanded(true);
    setMobileSheetHeightPct(nextPct);
  };

  const handleSheetPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = sheetDragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    sheetDragRef.current = null;
    setIsDraggingSheet(false);
    if (!d.moved) {
      setMobileSheetExpanded((prev) => {
        if (!prev && mobileSheetHeightPct < 42) setMobileSheetHeightPct(55);
        return !prev;
      });
      return;
    }
    const dy = d.startY - e.clientY;
    const finalPct = d.startPct + (dy / d.parentH) * 100;
    if (finalPct < 34) {
      setMobileSheetExpanded(false);
      setMobileSheetHeightPct(55);
    } else {
      setMobileSheetExpanded(true);
      setMobileSheetHeightPct(Math.max(42, Math.min(58, finalPct)));
    }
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
  const charMeta = useMemo(
    () => CHARACTER_CATALOG.find((c) => c.id === character.characterId),
    [character.characterId]
  );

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

  const activeModularKind: ModularPosePartKind | null =
    activeTab === 'pose'
      ? poseComposerTab === 'full'
        ? null
        : poseComposerTab
      : activeTab === 'customize'
        ? rigPartFocus === 'all'
          ? null
          : rigPartFocus
        : null;

  const savedCountsByKind = useMemo(() => {
    const counts: Record<ModularPosePartKind, number> = { head: 0, arms: 0, legs: 0, torso: 0 };
    for (const p of savedPoses) counts[p.kind] += 1;
    return counts;
  }, [savedPoses]);

  const focusedSavedPresets = useMemo(() => {
    if (!activeModularKind) return [];
    return savedPoses.filter((p) => p.kind === activeModularKind);
  }, [activeModularKind, savedPoses]);

  const filteredPoses = useMemo(() => {
    const q = normalizeSearchText(poseSearch);
    return STICK_POSE_CATALOG.filter((p) => {
      if (poseCategory !== 'all' && p.category !== poseCategory) return false;
      if (!q) return true;
      const hay = normalizeSearchText(`${p.label} ${p.keywords.join(' ')}`);
      return q.split(' ').every((t) => hay.includes(t));
    });
  }, [poseCategory, poseSearch]);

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

  const filteredHandProps = useMemo(() => {
    if (handCategory === 'all') return HAND_PROP_CATALOG;
    return HAND_PROP_CATALOG.filter((p) => p.id === 'none' || p.category === handCategory);
  }, [handCategory]);

  const updateParts = (nextParts: CharacterParts, recordHistory = true) => {
    onUpdateCharacter((c) => fitCharacterToBounds(c, nextParts, c.crop, c.cropBox), recordHistory);
  };

  const updateStickRig = (
    patch: Partial<NonNullable<CharacterParts['customRig']>>,
    recordHistory = true
  ) => {
    updateParts(
      {
        ...currentParts,
        customRig: {
          ...(currentParts.customRig || {}),
          ...patch,
        },
      },
      recordHistory
    );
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
    onUpdateCharacter((c) => {
      const res = applyModularPoseDataToCharacter(c, preset.kind, preset);
      return {
        ...fitCharacterToBounds(c, res.parts, c.crop, c.cropBox),
        headTurn: res.headTurn,
        bodyTurn: res.bodyTurn,
      };
    }, true);
  };

  const handleResetPart = (kind: ModularPosePartKind) => {
    onUpdateCharacter((c) => {
      const res = resetCharacterPartToPoseDefault(c, kind);
      return {
        ...fitCharacterToBounds(c, res.parts, c.crop, c.cropBox),
        headTurn: res.headTurn,
        bodyTurn: res.bodyTurn,
      };
    }, true);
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

  const activeHandProp = accSlot === 'leftHand' ? leftHandProp : rightHandProp;

  const renderStickyPresetBar = (kind: ModularPosePartKind) => (
    <div className="sticky top-0 z-10 bg-[#16161d] border-b border-[#2b2b36] px-2.5 py-1.5 md:px-3 md:py-2 space-y-1.5 md:space-y-2">
      <div className="flex items-center gap-1.5">
        <input
          type="text"
          value={saveNameInput}
          onChange={(e) => setSaveNameInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleSavePart(kind, saveNameInput);
            }
          }}
          placeholder={`Tên mẫu ${MODULAR_PART_SHORT_LABELS[kind].toLowerCase()}...`}
          className="flex-1 min-w-0 h-7 md:h-8 px-2 text-xs bg-[#0e0e12] border border-[#343442] text-white placeholder:text-white/35 outline-none focus:border-sky-400"
        />
        <button
          onClick={() => handleSavePart(kind, saveNameInput)}
          className="inline-flex items-center gap-1 px-2 md:px-2.5 h-7 md:h-8 bg-white text-[#121214] border border-white font-mono text-[10px] font-bold uppercase whitespace-nowrap shrink-0 cursor-pointer hover:bg-white/90"
        >
          <BookmarkPlus className="w-3.5 h-3.5" />
          {justSavedKind === kind ? 'Đã lưu' : `Lưu ${MODULAR_PART_SHORT_LABELS[kind]}`}
        </button>
        <button
          onClick={() => handleResetPart(kind)}
          className="w-7 h-7 md:w-8 md:h-8 flex items-center justify-center bg-[#1e1e28] border border-[#343442] text-white/75 hover:border-white hover:text-white shrink-0 cursor-pointer"
          title={`Đặt lại ${MODULAR_PART_LABELS[kind]} về mặc định`}
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Compact saved presets grid right below sticky bar */}
      {focusedSavedPresets.length === 0 ? (
        <p className="text-[11px] text-white/45 leading-snug">
          Chưa có mẫu {MODULAR_PART_LABELS[kind].toLowerCase()} đã lưu. Kéo khớp xanh trên khung hình rồi bấm{' '}
          <span className="text-white/80 font-medium">Lưu {MODULAR_PART_SHORT_LABELS[kind]}</span>.
        </p>
      ) : (
        <div className="grid grid-cols-4 md:grid-cols-3 gap-1.5 max-h-[120px] md:max-h-[144px] overflow-y-auto overscroll-contain pr-0.5 studio-scroll">
          {focusedSavedPresets.map((preset) => {
            const prev = buildPreviewPropsForModularPose(preset, currentParts);
            return (
              <div
                key={preset.id}
                className="relative group bg-[#1c1c26] border border-[#30303e] hover:border-sky-400 transition-colors"
              >
                <button
                  onClick={() => handleApplySavedPart(preset)}
                  className="flex flex-col items-center p-1 w-full cursor-pointer"
                  title={`Áp dụng ${preset.name}`}
                >
                  <div className="w-full h-11 md:h-12 bg-white flex items-center justify-center p-0.5 mb-0.5 md:mb-1 overflow-hidden">
                    <VectorCharacter
                      characterId={character.characterId}
                      pose={prev.pose}
                      parts={prev.parts}
                      headTurn={prev.headTurn}
                      bodyTurn={prev.bodyTurn}
                      focusPart={preset.kind}
                      zoomToFocusPart
                      expression={preset.kind === 'head' ? 'neutral' : 'none'}
                      className="w-full h-full"
                    />
                  </div>
                  <span className="text-[10px] font-medium text-white/90 truncate w-full text-center">
                    {preset.name}
                  </span>
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSavedPoses(deleteSavedModularPose(preset.id));
                  }}
                  className="absolute top-0.5 right-0.5 w-4 h-4 flex items-center justify-center bg-[#14141a]/90 border border-[#343442] text-white/65 hover:text-rose-400 hover:border-rose-400 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
                  title="Xóa mẫu này"
                >
                  <Trash2 className="w-2.5 h-2.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  const renderPartTabs = (
    current: 'full' | ModularPosePartKind,
    onSelect: (val: 'full' | ModularPosePartKind) => void,
    fullLabel: string
  ) => (
    <div className="grid grid-cols-5 gap-1 px-2.5 py-1.5 md:px-3 md:py-2 bg-[#131318] border-b border-[#2b2b36] shrink-0">
      {(
        [
          { id: 'full', label: fullLabel },
          { id: 'head', label: 'Đầu' },
          { id: 'arms', label: 'Tay' },
          { id: 'legs', label: 'Chân' },
          { id: 'torso', label: 'Dáng' },
        ] as const
      ).map((pt) => {
        const active = current === pt.id;
        const count = pt.id === 'full' ? 0 : savedCountsByKind[pt.id];
        return (
          <button
            key={pt.id}
            onClick={() => onSelect(pt.id)}
            className={`px-1 py-1 md:py-1.5 border text-[10px] font-mono font-bold uppercase whitespace-nowrap cursor-pointer transition-colors ${
              active
                ? pt.id === 'full'
                  ? 'bg-white text-[#121214] border-white'
                  : 'bg-sky-500 text-[#09131c] border-sky-400'
                : 'bg-[#1a1a22] text-white/75 border-[#2e2e3a] hover:border-white/60 hover:text-white'
            }`}
          >
            {pt.label}
            {count > 0 ? (
              <span className={`ml-0.5 tabular-nums ${active ? 'opacity-80' : 'text-sky-400'}`}>
                {count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );

  const showSheetBody = !isMobile || mobileSheetExpanded;

  return (
    <aside
      ref={asideRef}
      style={
        isMobile
          ? mobileSheetExpanded
            ? { height: `${mobileSheetHeightPct}%` }
            : { height: 'auto' }
          : undefined
      }
      className={`w-full md:w-full md:flex-1 md:min-h-0 md:max-h-none shrink-0 bg-[#16161d] border-t md:border-t-0 md:border-l border-[#2e2e3a] rounded-t-2xl md:rounded-none shadow-[0_-8px_24px_rgba(0,0,0,0.45)] md:shadow-none flex flex-col overflow-hidden text-white z-30 ${
        isMobile && !isDraggingSheet ? 'transition-[height] duration-200 ease-out' : ''
      } ${isMobile && !mobileSheetExpanded ? 'pb-[env(safe-area-inset-bottom)]' : ''}`}
      aria-label="Tùy chỉnh nhân vật"
    >
      {/* Mobile drag handle (hidden on PC) */}
      <div
        onPointerDown={handleSheetPointerDown}
        onPointerMove={handleSheetPointerMove}
        onPointerUp={handleSheetPointerUp}
        onPointerCancel={handleSheetPointerUp}
        className="md:hidden flex items-center justify-center pt-1.5 pb-1 bg-[#121217] touch-none cursor-grab active:cursor-grabbing shrink-0 select-none"
        role="button"
        aria-label={mobileSheetExpanded ? 'Thu gọn bảng tùy chỉnh' : 'Mở rộng bảng tùy chỉnh'}
      >
        <div className="w-10 h-1 rounded-full bg-white/30" />
      </div>

      {/* Top Header: ultra-slim 1-line on mobile, normal metadata header on PC */}
      <div className="flex items-center justify-between gap-2 h-9 px-2.5 md:h-auto md:px-3 md:py-2 bg-[#121217] border-b border-[#2b2b36] shrink-0">
        <div className="min-w-0 flex items-center gap-1.5 md:block">
          <h2 className="text-[12px] md:text-[13px] font-semibold text-white truncate leading-tight">
            {character.name || charMeta?.name || 'Nhân vật'}
          </h2>
          <span className="md:hidden text-[11px] text-white/45 whitespace-nowrap shrink-0">
            · {hasBow ? 'Nữ' : 'Nam'}
          </span>
          <div className="hidden md:flex items-center gap-1.5 text-[11px] text-white/50 truncate leading-tight mt-0.5">
            <span>{hasBow ? 'Nữ' : 'Nam'}</span>
            <span aria-hidden="true">·</span>
            <span>{isKid ? 'Trẻ con' : 'Người lớn'}</span>
            {equippedCount > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{equippedCount} phụ kiện</span>
              </>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => onUpdateCharacter((c) => ({ ...c, flipX: !c.flipX }), true)}
            className={`w-7 h-7 md:w-8 md:h-8 flex items-center justify-center border cursor-pointer transition-colors ${
              character.flipX
                ? 'bg-white text-[#121214] border-white'
                : 'bg-[#1c1c26] text-white/80 border-[#343442] hover:border-white hover:text-white'
            }`}
            title="Đổi hướng trái/phải"
          >
            <FlipHorizontal2 className="w-3.5 h-3.5 md:w-4 md:h-4" />
          </button>
          <button
            onClick={() =>
              setMobileSheetExpanded((prev) => {
                if (!prev && mobileSheetHeightPct < 42) setMobileSheetHeightPct(55);
                return !prev;
              })
            }
            className="md:hidden w-7 h-7 flex items-center justify-center border border-[#343442] bg-[#1c1c26] text-white/80 cursor-pointer"
            title={mobileSheetExpanded ? 'Hạ thấp bảng' : 'Mở rộng bảng'}
          >
            {mobileSheetExpanded ? (
              <ChevronDown className="w-4 h-4" />
            ) : (
              <ChevronUp className="w-4 h-4" />
            )}
          </button>
          <button
            onClick={onDone}
            className="inline-flex items-center gap-1 px-2 md:px-2.5 h-7 md:h-8 bg-[#1c1c26] border border-[#343442] text-white/85 hover:bg-white hover:text-[#121214] hover:border-white font-mono text-[10px] font-bold uppercase whitespace-nowrap cursor-pointer transition-colors"
            title="Xong chỉnh sửa"
          >
            <X className="w-3.5 h-3.5" />
            Xong
          </button>
          {onCollapse && (
            <button
              onClick={onCollapse}
              className="hidden md:flex w-8 h-8 items-center justify-center bg-[#1c1c26] border border-[#343442] text-white/75 hover:bg-[#2a2a38] hover:text-white hover:border-white cursor-pointer transition-colors"
              title="Thu gọn thanh bên phải để mở rộng khung vẽ"
              aria-label="Thu gọn thanh bên phải"
            >
              <PanelRightClose className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Mobile SINGLE horizontal scroll toolbar row: Transform modes + all 7 character tabs merged */}
      <div className="md:hidden flex items-center gap-1 px-2 py-1.5 bg-[#121217] border-b border-[#2b2b36] overflow-x-auto no-scrollbar shrink-0">
        {onChangeMobileTransformMode && (
          <>
            <button
              onClick={() => {
                onChangeMobileTransformMode('move');
                if (activeTab === 'crop') onChangeTab('pose');
              }}
              className={`inline-flex items-center gap-1 px-2 h-8 border text-[10px] font-mono font-bold uppercase whitespace-nowrap shrink-0 cursor-pointer ${
                mobileTransformMode === 'move' && activeTab !== 'crop'
                  ? 'bg-sky-500 text-[#09131c] border-sky-400'
                  : 'bg-[#1c1c26] text-white/80 border-[#30303e]'
              }`}
            >
              <Move className="w-3.5 h-3.5" />
              Di chuyển
            </button>
            <button
              onClick={() => {
                onChangeMobileTransformMode('resize');
                if (activeTab === 'crop') onChangeTab('pose');
              }}
              className={`inline-flex items-center gap-1 px-2 h-8 border text-[10px] font-mono font-bold uppercase whitespace-nowrap shrink-0 cursor-pointer ${
                mobileTransformMode === 'resize' && activeTab !== 'crop'
                  ? 'bg-sky-500 text-[#09131c] border-sky-400'
                  : 'bg-[#1c1c26] text-white/80 border-[#30303e]'
              }`}
            >
              <Maximize2 className="w-3.5 h-3.5" />
              Thu phóng
            </button>
            {mobileTransformMode === 'resize' && activeTab !== 'crop' && onScaleByFactor && onRotateByDeg && (
              <div className="flex items-center gap-0.5 shrink-0">
                <button
                  onClick={() => onScaleByFactor(0.88)}
                  className="w-7 h-8 flex items-center justify-center border border-[#343442] bg-[#1c1c26] text-white font-mono text-xs font-bold active:bg-white active:text-[#121214] cursor-pointer"
                  title="Thu nhỏ"
                >
                  -
                </button>
                <button
                  onClick={() => onScaleByFactor(1.12)}
                  className="w-7 h-8 flex items-center justify-center border border-[#343442] bg-[#1c1c26] text-white font-mono text-xs font-bold active:bg-white active:text-[#121214] cursor-pointer"
                  title="Phóng to"
                >
                  +
                </button>
                <button
                  onClick={() => onRotateByDeg(-15)}
                  className="w-7 h-8 flex items-center justify-center border border-[#343442] bg-[#1c1c26] text-white active:bg-white active:text-[#121214] cursor-pointer"
                  title="Xoay trái 15°"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => onRotateByDeg(15)}
                  className="w-7 h-8 flex items-center justify-center border border-[#343442] bg-[#1c1c26] text-white active:bg-white active:text-[#121214] cursor-pointer"
                  title="Xoay phải 15°"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            <button
              onClick={() => {
                onChangeMobileTransformMode('crop');
                onChangeTab('crop');
                setMobileSheetExpanded(true);
              }}
              className={`inline-flex items-center gap-1 px-2 h-8 border text-[10px] font-mono font-bold uppercase whitespace-nowrap shrink-0 cursor-pointer ${
                mobileTransformMode === 'crop' || activeTab === 'crop'
                  ? 'bg-sky-500 text-[#09131c] border-sky-400'
                  : 'bg-[#1c1c26] text-white/80 border-[#30303e]'
              }`}
            >
              <Crop className="w-3.5 h-3.5" />
              Cắt
            </button>
            <div className="w-px h-5 bg-[#343442] mx-0.5 shrink-0" />
          </>
        )}
        {SIDEBAR_TABS.filter((t) => t.id !== 'crop' || !onChangeMobileTransformMode).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                onChangeTab(tab.id);
                setMobileSheetExpanded(true);
              }}
              className={`inline-flex items-center gap-1 px-2.5 h-8 border text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'bg-white text-[#121214] border-white'
                  : 'bg-[#1c1c26] text-white/75 border-[#30303e]'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Desktop Primary Sidebar Navigation Tabs (unchanged) */}
      <div className="hidden md:grid md:grid-cols-7 bg-[#121217] border-b border-[#2b2b36] shrink-0">
        {SIDEBAR_TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onChangeTab(tab.id)}
              className={`flex flex-col items-center justify-center gap-0.5 py-2 px-0.5 border-b-2 transition-colors cursor-pointer ${
                active
                  ? 'border-white text-white bg-[#1e1e28]'
                  : 'border-transparent text-white/55 hover:text-white hover:bg-[#191922]'
              }`}
              title={tab.label}
            >
              {tab.icon}
              <span className="text-[9px] font-semibold leading-none whitespace-nowrap">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* ===================== TAB: DÁNG (POSE COMPOSER) ===================== */}
      {showSheetBody && activeTab === 'pose' && (
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {renderPartTabs(poseComposerTab, onChangePoseComposerTab, 'Toàn bộ')}

          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain studio-scroll pb-[env(safe-area-inset-bottom)] md:pb-0">
            {poseComposerTab !== 'full' ? (
              renderStickyPresetBar(poseComposerTab)
            ) : (
              <div className="sticky top-0 z-10 bg-[#16161d] border-b border-[#2b2b36] px-3 py-2 flex items-center justify-between gap-1">
                <span className="text-[10px] text-white/50 whitespace-nowrap shrink-0">
                  Lưu nhanh:
                </span>
                <div className="flex items-center gap-1 overflow-x-auto">
                  {(['head', 'arms', 'legs', 'torso'] as ModularPosePartKind[]).map((k) => (
                    <button
                      key={k}
                      onClick={() => handleSavePart(k)}
                      className="px-2 py-1 border border-[#343442] bg-[#1c1c26] hover:border-white text-[10px] font-semibold text-white/85 whitespace-nowrap shrink-0 cursor-pointer"
                      title={`Lưu tách ${MODULAR_PART_LABELS[k]}`}
                    >
                      {justSavedKind === k ? 'Đã lưu' : MODULAR_PART_SHORT_LABELS[k]}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="p-3 space-y-2.5">
              {/* Search & Count */}
              <div className="flex items-center gap-2">
                <div className="relative flex-1 min-w-0">
                  <Search className="w-3.5 h-3.5 text-white/40 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={poseSearch}
                    onChange={(e) => setPoseSearch(e.target.value)}
                    placeholder={
                      poseComposerTab === 'full'
                        ? 'Tìm dáng: chạy, ngồi, nhảy...'
                        : `Chọn ${MODULAR_PART_LABELS[poseComposerTab].toLowerCase()}...`
                    }
                    className="w-full h-8 pl-8 pr-7 text-xs bg-[#0e0e12] border border-[#343442] text-white placeholder:text-white/35 outline-none focus:border-white"
                  />
                  {poseSearch && (
                    <button
                      onClick={() => setPoseSearch('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-white/50 hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <span className="text-[11px] font-mono tabular-nums text-white/55 whitespace-nowrap shrink-0">
                  {filteredPoses.length}
                </span>
              </div>

              {/* Category filters */}
              <div className="flex items-center gap-1 overflow-x-auto pb-0.5 studio-scroll">
                {STICK_POSE_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setPoseCategory(cat.id)}
                    className={`px-2 py-1 border text-[10px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      poseCategory === cat.id
                        ? 'bg-white text-[#121214] border-white'
                        : 'bg-[#1c1c26] text-white/70 border-[#2e2e3a] hover:border-white/60 hover:text-white'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {/* Part-focus tip */}
              {poseComposerTab !== 'full' && (
                <p className="text-[11px] text-sky-300/90 leading-snug">
                  Đang chỉ ghép <span className="font-semibold">{MODULAR_PART_LABELS[poseComposerTab]}</span>. Ảnh mẫu đã phóng to vào đúng vùng cần chọn.
                </p>
              )}

              {/* 4-Column on mobile, 3-Column on PC Pose Thumbnail Grid */}
              <div className="grid grid-cols-4 md:grid-cols-3 gap-1.5">
                {filteredPoses.map((p) => {
                  const active = poseComposerTab === 'full' && character.pose === p.id;
                  const previewParts = {
                    ...currentParts,
                    customRig: undefined,
                    limbStyle: p.defaultLimbStyle || 'curved',
                  };
                  const isPartMode = poseComposerTab !== 'full';
                  return (
                    <button
                      key={p.id}
                      onClick={() =>
                        onUpdateCharacter((c) => {
                          if (poseComposerTab === 'full') {
                            const curr = resolveCharacterParts(
                              c.characterId,
                              c.pose,
                              c.expression,
                              c.parts
                            );
                            const nextParts = { ...curr, ...poseToParts(p.id, curr) };
                            return {
                              ...fitCharacterToBounds(c, nextParts, c.crop, c.cropBox, p.id),
                              pose: p.id,
                            };
                          }
                          const res = applyCatalogPosePartToCharacter(c, p.id, poseComposerTab);
                          return {
                            ...fitCharacterToBounds(c, res.parts, c.crop, c.cropBox),
                            headTurn: res.headTurn,
                            bodyTurn: res.bodyTurn,
                          };
                        }, true)
                      }
                      className={`flex flex-col items-center p-1 border transition-colors cursor-pointer ${
                        active
                          ? 'bg-white text-[#121214] border-white'
                          : 'bg-[#1c1c26] text-white/85 border-[#30303e] hover:border-sky-400'
                      }`}
                    >
                      <div className="w-full h-12 md:h-16 bg-white flex items-center justify-center p-0.5 mb-0.5 md:mb-1 overflow-hidden">
                        <VectorCharacter
                          characterId={character.characterId}
                          pose={p.id}
                          parts={previewParts}
                          focusPart={isPartMode ? poseComposerTab : undefined}
                          zoomToFocusPart={isPartMode}
                          expression={poseComposerTab === 'head' ? 'neutral' : 'none'}
                          className="w-full h-full"
                        />
                      </div>
                      <span className="text-[10px] font-medium leading-tight text-center line-clamp-1 w-full">
                        {p.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================== TAB: KHỚP & DÁNG (RIG CONTROLS) ===================== */}
      {showSheetBody && activeTab === 'customize' && (
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {renderPartTabs(
            rigPartFocus === 'all' ? 'full' : rigPartFocus,
            (val) => onChangeRigPartFocus(val === 'full' ? 'all' : val),
            'Tổng quan'
          )}

          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain studio-scroll pb-[env(safe-area-inset-bottom)] md:pb-0">
            {rigPartFocus !== 'all' ? (
              renderStickyPresetBar(rigPartFocus)
            ) : (
              <div className="sticky top-0 z-10 bg-[#16161d] border-b border-[#2b2b36] px-3 py-2 flex items-center justify-between gap-2">
                <span className="text-[11px] text-white/55">Kéo khớp trực tiếp trên khung</span>
                {hasCustomRig && (
                  <button
                    onClick={() => updateParts({ ...currentParts, customRig: undefined })}
                    className="inline-flex items-center gap-1 px-2 py-1 border border-[#343442] bg-[#1c1c26] text-amber-300 hover:border-amber-300 text-[10px] font-semibold whitespace-nowrap cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Đặt lại
                  </button>
                )}
              </div>
            )}

            <div className="p-3 space-y-3">
              {rigPartFocus === 'all' && (
                <>
                  <ControlGroup label="Kiểu khớp">
                    <div className="grid grid-cols-2 gap-1.5">
                      <SegmentBtn
                        active={limbStyle === 'curved'}
                        label="Cong mềm"
                        onClick={() => updateParts({ ...currentParts, limbStyle: 'curved' })}
                      />
                      <SegmentBtn
                        active={limbStyle === 'angled'}
                        label="Thẳng gập"
                        onClick={() => updateParts({ ...currentParts, limbStyle: 'angled' })}
                      />
                    </div>
                  </ControlGroup>

                  <ControlGroup label="Chế độ kéo khớp">
                    <div className="grid grid-cols-2 gap-1.5">
                      <SegmentBtn
                        active={rigDragMode === 'ik'}
                        label="Khớp nối (IK)"
                        onClick={() => onChangeRigDragMode('ik')}
                      />
                      <SegmentBtn
                        active={rigDragMode === 'free'}
                        label="Tự do"
                        onClick={() => onChangeRigDragMode('free')}
                      />
                    </div>
                  </ControlGroup>

                  {currentParts.isCat && (
                    <>
                      <ControlGroup label="Khóa độ dài xương (Chống giãn)">
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] text-white/75">Xương tay & chân</span>
                            <div className="grid grid-cols-2 gap-1 w-28">
                              <SegmentBtn
                                active={currentParts.lockBoneLength !== false}
                                label="Khóa"
                                onClick={() => updateParts({ ...currentParts, lockBoneLength: true })}
                              />
                              <SegmentBtn
                                active={currentParts.lockBoneLength === false}
                                label="Tự do"
                                onClick={() => updateParts({ ...currentParts, lockBoneLength: false })}
                              />
                            </div>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] text-white/75">Độ dài đuôi</span>
                            <div className="grid grid-cols-2 gap-1 w-28">
                              <SegmentBtn
                                active={currentParts.lockTailLength !== false}
                                label="Khóa"
                                onClick={() => updateParts({ ...currentParts, lockTailLength: true })}
                              />
                              <SegmentBtn
                                active={currentParts.lockTailLength === false}
                                label="Tự do"
                                onClick={() => updateParts({ ...currentParts, lockTailLength: false })}
                              />
                            </div>
                          </div>
                        </div>
                      </ControlGroup>

                      <ControlGroup
                        label={
                          currentParts.lockTailLength !== false
                            ? 'Đuôi mèo (3 khớp · đang khóa dài)'
                            : 'Đuôi mèo (3 khớp · kéo giãn tự do)'
                        }
                      >
                        <div className="grid grid-cols-3 gap-1">
                          {CAT_TAIL_PRESETS.map((tp) => {
                            const curMid = currentParts.customRig?.tailMid;
                            const isActive =
                              curMid &&
                              Math.abs(curMid[0] - tp.tailMid[0]) < 1.5 &&
                              Math.abs(curMid[1] - tp.tailMid[1]) < 1.5;
                            return (
                              <button
                                key={tp.id}
                                type="button"
                                onClick={() =>
                                  updateStickRig({
                                    tailMid: [...tp.tailMid] as [number, number],
                                    tailTip: [...tp.tailTip] as [number, number],
                                  })
                                }
                                className={`h-7 px-1 border text-[10px] font-semibold cursor-pointer transition-colors ${
                                  isActive
                                    ? 'bg-amber-300 text-[#121214] border-amber-300'
                                    : 'bg-[#1a1a22] text-white/80 border-[#2e2e3a] hover:border-white'
                                }`}
                              >
                                {tp.label}
                              </button>
                            );
                          })}
                        </div>
                        <p className="text-[10px] text-white/45 pt-1 leading-snug">
                          Hoặc kéo trực tiếp 2 chấm Đốt đuôi / Chóp đuôi ngay trên khung hình.
                        </p>
                      </ControlGroup>
                    </>
                  )}

                  <ControlGroup label="Vóc dáng">
                    <div className="grid grid-cols-2 gap-1.5">
                      <SegmentBtn
                        active={!isKid}
                        label="Người lớn"
                        onClick={() => updateParts({ ...currentParts, isKid: false })}
                      />
                      <SegmentBtn
                        active={isKid}
                        label="Trẻ con"
                        onClick={() => updateParts({ ...currentParts, isKid: true })}
                      />
                    </div>
                  </ControlGroup>

                  <ControlGroup label="Phân biệt Nam / Nữ">
                    <div className="grid grid-cols-2 gap-1.5">
                      <SegmentBtn
                        active={!hasBow}
                        label="Nam"
                        onClick={() => updateParts({ ...currentParts, hasBow: false })}
                      />
                      <SegmentBtn
                        active={hasBow}
                        label="Nữ (Có nơ)"
                        onClick={() => updateParts({ ...currentParts, hasBow: true })}
                      />
                    </div>
                    {hasBow && (
                      <div className="flex items-center gap-2 pt-1.5">
                        <span className="text-[11px] text-white/50">Màu nơ</span>
                        <div className="flex items-center gap-1.5">
                          {BOW_COLORS.map((col) => (
                            <button
                              key={col.value}
                              title={col.label}
                              onClick={() => updateParts({ ...currentParts, bowColor: col.value })}
                              className={`w-5 h-5 rounded-full border cursor-pointer ${
                                bowColor.toLowerCase() === col.value.toLowerCase()
                                  ? 'ring-2 ring-white ring-offset-1 ring-offset-[#16161d] border-white'
                                  : 'border-white/30'
                              }`}
                              style={{ backgroundColor: col.value }}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </ControlGroup>

                  <ControlGroup label="Độ cong lưng">
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min={-28}
                        max={28}
                        step={2}
                        value={spineBend}
                        onChange={(e) => updateStickRig({ spineBend: Number(e.target.value) }, false)}
                        className="flex-1 accent-white h-5"
                      />
                      <span className="font-mono text-[11px] tabular-nums text-white/80 w-7 text-right">
                        {spineBend}
                      </span>
                      {spineBend !== 0 && (
                        <button
                          onClick={() => updateStickRig({ spineBend: 0 })}
                          className="px-2 py-0.5 border border-[#343442] bg-[#1c1c26] hover:border-white text-[10px] font-semibold cursor-pointer"
                        >
                          Thẳng
                        </button>
                      )}
                    </div>
                  </ControlGroup>

                  <ControlGroup label="Độ nét">
                    <div className="grid grid-cols-3 gap-1.5">
                      {STROKE_WEIGHTS.map((w) => (
                        <SegmentBtn
                          key={w.label}
                          active={Math.abs(strokeWeight - w.value) < 0.05}
                          label={w.label}
                          onClick={() => updateParts({ ...currentParts, strokeWeight: w.value })}
                        />
                      ))}
                    </div>
                  </ControlGroup>
                </>
              )}

              {rigPartFocus === 'head' && (
                <>
                  <p className="text-[11px] text-sky-300/90 leading-snug">
                    Điểm khớp đầu màu xanh đang nổi bật trên khung hình.
                  </p>
                  <ControlGroup label="Đưa đầu ngang">
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min={-40}
                        max={40}
                        step={1}
                        value={headDx}
                        onChange={(e) => updateStickRig({ headDx: Number(e.target.value) }, false)}
                        className="flex-1 accent-sky-400 h-5"
                      />
                      <span className="font-mono text-[11px] tabular-nums text-white/80 w-8 text-right">
                        {headDx}
                      </span>
                    </div>
                  </ControlGroup>
                  <ControlGroup label="Ngẩng / Cúi đầu">
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min={-30}
                        max={30}
                        step={1}
                        value={headDy}
                        onChange={(e) => updateStickRig({ headDy: Number(e.target.value) }, false)}
                        className="flex-1 accent-sky-400 h-5"
                      />
                      <span className="font-mono text-[11px] tabular-nums text-white/80 w-8 text-right">
                        {headDy}
                      </span>
                    </div>
                  </ControlGroup>
                  <ControlGroup label="Hướng quay mặt">
                    <div className="grid grid-cols-4 gap-1">
                      {HEAD_TURN_STEPS.map((st) => (
                        <SegmentBtn
                          key={st.val}
                          active={character.headTurn === st.val}
                          label={st.label}
                          onClick={() =>
                            onUpdateCharacter((c) => ({ ...c, headTurn: st.val }), true)
                          }
                        />
                      ))}
                    </div>
                  </ControlGroup>
                </>
              )}

              {rigPartFocus === 'arms' && (
                <>
                  <p className="text-[11px] text-sky-300/90 leading-snug">
                    Các khớp khuỷu và bàn tay màu xanh đang nổi bật trên khung hình.
                  </p>
                  <ControlGroup label="Kiểu nét tay">
                    <div className="grid grid-cols-2 gap-1.5">
                      <SegmentBtn
                        active={limbStyle === 'curved'}
                        label="Cong mềm"
                        onClick={() => updateParts({ ...currentParts, limbStyle: 'curved' })}
                      />
                      <SegmentBtn
                        active={limbStyle === 'angled'}
                        label="Thẳng gập"
                        onClick={() => updateParts({ ...currentParts, limbStyle: 'angled' })}
                      />
                    </div>
                  </ControlGroup>
                  <ControlGroup label="Chế độ kéo khớp">
                    <div className="grid grid-cols-2 gap-1.5">
                      <SegmentBtn
                        active={rigDragMode === 'ik'}
                        label="Khớp nối (IK)"
                        onClick={() => onChangeRigDragMode('ik')}
                      />
                      <SegmentBtn
                        active={rigDragMode === 'free'}
                        label="Tự do"
                        onClick={() => onChangeRigDragMode('free')}
                      />
                    </div>
                  </ControlGroup>
                  {currentParts.isCat && (
                    <ControlGroup label="Khóa độ dài xương tay">
                      <div className="grid grid-cols-2 gap-1.5">
                        <SegmentBtn
                          active={currentParts.lockBoneLength !== false}
                          label="Khóa dài"
                          onClick={() => updateParts({ ...currentParts, lockBoneLength: true })}
                        />
                        <SegmentBtn
                          active={currentParts.lockBoneLength === false}
                          label="Kéo giãn tự do"
                          onClick={() => updateParts({ ...currentParts, lockBoneLength: false })}
                        />
                      </div>
                    </ControlGroup>
                  )}
                  <button
                    onClick={handleMirrorArms}
                    className="w-full h-9 inline-flex items-center justify-center gap-1.5 border border-[#343442] bg-[#1c1c26] hover:border-white text-xs font-semibold text-white cursor-pointer"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    Đổi đối xứng tay trái / phải
                  </button>
                </>
              )}

              {rigPartFocus === 'legs' && (
                <>
                  <p className="text-[11px] text-sky-300/90 leading-snug">
                    Các khớp gối và bàn chân màu xanh đang nổi bật trên khung hình.
                  </p>
                  <ControlGroup label="Hướng mũi chân">
                    <div className="grid grid-cols-2 gap-2">
                      <label className="space-y-1">
                        <span className="text-[10px] text-white/50">Chân trái</span>
                        <select
                          value={lToe}
                          onChange={(e) =>
                            updateStickRig({ lToe: Number(e.target.value) as -1 | 0 | 1 })
                          }
                          className="w-full h-8 bg-[#0e0e12] border border-[#343442] text-white text-xs px-2 outline-none focus:border-sky-400"
                        >
                          {TOE_OPTIONS.map((o) => (
                            <option key={o.val} value={o.val}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="text-[10px] text-white/50">Chân phải</span>
                        <select
                          value={rToe}
                          onChange={(e) =>
                            updateStickRig({ rToe: Number(e.target.value) as -1 | 0 | 1 })
                          }
                          className="w-full h-8 bg-[#0e0e12] border border-[#343442] text-white text-xs px-2 outline-none focus:border-sky-400"
                        >
                          {TOE_OPTIONS.map((o) => (
                            <option key={o.val} value={o.val}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                  </ControlGroup>
                  <ControlGroup label="Kiểu nét chân">
                    <div className="grid grid-cols-2 gap-1.5">
                      <SegmentBtn
                        active={limbStyle === 'curved'}
                        label="Cong mềm"
                        onClick={() => updateParts({ ...currentParts, limbStyle: 'curved' })}
                      />
                      <SegmentBtn
                        active={limbStyle === 'angled'}
                        label="Thẳng gập"
                        onClick={() => updateParts({ ...currentParts, limbStyle: 'angled' })}
                      />
                    </div>
                  </ControlGroup>
                  {currentParts.isCat && (
                    <ControlGroup label="Khóa độ dài xương chân">
                      <div className="grid grid-cols-2 gap-1.5">
                        <SegmentBtn
                          active={currentParts.lockBoneLength !== false}
                          label="Khóa dài"
                          onClick={() => updateParts({ ...currentParts, lockBoneLength: true })}
                        />
                        <SegmentBtn
                          active={currentParts.lockBoneLength === false}
                          label="Kéo giãn tự do"
                          onClick={() => updateParts({ ...currentParts, lockBoneLength: false })}
                        />
                      </div>
                    </ControlGroup>
                  )}
                  <button
                    onClick={handleMirrorLegs}
                    className="w-full h-9 inline-flex items-center justify-center gap-1.5 border border-[#343442] bg-[#1c1c26] hover:border-white text-xs font-semibold text-white cursor-pointer"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    Đổi đối xứng chân trái / phải
                  </button>
                </>
              )}

              {rigPartFocus === 'torso' && (
                <>
                  <p className="text-[11px] text-sky-300/90 leading-snug">
                    Khớp vai và hông màu xanh đang nổi bật trên khung hình.
                  </p>
                  <ControlGroup label="Độ cong lưng">
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min={-28}
                        max={28}
                        step={2}
                        value={spineBend}
                        onChange={(e) => updateStickRig({ spineBend: Number(e.target.value) }, false)}
                        className="flex-1 accent-sky-400 h-5"
                      />
                      <span className="font-mono text-[11px] tabular-nums text-white/80 w-7 text-right">
                        {spineBend}
                      </span>
                    </div>
                  </ControlGroup>
                  <ControlGroup label="Xoay thân">
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min={-100}
                        max={60}
                        step={5}
                        value={character.bodyTurn}
                        onChange={(e) =>
                          onUpdateCharacter((c) => ({ ...c, bodyTurn: Number(e.target.value) }), false)
                        }
                        className="flex-1 accent-sky-400 h-5"
                      />
                      <span className="font-mono text-[11px] tabular-nums text-white/80 w-9 text-right">
                        {character.bodyTurn}°
                      </span>
                    </div>
                  </ControlGroup>
                  {currentParts.isCat && (
                    <>
                      <ControlGroup label="Khóa độ dài đuôi">
                        <div className="grid grid-cols-2 gap-1.5">
                          <SegmentBtn
                            active={currentParts.lockTailLength !== false}
                            label="Khóa dài"
                            onClick={() => updateParts({ ...currentParts, lockTailLength: true })}
                          />
                          <SegmentBtn
                            active={currentParts.lockTailLength === false}
                            label="Kéo giãn tự do"
                            onClick={() => updateParts({ ...currentParts, lockTailLength: false })}
                          />
                        </div>
                      </ControlGroup>
                      <ControlGroup
                        label={
                          currentParts.lockTailLength !== false
                            ? 'Đuôi mèo (3 khớp · đang khóa dài)'
                            : 'Đuôi mèo (3 khớp · kéo giãn tự do)'
                        }
                      >
                        <div className="grid grid-cols-3 gap-1">
                          {CAT_TAIL_PRESETS.map((tp) => {
                            const curMid = currentParts.customRig?.tailMid;
                            const isActive =
                              curMid &&
                              Math.abs(curMid[0] - tp.tailMid[0]) < 1.5 &&
                              Math.abs(curMid[1] - tp.tailMid[1]) < 1.5;
                            return (
                              <button
                                key={tp.id}
                                type="button"
                                onClick={() =>
                                  updateStickRig({
                                    tailMid: [...tp.tailMid] as [number, number],
                                    tailTip: [...tp.tailTip] as [number, number],
                                  })
                                }
                                className={`h-7 px-1 border text-[10px] font-semibold cursor-pointer transition-colors ${
                                  isActive
                                    ? 'bg-amber-300 text-[#121214] border-amber-300'
                                    : 'bg-[#1a1a22] text-white/80 border-[#2e2e3a] hover:border-white'
                                }`}
                              >
                                {tp.label}
                              </button>
                            );
                          })}
                        </div>
                        <p className="text-[10px] text-white/45 pt-1 leading-snug">
                          Hoặc kéo trực tiếp 2 chấm Đốt đuôi / Chóp đuôi ngay trên khung hình.
                        </p>
                      </ControlGroup>
                    </>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===================== TAB: PHỤ KIỆN ===================== */}
      {showSheetBody && activeTab === 'accessories' && (
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <div className="grid grid-cols-4 gap-1 px-2.5 py-1.5 md:px-3 md:py-2 bg-[#131318] border-b border-[#2b2b36] shrink-0">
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
                  className={`px-1 py-1.5 border text-[10px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                    isSel
                      ? 'bg-white text-[#121214] border-white'
                      : equipped
                        ? 'bg-[#202534] text-sky-300 border-sky-400/50 hover:border-white'
                        : 'bg-[#1a1a22] text-white/75 border-[#2e2e3a] hover:border-white/60'
                  }`}
                >
                  {slot.label}
                </button>
              );
            })}
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-2.5 md:p-3 space-y-2 md:space-y-2.5 studio-scroll">
            <div className="flex items-center justify-between gap-2">
              {accSlot === 'eyewear' && (
                <div className="flex items-center gap-1">
                  {ACCESSORY_GENDER_FILTERS.map((gf) => (
                    <button
                      key={gf.id}
                      onClick={() => setEyewearGender(gf.id)}
                      className={`px-2 py-1 border text-[10px] font-semibold whitespace-nowrap cursor-pointer ${
                        eyewearGender === gf.id
                          ? 'bg-white text-[#121214] border-white'
                          : 'bg-[#1c1c26] text-white/70 border-[#2e2e3a] hover:border-white/60'
                      }`}
                    >
                      {gf.label}
                    </button>
                  ))}
                </div>
              )}
              {accSlot === 'headwear' && (
                <div className="flex items-center gap-1">
                  {ACCESSORY_GENDER_FILTERS.map((gf) => (
                    <button
                      key={gf.id}
                      onClick={() => setHeadwearGender(gf.id)}
                      className={`px-2 py-1 border text-[10px] font-semibold whitespace-nowrap cursor-pointer ${
                        headwearGender === gf.id
                          ? 'bg-white text-[#121214] border-white'
                          : 'bg-[#1c1c26] text-white/70 border-[#2e2e3a] hover:border-white/60'
                      }`}
                    >
                      {gf.label}
                    </button>
                  ))}
                </div>
              )}
              {(accSlot === 'rightHand' || accSlot === 'leftHand') && (
                <div className="flex items-center gap-1 overflow-x-auto pb-0.5 studio-scroll">
                  {HAND_PROP_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => setHandCategory(cat.id)}
                      className={`px-2 py-1 border text-[10px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                        handCategory === cat.id
                          ? 'bg-white text-[#121214] border-white'
                          : 'bg-[#1c1c26] text-white/70 border-[#2e2e3a] hover:border-white/60'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              )}
              {equippedCount > 0 && (
                <button
                  onClick={() =>
                    updateParts({
                      ...currentParts,
                      eyewear: 'none',
                      headwear: 'none',
                      rightHandProp: 'none',
                      leftHandProp: 'none',
                    })
                  }
                  className="inline-flex items-center gap-1 px-2 py-1 border border-[#343442] bg-[#1c1c26] text-amber-300 hover:border-amber-300 text-[10px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  title="Gỡ hết phụ kiện"
                >
                  <Eraser className="w-3 h-3" />
                  Gỡ hết
                </button>
              )}
            </div>

            {(accSlot === 'rightHand' || accSlot === 'leftHand') &&
              (rightHandProp !== 'none' || leftHandProp !== 'none') && (
                <button
                  onClick={() =>
                    updateParts({
                      ...currentParts,
                      rightHandProp: leftHandProp,
                      leftHandProp: rightHandProp,
                    })
                  }
                  className="w-full h-8 inline-flex items-center justify-center gap-1.5 border border-[#343442] bg-[#1c1c26] hover:border-white text-[11px] font-semibold text-white/85 cursor-pointer"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  Hoán đổi vật cầm giữa hai tay
                </button>
              )}

            {accSlot === 'eyewear' && (
              <div className="grid grid-cols-4 md:grid-cols-3 gap-1.5">
                {filteredEyewear.map((item) => {
                  const active = eyewear === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => updateParts({ ...currentParts, eyewear: item.id })}
                      className={`flex flex-col items-center justify-center gap-1 py-1.5 md:py-2 px-1 border transition-colors cursor-pointer ${
                        active
                          ? 'bg-white text-[#121214] border-white'
                          : 'bg-[#1c1c26] text-white/85 border-[#30303e] hover:border-white/75'
                      }`}
                    >
                      <AccessoryMiniIcon kind="eyewear" id={item.id} />
                      <span className="text-[10px] font-medium text-center truncate w-full">
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {accSlot === 'headwear' && (
              <div className="grid grid-cols-4 md:grid-cols-3 gap-1.5">
                {filteredHeadwear.map((item) => {
                  const active = headwear === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => updateParts({ ...currentParts, headwear: item.id })}
                      className={`flex flex-col items-center justify-center gap-1 py-1.5 md:py-2 px-1 border transition-colors cursor-pointer ${
                        active
                          ? 'bg-white text-[#121214] border-white'
                          : 'bg-[#1c1c26] text-white/85 border-[#30303e] hover:border-white/75'
                      }`}
                    >
                      <AccessoryMiniIcon kind="headwear" id={item.id} />
                      <span className="text-[10px] font-medium text-center truncate w-full">
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {(accSlot === 'rightHand' || accSlot === 'leftHand') && (
              <div className="grid grid-cols-4 md:grid-cols-3 gap-1.5">
                {filteredHandProps.map((item) => {
                  const active = activeHandProp === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() =>
                        updateParts({
                          ...currentParts,
                          [accSlot === 'leftHand' ? 'leftHandProp' : 'rightHandProp']: item.id,
                        })
                      }
                      className={`flex flex-col items-center justify-center gap-1 py-2 px-1 border transition-colors cursor-pointer ${
                        active
                          ? 'bg-white text-[#121214] border-white'
                          : 'bg-[#1c1c26] text-white/85 border-[#30303e] hover:border-white/75'
                      }`}
                    >
                      <AccessoryMiniIcon kind="hand" id={item.id} />
                      <span className="text-[10px] font-medium text-center truncate w-full">
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="px-2.5 py-2 md:px-3 md:py-2.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:pb-2.5 bg-[#121217] border-t border-[#2b2b36] space-y-2 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-white/55">Màu phụ kiện</span>
              <div className="flex items-center gap-1.5">
                {ACCESSORY_COLORS.map((col) => (
                  <button
                    key={col.value}
                    title={col.label}
                    onClick={() => updateParts({ ...currentParts, accessoryColor: col.value })}
                    className={`w-5 h-5 rounded-full border cursor-pointer ${
                      accColor.toLowerCase() === col.value.toLowerCase()
                        ? 'ring-2 ring-white ring-offset-1 ring-offset-[#121217] border-white'
                        : 'border-white/30'
                    }`}
                    style={{ backgroundColor: col.value }}
                  />
                ))}
              </div>
            </div>
            <label className="flex items-center gap-2">
              <span className="text-[11px] text-white/55 whitespace-nowrap">Cỡ vật cầm</span>
              <input
                type="range"
                min={0.75}
                max={1.4}
                step={0.05}
                value={propScale}
                onChange={(e) => updateParts({ ...currentParts, propScale: Number(e.target.value) }, false)}
                className="flex-1 accent-white h-5"
              />
              <span className="font-mono text-[11px] tabular-nums text-white/75 w-9 text-right">
                {propScale.toFixed(2)}×
              </span>
            </label>
          </div>
        </div>
      )}

      {/* ===================== TAB: XOAY THÂN ===================== */}
      {showSheetBody && activeTab === 'bodyTurn' && (
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-2.5 md:p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:pb-3 space-y-3 studio-scroll">
          <div className="grid grid-cols-4 md:grid-cols-2 gap-1.5">
            {(
              [
                { key: 'back', val: -100, label: 'Quay lưng' },
                { key: 'left', val: -35, label: '3/4 Trái' },
                { key: 'front', val: 0, label: 'Chính diện' },
                { key: 'right', val: 35, label: '3/4 Phải' },
              ] as const
            ).map((opt) => {
              const active =
                opt.val === -100
                  ? character.bodyTurn <= -65
                  : Math.abs(character.bodyTurn - opt.val) < 25;
              return (
                <button
                  key={opt.key}
                  onClick={() => onUpdateCharacter((c) => ({ ...c, bodyTurn: opt.val }), true)}
                  className={`flex flex-col items-center gap-1 py-2.5 px-2 border transition-colors cursor-pointer ${
                    active
                      ? 'bg-white border-white text-[#121214]'
                      : 'bg-[#1c1c26] border-[#30303e] hover:border-white/75 text-white/80'
                  }`}
                >
                  <BodyTurnIcon angle={opt.key} active={active} />
                  <span className="text-[11px] font-medium whitespace-nowrap">{opt.label}</span>
                </button>
              );
            })}
          </div>
          <ControlGroup label="Xoay góc thân">
            <div className="flex items-center gap-2">
              <input
                type="range"
                min={-100}
                max={60}
                step={5}
                value={character.bodyTurn}
                onChange={(e) =>
                  onUpdateCharacter((c) => ({ ...c, bodyTurn: Number(e.target.value) }), false)
                }
                className="flex-1 accent-white h-5"
              />
              <span className="font-mono text-[11px] tabular-nums text-white/80 w-10 text-right">
                {character.bodyTurn}°
              </span>
            </div>
          </ControlGroup>
        </div>
      )}

      {/* ===================== TAB: XOAY ĐẦU ===================== */}
      {showSheetBody && activeTab === 'headTurn' && (
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-2.5 md:p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:pb-3 space-y-3 studio-scroll">
          <div className="grid grid-cols-4 gap-1.5">
            {([-3, -2, -1, 0, 1, 2, 3] as HeadTurnValue[]).map((t) => {
              const active = character.headTurn === t;
              return (
                <button
                  key={t}
                  onClick={() => onUpdateCharacter((c) => ({ ...c, headTurn: t }), true)}
                  className={`flex flex-col items-center justify-center p-2 border cursor-pointer transition-colors ${
                    active
                      ? 'bg-white border-white'
                      : 'bg-[#F4F2EC] border-[#30303e] hover:border-white'
                  }`}
                  title={`Xoay đầu ${t}`}
                >
                  <HeadTurnIcon turn={t} active={active} />
                </button>
              );
            })}
          </div>
          <ControlGroup label="Mức quay đầu">
            <div className="flex items-center gap-2">
              <input
                type="range"
                min={-3}
                max={3}
                step={1}
                value={character.headTurn}
                onChange={(e) =>
                  onUpdateCharacter(
                    (c) => ({ ...c, headTurn: Number(e.target.value) as HeadTurnValue }),
                    false
                  )
                }
                className="flex-1 accent-white h-5"
              />
              <span className="font-mono text-[11px] tabular-nums text-white/80 w-6 text-right">
                {character.headTurn}
              </span>
            </div>
          </ControlGroup>
        </div>
      )}

      {/* ===================== TAB: BIỂU CẢM MẶT ===================== */}
      {showSheetBody && activeTab === 'expression' && (() => {
        const filteredExpressions =
          expressionGroup === 'all'
            ? STICK_EXPRESSION_CATALOG
            : STICK_EXPRESSION_CATALOG.filter((exp) => exp.group === expressionGroup);
        const previewHeadTurn: HeadTurnValue =
          Math.abs(character.headTurn) === 3 ? 0 : character.headTurn;

        return (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            <div className="grid grid-cols-4 gap-1 px-2.5 py-1.5 md:px-3 md:py-2 bg-[#131318] border-b border-[#2b2b36] shrink-0">
              {EXPRESSION_GROUPS.map((grp) => (
                <button
                  key={grp.id}
                  onClick={() => setExpressionGroup(grp.id)}
                  className={`px-1 py-1 md:py-1.5 border text-[10px] font-semibold whitespace-nowrap cursor-pointer ${
                    expressionGroup === grp.id
                      ? 'bg-white text-[#121214] border-white'
                      : 'bg-[#1a1a22] text-white/75 border-[#2e2e3a] hover:border-white/60'
                  }`}
                >
                  {grp.label}
                </button>
              ))}
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-2.5 md:p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:pb-3 studio-scroll">
              <div className="grid grid-cols-4 md:grid-cols-3 gap-1.5">
                {filteredExpressions.map((exp) => {
                  const active = character.expression === exp.id;
                  const previewParts = {
                    ...currentParts,
                    face: expressionToFace(exp.id),
                    customRig: undefined,
                  };
                  return (
                    <button
                      key={exp.id}
                      onClick={() =>
                        onUpdateCharacter((c) => {
                          const curr = resolveCharacterParts(
                            c.characterId,
                            c.pose,
                            c.expression,
                            c.parts
                          );
                          return {
                            ...c,
                            expression: exp.id,
                            parts: { ...curr, face: expressionToFace(exp.id) },
                          };
                        }, true)
                      }
                      className={`flex flex-col items-center p-1 border transition-colors cursor-pointer ${
                        active
                          ? 'bg-white text-[#121214] border-white'
                          : 'bg-[#1c1c26] text-white/85 border-[#30303e] hover:border-white/75'
                      }`}
                    >
                      <div className="w-full h-12 bg-white flex items-center justify-center p-0.5 mb-1">
                        <VectorCharacter
                          characterId={character.characterId}
                          pose="stand"
                          parts={previewParts}
                          expression={exp.id}
                          crop="closeup"
                          headTurn={previewHeadTurn}
                          className="w-full h-full"
                        />
                      </div>
                      <span className="text-[10px] font-medium leading-tight text-center truncate w-full">
                        {exp.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}

      {/* ===================== TAB: CẮT KHUNG ===================== */}
      {showSheetBody && activeTab === 'crop' && (() => {
        const currBounds = getCharacterBounds(
          currentParts,
          character.crop,
          character.cropBox,
          character.pose,
          character.bodyTurn,
          character.headTurn
        );
        const setEdge = (edge: keyof CharacterCropBox, val: number) => {
          const nextBox: CharacterCropBox = { ...currBounds, [edge]: val };
          if (edge === 'left') nextBox.left = Math.min(val, nextBox.right - 40);
          if (edge === 'right') nextBox.right = Math.max(val, nextBox.left + 40);
          if (edge === 'top') nextBox.top = Math.min(val, nextBox.bottom - 40);
          if (edge === 'bottom') nextBox.bottom = Math.max(val, nextBox.top + 40);
          onUpdateCharacter(
            (el) => fitCharacterToBounds(el, currentParts, el.crop, nextBox),
            false
          );
        };
        return (
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-2.5 md:p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:pb-3 space-y-2.5 md:space-y-3 studio-scroll">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] text-white/60 leading-snug">
                Kéo 4 cạnh trên khung hoặc tinh chỉnh bằng thanh trượt bên dưới.
              </p>
              <button
                onClick={() => onChangeCrop('full', undefined)}
                className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 border border-[#343442] bg-[#1c1c26] hover:border-white text-[11px] font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Đặt lại
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'full', label: 'Toàn thân' },
                  { id: 'medium', label: 'Trung cảnh' },
                  { id: 'closeup', label: 'Cận mặt' },
                ] as const
              ).map((preset) => (
                <SegmentBtn
                  key={preset.id}
                  active={character.crop === preset.id && !character.cropBox}
                  label={preset.label}
                  onClick={() => onChangeCrop(preset.id, undefined)}
                />
              ))}
            </div>
            <div className="space-y-2 pt-1">
              {(
                [
                  { key: 'top', label: 'Trên', min: -80, max: 280 },
                  { key: 'bottom', label: 'Dưới', min: 80, max: 600 },
                  { key: 'left', label: 'Trái', min: -120, max: 120 },
                  { key: 'right', label: 'Phải', min: 80, max: 340 },
                ] as const
              ).map((edge) => (
                <label key={edge.key} className="flex items-center gap-2 text-xs text-white/75">
                  <span className="w-10 shrink-0">{edge.label}</span>
                  <input
                    type="range"
                    min={edge.min}
                    max={edge.max}
                    step={2}
                    value={Math.round(currBounds[edge.key])}
                    onChange={(e) => setEdge(edge.key, Number(e.target.value))}
                    className="flex-1 accent-white h-5"
                  />
                  <span className="font-mono text-[10px] tabular-nums text-white/55 w-8 text-right">
                    {Math.round(currBounds[edge.key])}
                  </span>
                </label>
              ))}
            </div>
          </div>
        );
      })()}
    </aside>
  );
};

const ControlGroup: React.FC<{ label: string; children: React.ReactNode }> = ({
  label,
  children,
}) => (
  <div className="space-y-1.5 pb-2.5 border-b border-[#252530] last:border-b-0 last:pb-0">
    <div className="text-[11px] font-medium text-white/60">{label}</div>
    {children}
  </div>
);

const SegmentBtn: React.FC<{
  active: boolean;
  label: string;
  onClick: () => void;
}> = ({ active, label, onClick }) => (
  <button
    onClick={onClick}
    className={`px-2 py-1.5 border text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
      active
        ? 'bg-white text-[#121214] border-white'
        : 'bg-[#1c1c26] text-white/80 border-[#30303e] hover:border-white/70 hover:text-white'
    }`}
  >
    {label}
  </button>
);
