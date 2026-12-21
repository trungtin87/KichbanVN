import React, { useEffect } from 'react';
import { Keyboard, X } from 'lucide-react';

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUT_GROUPS: { title: string; rows: [string, string][] }[] = [
  {
    title: 'Điều hướng & Khung vẽ',
    rows: [
      ['V', 'Công cụ chọn'],
      ['H', 'Bật/tắt kéo khung (Hand)'],
      ['Giữ Space', 'Tạm kéo di chuyển khung'],
      ['Ctrl + / -', 'Phóng to / Thu nhỏ'],
      ['Ctrl + 0', 'Vừa khít khung hình'],
      ['Ctrl + 1', 'Xem tỉ lệ 100%'],
      ['PgUp / PgDn', 'Chuyển cảnh trước / sau'],
      ['?', 'Mở / đóng bảng phím tắt'],
    ],
  },
  {
    title: 'Chỉnh sửa & Biến đổi',
    rows: [
      ['Ctrl + Z / Y', 'Hoàn tác / Làm lại'],
      ['Ctrl + C / V', 'Sao chép / Dán'],
      ['Ctrl + D', 'Nhân bản nhanh'],
      ['Ctrl + A', 'Chọn tất cả đối tượng'],
      ['Shift + H', 'Lật ngang'],
      ['Shift + V', 'Lật dọc'],
      ['Mũi tên', 'Dịch 4px (Shift: 16px)'],
      ['Delete', 'Xóa đối tượng đang chọn'],
    ],
  },
  {
    title: 'Lớp & Nhóm',
    rows: [
      [']', 'Đưa lên 1 lớp'],
      ['[', 'Đưa xuống 1 lớp'],
      ['Ctrl + ]', 'Đưa lên trên cùng'],
      ['Ctrl + [', 'Đưa xuống dưới cùng'],
      ['Ctrl + G', 'Nhóm các lớp đang chọn'],
      ['Ctrl + Shift + G', 'Bỏ nhóm'],
      ['Ctrl + L', 'Khóa / mở khóa vị trí'],
      ['Alt + H', 'Ẩn đối tượng đang chọn'],
    ],
  },
];

export const ShortcutsModal: React.FC<ShortcutsModalProps> = React.memo(({ open, onClose }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[130] bg-black/65 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-[#16161d] border-2 border-[#3a3a4a] shadow-[8px_8px_0_rgba(0,0,0,0.6)] text-white overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Bảng phím tắt chuẩn studio"
      >
        <div className="flex items-center justify-between px-4 py-3 bg-[#121217] border-b border-[#2b2b36]">
          <div className="flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-sky-400" />
            <h3 className="font-mono text-xs font-bold uppercase tracking-[0.06em]">
              Phím tắt PhanCanhVN Studio
            </h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center border border-[#363644] bg-[#1c1c24] hover:bg-white hover:text-[#121214] text-white/80 cursor-pointer"
            title="Đóng (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-5 max-h-[75vh] overflow-y-auto studio-scroll">
          {SHORTCUT_GROUPS.map((group) => (
            <div key={group.title} className="space-y-2">
              <div className="font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-sky-300 border-b border-[#2b2b36] pb-1.5">
                {group.title}
              </div>
              <div className="space-y-1.5">
                {group.rows.map(([key, label]) => (
                  <div key={key} className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-white/75">{label}</span>
                    <kbd className="px-1.5 py-0.5 bg-[#121217] border border-[#363644] font-mono text-[10px] text-white whitespace-nowrap shrink-0">
                      {key}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="px-4 py-2.5 bg-[#121217] border-t border-[#2b2b36] flex items-center justify-between text-[11px] text-white/50">
          <span>Mẹo: Nhấp chuột phải trên khung vẽ, đối tượng hoặc lớp để mở menu thao tác nhanh.</span>
          <span className="font-mono text-[10px] uppercase">Esc để đóng</span>
        </div>
      </div>
    </div>
  );
});
ShortcutsModal.displayName = 'ShortcutsModal';
