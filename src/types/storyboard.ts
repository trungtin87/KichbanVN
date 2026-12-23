import type {
  CharacterMouthConfig,
  MouthAngleKey,
  MouthAnchor,
  MouthPack,
  MouthVariant,
  NarratorAvatarConfig,
  VisemeKey,
} from './mouthRig';

export type AppRoute = 'home' | 'editor';

export type EditorView = 'bible' | 'screenplay' | 'script' | 'storyboard' | 'canvas' | 'video';

export type StoryboardLayout = 'tiles' | 'read';

export type LookStyle = 'ink' | 'charcoal' | 'sketch' | 'minimal';

export type LineType = 'action' | 'dialogue' | 'caption' | 'note' | 'lyric';

export type StickCharacterId =
  | 'adult-male'
  | 'adult-female'
  | 'kid-male'
  | 'kid-female';

export type CharacterId =
  | StickCharacterId
  | 'trixcy'
  | 'jim'
  | 'niko'
  | 'luna'
  | 'alex'
  | 'maya'
  | 'mina'
  | 'meo-map';

export type CharacterPose =
  // Cơ bản & Di chuyển
  | 'stand'
  | 'stand-casual'
  | 'walk'
  | 'walk-hurry'
  | 'run'
  | 'sprint'
  | 'sneak'
  | 'stumble'
  | 'jump'
  | 'leap'
  | 'tiptoe'
  | 'stop-halt'
  // Cảm xúc & Giao tiếp
  | 'wave'
  | 'greet-bow'
  | 'point'
  | 'point-up'
  | 'explain'
  | 'shrug'
  | 'cross-arms'
  | 'think'
  | 'headache'
  | 'cheer'
  | 'cry-kneel'
  | 'scared'
  | 'laugh-hold'
  | 'whisper'
  | 'salute'
  | 'clap'
  // Ngồi, Quỳ & Nằm
  | 'sit'
  | 'sit-slouch'
  | 'sit-cross'
  | 'sit-lean-back'
  | 'sit-edge'
  | 'kneel'
  | 'kneel-both'
  | 'squat'
  | 'crawl'
  | 'lie-back'
  | 'lie-stomach'
  | 'fall-flat'
  | 'faint-back'
  | 'stretch-wake'
  // Đời sống & Công việc
  | 'phone'
  | 'laptop'
  | 'read'
  | 'write-desk'
  | 'carry-box'
  | 'carry-heavy'
  | 'push'
  | 'pull'
  | 'sweep'
  | 'camera-shoot'
  | 'megaphone'
  | 'umbrella'
  | 'eat-sit'
  | 'look-binocular'
  // Hành động, Thể thao & Võ thuật
  | 'punch'
  | 'uppercut'
  | 'kick'
  | 'high-kick'
  | 'block'
  | 'dodge'
  | 'martial-ready'
  | 'sword-slash'
  | 'bow-arrow'
  | 'throw'
  | 'catch'
  | 'climb'
  | 'swim'
  | 'balance'
  | 'dance'
  | 'lift-weights'
  | 'push-up'
  | 'plank'
  | 'squat-barbell'
  | 'sit-up'
  | 'pull-up'
  | 'deadlift';

export type CharacterExpression =
  | 'none'
  | 'neutral'
  | 'happy'
  | 'laugh'
  | 'smile-blush'
  | 'smirk'
  | 'love'
  | 'starry'
  | 'wink'
  | 'surprised'
  | 'shocked'
  | 'scared'
  | 'sad'
  | 'cry'
  | 'angry'
  | 'furious'
  | 'think'
  | 'confused'
  | 'sleepy'
  | 'dizzy'
  | 'talk';

export type {
  CharacterMouthConfig,
  MouthAngleKey,
  MouthAnchor,
  MouthPack,
  MouthVariant,
  NarratorAvatarConfig,
  VisemeKey,
};

export type StickMouthViseme = VisemeKey;

export type CharacterCrop = 'full' | 'medium' | 'closeup';

export type StickJointPoint = [number, number];

