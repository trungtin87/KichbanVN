export type AppRoute = 'home' | 'editor';

export type EditorView = 'bible' | 'screenplay' | 'script' | 'storyboard' | 'canvas' | 'video';

export type StoryboardLayout = 'tiles' | 'read';

export type LookStyle = 'ink' | 'charcoal' | 'sketch' | 'minimal';

export type LineType = 'action' | 'dialogue' | 'caption' | 'note' | 'lyric';

export type CharacterId = 'trixcy' | 'jim' | 'niko' | 'luna' | 'alex' | 'maya' | 'mina';

export type CharacterPose =
  | 'stand'
  | 'walk'
  | 'wave'
  | 'sit'
  | 'phone'
  | 'laptop'
  | 'point'
  | 'run'
  | 'think';

export type CharacterExpression =
  | 'neutral'
  | 'happy'
  | 'surprised'
  | 'angry'
  | 'sad'
  | 'wink'
  | 'think'
  | 'laugh';

export type CharacterCrop = 'full' | 'medium' | 'closeup';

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

export interface CharacterParts {
  hair: HairStyleId;
  face: FaceStyleId;
  top: TopStyleId;
  arms: ArmStyleId;
  legs: LegStyleId;
  wrinkles: WrinkleStyleId;
  facialHair: FacialHairId;
  glasses: GlassesId;
  /** Optional scale modifier for kid proportions */
  isKid?: boolean;
  /** Optional dark vs white hair fill override */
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

export interface ShotScriptLine {
  id: string;
  type: LineType;
  speaker?: string;
  text: string;
}

export interface ShotProperties {
  shotSize?: string; // Toàn cảnh, Trung cảnh, Cận cảnh...
  cameraAngle?: string; // Ngang tầm mắt, Góc cao, Góc thấp...
  movement?: string; // Tĩnh, Pan, Tilt, Zoom, Tracking...
  duration: number; // seconds
  lens?: string;
  notes?: string;
}

export interface Shot {
  id: string;
  sceneId: string;
  scriptLines: ShotScriptLine[];
  elements: CanvasElement[];
  background: string;
  properties: ShotProperties;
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
}

export interface ScreenplayMeta {
  subtitle?: string;
  credit?: string;
  source?: string;
  copyright?: string;
  showSceneNumbers?: boolean;
}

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
  scenes: Scene[];
  shots: Shot[];
  bibleEntries: BibleEntry[];
  createdAt: number;
  updatedAt: number;
}
