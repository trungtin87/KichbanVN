import React from 'react';
import { AssetCategory, TemplateId } from '../../types/storyboard';

export interface PropAssetItem {
  id: string;
  name: string;
  category: AssetCategory;
  keywords: string[];
  aspect: number; // width / height
}

export interface TemplateAssetItem {
  id: TemplateId;
  name: string;
  category: AssetCategory;
  keywords: string[];
}

export const CATEGORY_META: { id: AssetCategory; label: string; description: string }[] = [
  { id: 'office', label: 'Văn phòng', description: 'Bàn làm việc, máy tính, bảng trắng' },
  { id: 'devices', label: 'Thiết bị số', description: 'Máy tính xách tay, điện thoại, máy bay quay phim, micro' },
  { id: 'cafe', label: 'Cà phê & Nhà hàng', description: 'Quầy cà phê, tách, bàn tròn quán cà phê' },
  { id: 'school', label: 'Trường học', description: 'Trường, vở, bút chì, balo' },
  { id: 'food', label: 'Đồ ăn', description: 'Bánh pizza, bánh mì, bánh vòng, bánh kẹp' },
  { id: 'emoticon', label: 'Hiệu ứng truyện', description: 'Kinh ngạc, bóng đèn ý tưởng, mồ hôi, buồn ngủ' },
  { id: 'emoji', label: 'Biểu cảm', description: 'Cười, khóc, ngạc nhiên, giận' },
  { id: 'outdoors', label: 'Ngoài trời', description: 'Cây xanh, ô tô, mây, đèn đường' },
];

export const TEMPLATE_CATALOG: TemplateAssetItem[] = [
  { id: 'office-desk', name: 'Bàn làm việc hiện đại', category: 'office', keywords: ['desk', 'office', 'van phong', 'ban', 'phong lam viec'] },
  { id: 'studio-desk', name: 'Phòng thu sáng tạo', category: 'devices', keywords: ['studio', 'desk', 'sang tao', 'guitar', 'loa'] },
  { id: 'open-office', name: 'Văn phòng mở', category: 'office', keywords: ['open office', 'meeting', 'van phong mo', 'bang trang'] },
  { id: 'cafe-interior', name: 'Bên trong quán cà phê', category: 'cafe', keywords: ['cafe', 'coffee', 'ca phe', 'quan', 'barista'] },
  { id: 'city-street', name: 'Phố đi bộ thành phố', category: 'outdoors', keywords: ['street', 'city', 'duong pho', 'thanh pho', 'ngoai troi'] },
  { id: 'classroom', name: 'Lớp học', category: 'school', keywords: ['class', 'school', 'lop hoc', 'truong', 'bang den'] },
  { id: 'living-room', name: 'Phòng khách ấm cúng', category: 'office', keywords: ['living room', 'home', 'sofa', 'phong khach', 'nha'] },
];

export const PROP_CATALOG: PropAssetItem[] = [
  // Office
  { id: 'office-monitor', name: 'Màn hình máy tính', category: 'office', keywords: ['monitor', 'screen', 'man hinh', 'pc'], aspect: 1.2 },
  { id: 'office-chair', name: 'Ghế xoay', category: 'office', keywords: ['chair', 'ghe', 'xoay', 'van phong'], aspect: 0.72 },
  { id: 'office-desk-simple', name: 'Bàn gỗ', category: 'office', keywords: ['desk', 'table', 'ban', 'go'], aspect: 1.65 },
  { id: 'office-whiteboard', name: 'Bảng trắng biểu đồ', category: 'office', keywords: ['whiteboard', 'chart', 'bang trang', 'bieu do'], aspect: 0.9 },
  { id: 'office-lamp', name: 'Đèn bàn', category: 'office', keywords: ['lamp', 'den ban', 'anh sang'], aspect: 0.78 },
  { id: 'office-books', name: 'Chồng sách', category: 'office', keywords: ['books', 'sach', 'tai lieu'], aspect: 1.1 },
  { id: 'office-contract', name: 'Hợp đồng', category: 'office', keywords: ['contract', 'doc', 'hop dong', 'giay'], aspect: 0.78 },

  // Digital Devices
  { id: 'dev-laptop', name: 'Máy tính xách tay đang mở', category: 'devices', keywords: ['laptop', 'macbook', 'may tinh'], aspect: 1.35 },
  { id: 'dev-phone', name: 'Điện thoại thông minh', category: 'devices', keywords: ['phone', 'smartphone', 'dien thoai'], aspect: 0.56 },
  { id: 'dev-drone', name: 'Máy bay quay phim từ trên cao', category: 'devices', keywords: ['drone', 'flycam', 'quay'], aspect: 1.45 },
  { id: 'dev-mic', name: 'Micro thu âm', category: 'devices', keywords: ['mic', 'microphone', 'thu am', 'podcast'], aspect: 0.52 },
  { id: 'dev-tablet', name: 'Máy tính bảng', category: 'devices', keywords: ['tablet', 'ipad', 'may tinh bang'], aspect: 1.25 },
  { id: 'dev-camera', name: 'Máy ảnh chuyên nghiệp', category: 'devices', keywords: ['camera', 'may anh', 'quay phim'], aspect: 1.3 },

  // Cafe & Restaurant
  { id: 'cafe-shop', name: 'Mặt tiền quán cà phê', category: 'cafe', keywords: ['cafe', 'shop', 'quan ca phe'], aspect: 1.3 },
  { id: 'cafe-cup', name: 'Ly cà phê nóng', category: 'cafe', keywords: ['coffee', 'cup', 'ly ca phe', 'espresso'], aspect: 1.05 },
  { id: 'cafe-table', name: 'Bàn tròn quán cà phê', category: 'cafe', keywords: ['table', 'bistro', 'ban tron'], aspect: 0.9 },
  { id: 'cafe-menu', name: 'Bảng thực đơn đứng', category: 'cafe', keywords: ['menu', 'board', 'thuc don'], aspect: 0.72 },
  { id: 'cafe-croissant', name: 'Bánh sừng bò', category: 'cafe', keywords: ['croissant', 'banh', 'cafe'], aspect: 1.5 },

  // School
  { id: 'sch-building', name: 'Tòa nhà trường học', category: 'school', keywords: ['school', 'truong hoc'], aspect: 1.45 },
  { id: 'sch-notebook', name: 'Sổ tay ghi chép', category: 'school', keywords: ['notebook', 'so tay', 'vo'], aspect: 0.8 },
  { id: 'sch-pencil', name: 'Bút chì', category: 'school', keywords: ['pencil', 'but chi'], aspect: 0.32 },
  { id: 'sch-backpack', name: 'Balo', category: 'school', keywords: ['backpack', 'balo', 'cap'], aspect: 0.82 },

  // Food
  { id: 'food-pizza', name: 'Miếng bánh pizza', category: 'food', keywords: ['pizza', 'do an'], aspect: 1.1 },
  { id: 'food-burger', name: 'Bánh mì kẹp thịt', category: 'food', keywords: ['burger', 'hamburger'], aspect: 1.15 },
  { id: 'food-donut', name: 'Bánh vòng ngọt', category: 'food', keywords: ['donut', 'banh'], aspect: 1.05 },
  { id: 'food-bowl', name: 'Tô mì nóng', category: 'food', keywords: ['noodle', 'bowl', 'pho', 'mi'], aspect: 1.25 },

  // Emoticon / Comic FX
  { id: 'fx-omg', name: 'Biểu cảm kinh ngạc!', category: 'emoticon', keywords: ['omg', 'boom', 'ngac nhien'], aspect: 1.15 },
  { id: 'fx-idea', name: 'Bóng đèn ý tưởng', category: 'emoticon', keywords: ['idea', 'bulb', 'y tuong', 'bong den'], aspect: 0.78 },
  { id: 'fx-exclaim', name: 'Dấu chấm than!', category: 'emoticon', keywords: ['exclamation', '!', 'bat ngo'], aspect: 0.55 },
  { id: 'fx-question', name: 'Dấu hỏi?', category: 'emoticon', keywords: ['question', '?', 'thac mac'], aspect: 0.72 },
  { id: 'fx-zzz', name: 'Biểu cảm ngủ gật', category: 'emoticon', keywords: ['zzz', 'sleep', 'ngu'], aspect: 1.1 },
  { id: 'fx-lightning', name: 'Tia sét', category: 'emoticon', keywords: ['lightning', 'zap', 'set'], aspect: 0.68 },
  { id: 'fx-heart', name: 'Trái tim', category: 'emoticon', keywords: ['heart', 'love', 'tim', 'yeu'], aspect: 1.1 },
  { id: 'fx-sweat', name: 'Giọt mồ hôi', category: 'emoticon', keywords: ['sweat', 'mo hoi', 'lo lang'], aspect: 0.9 },

  // Emoji
  { id: 'emo-happy', name: 'Mặt cười vui', category: 'emoji', keywords: ['happy', 'smile', 'vui', 'cuoi'], aspect: 1 },
  { id: 'emo-shock', name: 'Mặt sốc', category: 'emoji', keywords: ['shock', 'wow', 'ngac nhien'], aspect: 1 },
  { id: 'emo-angry', name: 'Mặt tức giận', category: 'emoji', keywords: ['angry', 'gian'], aspect: 1 },
  { id: 'emo-sad', name: 'Mặt buồn', category: 'emoji', keywords: ['sad', 'buon'], aspect: 1 },

  // Outdoors
  { id: 'out-tree', name: 'Cây xanh', category: 'outdoors', keywords: ['tree', 'cay', 'ngoai troi'], aspect: 0.78 },
  { id: 'out-car', name: 'Ô tô con', category: 'outdoors', keywords: ['car', 'xe', 'o to'], aspect: 1.75 },
  { id: 'out-cloud', name: 'Đám mây', category: 'outdoors', keywords: ['cloud', 'may', 'troi'], aspect: 1.6 },
  { id: 'out-lamp', name: 'Đèn đường', category: 'outdoors', keywords: ['lamp', 'street', 'den duong'], aspect: 0.45 },
];