export interface StickRigPose {
  hip: StickJointPoint;
  shoulder: StickJointPoint;
  spineBend: number;
  headDx?: number;
  headDy?: number;
  lElbow: StickJointPoint;
  lHand: StickJointPoint;
  rElbow: StickJointPoint;
  rHand: StickJointPoint;
  lKnee: StickJointPoint;
  lFoot: StickJointPoint;
  rKnee: StickJointPoint;
  rFoot: StickJointPoint;
  lToe?: -1 | 0 | 1;
  rToe?: -1 | 0 | 1;
  /** Optional relative offsets from tailBase for articulated cat tail (Mèo Mập). */
  tailMid?: StickJointPoint;
  tailTip?: StickJointPoint;
}

export type CharacterPartTab =
  | 'hair'
  | 'face'
  | 'top'
  | 'arms'
  | 'legs'
  | 'wrinkles'
  | 'facialHair'
  | 'glasses';

export type HairStyleId =
  | 'none'
  | 'swept'
  | 'undercut'
  | 'curly'
  | 'afro'
  | 'wavyLong'
  | 'ponytail'
  | 'bob'
  | 'bun'
  | 'receding'
  | 'cap'
  | 'beanie'
  | 'trixcyHair';

export type FaceStyleId =
  | 'none'
  | 'calm'
  | 'smirk'
  | 'happy'
  | 'talk'
  | 'laugh'
  | 'surprised'
  | 'think'
  | 'wink'
  | 'sad'
  | 'angry'
  | 'webtoonSmile'
  | 'webtoonSerious'
  | 'trixcyCheer'
  | 'trixcySmirk';

export type TopStyleId =
  | 'suitBlack'
  | 'suitWhite'
  | 'vestBlack'
  | 'shirtWhite'
  | 'tshirtWhite'
  | 'tshirtBlack'
  | 'sweaterBlack'
  | 'hoodieBlack'
  | 'dressBlack'
  | 'dressWhite'
  | 'blouseWhite'
  | 'trixcyJacket';

export type ArmStyleId =
  | 'none'
  | 'relaxed'
  | 'strut'
  | 'hip'
  | 'wave'
  | 'point'
  | 'crossed'
  | 'think'
  | 'phone'
  | 'explain'
  | 'pocket'
  | 'run'
  | 'peace';

export type LegStyleId =
  | 'none'
  | 'standWhite'
  | 'standBlack'
  | 'strutWhite'
  | 'strutBlack'
  | 'walkWhite'
  | 'walkBlack'
  | 'runShorts'
  | 'runPants'
  | 'sitWhite'
  | 'sitBlack'
  | 'skirtWhite'
  | 'skirtBlack'
  | 'dressLegs'
  | 'trixcyWide';

export type WrinkleStyleId =
  | 'none'
  | 'forehead'
  | 'smile'
  | 'underEye'
  | 'cheek'
  | 'aged';

export type FacialHairId =
  | 'none'
  | 'stubble'
  | 'mustache'
  | 'handlebar'
  | 'goatee'
  | 'beardFull'
  | 'chinstrap';

export type GlassesId =
  | 'none'
  | 'classicRect'
  | 'thickFrame'
  | 'roundWire'
  | 'catEye'
  | 'sunglassesDark'
  | 'aviator';

export type CharacterLimbStyle = 'curved' | 'angled';

export type CharacterEyewearId =
  | 'none'
  | 'glasses-rect'
  | 'browline'
  | 'glasses-round'
  | 'sunglasses'
  | 'aviator'
  | 'visor'
  | 'cat-eye'
  | 'oval-chic'
  | 'oversized-shades'
  | 'heart-glasses';

export type CharacterHeadwearId =
  | 'none'
  | 'cap'
  | 'fedora'
  | 'cowboy'
  | 'newsboy'
  | 'beanie'
  | 'helmet'
  | 'sunhat'
  | 'beret'
  | 'cloche'
  | 'nonla'
  | 'crown'
  | 'chef';

export type ModularPosePartKind = 'head' | 'arms' | 'legs' | 'torso';

export interface SavedHeadPoseData {
  headDx: number;
  headDy: number;
  headTurn: HeadTurnValue;
}

export interface SavedArmsPoseData {
  /** Offsets relative to resolved shoulder */
  lElbowOffset: StickJointPoint;
  lHandOffset: StickJointPoint;
  rElbowOffset: StickJointPoint;
  rHandOffset: StickJointPoint;
  limbStyle?: CharacterLimbStyle;
}

