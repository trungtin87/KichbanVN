import {
  ArmStyleId,
  CharacterExpression,
  CharacterId,
  CharacterParts,
  CharacterPartTab,
  CharacterPose,
  FaceStyleId,
  FacialHairId,
  GlassesId,
  HairStyleId,
  LegStyleId,
  TopStyleId,
  WrinkleStyleId,
} from '../types/storyboard';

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

export const CHARACTER_PART_TABS: PartTabConfig[] = [
  {
    id: 'hair',
    label: 'Kiểu tóc',
    filters: [
      { id: 'all', label: 'Tất cả' },
      { id: 'short', label: 'Tóc ngắn' },
      { id: 'long', label: 'Tóc dài' },
      { id: 'bald', label: 'Ít tóc / Hói' },
      { id: 'headwear', label: 'Mũ / Phụ kiện' },
    ],
    items: [
      { id: 'swept', label: 'Vuốt lệch', categories: ['short'], keywords: ['nam', 'công sở', 'suit'] },
      { id: 'undercut', label: 'Tóc ngắn cạo hai bên', categories: ['short'], keywords: ['nam', 'hiện đại', 'undercut'] },
      { id: 'curly', label: 'Xoăn ngắn', categories: ['short'], keywords: ['trẻ', 'năng động'] },
      { id: 'afro', label: 'Tóc xù tròn', categories: ['short'], keywords: ['xoăn', 'đậm', 'afro'] },
      { id: 'wavyLong', label: 'Sóng dài', categories: ['long'], keywords: ['nữ', 'dài'] },
      { id: 'ponytail', label: 'Đuôi ngựa', categories: ['long'], keywords: ['nữ', 'buộc'] },
      { id: 'bob', label: 'Tóc ngắn ngang cằm', categories: ['long', 'short'], keywords: ['nữ', 'ngắn', 'bob'] },
      { id: 'bun', label: 'Búi cao', categories: ['long'], keywords: ['nữ', 'gọn'] },
      { id: 'receding', label: 'Tóc thưa', categories: ['bald'], keywords: ['trung niên', 'hói'] },
      { id: 'cap', label: 'Mũ lưỡi trai', categories: ['headwear'], keywords: ['nón', 'thể thao'] },
      { id: 'beanie', label: 'Mũ len', categories: ['headwear'], keywords: ['nón', 'mùa đông'] },
      { id: 'trixcyHair', label: 'Tóc tỉa tầng cá tính', categories: ['long', 'short'], keywords: ['trixcy', 'nữ', 'cá tính'] },
    ],
  },
  {
    id: 'face',
    label: 'Khuôn mặt',
    filters: [
      { id: 'all', label: 'Tất cả' },
      { id: 'basic', label: 'Cơ bản' },
      { id: 'webtoon', label: 'Truyện tranh' },
      { id: 'expressive', label: 'Biểu cảm' },
    ],
    items: [
      { id: 'calm', label: 'Điềm tĩnh', categories: ['basic'] },
      { id: 'smirk', label: 'Nhếch mép', categories: ['basic', 'expressive'] },
      { id: 'happy', label: 'Mỉm cười', categories: ['basic'] },
      { id: 'talk', label: 'Đang nói', categories: ['basic', 'expressive'] },
      { id: 'laugh', label: 'Cười tươi', categories: ['expressive'] },
      { id: 'surprised', label: 'Ngạc nhiên', categories: ['expressive'] },
      { id: 'think', label: 'Suy tư', categories: ['basic', 'expressive'] },
      { id: 'wink', label: 'Nháy mắt', categories: ['expressive'] },
      { id: 'sad', label: 'Buồn bã', categories: ['expressive'] },
      { id: 'angry', label: 'Tức giận', categories: ['expressive'] },
      { id: 'webtoonSmile', label: 'Truyện tranh vui', categories: ['webtoon'] },
      { id: 'webtoonSerious', label: 'Truyện tranh nghiêm túc', categories: ['webtoon'] },
      { id: 'trixcyCheer', label: 'Trixcy rạng rỡ', categories: ['expressive', 'webtoon'], keywords: ['trixcy', 'cười'] },
      { id: 'trixcySmirk', label: 'Trixcy cá tính', categories: ['expressive', 'webtoon'], keywords: ['trixcy', 'nhếch mép'] },
    ],
  },
  {
    id: 'top',
    label: 'Áo / Thân',
    filters: [
      { id: 'all', label: 'Tất cả' },
      { id: 'formal', label: 'Công sở / Âu phục' },
      { id: 'casual', label: 'Thường ngày' },
      { id: 'dress', label: 'Đầm / Váy' },
    ],
    items: [
      { id: 'suitBlack', label: 'Âu phục đen, cà vạt', categories: ['formal'], keywords: ['suit', 'nam'] },
      { id: 'suitWhite', label: 'Âu phục trắng', categories: ['formal'], keywords: ['suit', 'sáng'] },
      { id: 'vestBlack', label: 'Áo gi-lê đen mặc sơ mi', categories: ['formal'], keywords: ['công sở'] },
      { id: 'shirtWhite', label: 'Sơ mi trắng', categories: ['formal', 'casual'] },
      { id: 'blouseWhite', label: 'Áo kiểu nữ', categories: ['formal', 'casual'] },
      { id: 'tshirtWhite', label: 'Áo thun trắng', categories: ['casual'] },
      { id: 'tshirtBlack', label: 'Áo thun đen', categories: ['casual'] },
      { id: 'sweaterBlack', label: 'Áo len cổ lọ', categories: ['casual'] },
      { id: 'hoodieBlack', label: 'Áo nỉ có mũ đen', categories: ['casual'] },
      { id: 'trixcyJacket', label: 'Áo khoác Trixcy', categories: ['casual', 'formal'], keywords: ['trixcy', 'jacket', 'croptop'] },
      { id: 'dressBlack', label: 'Đầm đen', categories: ['dress'] },
      { id: 'dressWhite', label: 'Đầm trắng', categories: ['dress'] },
    ],
  },
  {
    id: 'arms',
    label: 'Tay / Dáng tay',
    filters: [
      { id: 'all', label: 'Tất cả' },
      { id: 'long', label: 'Tay dài' },
      { id: 'short', label: 'Tay ngắn' },
      { id: 'gesture', label: 'Cử chỉ' },
    ],
    items: [
      { id: 'strut', label: 'Đánh tay bước', categories: ['long', 'gesture'] },
      { id: 'relaxed', label: 'Thả lỏng', categories: ['long', 'short'] },
      { id: 'hip', label: 'Chống hông', categories: ['long', 'gesture'] },
      { id: 'crossed', label: 'Khoanh tay', categories: ['long', 'gesture'] },
      { id: 'wave', label: 'Vẫy tay chào', categories: ['long', 'short', 'gesture'] },
      { id: 'point', label: 'Chỉ tay', categories: ['long', 'gesture'] },
      { id: 'explain', label: 'Thuyết trình', categories: ['long', 'gesture'] },
      { id: 'think', label: 'Chống cằm', categories: ['long', 'gesture'] },
      { id: 'phone', label: 'Cầm điện thoại', categories: ['long', 'short', 'gesture'] },
      { id: 'pocket', label: 'Đút túi quần', categories: ['long'] },
      { id: 'run', label: 'Đang chạy', categories: ['short', 'gesture'] },
      { id: 'peace', label: 'Giơ tay chữ V', categories: ['long', 'gesture'], keywords: ['trixcy', 'peace', 'hi'] },
    ],
  },
  {
    id: 'legs',
    label: 'Chân / Quần',
    filters: [
      { id: 'all', label: 'Tất cả' },
      { id: 'whitePants', label: 'Quần trắng' },
      { id: 'blackPants', label: 'Quần đen' },
      { id: 'skirt', label: 'Váy / Đầm' },
    ],
    items: [
      { id: 'strutWhite', label: 'Bước sải (trắng)', categories: ['whitePants'] },
      { id: 'standWhite', label: 'Đứng thẳng (trắng)', categories: ['whitePants'] },
      { id: 'walkWhite', label: 'Đi bộ (trắng)', categories: ['whitePants'] },
      { id: 'sitWhite', label: 'Ngồi (trắng)', categories: ['whitePants'] },
      { id: 'strutBlack', label: 'Bước sải (đen)', categories: ['blackPants'] },
      { id: 'standBlack', label: 'Đứng thẳng (đen)', categories: ['blackPants'] },
      { id: 'walkBlack', label: 'Đi bộ (đen)', categories: ['blackPants'] },
      { id: 'runPants', label: 'Chạy (quần dài)', categories: ['whitePants', 'blackPants'] },
      { id: 'runShorts', label: 'Chạy (quần ngắn)', categories: ['blackPants'] },
      { id: 'sitBlack', label: 'Ngồi (đen)', categories: ['blackPants'] },
      { id: 'skirtWhite', label: 'Váy trắng', categories: ['skirt'] },
      { id: 'skirtBlack', label: 'Váy đen', categories: ['skirt'] },
      { id: 'dressLegs', label: 'Chân đầm liền', categories: ['skirt'] },
      { id: 'trixcyWide', label: 'Quần ống rộng Trixcy', categories: ['whitePants'], keywords: ['trixcy', 'sneaker', 'wide'] },
    ],
  },
  {
    id: 'wrinkles',
    label: 'Nếp nhăn',
    filters: [
      { id: 'all', label: 'Tất cả' },
      { id: 'light', label: 'Nhẹ' },
      { id: 'aged', label: 'Lớn tuổi' },
    ],
    items: [
      { id: 'forehead', label: 'Nhăn trán', categories: ['light', 'aged'] },
      { id: 'smile', label: 'Rãnh cười', categories: ['light'] },
      { id: 'underEye', label: 'Bọng mắt', categories: ['light', 'aged'] },
      { id: 'cheek', label: 'Đuôi mắt', categories: ['light'] },
      { id: 'aged', label: 'Trung niên / Già', categories: ['aged'] },
    ],
  },
  {
    id: 'facialHair',
    label: 'Râu / Ria',
    filters: [
      { id: 'all', label: 'Tất cả' },
      { id: 'mustache', label: 'Ria mép' },
      { id: 'beard', label: 'Râu quai nón' },
    ],
    items: [
      { id: 'stubble', label: 'Râu lún phún', categories: ['beard'] },
      { id: 'mustache', label: 'Ria mép cổ điển', categories: ['mustache'] },
      { id: 'handlebar', label: 'Ria vểnh', categories: ['mustache'] },
      { id: 'goatee', label: 'Râu dê', categories: ['beard'] },
      { id: 'beardFull', label: 'Râu rậm', categories: ['beard'] },
      { id: 'chinstrap', label: 'Râu quai nón mảnh', categories: ['beard'] },
    ],
  },
  {
    id: 'glasses',
    label: 'Kính mắt',
    filters: [
      { id: 'all', label: 'Tất cả' },
      { id: 'optical', label: 'Kính cận' },
      { id: 'sunglasses', label: 'Kính râm' },
    ],
    items: [
      { id: 'classicRect', label: 'Chữ nhật mảnh', categories: ['optical'] },
      { id: 'thickFrame', label: 'Gọng dày đậm', categories: ['optical'] },
      { id: 'roundWire', label: 'Gọng tròn mảnh', categories: ['optical'] },
      { id: 'catEye', label: 'Kính mắt mèo', categories: ['optical'] },
      { id: 'sunglassesDark', label: 'Kính râm đen', categories: ['sunglasses'] },
      { id: 'aviator', label: 'Kính phi công', categories: ['sunglasses'] },
    ],
  },
];

