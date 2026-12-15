import React, { useState } from 'react';
import { X } from 'lucide-react';
import { Project } from '../../types/storyboard';
import { CANVAS_PRESETS } from '../../data/presets';

interface ProjectSettingsModalProps {
  project: Project;
  onClose: () => void;
  onSave: (patch: Partial<Project>) => void;
}

export const ProjectSettingsModal: React.FC<ProjectSettingsModalProps> = ({
  project,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState(project.title);
  const [info, setInfo] = useState(project.info);
  const [dimensions, setDimensions] = useState(`${project.canvasWidth}x${project.canvasHeight}`);
  const [sceneNumbering, setSceneNumbering] = useState(project.sceneNumbering);
  const [showDetails, setShowDetails] = useState(
    Boolean(project.scriptDetails.authors || project.scriptDetails.contact)
  );
  const [authors, setAuthors] = useState(project.scriptDetails.authors);
  const [draftDate, setDraftDate] = useState(project.scriptDetails.draftDate);
  const [version, setVersion] = useState(project.scriptDetails.version);

  const handleSave = () => {
    const [w, h] = dimensions.split('x').map(Number);
    onSave({
      title: title.trim() || 'Chưa có tiêu đề',
      info,
      canvasWidth: w || project.canvasWidth,
      canvasHeight: h || project.canvasHeight,
      sceneNumbering,
      scriptDetails: {
        ...project.scriptDetails,
        scriptTitle: title.trim() || 'Chưa có tiêu đề',
        authors,
        draftDate,
        version,
      },
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1B1814]/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-white border-[1.5px] border-[#1B1814] shadow-[6px_6px_0_#1B1814] overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b-[1.5px] border-[#1B1814] bg-[#F2EFE9]">
          <h2 className="font-serif text-xl font-semibold text-[#1B1814]">Cài đặt dự án</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 border border-[#1B1814] bg-white hover:bg-[#1B1814] hover:text-white inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto studio-scroll space-y-5">
          <div className="space-y-1.5">
            <label className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#1B1814]">
              Tên dự án
            </label>
            <input
              type="text"
              maxLength={80}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border-[1.5px] border-[#1B1814] outline-none focus:border-[#B23A22]"
            />
            <div className="font-mono text-[10px] text-[#1B1814]/55">Tối đa 80 ký tự</div>
          </div>

          <div className="space-y-1.5">
            <label className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#1B1814]">
              Kích thước khung hình
            </label>
            <select
              value={dimensions}
              onChange={(e) => setDimensions(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border-[1.5px] border-[#1B1814] bg-white outline-none focus:border-[#B23A22]"
            >
              {CANVAS_PRESETS.filter(
                (p, i, arr) =>
                  arr.findIndex((x) => x.width === p.width && x.height === p.height) === i
              ).map((p) => (
                <option key={p.id} value={`${p.width}x${p.height}`}>
                  {p.width} × {p.height} px ({p.ratio}) — {p.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#1B1814]">
              Thông tin dự án
            </label>
            <textarea
              rows={3}
              value={info}
              onChange={(e) => setInfo(e.target.value)}
              placeholder="Thời lượng, tông màu, diễn viên hoặc ghi chú chung..."
              className="w-full px-3.5 py-2.5 text-sm border-[1.5px] border-[#1B1814] outline-none focus:border-[#B23A22] resize-none"
            />
          </div>

          <div className="space-y-2 pt-3 border-t border-dashed border-[#1B1814]/25">
            <div className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#1B1814]">
              Chi tiết kịch bản
            </div>
            <p className="text-[11px] text-[#1B1814]/60">
              Hiển thị trên trang bìa khi in tài liệu hoặc xuất kịch bản.
            </p>
            {!showDetails ? (
              <button
                onClick={() => setShowDetails(true)}
                className="font-mono text-xs font-bold uppercase tracking-[0.05em] text-[#B23A22] hover:underline cursor-pointer"
              >
                + Thêm chi tiết tác giả & phiên bản
              </button>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <input
                  type="text"
                  value={authors}
                  onChange={(e) => setAuthors(e.target.value)}
                  placeholder="Tác giả"
                  className="px-3 py-2 text-sm border border-[#1B1814] outline-none focus:border-[#B23A22]"
                />
                <input
                  type="text"
                  value={version}
                  onChange={(e) => setVersion(e.target.value)}
                  placeholder="Phiên bản (ví dụ: 1.0)"
                  className="px-3 py-2 text-sm border border-[#1B1814] outline-none focus:border-[#B23A22]"
                />
                <input
                  type="date"
                  value={draftDate}
                  onChange={(e) => setDraftDate(e.target.value)}
                  className="px-3 py-2 text-sm border border-[#1B1814] outline-none focus:border-[#B23A22] sm:col-span-2"
                />
              </div>
            )}
          </div>

          <div className="space-y-1.5 pt-3 border-t border-dashed border-[#1B1814]/25">
            <label className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#1B1814]">
              Đánh số phân cảnh
            </label>
            <select
              value={sceneNumbering}
              onChange={(e) =>
                setSceneNumbering(e.target.value as 'automatic' | 'manual')
              }
              className="w-full px-3.5 py-2.5 text-sm border-[1.5px] border-[#1B1814] bg-white outline-none focus:border-[#B23A22]"
            >
              <option value="automatic">Tự động (1, 2, 3...)</option>
              <option value="manual">Thủ công (giữ nguyên số cố định)</option>
            </select>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t-[1.5px] border-[#1B1814] flex items-center justify-end gap-2 bg-[#F2EFE9]">
          <button
            onClick={onClose}
            className="btn-ink-outline px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.06em] cursor-pointer"
          >
            Hủy
          </button>
          <button
            onClick={handleSave}
            className="btn-ink-solid px-5 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.06em] cursor-pointer"
          >
            Lưu thay đổi
          </button>
        </div>
      </div>
    </div>
  );
};