export interface SavedLegsPoseData {
  /** Offsets relative to resolved hip */
  lKneeOffset: StickJointPoint;
  lFootOffset: StickJointPoint;
  rKneeOffset: StickJointPoint;
  rFootOffset: StickJointPoint;
  lToe: -1 | 0 | 1;
  rToe: -1 | 0 | 1;
  limbStyle?: CharacterLimbStyle;
}

export interface SavedTorsoPoseData {
  hip: StickJointPoint;
  shoulder: StickJointPoint;
  spineBend: number;
  bodyTurn: number;
  limbStyle: CharacterLimbStyle;
  isKid: boolean;
  hasBow: boolean;
}

export interface SavedModularPose {
  id: string;
  kind: ModularPosePartKind;
  name: string;
  createdAt: number;
  head?: SavedHeadPoseData;
  arms?: SavedArmsPoseData;
  legs?: SavedLegsPoseData;
  torso?: SavedTorsoPoseData;
}

export type CharacterHandPropId =
  | 'none'
  | 'phone'
  | 'umbrella'
  | 'cane'
  | 'baton'
  | 'sword'
  | 'gun'
  | 'rifle'
  | 'shield'
  | 'briefcase'
  | 'bag'
  | 'cup'
  | 'mic'
  | 'book'
  | 'camera'
  | 'flashlight'
  | 'dumbbell'
  | 'barbell';

export interface CharacterParts {
  hair?: HairStyleId;
  face?: FaceStyleId;
  top?: TopStyleId;
  arms?: ArmStyleId;
  legs?: LegStyleId;
  wrinkles?: WrinkleStyleId;
  facialHair?: FacialHairId;
  glasses?: GlassesId;
  /** Child proportions (smaller body, slightly larger relative head) */
  isKid?: boolean;
  /** Female hair bow distinction */
  hasBow?: boolean;
  /** Bow fill color */
  bowColor?: string;
  /** Stroke thickness multiplier (0.75 = thin, 1 = normal, 1.35 = bold) */
  strokeWeight?: number;
  /** Limb rendering style: curved (soft Bezier) vs angled (straight bones + crisp joint bend) */
  limbStyle?: CharacterLimbStyle;
  /** Head/face wearable accessories anchored to head rig */
  eyewear?: CharacterEyewearId;
  headwear?: CharacterHeadwearId;
  /** Handheld props anchored to right and left hand/forearm rigs */
  rightHandProp?: CharacterHandPropId;
  leftHandProp?: CharacterHandPropId;
  /** Accent color for hats, lenses, props */
  accessoryColor?: string;
  /** Scale multiplier for handheld props (0.75..1.4) */
  propScale?: number;
  /** Articulated cat mascot mode (Mèo Mập Hoodie đỏ) */
  isCat?: boolean;
  /** Hoodie primary fill color for articulated cat mascot */
  catHoodieColor?: string;
  /** Lock arm & leg bone lengths to prevent stretching (default true for Mèo Mập). */
  lockBoneLength?: boolean;
  /** Lock tail segment lengths to prevent stretching (default true for Mèo Mập). */
  lockTailLength?: boolean;
  /** Custom joint positions edited directly on canvas or via sliders */
  customRig?: Partial<StickRigPose>;
  hairTone?: 'dark' | 'light';
}

/**
 * bodyTurn ranges from -100 (back) to 100 (front-side right)
 * Canonical presets:
 *   -100: Back view
 *   -35:  3/4 Front Left
 *   0:    Front
 *   35:   3/4 Front Right
 *   100:  Side / Back-Right
 */
export type BodyTurnPreset = 'back' | 'three-quarter-left' | 'front' | 'three-quarter-right';

/**
 * headTurn ranges from -3 (back-left) to +3 (back-right)
 *   -3: Back-left
 *   -2: Profile left
 *   -1: 3/4 left
 *    0: Front
 *    1: 3/4 right
 *    2: Profile right
 *    3: Back-right
 */
export type HeadTurnValue = -3 | -2 | -1 | 0 | 1 | 2 | 3;

export type ShapeKind = 'rect' | 'circle' | 'line' | 'arrow' | 'double-arrow';

export type BubbleKind = 'speech-rect' | 'speech-oval' | 'thought' | 'shout';

export type AssetCategory =
  | 'office'
  | 'devices'
  | 'cafe'
  | 'school'
  | 'food'
  | 'emoticon'
  | 'emoji'
  | 'outdoors';

