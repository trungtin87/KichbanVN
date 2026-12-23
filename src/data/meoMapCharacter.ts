import {
  CharacterMouthConfig,
  MouthAnchor,
  MouthPack,
  MouthVariant,
  VisemeKey,
} from '../types/mouthRig';

import poseWave from '../assets/library/characters/meo_map/meo_map_wave.png';
import poseCheer from '../assets/library/characters/meo_map/meo_map_cheer.png';
import poseThumbsUp from '../assets/library/characters/meo_map/meo_map_thumbs_up.png';
import poseRun from '../assets/library/characters/meo_map/meo_map_run.png';
import poseThink from '../assets/library/characters/meo_map/meo_map_think.png';
import poseAngry from '../assets/library/characters/meo_map/meo_map_angry.png';
import poseSad from '../assets/library/characters/meo_map/meo_map_sad.png';
import poseShocked from '../assets/library/characters/meo_map/meo_map_shocked.png';
import poseCry from '../assets/library/characters/meo_map/meo_map_cry.png';
import poseSleep from '../assets/library/characters/meo_map/meo_map_sleep.png';
import poseParty from '../assets/library/characters/meo_map/meo_map_party.png';
import poseCoffee from '../assets/library/characters/meo_map/meo_map_coffee.png';

import mouthClosedSmile from '../assets/meo_map/mouths/closed_smile.png';
import mouthOpenLaugh from '../assets/meo_map/mouths/open_laugh.png';
import mouthRoundO from '../assets/meo_map/mouths/round_o.png';
import mouthWideGrin from '../assets/meo_map/mouths/wide_grin.png';
import mouthSlightPout from '../assets/meo_map/mouths/slight_pout.png';
import mouthClosedFlat from '../assets/meo_map/mouths/closed_flat.png';
import mouthBiteFv from '../assets/meo_map/mouths/bite_fv.png';
import mouthOpenHappy from '../assets/meo_map/mouths/open_happy.png';
import mouthSurprisedO from '../assets/meo_map/mouths/surprised_o.png';
import mouthFrownSad from '../assets/meo_map/mouths/frown_sad.png';
import mouthDentalOo from '../assets/meo_map/mouths/dental_oo.png';
import mouthSmirkCat from '../assets/meo_map/mouths/smirk_cat.png';

export const MEO_MAP_CHARACTER_ID = 'meo-map';
export const MEO_MAP_MOUTH_PACK_ID = 'meo_map_official';
const MEO_MAP_VIEWBOX = '-10 -10 20 20';

export type MeoMapMouthId =
  | 'closed_smile'
  | 'open_laugh'
  | 'round_o'
  | 'wide_grin'
  | 'slight_pout'
  | 'closed_flat'
  | 'bite_fv'
  | 'open_happy'
  | 'surprised_o'
  | 'frown_sad'
  | 'dental_oo'
  | 'smirk_cat';

export interface MeoMapMouthTile {
  id: MeoMapMouthId;
  label: string;
  src: string;
  mappedViseme?: VisemeKey;
}

export const MEO_MAP_MOUTH_TILES: MeoMapMouthTile[] = [
  { id: 'closed_smile', label: 'Miệng mèo :3', src: mouthClosedSmile, mappedViseme: 'closed' },
  { id: 'open_laugh', label: 'Cười mở lớn', src: mouthOpenLaugh, mappedViseme: 'open' },
  { id: 'round_o', label: 'Tròn môi O', src: mouthRoundO, mappedViseme: 'round' },
  { id: 'wide_grin', label: 'Nhe răng tươi', src: mouthWideGrin, mappedViseme: 'wide' },
  { id: 'slight_pout', label: 'Hé nhỏ / Chu', src: mouthSlightPout, mappedViseme: 'slight' },
  { id: 'closed_flat', label: 'Mím nghiêm', src: mouthClosedFlat },
  { id: 'bite_fv', label: 'Cắn môi răng', src: mouthBiteFv, mappedViseme: 'bite_fv' },
  { id: 'open_happy', label: 'Hào hứng', src: mouthOpenHappy },
  { id: 'surprised_o', label: 'Há hốc / Sốc', src: mouthSurprisedO, mappedViseme: 'surprised' },
  { id: 'frown_sad', label: 'Mếu / Giận', src: mouthFrownSad },
  { id: 'dental_oo', label: 'Âm răng / U', src: mouthDentalOo, mappedViseme: 'dental' },
  { id: 'smirk_cat', label: 'Cười tủm tỉm', src: mouthSmirkCat },
];

