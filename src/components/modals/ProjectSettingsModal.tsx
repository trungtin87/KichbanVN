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
      className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-black/[0.06]">
          <h2 className="text-base font-bold text-[#14171A]">Cài đặt dự án</h2>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-neutral-100">
            <X className="w-4 h-4 text-neutral-600" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto studio-scroll space-y-5">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#14171A]">Tên dự án</label>
            <input
              type="text"
              maxLength={80}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-black/15 rounded-xl outline-none focus:border-violet-500"
            />
            <div className="text-[11px] text-neutral-500">Tối đa 80 ký tự</div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#14171A]">Kích thước khung vẽ (Canvas)</label>
            <select
              value={dimensions}
              onChange={(e) => setDimensions(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-black/15 rounded-xl bg-white outline-none focus:border-violet-500"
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
            <label className="text-xs font-bold text-[#14171A]">Thông tin dự án</label>
            <textarea
              rows={3}
              value={info}
              onChange={(e) => setInfo(e.target.value)}
              placeholder="Thời lượng, tông màu, diễn viên hoặc ghi chú chung..."
              className="w-full px-3.5 py-2.5 text-sm border border-black/15 rounded-xl outline-none focus:border-violet-500 resize-none"
            />
          </div>

          <div className="space-y-2 pt-2 border-t border-black/[0.06]">
            <div className="text-xs font-bold text-[#14171A]">Chi tiết kịch bản</div>
            <p className="text-[11px] text-neutral-500">
              Hiển thị trên trang bìa khi xuất PDF hoặc kịch bản.
            </p>
            {!showDetails ? (
              <button
                onClick={() => setShowDetails(true)}
                className="text-xs font-semibold text-violet-700 hover:underline"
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
                  className="px-3 py-2 text-sm border border-black/15 rounded-lg outline-none"
                />
                <input
                  type="text"
                  value={version}
                  onChange={(e) => setVersion(e.target.value)}
                  placeholder="Phiên bản (vd: 1.0)"
                  className="px-3 py-2 text-sm border border-black/15 rounded-lg outline-none"
                />
                <input
                  type="date"
                  value={draftDate}
                  onChange={(e) => setDraftDate(e.target.value)}
                  className="px-3 py-2 text-sm border border-black/15 rounded-lg outline-none sm:col-span-2"
                />
              </div>
            )}
          </div>

          <div className="space-y-1.5 pt-2 border-t border-black/[0.06]">
            <label className="text-xs font-bold text-[#14171A]">Đánh số phân cảnh</label>
            <select
              value={sceneNumbering}
              onChange={(e) =>
                setSceneNumbering(e.target.value as 'automatic' | 'manual')
              }
              className="w-full px-3.5 py-2.5 text-sm border border-black/15 rounded-xl bg-white outline-none focus:border-violet-500"
            >
              <option value="automatic">Tự động (1, 2, 3...)</option>
              <option value="manual">Thủ công (giữ nguyên số cố định)</option>
            </select>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-black/[0.06] flex items-center justify-end gap-2 bg-neutral-50/70">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-neutral-600 hover:bg-neutral-200 rounded-xl"
          >
            Hủy
          </button>
          <button
            onClick={handleSave}
            className="px-5 py-2 text-xs font-semibold bg-[#14171A] text-white hover:bg-neutral-800 rounded-xl"
          >
            Lưu thay đổi
          </button>
        </div>
      </div>
    </div>
  );
};