export const DEFAULT_PARTS_BY_CHARACTER: Record<CharacterId, CharacterParts> = {
  trixcy: {
    hair: 'trixcyHair',
    face: 'trixcyCheer',
    top: 'trixcyJacket',
    arms: 'peace',
    legs: 'trixcyWide',
    wrinkles: 'none',
    facialHair: 'none',
    glasses: 'catEye',
    hairTone: 'dark',
  },
  jim: {
    hair: 'swept',
    face: 'smirk',
    top: 'suitBlack',
    arms: 'strut',
    legs: 'strutWhite',
    wrinkles: 'none',
    facialHair: 'none',
    glasses: 'none',
    hairTone: 'dark',
  },
  niko: {
    hair: 'curly',
    face: 'laugh',
    top: 'tshirtWhite',
    arms: 'run',
    legs: 'runShorts',
    wrinkles: 'none',
    facialHair: 'none',
    glasses: 'none',
    isKid: true,
    hairTone: 'dark',
  },
  luna: {
    hair: 'wavyLong',
    face: 'happy',
    top: 'dressBlack',
    arms: 'hip',
    legs: 'dressLegs',
    wrinkles: 'none',
    facialHair: 'none',
    glasses: 'none',
    hairTone: 'dark',
  },
  alex: {
    hair: 'undercut',
    face: 'webtoonSmile',
    top: 'vestBlack',
    arms: 'phone',
    legs: 'standWhite',
    wrinkles: 'none',
    facialHair: 'none',
    glasses: 'classicRect',
    hairTone: 'dark',
  },
  maya: {
    hair: 'ponytail',
    face: 'talk',
    top: 'blouseWhite',
    arms: 'wave',
    legs: 'skirtBlack',
    wrinkles: 'none',
    facialHair: 'none',
    glasses: 'none',
    hairTone: 'dark',
  },
  mina: {
    hair: 'bob',
    face: 'think',
    top: 'sweaterBlack',
    arms: 'think',
    legs: 'walkWhite',
    wrinkles: 'none',
    facialHair: 'none',
    glasses: 'roundWire',
    hairTone: 'dark',
  },
};