export const VectorPropSvg: React.FC<{
  propId: string;
  strokeColor?: string;
  fillColor?: string;
  className?: string;
}> = ({ propId, strokeColor = '#14171A', fillColor = '#FFFFFF', className = '' }) => {
  const s = strokeColor;
  const f = fillColor;

  switch (propId) {
    case 'office-monitor':
      return (
        <svg viewBox="0 0 120 100" className={className} fill="none">
          <rect x="8" y="10" width="104" height="66" rx="5" fill={f} stroke={s} strokeWidth="2.8" />
          <rect x="14" y="16" width="92" height="52" rx="2" fill={f} stroke={s} strokeWidth="1.6" />
          <path d="M48 76 L44 90 L76 90 L72 76" fill={f} stroke={s} strokeWidth="2.6" strokeLinejoin="round" />
          <line x1="34" y1="90" x2="86" y2="90" stroke={s} strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'office-chair':
      return (
        <svg viewBox="0 0 80 110" className={className} fill="none">
          <rect x="18" y="8" width="44" height="44" rx="10" fill={f} stroke={s} strokeWidth="2.6" />
          <path d="M16 58 Q40 54 64 58 L66 68 Q40 72 14 68 Z" fill={f} stroke={s} strokeWidth="2.6" />
          <line x1="40" y1="68" x2="40" y2="94" stroke={s} strokeWidth="3" />
          <path d="M16 98 L40 90 L64 98" stroke={s} strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="16" cy="100" r="3.5" fill={s} />
          <circle cx="40" cy="96" r="3.5" fill={s} />
          <circle cx="64" cy="100" r="3.5" fill={s} />
        </svg>
      );
    case 'office-desk-simple':
      return (
        <svg viewBox="0 0 180 105" className={className} fill="none">
          <polygon points="10,22 170,22 160,34 20,34" fill={f} stroke={s} strokeWidth="2.6" strokeLinejoin="round" />
          <rect x="16" y="34" width="10" height="62" fill={f} stroke={s} strokeWidth="2.4" />
          <rect x="154" y="34" width="10" height="62" fill={f} stroke={s} strokeWidth="2.4" />
          <rect x="108" y="34" width="44" height="48" fill={f} stroke={s} strokeWidth="2.2" />
          <line x1="108" y1="50" x2="152" y2="50" stroke={s} strokeWidth="1.8" />
          <line x1="108" y1="66" x2="152" y2="66" stroke={s} strokeWidth="1.8" />
          <line x1="126" y1="42" x2="134" y2="42" stroke={s} strokeWidth="2" strokeLinecap="round" />
          <line x1="126" y1="58" x2="134" y2="58" stroke={s} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'office-whiteboard':
      return (
        <svg viewBox="0 0 100 112" className={className} fill="none">
          <rect x="10" y="10" width="80" height="60" rx="3" fill={f} stroke={s} strokeWidth="2.6" />
          <circle cx="36" cy="40" r="18" fill={f} stroke={s} strokeWidth="2" />
          <path d="M36 40 L36 22 A18 18 0 0 1 52 48 Z" fill={s} opacity="0.16" stroke={s} strokeWidth="1.6" />
          <line x1="62" y1="26" x2="80" y2="26" stroke={s} strokeWidth="2" strokeLinecap="round" />
          <line x1="62" y1="36" x2="76" y2="36" stroke={s} strokeWidth="2" strokeLinecap="round" />
          <line x1="62" y1="46" x2="80" y2="46" stroke={s} strokeWidth="2" strokeLinecap="round" />
          <line x1="22" y1="70" x2="14" y2="104" stroke={s} strokeWidth="2.6" strokeLinecap="round" />
          <line x1="78" y1="70" x2="86" y2="104" stroke={s} strokeWidth="2.6" strokeLinecap="round" />
          <line x1="18" y1="90" x2="82" y2="90" stroke={s} strokeWidth="2" />
        </svg>
      );
    case 'office-lamp':
      return (
        <svg viewBox="0 0 80 100" className={className} fill="none">
          <ellipse cx="40" cy="88" rx="22" ry="6" fill={f} stroke={s} strokeWidth="2.6" />
          <path d="M40 85 L22 50 L48 20" stroke={s} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M38 14 L64 24 L56 42 L34 30 Z" fill={f} stroke={s} strokeWidth="2.5" strokeLinejoin="round" />
          <line x1="50" y1="44" x2="54" y2="54" stroke={s} strokeWidth="1.5" strokeDasharray="2 3" />
          <line x1="40" y1="42" x2="36" y2="52" stroke={s} strokeWidth="1.5" strokeDasharray="2 3" />
        </svg>
      );
    case 'office-books':
      return (
        <svg viewBox="0 0 110 90" className={className} fill="none">
          <rect x="12" y="60" width="86" height="18" rx="2" fill={f} stroke={s} strokeWidth="2.4" />
          <rect x="18" y="42" width="76" height="18" rx="2" fill={f} stroke={s} strokeWidth="2.4" />
          <rect x="14" y="24" width="68" height="18" rx="2" fill={f} stroke={s} strokeWidth="2.4" />
          <line x1="22" y1="69" x2="88" y2="69" stroke={s} strokeWidth="1.6" />
          <line x1="26" y1="51" x2="82" y2="51" stroke={s} strokeWidth="1.6" />
        </svg>
      );
    case 'office-contract':
      return (
        <svg viewBox="0 0 80 102" className={className} fill="none">
          <path d="M12 10 L54 10 L68 24 L68 92 L12 92 Z" fill={f} stroke={s} strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M54 10 L54 24 L68 24" fill={f} stroke={s} strokeWidth="2" />
          <line x1="22" y1="36" x2="58" y2="36" stroke={s} strokeWidth="2" />
          <line x1="22" y1="48" x2="58" y2="48" stroke={s} strokeWidth="2" />
          <line x1="22" y1="60" x2="48" y2="60" stroke={s} strokeWidth="2" />
          <path d="M22 80 Q32 70 40 78 Q46 84 56 74" stroke={s} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'dev-laptop':
      return (
        <svg viewBox="0 0 140 100" className={className} fill="none">
          <path d="M22 16 L118 16 L124 72 L16 72 Z" fill={f} stroke={s} strokeWidth="2.6" strokeLinejoin="round" />
          <rect x="28" y="23" width="84" height="42" rx="2" fill={f} stroke={s} strokeWidth="1.6" />
          <path d="M6 72 L134 72 L126 86 L14 86 Z" fill={f} stroke={s} strokeWidth="2.6" strokeLinejoin="round" />
          <line x1="56" y1="79" x2="84" y2="79" stroke={s} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'dev-phone':
      return (
        <svg viewBox="0 0 60 108" className={className} fill="none">
          <rect x="6" y="6" width="48" height="96" rx="9" fill={f} stroke={s} strokeWidth="2.8" />
          <line x1="23" y1="14" x2="37" y2="14" stroke={s} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="30" cy="92" r="2.8" fill={s} />
        </svg>
      );
    case 'dev-drone':
      return (
        <svg viewBox="0 0 150 96" className={className} fill="none">
          <ellipse cx="26" cy="24" rx="22" ry="5" fill={f} stroke={s} strokeWidth="2.2" />
          <ellipse cx="124" cy="24" rx="22" ry="5" fill={f} stroke={s} strokeWidth="2.2" />
          <path d="M26 24 L52 46 L98 46 L124 24" stroke={s} strokeWidth="2.8" strokeLinejoin="round" />
          <ellipse cx="75" cy="48" rx="24" ry="12" fill={f} stroke={s} strokeWidth="2.6" />
          <circle cx="75" cy="64" r="9" fill={f} stroke={s} strokeWidth="2.4" />
          <circle cx="75" cy="64" r="3.5" fill={s} />
          <path d="M46 56 L36 82 M104 56 L114 82 M30 82 L56 82 M94 82 L120 82" stroke={s} strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    case 'dev-mic':
      return (
        <svg viewBox="0 0 56 108" className={className} fill="none">
          <circle cx="28" cy="26" r="18" fill={f} stroke={s} strokeWidth="2.6" />
          <line x1="12" y1="22" x2="44" y2="22" stroke={s} strokeWidth="1.6" />
          <line x1="11" y1="30" x2="45" y2="30" stroke={s} strokeWidth="1.6" />
          <line x1="28" y1="8" x2="28" y2="44" stroke={s} strokeWidth="1.6" />
          <path d="M18 42 L22 98 L34 98 L38 42" fill={f} stroke={s} strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="24" y="58" width="8" height="12" rx="2" fill={s} />
        </svg>
      );
    case 'dev-tablet':
      return (
        <svg viewBox="0 0 120 96" className={className} fill="none">
          <rect x="10" y="10" width="100" height="76" rx="8" fill={f} stroke={s} strokeWidth="2.6" />
          <rect x="18" y="18" width="80" height="60" rx="2" fill={f} stroke={s} strokeWidth="1.6" />
          <circle cx="104" cy="48" r="2.2" fill={s} />
        </svg>
      );
    case 'dev-camera':
      return (
        <svg viewBox="0 0 130 96" className={className} fill="none">
          <path d="M12 28 L38 28 L46 14 L84 14 L92 28 L118 28 L118 82 L12 82 Z" fill={f} stroke={s} strokeWidth="2.6" strokeLinejoin="round" />
          <circle cx="66" cy="54" r="20" fill={f} stroke={s} strokeWidth="2.6" />
          <circle cx="66" cy="54" r="10" fill={f} stroke={s} strokeWidth="2" />
          <circle cx="66" cy="54" r="4" fill={s} />
          <rect x="96" y="36" width="12" height="8" rx="2" fill={s} />
        </svg>
      );
    case 'cafe-shop':
      return (
        <svg viewBox="0 0 140 108" className={className} fill="none">
          <rect x="12" y="34" width="116" height="66" fill={f} stroke={s} strokeWidth="2.6" />
          <path d="M6 34 L16 14 L124 14 L134 34 Z" fill={f} stroke={s} strokeWidth="2.6" strokeLinejoin="round" />
          <line x1="34" y1="14" x2="28" y2="34" stroke={s} strokeWidth="2" />
          <line x1="58" y1="14" x2="56" y2="34" stroke={s} strokeWidth="2" />
          <line x1="82" y1="14" x2="84" y2="34" stroke={s} strokeWidth="2" />
          <line x1="106" y1="14" x2="112" y2="34" stroke={s} strokeWidth="2" />
          <rect x="26" y="52" width="44" height="32" fill={f} stroke={s} strokeWidth="2.2" />
          <rect x="86" y="52" width="28" height="48" fill={f} stroke={s} strokeWidth="2.2" />
          <circle cx="106" cy="76" r="2.2" fill={s} />
          <text x="48" y="47" fontSize="9" fontWeight="700" textAnchor="middle" fill={s} fontFamily="sans-serif">COFFEE</text>
        </svg>
      );
    case 'cafe-cup':
      return (
        <svg viewBox="0 0 100 92" className={className} fill="none">
          <ellipse cx="46" cy="78" rx="34" ry="8" fill={f} stroke={s} strokeWidth="2.4" />
          <path d="M22 36 L70 36 L64 74 Q46 80 28 74 Z" fill={f} stroke={s} strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M68 42 C84 40 84 62 66 62" stroke={s} strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <path d="M36 26 Q32 16 38 10 M48 26 Q44 16 50 10 M60 26 Q56 16 62 10" stroke={s} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'cafe-table':
      return (
        <svg viewBox="0 0 100 108" className={className} fill="none">
          <ellipse cx="50" cy="24" rx="40" ry="11" fill={f} stroke={s} strokeWidth="2.6" />
          <line x1="50" y1="35" x2="50" y2="92" stroke={s} strokeWidth="3.2" />
          <path d="M24 100 Q50 86 76 100" stroke={s} strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'cafe-menu':
      return (
        <svg viewBox="0 0 76 104" className={className} fill="none">
          <path d="M18 14 L58 14 L64 94 L12 94 Z" fill={f} stroke={s} strokeWidth="2.6" strokeLinejoin="round" />
          <rect x="22" y="24" width="32" height="52" fill={f} stroke={s} strokeWidth="1.8" />
          <line x1="28" y1="36" x2="48" y2="36" stroke={s} strokeWidth="2" />
          <line x1="28" y1="48" x2="48" y2="48" stroke={s} strokeWidth="1.8" />
          <line x1="28" y1="58" x2="44" y2="58" stroke={s} strokeWidth="1.8" />
          <line x1="28" y1="68" x2="46" y2="68" stroke={s} strokeWidth="1.8" />
        </svg>
      );
    case 'cafe-croissant':
      return (
        <svg viewBox="0 0 120 76" className={className} fill="none">
          <path d="M14 54 C14 26, 42 16, 60 16 C78 16, 106 26, 106 54 C94 60, 82 54, 78 46 C70 54, 50 54, 42 46 C38 54, 26 60, 14 54 Z" fill={f} stroke={s} strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M40 20 L42 46 M60 16 L60 50 M80 20 L78 46" stroke={s} strokeWidth="2" />
        </svg>
      );
    case 'sch-building':
      return (
        <svg viewBox="0 0 150 102" className={className} fill="none">
          <polygon points="75,8 142,40 8,40" fill={f} stroke={s} strokeWidth="2.6" strokeLinejoin="round" />
          <rect x="18" y="40" width="114" height="54" fill={f} stroke={s} strokeWidth="2.6" />
          <rect x="60" y="60" width="30" height="34" fill={f} stroke={s} strokeWidth="2.2" />
          <rect x="30" y="54" width="18" height="18" fill={f} stroke={s} strokeWidth="2" />
          <rect x="102" y="54" width="18" height="18" fill={f} stroke={s} strokeWidth="2" />
          <circle cx="75" cy="27" r="7" fill={f} stroke={s} strokeWidth="2" />
        </svg>
      );
    case 'sch-notebook':
      return (
        <svg viewBox="0 0 84 104" className={className} fill="none">
          <rect x="16" y="10" width="58" height="84" rx="4" fill={f} stroke={s} strokeWidth="2.6" />
          {[22, 34, 46, 58, 70, 82].map((y) => (
            <circle key={y} cx="16" cy={y} r="4.5" fill={f} stroke={s} strokeWidth="2" />
          ))}
          <line x1="28" y1="30" x2="62" y2="30" stroke={s} strokeWidth="1.8" />
          <line x1="28" y1="44" x2="62" y2="44" stroke={s} strokeWidth="1.8" />
          <line x1="28" y1="58" x2="54" y2="58" stroke={s} strokeWidth="1.8" />
        </svg>
      );
    case 'sch-pencil':
      return (
        <svg viewBox="0 0 36 112" className={className} fill="none">
          <rect x="10" y="12" width="16" height="74" fill={f} stroke={s} strokeWidth="2.4" />
          <line x1="10" y1="22" x2="26" y2="22" stroke={s} strokeWidth="2" />
          <polygon points="10,86 26,86 18,106" fill={f} stroke={s} strokeWidth="2.4" strokeLinejoin="round" />
          <polygon points="15,98 21,98 18,106" fill={s} />
        </svg>
      );
    case 'sch-backpack':
      return (
        <svg viewBox="0 0 88 106" className={className} fill="none">
          <path d="M32 22 C32 8 56 8 56 22" stroke={s} strokeWidth="2.6" fill="none" />
          <rect x="16" y="22" width="56" height="74" rx="18" fill={f} stroke={s} strokeWidth="2.6" />
          <rect x="26" y="56" width="36" height="28" rx="6" fill={f} stroke={s} strokeWidth="2.2" />
          <line x1="26" y1="66" x2="62" y2="66" stroke={s} strokeWidth="1.8" />
        </svg>
      );
    case 'food-pizza':
      return (
        <svg viewBox="0 0 110 100" className={className} fill="none">
          <path d="M16 26 Q55 6 94 26 L55 92 Z" fill={f} stroke={s} strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M22 36 Q55 18 88 36" stroke={s} strokeWidth="2.2" fill="none" />
          <circle cx="48" cy="48" r="6" fill={f} stroke={s} strokeWidth="2" />
          <circle cx="64" cy="44" r="5" fill={f} stroke={s} strokeWidth="2" />
          <circle cx="55" cy="68" r="5.5" fill={f} stroke={s} strokeWidth="2" />
        </svg>
      );
    case 'food-burger':
      return (
        <svg viewBox="0 0 116 96" className={className} fill="none">
          <path d="M16 44 C16 14 100 14 100 44 Z" fill={f} stroke={s} strokeWidth="2.6" />
          <path d="M14 54 Q26 48 38 54 Q50 60 62 54 Q74 48 86 54 Q96 60 104 54" stroke={s} strokeWidth="2.2" />
          <rect x="14" y="60" width="88" height="10" rx="5" fill={f} stroke={s} strokeWidth="2.4" />
          <path d="M18 72 L98 72 C98 84 18 84 18 72 Z" fill={f} stroke={s} strokeWidth="2.6" />
        </svg>
      );
    case 'food-donut':
      return (
        <svg viewBox="0 0 104 98" className={className} fill="none">
          <circle cx="52" cy="49" r="38" fill={f} stroke={s} strokeWidth="2.6" />
          <circle cx="52" cy="49" r="13" fill={f} stroke={s} strokeWidth="2.4" />
          <path d="M22 44 Q30 56 40 48 Q50 40 60 50 Q70 58 84 44" stroke={s} strokeWidth="2" fill="none" />
          <line x1="36" y1="26" x2="42" y2="30" stroke={s} strokeWidth="2.2" strokeLinecap="round" />
          <line x1="66" y1="28" x2="62" y2="34" stroke={s} strokeWidth="2.2" strokeLinecap="round" />
          <line x1="52" y1="74" x2="58" y2="72" stroke={s} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'food-bowl':
      return (
        <svg viewBox="0 0 120 96" className={className} fill="none">
          <path d="M14 48 L106 48 C102 82 18 82 14 48 Z" fill={f} stroke={s} strokeWidth="2.6" />
          <path d="M22 46 Q40 28 60 44 Q80 28 98 46" stroke={s} strokeWidth="2.2" fill="none" />
          <line x1="76" y1="42" x2="108" y2="14" stroke={s} strokeWidth="2.4" strokeLinecap="round" />
          <line x1="82" y1="45" x2="112" y2="20" stroke={s} strokeWidth="2.4" strokeLinecap="round" />
          <rect x="42" y="76" width="36" height="8" rx="2" fill={f} stroke={s} strokeWidth="2.2" />
        </svg>
      );
    case 'fx-omg':
      return (
        <svg viewBox="0 0 120 104" className={className} fill="none">
          <path d="M22 30 C12 24 22 10 38 16 C44 4 68 4 74 16 C92 8 106 24 96 36 C112 44 106 68 90 68 C88 86 64 88 58 76 C44 88 22 80 24 64 C8 58 8 38 22 30 Z" fill={f} stroke={s} strokeWidth="2.6" strokeLinejoin="round" />
          <text x="58" y="55" fontSize="26" fontWeight="800" textAnchor="middle" fill={s} fontFamily="sans-serif">ÔI!</text>
        </svg>
      );
    case 'fx-idea':
      return (
        <svg viewBox="0 0 84 104" className={className} fill="none">
          <path d="M42 22 C24 22 18 38 26 52 C30 58 32 62 32 68 L52 68 C52 62 54 58 58 52 C66 38 60 22 42 22 Z" fill={f} stroke={s} strokeWidth="2.6" />
          <line x1="32" y1="76" x2="52" y2="76" stroke={s} strokeWidth="2.6" strokeLinecap="round" />
          <line x1="35" y1="84" x2="49" y2="84" stroke={s} strokeWidth="2.6" strokeLinecap="round" />
          <line x1="42" y1="6" x2="42" y2="14" stroke={s} strokeWidth="2.6" strokeLinecap="round" />
          <line x1="12" y1="20" x2="18" y2="26" stroke={s} strokeWidth="2.6" strokeLinecap="round" />
          <line x1="72" y1="20" x2="66" y2="26" stroke={s} strokeWidth="2.6" strokeLinecap="round" />
          <line x1="6" y1="46" x2="14" y2="46" stroke={s} strokeWidth="2.6" strokeLinecap="round" />
          <line x1="70" y1="46" x2="78" y2="46" stroke={s} strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    case 'fx-exclaim':
      return (
        <svg viewBox="0 0 60 108" className={className} fill="none">
          <path d="M18 14 L42 14 L34 68 L26 68 Z" fill={f} stroke={s} strokeWidth="2.8" strokeLinejoin="round" />
          <circle cx="30" cy="88" r="9" fill={f} stroke={s} strokeWidth="2.8" />
        </svg>
      );
    case 'fx-question':
      return (
        <svg viewBox="0 0 78 108" className={className} fill="none">
          <path d="M22 32 C22 14 58 14 58 34 C58 50 40 50 40 66" stroke={s} strokeWidth="10" strokeLinecap="round" fill="none" />
          <path d="M22 32 C22 14 58 14 58 34 C58 50 40 50 40 66" stroke={f} strokeWidth="4.5" strokeLinecap="round" fill="none" />
          <circle cx="40" cy="88" r="8" fill={f} stroke={s} strokeWidth="2.8" />
        </svg>
      );
    case 'fx-zzz':
      return (
        <svg viewBox="0 0 112 96" className={className} fill="none">
          <text x="20" y="72" fontSize="34" fontWeight="800" fill={f} stroke={s} strokeWidth="2.2" fontFamily="sans-serif">Z</text>
          <text x="50" y="52" fontSize="28" fontWeight="800" fill={f} stroke={s} strokeWidth="2.2" fontFamily="sans-serif">Z</text>
          <text x="76" y="34" fontSize="22" fontWeight="800" fill={f} stroke={s} strokeWidth="2" fontFamily="sans-serif">Z</text>
        </svg>
      );
    case 'fx-lightning':
      return (
        <svg viewBox="0 0 72 106" className={className} fill="none">
          <polygon points="44,8 12,56 34,56 26,98 62,46 38,46" fill={f} stroke={s} strokeWidth="2.8" strokeLinejoin="round" />
        </svg>
      );
    case 'fx-heart':
      return (
        <svg viewBox="0 0 104 94" className={className} fill="none">
          <path d="M52 84 C20 62 10 42 14 26 C18 12 38 8 52 24 C66 8 86 12 90 26 C94 42 84 62 52 84 Z" fill={f} stroke={s} strokeWidth="2.8" strokeLinejoin="round" />
        </svg>
      );
    case 'fx-sweat':
      return (
        <svg viewBox="0 0 88 96" className={className} fill="none">
          <path d="M30 16 C30 16 12 46 12 60 C12 72 20 80 30 80 C40 80 48 72 48 60 C48 46 30 16 30 16 Z" fill={f} stroke={s} strokeWidth="2.6" />
          <path d="M64 28 C64 28 52 48 52 58 C52 66 57 72 64 72 C71 72 76 66 76 58 C76 48 64 28 64 28 Z" fill={f} stroke={s} strokeWidth="2.4" />
        </svg>
      );
    case 'emo-happy':
      return (
        <svg viewBox="0 0 100 100" className={className} fill="none">
          <circle cx="50" cy="50" r="42" fill={f} stroke={s} strokeWidth="2.8" />
          <circle cx="35" cy="40" r="4" fill={s} />
          <circle cx="65" cy="40" r="4" fill={s} />
          <path d="M30 58 Q50 78 70 58" stroke={s} strokeWidth="3" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'emo-shock':
      return (
        <svg viewBox="0 0 100 100" className={className} fill="none">
          <circle cx="50" cy="50" r="42" fill={f} stroke={s} strokeWidth="2.8" />
          <circle cx="35" cy="40" r="7" fill={f} stroke={s} strokeWidth="2.6" />
          <circle cx="65" cy="40" r="7" fill={f} stroke={s} strokeWidth="2.6" />
          <circle cx="35" cy="40" r="2.2" fill={s} />
          <circle cx="65" cy="40" r="2.2" fill={s} />
          <ellipse cx="50" cy="68" rx="9" ry="12" fill={f} stroke={s} strokeWidth="2.6" />
        </svg>
      );
    case 'emo-angry':
      return (
        <svg viewBox="0 0 100 100" className={className} fill="none">
          <circle cx="50" cy="50" r="42" fill={f} stroke={s} strokeWidth="2.8" />
          <line x1="26" y1="30" x2="42" y2="38" stroke={s} strokeWidth="3" strokeLinecap="round" />
          <line x1="74" y1="30" x2="58" y2="38" stroke={s} strokeWidth="3" strokeLinecap="round" />
          <circle cx="36" cy="45" r="3.8" fill={s} />
          <circle cx="64" cy="45" r="3.8" fill={s} />
          <path d="M32 70 Q50 56 68 70" stroke={s} strokeWidth="3" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'emo-sad':
      return (
        <svg viewBox="0 0 100 100" className={className} fill="none">
          <circle cx="50" cy="50" r="42" fill={f} stroke={s} strokeWidth="2.8" />
          <line x1="28" y1="34" x2="42" y2="28" stroke={s} strokeWidth="2.6" strokeLinecap="round" />
          <line x1="72" y1="34" x2="58" y2="28" stroke={s} strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="36" cy="44" r="3.8" fill={s} />
          <circle cx="64" cy="44" r="3.8" fill={s} />
          <path d="M32 70 Q50 56 68 70" stroke={s} strokeWidth="2.8" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'out-tree':
      return (
        <svg viewBox="0 0 88 112" className={className} fill="none">
          <path d="M38 66 L34 106 L54 106 L50 66" fill={f} stroke={s} strokeWidth="2.6" />
          <path d="M24 68 C6 68 6 42 22 38 C16 14 48 6 58 24 C78 18 86 44 72 56 C78 72 56 76 44 70 Z" fill={f} stroke={s} strokeWidth="2.6" strokeLinejoin="round" />
        </svg>
      );
    case 'out-car':
      return (
        <svg viewBox="0 0 170 96" className={className} fill="none">
          <path d="M16 56 L36 32 Q50 22 72 22 L114 22 Q130 22 138 38 L158 50 L158 72 L12 72 Z" fill={f} stroke={s} strokeWidth="2.8" strokeLinejoin="round" />
          <polygon points="44,48 56,30 88,30 88,48" fill={f} stroke={s} strokeWidth="2" />
          <polygon points="94,48 94,30 124,30 132,48" fill={f} stroke={s} strokeWidth="2" />
          <circle cx="46" cy="72" r="14" fill={f} stroke={s} strokeWidth="2.8" />
          <circle cx="46" cy="72" r="5" fill={s} />
          <circle cx="128" cy="72" r="14" fill={f} stroke={s} strokeWidth="2.8" />
          <circle cx="128" cy="72" r="5" fill={s} />
        </svg>
      );
    case 'out-cloud':
      return (
        <svg viewBox="0 0 140 84" className={className} fill="none">
          <path d="M28 66 C10 66 10 42 28 40 C30 18 64 14 74 30 C92 20 116 32 114 50 C130 52 128 66 112 66 Z" fill={f} stroke={s} strokeWidth="2.6" strokeLinejoin="round" />
        </svg>
      );
    case 'out-lamp':
      return (
        <svg viewBox="0 0 56 120" className={className} fill="none">
          <line x1="28" y1="24" x2="28" y2="112" stroke={s} strokeWidth="3.2" />
          <rect x="18" y="106" width="20" height="8" rx="2" fill={f} stroke={s} strokeWidth="2.4" />
          <path d="M16 14 L40 14 L34 28 L22 28 Z" fill={f} stroke={s} strokeWidth="2.4" strokeLinejoin="round" />
          <line x1="12" y1="14" x2="44" y2="14" stroke={s} strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 100 100" className={className} fill="none">
          <rect x="15" y="15" width="70" height="70" rx="8" fill={f} stroke={s} strokeWidth="2.6" />
        </svg>
      );
  }
};

/**
 * Full-bleed hand-drawn perspective room templates (matching StoryTribe's "Template" badge cards).
 */
export const VectorTemplateSvg: React.FC<{
  templateId: TemplateId;
  strokeColor?: string;
  className?: string;
}> = ({ templateId, strokeColor = '#2A2F36', className = '' }) => {
  const s = strokeColor;

  switch (templateId) {
    case 'office-desk':
      return (
        <svg viewBox="0 0 1280 720" className={className} fill="none" preserveAspectRatio="xMidYMid slice">
          <rect width="1280" height="720" fill="#FFFFFF" />
          {/* Floor perspective */}
          <line x1="0" y1="510" x2="1280" y2="510" stroke={s} strokeWidth="3" />
          {[-200, 0, 200, 400, 640, 880, 1080, 1280, 1480].map((x, i) => (
            <line key={i} x1={640 + (x - 640) * 0.4} y1="510" x2={x} y2="720" stroke={s} strokeWidth="1.4" opacity="0.35" />
          ))}
          {[555, 608, 668].map((y) => (
            <line key={y} x1="0" y1={y} x2="1280" y2={y} stroke={s} strokeWidth="1.2" opacity="0.25" />
          ))}
          {/* Wall window */}
          <rect x="78" y="64" width="380" height="310" fill="#F8F9FA" stroke={s} strokeWidth="3" />
          <line x1="268" y1="64" x2="268" y2="374" stroke={s} strokeWidth="2.4" />
          <line x1="78" y1="220" x2="458" y2="220" stroke={s} strokeWidth="2.4" />
          {/* Floating shelves */}
          <rect x="810" y="130" width="370" height="16" fill="#FFFFFF" stroke={s} strokeWidth="2.5" />
          <rect x="838" y="76" width="20" height="54" fill="#FFFFFF" stroke={s} strokeWidth="2" />
          <rect x="862" y="84" width="18" height="46" fill="#FFFFFF" stroke={s} strokeWidth="2" />
          <rect x="940" y="92" width="44" height="38" fill="#FFFFFF" stroke={s} strokeWidth="2" />
          <path d="M950 92 Q960 56 972 92" fill="#FFFFFF" stroke={s} strokeWidth="2" />
          <rect x="810" y="254" width="370" height="16" fill="#FFFFFF" stroke={s} strokeWidth="2.5" />
          <rect x="1030" y="206" width="110" height="48" fill="#FFFFFF" stroke={s} strokeWidth="2" />
          {/* Desk */}
          <polygon points="150,410 690,410 630,450 90,450" fill="#FFFFFF" stroke={s} strokeWidth="3" />
          <rect x="110" y="450" width="22" height="180" fill="#FFFFFF" stroke={s} strokeWidth="2.8" />
          <rect x="600" y="450" width="22" height="180" fill="#FFFFFF" stroke={s} strokeWidth="2.8" />
          <rect x="440" y="450" width="150" height="130" fill="#FFFFFF" stroke={s} strokeWidth="2.6" />
          <line x1="440" y1="494" x2="590" y2="494" stroke={s} strokeWidth="2" />
          <line x1="440" y1="538" x2="590" y2="538" stroke={s} strokeWidth="2" />
          {/* Monitor on desk */}
          <rect x="260" y="268" width="210" height="124" rx="8" fill="#FFFFFF" stroke={s} strokeWidth="3" />
          <rect x="276" y="282" width="178" height="96" fill="#F8F9FA" stroke={s} strokeWidth="1.8" />
          <path d="M350 392 L340 422 L390 422 L380 392" fill="#FFFFFF" stroke={s} strokeWidth="2.5" />
          {/* Desk lamp */}
          <path d="M168 424 L140 356 L194 316" stroke={s} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M180 302 L222 322 L206 346 L172 326 Z" fill="#FFFFFF" stroke={s} strokeWidth="2.6" />
          {/* Swivel chair */}
          <rect x="520" y="340" width="130" height="160" rx="22" fill="#FFFFFF" stroke={s} strokeWidth="3" />
          <path d="M460 510 L620 510 L632 536 L450 536 Z" fill="#FFFFFF" stroke={s} strokeWidth="3" />
          <line x1="542" y1="536" x2="542" y2="626" stroke={s} strokeWidth="4" />
          <path d="M480 638 L542 618 L606 638" stroke={s} strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );

    case 'studio-desk':
      return (
        <svg viewBox="0 0 1280 720" className={className} fill="none" preserveAspectRatio="xMidYMid slice">
          <rect width="1280" height="720" fill="#FFFFFF" />
          <line x1="0" y1="530" x2="1280" y2="530" stroke={s} strokeWidth="3" />
          {[-120, 120, 360, 600, 840, 1080, 1320].map((x, i) => (
            <line key={i} x1={640 + (x - 640) * 0.45} y1="530" x2={x} y2="720" stroke={s} strokeWidth="1.3" opacity="0.32" />
          ))}
          {/* Bookshelf left */}
          <rect x="64" y="130" width="190" height="400" fill="#FFFFFF" stroke={s} strokeWidth="3" />
          {[220, 310, 400].map((y) => (
            <line key={y} x1="64" y1={y} x2="254" y2={y} stroke={s} strokeWidth="2.4" />
          ))}
          {[82, 104, 124, 146, 174].map((x) => (
            <rect key={x} x={x} y="156" width="16" height="64" fill="#FFFFFF" stroke={s} strokeWidth="1.8" />
          ))}
          {/* Framed posters & acoustic panels */}
          <rect x="610" y="96" width="110" height="140" fill="#FFFFFF" stroke={s} strokeWidth="2.4" />
          <rect x="760" y="116" width="90" height="110" fill="#FFFFFF" stroke={s} strokeWidth="2.4" />
          {/* Tall cabinet right */}
          <rect x="970" y="140" width="210" height="390" fill="#FFFFFF" stroke={s} strokeWidth="3" />
          <line x1="1075" y1="140" x2="1075" y2="530" stroke={s} strokeWidth="2.2" />
          <circle cx="1055" cy="340" r="5" fill={s} />
          <circle cx="1095" cy="340" r="5" fill={s} />
          {/* Studio desk */}
          <rect x="360" y="420" width="490" height="24" fill="#FFFFFF" stroke={s} strokeWidth="3" />
          <rect x="380" y="444" width="24" height="170" fill="#FFFFFF" stroke={s} strokeWidth="2.6" />
          <rect x="700" y="444" width="130" height="150" fill="#FFFFFF" stroke={s} strokeWidth="2.6" />
          <line x1="700" y1="494" x2="830" y2="494" stroke={s} strokeWidth="2" />
          <line x1="700" y1="544" x2="830" y2="544" stroke={s} strokeWidth="2" />
          {/* Ultrawide Monitor + speakers */}
          <rect x="466" y="294" width="220" height="112" rx="6" fill="#FFFFFF" stroke={s} strokeWidth="3" />
          <rect x="404" y="326" width="46" height="84" rx="4" fill="#FFFFFF" stroke={s} strokeWidth="2.4" />
          <circle cx="427" cy="378" r="14" stroke={s} strokeWidth="2" />
          <circle cx="427" cy="346" r="8" stroke={s} strokeWidth="2" />
          <rect x="704" y="326" width="46" height="84" rx="4" fill="#FFFFFF" stroke={s} strokeWidth="2.4" />
          <circle cx="727" cy="378" r="14" stroke={s} strokeWidth="2" />
          <circle cx="727" cy="346" r="8" stroke={s} strokeWidth="2" />
        </svg>
      );

    case 'open-office':
      return (
        <svg viewBox="0 0 1280 720" className={className} fill="none" preserveAspectRatio="xMidYMid slice">
          <rect width="1280" height="720" fill="#FFFFFF" />
          {/* Floor grid */}
          <line x1="0" y1="460" x2="1280" y2="460" stroke={s} strokeWidth="3" />
          {[506, 560, 622, 690].map((y) => (
            <line key={y} x1="0" y1={y} x2="1280" y2={y} stroke={s} strokeWidth="1.2" opacity="0.24" />
          ))}
          {/* Wide windows back wall */}
          <rect x="60" y="60" width="340" height="230" fill="#F8F9FA" stroke={s} strokeWidth="2.8" />
          <rect x="470" y="60" width="340" height="230" fill="#F8F9FA" stroke={s} strokeWidth="2.8" />
          <rect x="880" y="60" width="340" height="230" fill="#F8F9FA" stroke={s} strokeWidth="2.8" />
          {/* Divider partition */}
          <rect x="420" y="290" width="760" height="170" fill="#FFFFFF" stroke={s} strokeWidth="2.8" />
          {/* Whiteboard stand left */}
          <rect x="86" y="246" width="290" height="230" rx="6" fill="#FFFFFF" stroke={s} strokeWidth="3" />
          <line x1="126" y1="476" x2="112" y2="612" stroke={s} strokeWidth="4" />
          <line x1="336" y1="476" x2="350" y2="612" stroke={s} strokeWidth="4" />
          <line x1="116" y1="576" x2="346" y2="576" stroke={s} strokeWidth="3" />
          {/* Long work tables right */}
          <rect x="490" y="420" width="660" height="22" fill="#FFFFFF" stroke={s} strokeWidth="3" />
          <rect x="520" y="442" width="16" height="160" fill="#FFFFFF" stroke={s} strokeWidth="2.5" />
          <rect x="1104" y="442" width="16" height="160" fill="#FFFFFF" stroke={s} strokeWidth="2.5" />
          <rect x="820" y="294" width="170" height="106" rx="4" fill="#FFFFFF" stroke={s} strokeWidth="2.6" />
          <rect x="1030" y="294" width="150" height="106" rx="4" fill="#FFFFFF" stroke={s} strokeWidth="2.6" />
        </svg>
      );

    case 'cafe-interior':
      return (
        <svg viewBox="0 0 1280 720" className={className} fill="none" preserveAspectRatio="xMidYMid slice">
          <rect width="1280" height="720" fill="#FFFFFF" />
          <line x1="0" y1="520" x2="1280" y2="520" stroke={s} strokeWidth="3" />
          {/* Pendant lights */}
          {[280, 560, 840].map((cx) => (
            <g key={cx}>
              <line x1={cx} y1="0" x2={cx} y2="120" stroke={s} strokeWidth="2.4" />
              <path d={`M ${cx - 46} 164 Q ${cx} 96 ${cx + 46} 164 Z`} fill="#FFFFFF" stroke={s} strokeWidth="2.6" />
            </g>
          ))}
          {/* Large window left */}
          <rect x="64" y="130" width="320" height="320" fill="#F8F9FA" stroke={s} strokeWidth="3" />
          <line x1="224" y1="130" x2="224" y2="450" stroke={s} strokeWidth="2.2" />
          {/* Menu chalkboard */}
          <rect x="520" y="180" width="360" height="150" rx="6" fill="#1E2228" opacity="0.06" stroke={s} strokeWidth="3" />
          <line x1="560" y1="220" x2="710" y2="220" stroke={s} strokeWidth="2.4" />
          <line x1="560" y1="252" x2="680" y2="252" stroke={s} strokeWidth="2" />
          <line x1="560" y1="284" x2="720" y2="284" stroke={s} strokeWidth="2" />
          <text x="770" y="248" fontSize="22" fontWeight="700" fill={s} opacity="0.7" fontFamily="sans-serif">COFFEE</text>
          {/* Service counter */}
          <rect x="460" y="420" width="760" height="160" fill="#FFFFFF" stroke={s} strokeWidth="3" />
          <rect x="444" y="400" width="792" height="24" fill="#FFFFFF" stroke={s} strokeWidth="3" />
          {[540, 620, 700, 780, 860, 940, 1020, 1100].map((x) => (
            <line key={x} x1={x} y1="424" x2={x} y2="580" stroke={s} strokeWidth="1.6" opacity="0.4" />
          ))}
          {/* Espresso machine */}
          <rect x="940" y="310" width="130" height="90" rx="6" fill="#FFFFFF" stroke={s} strokeWidth="2.8" />
          <rect x="960" y="330" width="90" height="26" fill="#FFFFFF" stroke={s} strokeWidth="2" />
          {/* Pastry dome */}
          <path d="M520 400 A 62 54 0 0 1 644 400 Z" fill="#F8F9FA" stroke={s} strokeWidth="2.4" />
          {/* Small round bistro table left */}
          <ellipse cx="220" cy="494" rx="108" ry="22" fill="#FFFFFF" stroke={s} strokeWidth="3" />
          <line x1="220" y1="516" x2="220" y2="660" stroke={s} strokeWidth="6" />
          <path d="M150 676 Q220 644 290 676" stroke={s} strokeWidth="4" strokeLinecap="round" />
        </svg>
      );

    case 'city-street':
      return (
        <svg viewBox="0 0 1280 720" className={className} fill="none" preserveAspectRatio="xMidYMid slice">
          <rect width="1280" height="720" fill="#FFFFFF" />
          {/* Clouds */}
          <path d="M120 120 C100 90 140 70 164 84 C180 56 236 60 244 90 C272 88 286 116 260 126 Z" fill="#FFFFFF" stroke={s} strokeWidth="2.2" />
          <path d="M900 104 C880 74 920 58 946 72 C964 48 1020 52 1028 80 C1058 78 1068 106 1044 114 Z" fill="#FFFFFF" stroke={s} strokeWidth="2.2" />
          {/* Background skyline */}
          <rect x="420" y="210" width="110" height="270" fill="#F8F9FA" stroke={s} strokeWidth="2.2" />
          <rect x="546" y="150" width="140" height="330" fill="#F8F9FA" stroke={s} strokeWidth="2.2" />
          <rect x="706" y="230" width="120" height="250" fill="#F8F9FA" stroke={s} strokeWidth="2.2" />
          {/* Left storefront */}
          <rect x="0" y="160" width="380" height="340" fill="#FFFFFF" stroke={s} strokeWidth="3" />
          <polygon points="0,330 390,330 410,368 0,368" fill="#FFFFFF" stroke={s} strokeWidth="2.8" />
          <rect x="42" y="380" width="160" height="120" fill="#F8F9FA" stroke={s} strokeWidth="2.4" />
          <rect x="240" y="380" width="90" height="120" fill="#FFFFFF" stroke={s} strokeWidth="2.4" />
          {/* Right building */}
          <rect x="880" y="180" width="400" height="320" fill="#FFFFFF" stroke={s} strokeWidth="3" />
          <rect x="940" y="240" width="90" height="90" fill="#F8F9FA" stroke={s} strokeWidth="2.2" />
          <rect x="1080" y="240" width="90" height="90" fill="#F8F9FA" stroke={s} strokeWidth="2.2" />
          <rect x="940" y="380" width="230" height="120" fill="#F8F9FA" stroke={s} strokeWidth="2.4" />
          {/* Sidewalk & road */}
          <line x1="0" y1="500" x2="1280" y2="500" stroke={s} strokeWidth="3" />
          <line x1="0" y1="560" x2="1280" y2="560" stroke={s} strokeWidth="3" />
          <line x1="0" y1="640" x2="1280" y2="640" stroke={s} strokeWidth="2.5" strokeDasharray="48 36" opacity="0.5" />
          {/* Street lamp */}
          <line x1="846" y1="220" x2="846" y2="540" stroke={s} strokeWidth="5" />
          <path d="M846 220 Q846 196 814 196" stroke={s} strokeWidth="4" fill="none" />
          <ellipse cx="808" cy="204" rx="14" ry="8" fill="#FFFFFF" stroke={s} strokeWidth="2.5" />
        </svg>
      );

    case 'classroom':
      return (
        <svg viewBox="0 0 1280 720" className={className} fill="none" preserveAspectRatio="xMidYMid slice">
          <rect width="1280" height="720" fill="#FFFFFF" />
          <line x1="0" y1="490" x2="1280" y2="490" stroke={s} strokeWidth="3" />
          {/* Blackboard */}
          <rect x="260" y="106" width="760" height="280" rx="8" fill="#1E2228" opacity="0.06" stroke={s} strokeWidth="4" />
          <rect x="280" y="126" width="720" height="240" stroke={s} strokeWidth="1.8" opacity="0.5" />
          <line x1="250" y1="386" x2="1030" y2="386" stroke={s} strokeWidth="6" strokeLinecap="round" />
          {/* Wall clock */}
          <circle cx="1140" cy="146" r="46" fill="#FFFFFF" stroke={s} strokeWidth="3" />
          <line x1="1140" y1="146" x2="1140" y2="116" stroke={s} strokeWidth="2.8" strokeLinecap="round" />
          <line x1="1140" y1="146" x2="1164" y2="146" stroke={s} strokeWidth="2.6" strokeLinecap="round" />
          {/* Teacher desk */}
          <rect x="440" y="454" width="400" height="120" fill="#FFFFFF" stroke={s} strokeWidth="3" />
          <rect x="424" y="438" width="432" height="18" fill="#FFFFFF" stroke={s} strokeWidth="3" />
          {/* Student desks foreground */}
          <rect x="70" y="560" width="240" height="16" fill="#FFFFFF" stroke={s} strokeWidth="3" />
          <line x1="90" y1="576" x2="90" y2="690" stroke={s} strokeWidth="4" />
          <line x1="290" y1="576" x2="290" y2="690" stroke={s} strokeWidth="4" />
          <rect x="970" y="560" width="240" height="16" fill="#FFFFFF" stroke={s} strokeWidth="3" />
          <line x1="990" y1="576" x2="990" y2="690" stroke={s} strokeWidth="4" />
          <line x1="1190" y1="576" x2="1190" y2="690" stroke={s} strokeWidth="4" />
        </svg>
      );

    case 'living-room':
    default:
      return (
        <svg viewBox="0 0 1280 720" className={className} fill="none" preserveAspectRatio="xMidYMid slice">
          <rect width="1280" height="720" fill="#FFFFFF" />
          <line x1="0" y1="520" x2="1280" y2="520" stroke={s} strokeWidth="3" />
          {/* Picture frames */}
          <rect x="380" y="106" width="180" height="200" fill="#FFFFFF" stroke={s} strokeWidth="2.8" />
          <circle cx="446" cy="186" r="24" stroke={s} strokeWidth="1.8" />
          <path d="M402 276 L470 208 L538 276" stroke={s} strokeWidth="1.8" />
          <rect x="610" y="126" width="150" height="160" fill="#FFFFFF" stroke={s} strokeWidth="2.8" />
          {/* Floor lamp left */}
          <line x1="160" y1="160" x2="160" y2="570" stroke={s} strokeWidth="4" />
          <ellipse cx="160" cy="574" rx="44" ry="10" fill="#FFFFFF" stroke={s} strokeWidth="2.8" />
          <path d="M108 164 L212 164 L194 94 L126 94 Z" fill="#FFFFFF" stroke={s} strokeWidth="2.8" />
          {/* Sofa */}
          <rect x="290" y="390" width="600" height="140" rx="22" fill="#FFFFFF" stroke={s} strokeWidth="3.2" />
          <rect x="256" y="454" width="64" height="114" rx="18" fill="#FFFFFF" stroke={s} strokeWidth="3.2" />
          <rect x="860" y="454" width="64" height="114" rx="18" fill="#FFFFFF" stroke={s} strokeWidth="3.2" />
          <rect x="314" y="492" width="272" height="72" rx="14" fill="#FFFFFF" stroke={s} strokeWidth="2.8" />
          <rect x="594" y="492" width="272" height="72" rx="14" fill="#FFFFFF" stroke={s} strokeWidth="2.8" />
          {/* Potted plant right */}
          <polygon points="1030,570 1126,570 1112,486 1044,486" fill="#FFFFFF" stroke={s} strokeWidth="2.8" />
          <path d="M1078 486 C1030 430 1016 340 1078 330 C1140 340 1126 430 1078 486 Z" fill="#FFFFFF" stroke={s} strokeWidth="2.6" />
          <path d="M1078 486 C1050 420 980 396 992 356 C1034 360 1070 420 1078 486 Z" fill="#FFFFFF" stroke={s} strokeWidth="2.4" />
          {/* Rug */}
          <polygon points="220,620 980,620 1080,694 120,694" fill="#F8F9FA" stroke={s} strokeWidth="2.2" />
        </svg>
      );
  }
};
