export type MouthAngleKey = 'front' | 'three_quarter' | 'profile' | 'back';

export type VisibleMouthAngleKey = Exclude<MouthAngleKey, 'back'>;

export type VisemeKey =
  | 'closed'
  | 'slight'
  | 'open'
  | 'wide'
  | 'round'
  | 'bite_fv'
  | 'dental'
  | 'surprised';

export const ALL_VISEME_KEYS: VisemeKey[] = [
  'closed',
  'slight',
  'open',
  'wide',
  'round',
  'bite_fv',
  'dental',
  'surprised',
];

export const VISEME_LABELS_VI: Record<VisemeKey, string> = {
  closed: 'Ngậm (m, b, p)',
  slight: 'Hé nhẹ (e, i, y)',
  open: 'Mở vừa',
  wide: 'Mở rộng (a, ai)',
  round: 'Tròn môi (o, u)',
  bite_fv: 'Cắn môi (f, v, ph)',
  dental: 'Răng (s, x, t, l, ch)',
  surprised: 'Ngạc nhiên (!)',
};

export interface MouthVariant {
  viseme: VisemeKey;
  /** Uploaded SVG/PNG data URL (or safe inline SVG data URI). */
  svgOrDataUrl?: string;
  /** Optional raw SVG path `d` centered near (0, 0) in `viewBox`. */
  pathD?: string;
  /** Optional viewBox (defaults to "-12 -8 24 16"). */
  viewBox?: string;
  /** Optional fill override for pathD variants ('ink' | 'paper' | 'none' | hex). */
  fill?: string;
  /** Optional inner accent path (teeth/tongue) rendered on top of main shape. */
  accentPathD?: string;
  /** Optional stroke color for inner accent path ('paper' | 'ink' | hex). */
  accentStroke?: string;
  accentStrokeWidth?: number;
  /** Optional closed-shape fill accent path (e.g. tongue or teeth bar). */
  accentFillPathD?: string;
  accentFill?: string;
  /** When true, raster/SVG data URL fills the entire viewBox instead of 18x12 inset. */
  fullFrame?: boolean;
}

export type MouthPackStyle = 'stick' | 'chibi' | 'comic' | 'anime' | 'custom';

export interface MouthPack {
  id: string;
  name: string;
  style: MouthPackStyle;
  isBuiltIn?: boolean;
  description?: string;
  variantsByAngle: Partial<
    Record<VisibleMouthAngleKey, Partial<Record<VisemeKey, MouthVariant>>>
  >;
}

export interface MouthAnchor {
  /** Offset X in percent (0..100) for image/overlay elements, or local SVG units for VectorCharacter. */
  x: number;
  /** Offset Y in percent (0..100) for image/overlay elements, or local SVG units for VectorCharacter. */
  y: number;
  /** Relative scale multiplier (0.2..4). */
  scale: number;
  /** Rotation angle in degrees (-180..180). */
  rotation: number;
  zOrder: 'behind_overlay' | 'above_overlay';
  patchColor?: string;
  patchShape?: 'none' | 'ellipse' | 'rect';
  patchScaleX?: number;
  patchScaleY?: number;
  clipToFace?: boolean;
}

export interface CharacterMouthConfig {
  mouthPackId: string;
  anchorsByAngle: Partial<Record<MouthAngleKey, MouthAnchor>>;
}

export type NarratorAvatarPosition =
  | 'bottom-left'
  | 'bottom-right'
  | 'top-left'
  | 'top-right';

export interface NarratorAvatarConfig {
  enabled: boolean;
  /** Built-in characterId, 'mouth-only', or 'custom-image'. */
  characterOrPackId: string;
  mouthPackId: string;
  position: NarratorAvatarPosition;
  scale: number;
  anchor: MouthAnchor;
  animateOnNarration: boolean;
  label?: string;
  customImageDataUrl?: string;
}

export const DEFAULT_OVERLAY_MOUTH_ANCHOR: MouthAnchor = {
  x: 50,
  y: 36,
  scale: 1,
  rotation: 0,
  zOrder: 'above_overlay',
  patchColor: '#FFFFFF',
  patchShape: 'ellipse',
  patchScaleX: 1.25,
  patchScaleY: 1.15,
  clipToFace: false,
};

export const DEFAULT_CHARACTER_LOCAL_ANCHOR: MouthAnchor = {
  x: 0,
  y: 0,
  scale: 1,
  rotation: 0,
  zOrder: 'above_overlay',
  patchColor: '#FFFFFF',
  patchShape: 'none',
  patchScaleX: 1.2,
  patchScaleY: 1.1,
  clipToFace: false,
};

export const DEFAULT_NARRATOR_AVATAR_CONFIG: NarratorAvatarConfig = {
  enabled: false,
  characterOrPackId: 'mouth-only',
  mouthPackId: 'chibi_round',
  position: 'bottom-left',
  scale: 1,
  anchor: { ...DEFAULT_OVERLAY_MOUTH_ANCHOR, y: 50, patchShape: 'none' },
  animateOnNarration: true,
  label: 'Người dẫn',
};

export const NARRATOR_AVATAR_TARGET_ID = '__phancanhvn_narrator_avatar__';