export type TemplateId =
  | 'office-desk'
  | 'studio-desk'
  | 'open-office'
  | 'cafe-interior'
  | 'city-street'
  | 'classroom'
  | 'living-room';

export type PerspectiveGridMode = '1-point' | '2-point' | '3-point';
export type PerspectivePlane = 'none' | 'depth' | 'left' | 'right' | 'floor';

export interface ElementPerspective {
  plane: PerspectivePlane;
  rotateX: number; // -72..72 deg (floor/ceiling tilt)
  rotateY: number; // -72..72 deg (left/right wall plane turn)
  skewX: number;   // -45..45 deg
  skewY: number;   // -45..45 deg
  focalLength?: number; // CSS 3D perspective focal distance in px (default 720)
}

export interface ShotPerspectiveGrid {
  enabled: boolean;
  locked?: boolean;
  mode: PerspectiveGridMode;
  horizonY: number; // normalized 0.05..0.95 of canvasHeight
  vp1X: number;     // normalized -0.6..1.6 of canvasWidth
  vp2X: number;     // normalized -0.4..1.8 of canvasWidth
  vp3X: number;     // normalized 0..1 of canvasWidth (for 3-point vertical VP)
  vp3Y: number;     // normalized -1.4..2.4 of canvasHeight
  groundY: number;  // normalized 0.4..1.1 of canvasHeight
  density: number;  // 8..24 rays
  opacity: number;  // 0.2..0.95
  snapToGrid?: boolean;
}

export interface BaseCanvasElement {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  flipX?: boolean;
  flipY?: boolean;
  opacity?: number;
  locked?: boolean;
  hidden?: boolean;
  groupId?: string;
  perspective?: ElementPerspective;
}

export interface CharacterCropBox {
  left: number;   // SVG viewBox x start (default varies by pose, e.g. -20 to -90)
  top: number;    // SVG viewBox y start (0..420)
  right: number;  // SVG viewBox x end (e.g. 220 to 290)
  bottom: number; // SVG viewBox y end (100..540)
}

export interface CharacterElement extends BaseCanvasElement {
  type: 'character';
  characterId: CharacterId;
  pose: CharacterPose;
  bodyTurn: number; // -100 to 100
  headTurn: HeadTurnValue; // -3 to 3
  expression: CharacterExpression;
  crop: CharacterCrop;
  cropBox?: CharacterCropBox;
  shirtColor?: string;
  parts?: CharacterParts;
}

export interface PropElement extends BaseCanvasElement {
  type: 'prop';
  propId: string;
  strokeColor?: string;
  fillColor?: string;
}

export interface TemplateElement extends BaseCanvasElement {
  type: 'template';
  templateId: TemplateId;
  tintColor?: string;
}

export interface ShapeElement extends BaseCanvasElement {
  type: 'shape';
  shape: ShapeKind;
  strokeColor: string;
  fillColor: string;
  strokeWidth: number;
}

export interface BubbleElement extends BaseCanvasElement {
  type: 'bubble';
  bubble: BubbleKind;
  text: string;
  tailSide: 'left' | 'right' | 'center';
  fontSize: number;
  strokeColor: string;
  fillColor: string;
}

export interface TextElement extends BaseCanvasElement {
  type: 'text';
  text: string;
  fontSize: number;
  color: string;
  align: 'left' | 'center' | 'right';
  bold?: boolean;
  italic?: boolean;
}

export interface PathElement extends BaseCanvasElement {
  type: 'path';
  points: { x: number; y: number }[];
  strokeColor: string;
  strokeWidth: number;
  eraser?: boolean;
}

export interface ImageCropInsets {
  top: number; // 0..0.85 fraction cropped from top
  right: number; // 0..0.85 fraction cropped from right
  bottom: number; // 0..0.85 fraction cropped from bottom
  left: number; // 0..0.85 fraction cropped from left
}

export interface ImageElement extends BaseCanvasElement {
  type: 'image';
  src: string;
  objectFit: 'contain' | 'cover';
  blendMultiply?: boolean;
  isBackground?: boolean;
  cropMode?: CharacterCrop;
  cropInsets?: ImageCropInsets;
  /** Optional link back to local library asset for updating master colors */
  sourceAssetId?: string;
  /** Custom SVG recolor metadata */
  svgFillColor?: string;
  svgStrokeColor?: string;
  /** Optional flexible character pack ID (e.g. 'meo-map') for pose/expression swapping */
  characterPackId?: string;
  /** Optional active pose ID inside characterPackId */
  characterPoseId?: string;
  /** Optional lip-sync toggle for pose-based characters (default true for talking poses) */
  lipSyncEnabled?: boolean;
  /** Optional locked static mouth expression ID (e.g. one of Mèo Mập's 12 mouths) */
  staticMouthId?: string;
}

