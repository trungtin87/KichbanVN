import { CanvasPreset, LookStyle, Project } from '../types/storyboard';
import { createBrickSteelOfficialProject } from './brickSteelPreset';

export const CANVAS_PRESETS: CanvasPreset[] = [
  {
    id: 'hd-16-9',
    label: 'Màn hình ngang 1920 × 1080 (16:9)',
    width: 1920,
    height: 1080,
    ratio: '16:9',
    platform: 'Phim ngắn / Video ngang',
    previewColor: '#DBEAFE',
  },
  {
    id: 'ig-post',
    label: 'Ảnh dọc bài đăng (4:5)',
    width: 1080,
    height: 1350,
    ratio: '4:5',
    platform: 'Mạng xã hội',
    previewColor: '#FDE2E4',
  },
  {
    id: 'ig-story',
    label: 'Video dọc toàn màn hình (9:16)',
    width: 720,
    height: 1280,
    ratio: '9:16',
    platform: 'Video ngắn / Điện thoại',
    previewColor: '#EDE9FE',
  },
  {
    id: 'ig-reel',
    label: 'Video ngắn dạng dọc (9:16)',
    width: 720,
    height: 1280,
    ratio: '9:16',
    platform: 'Đăng tải di động',
    previewColor: '#FFE5D9',
  },
  {
    id: 'square-16x16',
    label: 'Khung vuông đa năng 16×16 (1:1)',
    width: 1600,
    height: 1600,
    ratio: '1:1',
    platform: 'Dùng chung ngang & dọc',
    previewColor: '#DBEAFE',
  },
  {
    id: 'square-1-1',
    label: 'Khung vuông (1:1)',
    width: 1080,
    height: 1080,
    ratio: '1:1',
    platform: 'Bài đăng vuông',
    previewColor: '#E0F2FE',
  },
  {
    id: 'classic-4-3',
    label: 'Khung cổ điển (4:3)',
    width: 1024,
    height: 768,
    ratio: '4:3',
    platform: 'Thuyết trình / Quảng cáo',
    previewColor: '#F1F5F9',
  },
  {
    id: 'cinema',
    label: 'Khung điện ảnh màn rộng (2.39:1)',
    width: 1280,
    height: 536,
    ratio: '2.39:1',
    platform: 'Phim chiếu rạp',
    previewColor: '#FEE2E2',
  },
];

export const LOOK_STYLES: { id: LookStyle; label: string; stroke: string; desc: string }[] = [
  { id: 'ink', label: 'Mực đen', stroke: '#14171A', desc: 'Nét mực truyện tranh sắc sảo' },
  { id: 'charcoal', label: 'Than chì', stroke: '#2B3038', desc: 'Đậm nét điện ảnh cổ điển' },
  { id: 'sketch', label: 'Phác thảo', stroke: '#3B4A6B', desc: 'Nét xanh bút chì phác thảo' },
  { id: 'minimal', label: 'Tối giản', stroke: '#4B5563', desc: 'Nét mảnh tinh gọn hiện đại' },
];

export const COVER_STYLES = [
  { id: 'pastel', label: 'Sương mai', css: 'from-rose-50 via-purple-50 to-sky-50' },
  { id: 'paper', label: 'Giấy vẽ', css: 'from-stone-100 via-zinc-50 to-stone-100' },
  { id: 'dusk', label: 'Chạng vạng', css: 'from-indigo-50 via-slate-100 to-sky-100' },
  { id: 'mint', label: 'Bạc hà', css: 'from-emerald-50 via-teal-50 to-slate-50' },
];

export const SHOT_SIZES = [
  'Toàn cảnh rộng (thấy rõ cả không gian lớn)',
  'Toàn cảnh (thấy toàn thân nhân vật)',
  'Trung toàn (từ đầu gối trở lên)',
  'Trung cảnh (từ thắt lưng trở lên)',
  'Trung cận (từ ngực trở lên)',
  'Cận cảnh (gương mặt hoặc chi tiết)',
  'Đặc tả (cực gần mắt, tay, đồ vật)',
];

export const CAMERA_ANGLES = [
  'Ngang tầm mắt',
  'Góc thấp (nhìn từ dưới lên)',
  'Góc cao (nhìn từ trên xuống)',
  'Từ trên đỉnh đầu nhìn thẳng xuống',
  'Qua vai nhân vật',
  'Góc nghiêng (tạo cảm giác kịch tính)',
];

export const CAMERA_MOVEMENTS = [
  'Máy đứng yên',
  'Quay ngang trái hoặc phải',
  'Quay dọc lên hoặc xuống',
  'Đẩy máy tiến gần nhân vật',
  'Kéo máy lùi xa nhân vật',
  'Di chuyển máy theo nhân vật',
  'Phóng to / thu nhỏ ống kính chậm',
];

export const createId = (prefix = 'id') =>
  `${prefix}_${Math.random().toString(36).slice(2, 8)}_${Date.now().toString(36)}`;

export function createSeedProject(): Project {
  return createBrickSteelOfficialProject();
}

export function createBlankProject(
  title = 'Chưa có tiêu đề',
  width = 1920,
  height = 1080,
  style: LookStyle = 'ink'
): Project {
  const now = Date.now();
  const sceneId = createId('scene');
  return {
    id: createId('proj'),
    title,
    info: '',
    synopsis: '',
    coverStyle: 'pastel',
    style,
    canvasWidth: width,
    canvasHeight: height,
    sceneNumbering: 'automatic',
    scriptDetails: {
      scriptTitle: title,
      authors: '',
      contact: '',
      draftDate: new Date().toISOString().slice(0, 10),
      version: '1.0',
    },
    scenes: [{ id: sceneId, title: 'PHÂN CẢNH CHƯA ĐẶT TÊN' }],
    shots: [
      {
        id: createId('shot'),
        sceneId,
        background: '#FFFFFF',
        updatedAt: now,
        properties: {
          duration: 3,
          shotSize: 'Toàn cảnh (thấy toàn thân nhân vật)',
          cameraAngle: 'Ngang tầm mắt',
        },
        scriptLines: [
          {
            id: createId('line'),
            type: 'action',
            text: '',
          },
        ],
        elements: [],
      },
    ],
    bibleEntries: [],
    createdAt: now,
    updatedAt: now,
  };
}