export interface MeoMapPoseDef {
  id: string;
  label: string;
  mood: 'vui' | 'hoat_dong' | 'cam_xuc' | 'thu_gian';
  src: string;
  aspect: number;
  width: number;
  height: number;
  lipSyncDefault: boolean;
  defaultMouthId: MeoMapMouthId;
  anchor: MouthAnchor;
}

const makeAnchor = (
  x: number,
  y: number,
  scale: number,
  rotation: number
): MouthAnchor => ({
  x,
  y,
  scale,
  rotation,
  zOrder: 'above_overlay',
  patchShape: 'none',
  patchColor: '#373739',
  patchScaleX: 1,
  patchScaleY: 1,
  clipToFace: false,
});

export const MEO_MAP_POSES: MeoMapPoseDef[] = [
  {
    id: 'wave',
    label: 'Vẫy tay chào',
    mood: 'vui',
    src: poseWave,
    aspect: 0.8797,
    width: 563,
    height: 640,
    lipSyncDefault: true,
    defaultMouthId: 'open_laugh',
    anchor: makeAnchor(49.5, 37.5, 1.09, 5),
  },
  {
    id: 'cheer',
    label: 'Hào hứng giơ tay',
    mood: 'vui',
    src: poseCheer,
    aspect: 0.8187,
    width: 524,
    height: 640,
    lipSyncDefault: true,
    defaultMouthId: 'open_happy',
    anchor: makeAnchor(60.5, 33.5, 1.16, 8),
  },
  {
    id: 'thumbs_up',
    label: 'Giơ ngón cái',
    mood: 'vui',
    src: poseThumbsUp,
    aspect: 0.8172,
    width: 523,
    height: 640,
    lipSyncDefault: true,
    defaultMouthId: 'wide_grin',
    anchor: makeAnchor(61.5, 33.0, 1.24, 8),
  },
  {
    id: 'run',
    label: 'Chạy nhảy',
    mood: 'hoat_dong',
    src: poseRun,
    aspect: 0.8703,
    width: 557,
    height: 640,
    lipSyncDefault: true,
    defaultMouthId: 'open_laugh',
    anchor: makeAnchor(58.0, 35.0, 0.94, -4),
  },
  {
    id: 'think',
    label: 'Suy nghĩ',
    mood: 'hoat_dong',
    src: poseThink,
    aspect: 0.7984,
    width: 511,
    height: 640,
    lipSyncDefault: true,
    defaultMouthId: 'smirk_cat',
    anchor: makeAnchor(62.0, 41.0, 1.05, -2),
  },
  {
    id: 'angry',
    label: 'Giận dỗi',
    mood: 'cam_xuc',
    src: poseAngry,
    aspect: 0.7641,
    width: 489,
    height: 640,
    lipSyncDefault: true,
    defaultMouthId: 'frown_sad',
    anchor: makeAnchor(59.0, 39.5, 1.05, 0),
  },
  {
    id: 'sad',
    label: 'Buồn rầu',
    mood: 'cam_xuc',
    src: poseSad,
    aspect: 0.825,
    width: 528,
    height: 640,
    lipSyncDefault: true,
    defaultMouthId: 'frown_sad',
    anchor: makeAnchor(64.5, 47.0, 1.01, -3),
  },
  {
    id: 'shocked',
    label: 'Hoảng hốt / Sốc',
    mood: 'cam_xuc',
    src: poseShocked,
    aspect: 0.8359,
    width: 535,
    height: 640,
    lipSyncDefault: true,
    defaultMouthId: 'surprised_o',
    anchor: makeAnchor(61.5, 38.8, 1.32, -2),
  },
  {
    id: 'cry',
    label: 'Khóc lóc',
    mood: 'cam_xuc',
    src: poseCry,
    aspect: 0.9,
    width: 576,
    height: 640,
    lipSyncDefault: true,
    defaultMouthId: 'frown_sad',
    anchor: makeAnchor(56.5, 40.5, 1.32, -3),
  },
  {
    id: 'sleep',
    label: 'Ngủ gật',
    mood: 'thu_gian',
    src: poseSleep,
    aspect: 1.4128,
    width: 640,
    height: 453,
    lipSyncDefault: false,
    defaultMouthId: 'closed_smile',
    anchor: makeAnchor(34.5, 57.5, 0.9, -16),
  },
  {
    id: 'party',
    label: 'Tiệc tùng',
    mood: 'hoat_dong',
    src: poseParty,
    aspect: 0.8891,
    width: 569,
    height: 640,
    lipSyncDefault: false,
    defaultMouthId: 'open_happy',
    anchor: makeAnchor(46.0, 39.5, 1.01, 3),
  },
  {
    id: 'coffee',
    label: 'Uống cà phê',
    mood: 'thu_gian',
    src: poseCoffee,
    aspect: 0.7969,
    width: 510,
    height: 640,
    lipSyncDefault: true,
    defaultMouthId: 'closed_smile',
    anchor: makeAnchor(44.5, 38.5, 0.94, -2),
  },
];

