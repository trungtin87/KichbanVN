import {
  CharacterEyewearId,
  CharacterHandPropId,
  CharacterHeadwearId,
  CharacterParts,
} from '../types/storyboard';

export type AccessoryGender = 'male' | 'female' | 'unisex';
export type AccessoryGenderFilter = 'all' | 'male' | 'female';

export interface EyewearMeta {
  id: CharacterEyewearId;
  label: string;
  gender: AccessoryGender;
}

export interface HeadwearMeta {
  id: CharacterHeadwearId;
  label: string;
  gender: AccessoryGender;
}

export type HandPropCategory = 'all' | 'daily' | 'action' | 'sport';

export interface HandPropMeta {
  id: CharacterHandPropId;
  label: string;
  category: Exclude<HandPropCategory, 'all'>;
}

export const ACCESSORY_GENDER_FILTERS: { id: AccessoryGenderFilter; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'male', label: 'Nam' },
  { id: 'female', label: 'Nữ' },
];

export const EYEWEAR_CATALOG: EyewearMeta[] = [
  { id: 'none', label: 'Không kính', gender: 'unisex' },
  // Kính Nam
  { id: 'glasses-rect', label: 'Kính vuông nam', gender: 'male' },
  { id: 'browline', label: 'Gọng nửa viền', gender: 'male' },
  { id: 'aviator', label: 'Phi công', gender: 'male' },
  { id: 'sunglasses', label: 'Kính râm nam', gender: 'male' },
  { id: 'visor', label: 'Kính bảo hộ', gender: 'male' },
  // Kính Nữ
  { id: 'cat-eye', label: 'Mắt mèo nữ', gender: 'female' },
  { id: 'oval-chic', label: 'Kính oval nữ', gender: 'female' },
  { id: 'oversized-shades', label: 'Kính râm nữ', gender: 'female' },
  { id: 'heart-glasses', label: 'Kính tim nữ', gender: 'female' },
  { id: 'glasses-round', label: 'Kính tròn mảnh', gender: 'unisex' },
];

export const HEADWEAR_CATALOG: HeadwearMeta[] = [
  { id: 'none', label: 'Không mũ', gender: 'unisex' },
  // Nón Nam
  { id: 'cap', label: 'Lưỡi trai nam', gender: 'male' },
  { id: 'fedora', label: 'Mũ phớt nam', gender: 'male' },
  { id: 'cowboy', label: 'Mũ cao bồi', gender: 'male' },
  { id: 'newsboy', label: 'Mũ bê-rê nam', gender: 'male' },
  { id: 'beanie', label: 'Mũ len', gender: 'male' },
  { id: 'helmet', label: 'Bảo hiểm', gender: 'male' },
  // Nón Nữ
  { id: 'sunhat', label: 'Mũ rộng vành', gender: 'female' },
  { id: 'beret', label: 'Mũ nồi nữ', gender: 'female' },
  { id: 'cloche', label: 'Mũ tiểu thư', gender: 'female' },
  { id: 'nonla', label: 'Nón lá', gender: 'female' },
  { id: 'crown', label: 'Vương miện', gender: 'female' },
  { id: 'chef', label: 'Mũ đầu bếp', gender: 'unisex' },
];

export const HAND_PROP_CATEGORIES: { id: HandPropCategory; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'daily', label: 'Đời sống' },
  { id: 'action', label: 'Hành động' },
  { id: 'sport', label: 'Tập luyện' },
];

export const HAND_PROP_CATALOG: HandPropMeta[] = [
  { id: 'none', label: 'Tay không', category: 'daily' },
  { id: 'phone', label: 'Điện thoại', category: 'daily' },
  { id: 'umbrella', label: 'Ô / Dù', category: 'daily' },
  { id: 'cane', label: 'Gậy chống', category: 'daily' },
  { id: 'briefcase', label: 'Cặp xách', category: 'daily' },
  { id: 'bag', label: 'Túi xách', category: 'daily' },
  { id: 'cup', label: 'Cốc / Ly', category: 'daily' },
  { id: 'book', label: 'Sách / Sổ', category: 'daily' },
  { id: 'camera', label: 'Máy ảnh', category: 'daily' },
  { id: 'mic', label: 'Micro', category: 'daily' },
  { id: 'flashlight', label: 'Đèn pin', category: 'action' },
  { id: 'baton', label: 'Gậy / Dùi cui', category: 'action' },
  { id: 'sword', label: 'Kiếm', category: 'action' },
  { id: 'gun', label: 'Súng ngắn', category: 'action' },
  { id: 'rifle', label: 'Súng trường', category: 'action' },
  { id: 'shield', label: 'Khiên', category: 'action' },
  { id: 'dumbbell', label: 'Tạ đơn', category: 'sport' },
  { id: 'barbell', label: 'Tạ đòn 2 tay', category: 'sport' },
];

export const ACCESSORY_COLORS = [
  { label: 'Mực đen', value: '#14171A' },
  { label: 'Trắng', value: '#FFFFFF' },
  { label: 'Xám thép', value: '#475569' },
  { label: 'Đỏ đô', value: '#B91C1C' },
  { label: 'Xanh biển', value: '#1D4ED8' },
  { label: 'Vàng đồng', value: '#D97706' },
];

export function countEquippedAccessories(parts?: CharacterParts): number {
  if (!parts) return 0;
  let count = 0;
  if (parts.eyewear && parts.eyewear !== 'none') count++;
  if (parts.headwear && parts.headwear !== 'none') count++;
  if (parts.rightHandProp && parts.rightHandProp !== 'none') count++;
  if (parts.leftHandProp && parts.leftHandProp !== 'none') count++;
  return count;
}