export function resolveCharacterParts(
  characterId: CharacterId,
  pose?: CharacterPose,
  expression?: CharacterExpression,
  overrideParts?: CharacterParts
): CharacterParts {
  const base = DEFAULT_PARTS_BY_CHARACTER[characterId] || DEFAULT_PARTS_BY_CHARACTER.jim;
  if (overrideParts) {
    return { ...base, ...overrideParts };
  }

  let arms: ArmStyleId = base.arms;
  let legs: LegStyleId = base.legs;

  if (pose === 'stand') {
    arms = 'relaxed';
    legs = base.legs === 'dressLegs' ? 'dressLegs' : base.top === 'blouseWhite' ? 'skirtBlack' : 'standWhite';
  } else if (pose === 'walk') {
    arms = 'strut';
    legs = base.legs === 'dressLegs' ? 'dressLegs' : 'walkWhite';
  } else if (pose === 'run') {
    arms = 'run';
    legs = base.isKid ? 'runShorts' : 'runPants';
  } else if (pose === 'wave') {
    arms = 'wave';
    legs = base.legs === 'dressLegs' ? 'dressLegs' : 'standWhite';
  } else if (pose === 'phone') {
    arms = 'phone';
  } else if (pose === 'laptop') {
    arms = 'explain';
    legs = base.legs.toLowerCase().includes('black') ? 'sitBlack' : 'sitWhite';
  } else if (pose === 'sit') {
    arms = 'relaxed';
    legs = base.legs.toLowerCase().includes('black') ? 'sitBlack' : 'sitWhite';
  } else if (pose === 'point') {
    arms = 'point';
  } else if (pose === 'think') {
    arms = 'think';
  }

  let face: FaceStyleId = base.face;
  if (expression) {
    const faceMap: Record<CharacterExpression, FaceStyleId> = {
      neutral: 'calm',
      happy: 'happy',
      laugh: 'laugh',
      surprised: 'surprised',
      think: 'think',
      wink: 'wink',
      sad: 'sad',
      angry: 'angry',
    };
    face = faceMap[expression] || base.face;
  }

  return { ...base, arms, legs, face };
}

