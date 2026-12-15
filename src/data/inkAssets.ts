import { CharacterId } from '../types/storyboard';
import charJimInk from '../assets/images/char_jim_ink_1797257432872.png';
import charNikoInk from '../assets/images/char_niko_ink_1797257433278.png';
import charLunaInk from '../assets/images/char_luna_ink_1797257432569.png';
import charAlexInk from '../assets/images/char_alex_ink_1797257434572.png';
import tplCafeInk from '../assets/images/tpl_cafe_ink_1797257434868.jpg';
import tplOfficeInk from '../assets/images/tpl_office_ink_1797257435426.jpg';

export interface InkCharacterAsset {
  id: string;
  rigId: CharacterId;
  name: string;
  role: string;
  src: string;
  aspect: number; // tight trimmed PNG width / height
  heightRatio: number;
}

export interface InkTemplateAsset {
  id: string;
  name: string;
  src: string;
}

export const INK_CHARACTER_CATALOG: InkCharacterAsset[] = [
  {
    id: 'ink-jim',
    rigId: 'jim',
    name: 'Jim',
    role: 'Văn phòng · Kính cận',
    src: charJimInk,
    aspect: 350 / 1190,
    heightRatio: 1,
  },
  {
    id: 'ink-niko',
    rigId: 'niko',
    name: 'Niko',
    role: 'Cậu bé · Đang chạy',
    src: charNikoInk,
    aspect: 684 / 1053,
    heightRatio: 0.78,
  },
  {
    id: 'ink-luna',
    rigId: 'luna',
    name: 'Luna',
    role: 'Cô gái · Váy đen',
    src: charLunaInk,
    aspect: 386 / 1170,
    heightRatio: 0.96,
  },
  {
    id: 'ink-alex',
    rigId: 'alex',
    name: 'Alex',
    role: 'Người sáng tạo · Cầm điện thoại',
    src: charAlexInk,
    aspect: 369 / 1168,
    heightRatio: 0.98,
  },
];

export const INK_TEMPLATE_CATALOG: InkTemplateAsset[] = [
  {
    id: 'ink-tpl-cafe',
    name: 'Quán cà phê góc phố',
    src: tplCafeInk,
  },
  {
    id: 'ink-tpl-office',
    name: 'Phòng làm việc hiện đại',
    src: tplOfficeInk,
  },
];