export type BuiltInAssetCategory = 'character' | 'background' | 'prop';
export type CustomAssetCategory = BuiltInAssetCategory | (string & {});
export type LibraryCategoryPlacement = 'overlay' | 'background' | 'character';

export interface CustomLibraryCategory {
  id: string;
  name: string;
  description?: string;
  keywords?: string[];
  placement: LibraryCategoryPlacement;
  createdAt: number;
  updatedAt: number;
}

export interface CustomAssetItem {
  id: string;
  name: string;
  src: string;
  aspect: number;
  createdAt: number;
  category?: CustomAssetCategory;
  group?: string;
  source?: 'folder' | 'upload';
  format?: string;
  /** Auto-scanned metadata & search index */
  width?: number;
  height?: number;
  orientation?: 'landscape' | 'portrait' | 'square';
  tags?: string[];
  searchIndex?: string;
  indexedAt?: number;
  /** Vectorization & layout normalization metadata */
  viewBox?: string;
  anchor?: { x: number; y: number };
  thumbnail?: string;
  origin?: 'single' | 'sheet-split';
  nodeCount?: number;
  hasSilhouetteFill?: boolean;
  svgFillColor?: string;
  svgStrokeColor?: string;
}

export type CanvasElement =
  | CharacterElement
  | PropElement
  | TemplateElement
  | ShapeElement
  | BubbleElement
  | TextElement
  | PathElement
  | ImageElement;

export type CueVoiceProfile = 'auto' | 'narration' | 'female' | 'male' | 'kid';
export type NarrationTone = 'warm' | 'steady' | 'deep';

export interface TtsInferenceParams {
  /** Speed factor (>1 slower, <1 faster). Piper default: 1.0 */
  length_scale: number;
  /** Generator noise scale (expressiveness). Piper default: 0.667 */
  noise_scale: number;
  /** Phoneme width/duration noise. Piper default: 0.8 */
  noise_w: number;
}

export interface ShotScriptLine {
  id: string;
  type: LineType;
  speaker?: string;
  text: string;
  characterElementId?: string;
  /** Alias for explicit target character / image element ID for lip-sync. */
  targetCharacterId?: string;
  /** Per-line override of mouth pack ID (for dialogue or narrator avatar). */
  mouthPackOverrideId?: string;
  /** Allow disabling lip-sync animation on this specific line while keeping audio/subtitles. */
  lipSyncEnabled?: boolean;
  speechRate?: number;
  voiceProfile?: CueVoiceProfile;
  voiceId?: PiperVietnameseVoiceId;
  /** Optional speaker index for multi-speaker Piper/VITS models (e.g. 0..4 on VITS v3) */
  speakerId?: number;
}

export type CameraMotionPreset =
  | 'still'
  | 'pan-left'
  | 'pan-right'
  | 'tilt-up'
  | 'tilt-down'
  | 'zoom-in'
  | 'zoom-out'
  | 'custom';

export type CameraEasing = 'linear' | 'ease-in-out' | 'ease-out' | 'ease-in';

export interface CameraKeyframeRect {
  /** Normalized center X inside artboard (0..1, 0.5 = center) */
  x: number;
  /** Normalized center Y inside artboard (0..1, 0.5 = center) */
  y: number;
  /** Zoom factor >= 1.0 (1.0 = full artboard, 2.0 = 2x close-up) */
  zoom: number;
}

export interface ShotCameraMotion {
  preset: CameraMotionPreset;
  start: CameraKeyframeRect;
  end: CameraKeyframeRect;
  easing?: CameraEasing;
}

export type ShotTransitionType =
  | 'cut'
  | 'dissolve'
  | 'fade-black'
  | 'fade-white'
  | 'slide-left'
  | 'slide-right'
  | 'wipe-left';

export interface ShotTransition {
  type: ShotTransitionType;
  durationSec: number;
}