function makeVariant(viseme: VisemeKey, src: string): MouthVariant {
  return {
    viseme,
    svgOrDataUrl: src,
    viewBox: MEO_MAP_VIEWBOX,
    fullFrame: true,
  };
}

const MEO_MAP_VARIANTS: Record<VisemeKey, MouthVariant> = {
  closed: makeVariant('closed', mouthClosedSmile),
  slight: makeVariant('slight', mouthSlightPout),
  open: makeVariant('open', mouthOpenLaugh),
  wide: makeVariant('wide', mouthWideGrin),
  round: makeVariant('round', mouthRoundO),
  bite_fv: makeVariant('bite_fv', mouthBiteFv),
  dental: makeVariant('dental', mouthDentalOo),
  surprised: makeVariant('surprised', mouthSurprisedO),
};

export const MEO_MAP_MOUTH_PACK: MouthPack = {
  id: MEO_MAP_MOUTH_PACK_ID,
  name: 'Mèo Mập (12 khẩu hình gốc)',
  style: 'custom',
  isBuiltIn: true,
  description: 'Bộ miệng lip-sync gốc tách từ bảng 4×3 của nhân vật Mèo Mập (có sẵn mũi hồng & lông chuyển mượt).',
  variantsByAngle: {
    front: MEO_MAP_VARIANTS,
    three_quarter: MEO_MAP_VARIANTS,
    profile: MEO_MAP_VARIANTS,
  },
};

export function findMeoMapPose(poseId?: string): MeoMapPoseDef {
  return MEO_MAP_POSES.find((p) => p.id === poseId) || MEO_MAP_POSES[0];
}

export function findMeoMapMouthVariant(mouthId?: string): MouthVariant | null {
  if (!mouthId) return null;
  const tile = MEO_MAP_MOUTH_TILES.find((t) => t.id === mouthId);
  if (!tile) return null;
  return makeVariant(tile.mappedViseme || 'closed', tile.src);
}

export function buildMeoMapCharacterMouthConfig(poseId?: string): CharacterMouthConfig {
  const pose = findMeoMapPose(poseId);
  return {
    mouthPackId: MEO_MAP_MOUTH_PACK_ID,
    anchorsByAngle: {
      front: { ...pose.anchor },
      three_quarter: { ...pose.anchor },
      profile: { ...pose.anchor },
    },
  };
}