export function poseToParts(pose: CharacterPose, current: CharacterParts): Partial<CharacterParts> {
  const isDarkLeg =
    current.legs === 'standBlack' ||
    current.legs === 'strutBlack' ||
    current.legs === 'walkBlack' ||
    current.legs === 'sitBlack' ||
    current.legs === 'skirtBlack';
  const isSkirt = current.legs === 'skirtBlack' || current.legs === 'skirtWhite';
  const isDress = current.top === 'dressBlack' || current.top === 'dressWhite';

  switch (pose) {
    case 'walk':
      return { arms: 'strut', legs: isDress ? 'dressLegs' : isDarkLeg ? 'walkBlack' : 'walkWhite' };
    case 'run':
      return { arms: 'run', legs: current.isKid ? 'runShorts' : 'runPants' };
    case 'wave':
      return { arms: 'wave', legs: isDress ? 'dressLegs' : isSkirt ? current.legs : isDarkLeg ? 'standBlack' : 'standWhite' };
    case 'phone':
      return { arms: 'phone' };
    case 'laptop':
      return { arms: 'explain', legs: isDarkLeg ? 'sitBlack' : 'sitWhite' };
    case 'sit':
      return { arms: 'relaxed', legs: isDarkLeg ? 'sitBlack' : 'sitWhite' };
    case 'point':
      return { arms: 'point' };
    case 'think':
      return { arms: 'think' };
    case 'stand':
    default:
      return { arms: 'relaxed', legs: isDress ? 'dressLegs' : isSkirt ? current.legs : isDarkLeg ? 'standBlack' : 'standWhite' };
  }
}

export function expressionToFace(expression: CharacterExpression): FaceStyleId {
  const map: Record<CharacterExpression, FaceStyleId> = {
    neutral: 'calm',
    happy: 'happy',
    laugh: 'laugh',
    surprised: 'surprised',
    think: 'think',
    wink: 'wink',
    sad: 'sad',
    angry: 'angry',
  };
  return map[expression];
}

export function isTopDark(top: TopStyleId): boolean {
  return (
    top === 'suitBlack' ||
    top === 'vestBlack' ||
    top === 'tshirtBlack' ||
    top === 'sweaterBlack' ||
    top === 'hoodieBlack' ||
    top === 'trixcyJacket' ||
    top === 'dressBlack'
  );
}

export function partDefaults() {
  return {
    hair: 'swept' as HairStyleId,
    face: 'calm' as FaceStyleId,
    top: 'suitBlack' as TopStyleId,
    arms: 'strut' as ArmStyleId,
    legs: 'strutWhite' as LegStyleId,
    wrinkles: 'none' as WrinkleStyleId,
    facialHair: 'none' as FacialHairId,
    glasses: 'none' as GlassesId,
  };
}