export interface ShotProperties {
  shotSize?: string; // Toàn cảnh, Trung cảnh, Cận cảnh...
  cameraAngle?: string; // Ngang tầm mắt, Góc cao, Góc thấp...
  movement?: string; // Tĩnh, Pan, Tilt, Zoom, Tracking...
  cameraMotion?: ShotCameraMotion;
  transitionOut?: ShotTransition;
  duration: number; // seconds
  lens?: string;
  notes?: string;
}

export interface ShotGuides {
  x: number[];
  y: number[];
}

export interface Shot {
  id: string;
  sceneId: string;
  scriptLines: ShotScriptLine[];
  elements: CanvasElement[];
  background: string;
  properties: ShotProperties;
  perspectiveGrid?: ShotPerspectiveGrid;
  guides?: ShotGuides;
  updatedAt: number;
}

export interface Scene {
  id: string;
  title: string;
  synopsis?: string;
  collapsed?: boolean;
}

export type BibleEntryKind = 'character' | 'location' | 'prop' | 'vehicle';

export interface BibleEntry {
  id: string;
  kind: BibleEntryKind;
  name: string;
  role: string;
  description: string;
  characterId?: CharacterId;
  propId?: string;
}

export interface CanvasPreset {
  id: string;
  label: string;
  width: number;
  height: number;
  ratio: string;
  platform?: string;
  previewColor: string;
}

export interface ScriptDetails {
  scriptTitle: string;
  authors: string;
  contact: string;
  draftDate: string;
  version: string;
}

export type ScreenplayElementType =
  | 'scene-heading'
  | 'action'
  | 'character'
  | 'parenthetical'
  | 'dialogue'
  | 'transition'
  | 'shot'
  | 'general';

export interface ScreenplayBlock {
  id: string;
  type: ScreenplayElementType;
  text: string;
  sceneNumber?: string;
  synopsis?: string;
}

export interface ScreenplayMeta {
  subtitle?: string;
  credit?: string;
  source?: string;
  copyright?: string;
  showSceneNumbers?: boolean;
}

export type PiperVietnameseVoiceId =
  | 'vi_VN-csa-voice-piper-v3-medium'
  | 'vi_VN-vais1000-medium'
  | 'vi_VN-25hours_single-low'
  | 'vi_VN-vivos-x_low';

export interface Project {
  id: string;
  title: string;
  info: string;
  synopsis: string;
  coverStyle: string;
  style: LookStyle;
  canvasWidth: number;
  canvasHeight: number;
  sceneNumbering: 'automatic' | 'manual';
  scriptDetails: ScriptDetails;
  screenplay?: ScreenplayBlock[];
  screenplayMeta?: ScreenplayMeta;
  sourceUrl?: string;
  attribution?: string;
  scenes: Scene[];
  shots: Shot[];
  bibleEntries: BibleEntry[];
  audioTrackId?: string;
  audioTrackName?: string;
  audioVolume?: number;
  audioMuted?: boolean;
  ttsEnabled?: boolean;
  ttsVoiceId?: PiperVietnameseVoiceId;
  ttsFemaleVoiceId?: PiperVietnameseVoiceId;
  ttsMaleVoiceId?: PiperVietnameseVoiceId;
  ttsNarrationVoiceId?: PiperVietnameseVoiceId;
  /** Default speaker_id for multi-speaker models (e.g. VITS v3: 0..4) */
  ttsFemaleSpeakerId?: number;
  ttsMaleSpeakerId?: number;
  ttsNarrationSpeakerId?: number;
  /** Per-role Piper/VITS inference overrides (length_scale, noise_scale, noise_w) */
  ttsNarrationInference?: TtsInferenceParams;
  ttsDialogueInference?: TtsInferenceParams;
  /** Normalize numbers/dates/currency into Vietnamese words before phonemization */
  ttsNormalizeNumbers?: boolean;
  ttsNarrationTone?: NarrationTone;
  ttsReadNarration?: boolean;
  ttsReadDialogue?: boolean;
  ttsVolume?: number;
  /** Imaginary narrator avatar/mascot displayed & animated during narration lines. */
  narratorAvatar?: NarratorAvatarConfig;
  /** User-imported or custom-created SVG/PNG mouth packs stored offline with project. */
  customMouthPacks?: MouthPack[];
  /** Per-character / per-uploaded-image mouth rig configurations keyed by element.id or characterId. */
  characterMouthConfigs?: Record<string, CharacterMouthConfig>;
  createdAt: number;
  updatedAt: number;
}
