import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  Copy,
  Download,
  FileUp,
  FolderOpen,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { LookStyle, Project } from '../../types/storyboard';
import { CANVAS_PRESETS, LOOK_STYLES } from '../../data/presets';
import { ShotArtboardPreview } from '../canvas/ShotArtboardPreview';
import { PWAInstallButton } from '../pwa/PWAInstallButton';

interface CreateHomeViewProps {
  projects: Project[];
  onOpenProject: (projectId: string, startView?: 'storyboard' | 'canvas') => void;
  onCreateBlank: (width: number, height: number, style: LookStyle, title?: string) => void;
  onCreateFromText: (text: string, style: LookStyle) => void;
  onOpenImport: () => void;
  onDuplicateProject: (projectId: string) => void;
  onDeleteProject: (projectId: string) => void;
  onExportWorkspaceZip: () => void;
  onImportWorkspaceZip: (file: File) => void;
}

const FacesBannerSvg: React.FC = () => (
  <svg viewBox="0 0 360 92" className="w-64 sm:w-72 h-auto mx-auto" fill="none">
    <g stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round">
      <circle cx="28" cy="36" r="8" fill="#181820" />
      <line x1="25" y1="46" x2="31" y2="46" />
      <line x1="28" y1="20" x2="28" y2="24" />
      <line x1="15" y1="27" x2="18" y2="30" />
      <line x1="12" y1="39" x2="16" y2="39" />
    </g>
    <g transform="translate(46, 18)">
      <ellipse cx="28" cy="34" rx="22" ry="26" fill="#181820" stroke="#FFFFFF" strokeWidth="2.4" />
      <path d="M6 28 C4 4, 24 0, 32 4 C46 2, 54 12, 50 28 C44 16, 32 14, 26 22 C18 14, 10 18, 6 28 Z" fill="#181820" stroke="#FFFFFF" strokeWidth="2.2" />
      <rect x="12" y="28" width="13" height="10" rx="2.5" stroke="#FFFFFF" strokeWidth="2" />
      <rect x="30" y="28" width="13" height="10" rx="2.5" stroke="#FFFFFF" strokeWidth="2" />
      <line x1="25" y1="33" x2="30" y2="33" stroke="#FFFFFF" strokeWidth="2" />
      <circle cx="18.5" cy="33" r="1.8" fill="#FFFFFF" />
      <circle cx="36.5" cy="33" r="1.8" fill="#FFFFFF" />
      <path d="M22 47 Q28 52 34 47" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
    </g>
    <g transform="translate(94, 16)">
      <path d="M6 34 C0 6, 20 2, 34 4 C48 6, 54 20, 50 48 L4 48 Z" fill="#FFFFFF" />
      <ellipse cx="28" cy="34" rx="19" ry="24" fill="#181820" stroke="#FFFFFF" strokeWidth="2.4" />
      <path d="M16 32 Q20 35 24 32 M32 32 Q36 35 40 32" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
      <path d="M23 45 Q28 49 33 45" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
    </g>
    <g transform="translate(138, 22)">
      <ellipse cx="26" cy="30" rx="21" ry="25" fill="#181820" stroke="#FFFFFF" strokeWidth="2.4" />
      <path d="M6 30 C4 48, 20 58, 26 58 C36 58, 48 48, 46 30 C42 40, 34 42, 26 40 C18 42, 10 40, 6 30 Z" fill="#181820" stroke="#FFFFFF" strokeWidth="2" />
      <rect x="12" y="24" width="12" height="10" rx="2" stroke="#FFFFFF" strokeWidth="2" />
      <rect x="28" y="24" width="12" height="10" rx="2" stroke="#FFFFFF" strokeWidth="2" />
      <circle cx="18" cy="29" r="1.6" fill="#FFFFFF" />
      <circle cx="34" cy="29" r="1.6" fill="#FFFFFF" />
      <path d="M20 44 Q26 47 32 44" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
    </g>
    <g transform="translate(182, 18)">
      <path d="M4 32 C2 6, 22 0, 38 6 C50 12, 54 34, 48 54 L6 54 Z" fill="#FFFFFF" />
      <ellipse cx="27" cy="35" rx="19" ry="23" fill="#181820" stroke="#FFFFFF" strokeWidth="2.3" />
      <circle cx="20" cy="32" r="2" fill="#FFFFFF" />
      <circle cx="34" cy="32" r="2" fill="#FFFFFF" />
      <path d="M20 44 Q27 51 34 44" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
    </g>
    <g transform="translate(226, 14)">
      <circle cx="44" cy="14" r="10" fill="#FFFFFF" />
      <path d="M8 32 C6 8, 48 4, 50 32 L50 56 L6 56 Z" fill="#FFFFFF" />
      <ellipse cx="28" cy="36" rx="19" ry="23" fill="#181820" stroke="#FFFFFF" strokeWidth="2.3" />
      <path d="M12 31 H26 V37 Q19 42 12 37 Z" fill="#FFFFFF" />
      <path d="M30 31 H44 V37 Q37 42 30 37 Z" fill="#FFFFFF" />
      <line x1="26" y1="33" x2="30" y2="33" stroke="#FFFFFF" strokeWidth="2.2" />
      <path d="M21 48 Q28 53 35 48" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
    </g>
    <g transform="translate(284, 34)">
      <ellipse cx="22" cy="16" rx="18" ry="12" fill="#FFFFFF" />
      <polygon points="8,24 2,31 14,27" fill="#FFFFFF" />
      <text x="22" y="21" textAnchor="middle" fill="#121214" fontSize="13" fontWeight="700">♫</text>
    </g>
  </svg>
);

export const CreateHomeView: React.FC<CreateHomeViewProps> = ({
  projects,
  onOpenProject,
  onCreateBlank,
  onCreateFromText,
  onOpenImport,
  onDuplicateProject,
  onDeleteProject,
  onExportWorkspaceZip,
  onImportWorkspaceZip,
}) => {
  const [storyIdea, setStoryIdea] = useState('');
  const zipInputRef = useRef<HTMLInputElement>(null);

  const handleBreakdown = () => {
    if (!storyIdea.trim()) return;
    onCreateFromText(storyIdea, 'ink');
    setStoryIdea('');
  };

  return (
    <div className="min-h-screen ledger-grid flex flex-col text-white/80">
      {/* Architectural Top Deck Header */}
      <header className="sticky top-0 z-30 h-[60px] px-4 sm:px-8 bg-[#141418] border-b-2 border-[#282832] flex items-center justify-between gap-4 sm:gap-8">
        <span className="font-serif text-xl font-semibold tracking-[-0.02em] text-white whitespace-nowrap shrink-0">
          Phân Cảnh VN
        </span>
        <nav className="hidden sm:flex items-center gap-7 font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-white/60">
          <a href="#create" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
            Tạo mới
          </a>
          <a href="#projects" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
            Dự án
          </a>
          <a href="#templates" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
            Kích thước
          </a>
        </nav>
        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton variant="header" />
          <button
            onClick={() => onCreateBlank(1920, 1080, 'ink')}
            className="btn-ink-solid inline-flex items-center gap-1.5 px-4 h-[38px] font-mono text-[11px] font-bold uppercase tracking-[0.06em] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            Dự án mới
          </button>
        </div>
      </header>

      <main className="flex-1 px-4 sm:px-10 py-10 sm:py-14 max-w-[1120px] w-full mx-auto space-y-14">
        {/* Hero Create Section */}
        <section id="create" className="space-y-8">
          <div className="text-center space-y-4">
            <FacesBannerSvg />
            <h1 className="font-serif text-4xl sm:text-5xl font-normal tracking-[-0.03em] leading-[1.06] text-white text-balance">
              Hôm nay bạn muốn tạo gì?
            </h1>
            <p className="text-sm sm:text-base text-white/65 max-w-xl mx-auto leading-relaxed">
              Dựng bảng phân cảnh bằng nhân vật nét mực vẽ tay, xoay góc thân, góc đầu và xuất hình ảnh tức thì.
            </p>
          </div>

          {/* Story Idea / Quick Breakdown Box */}
          <div className="bg-[#1a1a1f] border-2 border-[#363644] shadow-[5px_5px_0_#000000] p-5 sm:p-6 space-y-4">
            <textarea
              rows={4}
              value={storyIdea}
              onChange={(e) => setStoryIdea(e.target.value)}
              placeholder="Bắt đầu với ý tưởng câu chuyện, dán kịch bản, chương tiểu thuyết (Phần/Chương, thoại gạch đầu dòng —) hoặc dán nội dung tệp .json từ ứng dụng biên kịch..."
              className="w-full font-serif text-lg sm:text-[1.15rem] text-white placeholder:text-white/30 bg-transparent outline-none resize-none leading-relaxed"
            />
            <div className="flex items-center justify-between gap-3 flex-wrap pt-3 border-t border-dashed border-[#363644]">
              <button
                onClick={onOpenImport}
                className="btn-ink-outline inline-flex items-center gap-2 px-4 h-[38px] font-mono text-[11px] font-bold uppercase tracking-[0.06em] cursor-pointer"
              >
                <FileUp className="w-3.5 h-3.5" />
                Tải kịch bản / tiểu thuyết (.json, .fdx)
              </button>
              <button
                onClick={handleBreakdown}
                disabled={!storyIdea.trim()}
                className="btn-ink-solid inline-flex items-center gap-2 px-5 h-[38px] font-mono text-[11px] font-bold uppercase tracking-[0.06em] disabled:opacity-40 cursor-pointer"
              >
                Tách phân cảnh
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="text-center">
            <button
              onClick={() => onCreateBlank(1920, 1080, 'ink')}
              className="font-mono text-xs font-bold uppercase tracking-[0.08em] text-white/65 hover:text-white underline underline-offset-4 decoration-dashed cursor-pointer"
            >
              Tự tạo thủ công từ trang vẽ trống
            </button>
          </div>
        </section>

        {/* Saved Projects Shelf */}
        <section id="projects" className="space-y-5">
          <input
            ref={zipInputRef}
            type="file"
            accept=".zip"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f) onImportWorkspaceZip(f);
            }}
          />
          <div className="flex items-center justify-between gap-3 flex-wrap border-b-2 border-[#2e2e38] pb-3">
            <h2 className="font-serif text-2xl font-semibold text-white flex items-center gap-2.5">
              <FolderOpen className="w-5 h-5 text-white" />
              Dự án đã lưu ({projects.length})
            </h2>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={onExportWorkspaceZip}
                className="btn-ink-outline inline-flex items-center gap-1.5 px-3 h-[34px] font-mono text-[10px] font-bold uppercase tracking-[0.06em] cursor-pointer"
                title="Sao lưu toàn bộ dự án, ảnh thư viện và âm thanh ra tệp .zip"
              >
                <Download className="w-3.5 h-3.5" />
                Sao lưu toàn bộ (.zip)
              </button>
              <button
                onClick={() => zipInputRef.current?.click()}
                className="btn-ink-outline inline-flex items-center gap-1.5 px-3 h-[34px] font-mono text-[10px] font-bold uppercase tracking-[0.06em] cursor-pointer"
                title="Khôi phục toàn bộ dự án & thư viện từ bản sao lưu .zip"
              >
                <Upload className="w-3.5 h-3.5" />
                Khôi phục (.zip)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            {projects.map((proj) => {
              const firstShot = proj.shots[0];
              const stroke = LOOK_STYLES.find((s) => s.id === proj.style)?.stroke || '#1B1814';
              return (
                <div
                  key={proj.id}
                  onClick={() => onOpenProject(proj.id, 'storyboard')}
                  className="group bg-[#1a1a1f] border-2 border-[#363644] hover:border-white shadow-[4px_4px_0_#000000] overflow-hidden cursor-pointer transition-all flex flex-col"
                >
                  <div className="bg-white border-b-2 border-[#363644] group-hover:border-white overflow-hidden">
                    {firstShot ? (
                      <ShotArtboardPreview
                        shot={firstShot}
                        canvasWidth={proj.canvasWidth}
                        canvasHeight={proj.canvasHeight}
                        strokeColor={stroke}
                      />
                    ) : (
                      <div className="aspect-video bg-white" />
                    )}
                  </div>
                  <div className="p-4 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-serif text-lg font-semibold text-white truncate leading-snug">
                        {proj.title || 'Chưa có tiêu đề'}
                      </h3>
                      <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-white/55 mt-1 tabular-nums">
                        {proj.shots.length} cảnh quay · {proj.canvasWidth}×{proj.canvasHeight}
                      </div>
                    </div>
                    <div
                      className="flex items-center gap-1 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        onClick={() => onDuplicateProject(proj.id)}
                        className="p-1.5 text-white/45 hover:text-white hover:bg-[#252530] cursor-pointer"
                        title="Nhân bản"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      {projects.length > 1 && (
                        <button
                          onClick={() => onDeleteProject(proj.id)}
                          className="p-1.5 text-white/45 hover:text-red-400 hover:bg-[#252530] cursor-pointer"
                          title="Xóa dự án"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Format Templates Grid */}
        <section id="templates" className="space-y-5">
          <div className="border-b-2 border-[#2e2e38] pb-3">
            <h2 className="font-serif text-2xl font-semibold text-white">
              Bắt đầu nhanh theo tỷ lệ khung hình
            </h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {CANVAS_PRESETS.map((preset) => {
              const isPortrait = preset.height > preset.width;
              const isSquare = preset.height === preset.width;
              return (
                <button
                  key={preset.id}
                  onClick={() =>
                    onCreateBlank(preset.width, preset.height, 'ink', preset.label)
                  }
                  className="group flex flex-col items-center p-4 bg-[#1a1a1f] border-2 border-[#363644] hover:border-white shadow-[3px_3px_0_#000000] transition-all text-center cursor-pointer"
                >
                  <div className="w-full h-24 flex items-center justify-center mb-3">
                    <div
                      className="border-2 border-white flex flex-col overflow-hidden bg-white transition-transform group-hover:-translate-y-0.5 shadow-[3px_3px_0_#000000]"
                      style={{
                        width: isPortrait ? '50px' : isSquare ? '68px' : '84px',
                        height: isPortrait ? '82px' : isSquare ? '68px' : '58px',
                      }}
                    >
                      <div
                        className="flex-1"
                        style={{ backgroundColor: preset.previewColor }}
                      />
                      <div className="h-3.5 bg-[#141418] border-t border-white/80 px-1.5 flex items-center gap-1">
                        <div className="w-1.5 h-1.5 bg-white" />
                        <div className="h-1 flex-1 bg-white/30" />
                      </div>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-bold uppercase tracking-[0.04em] text-white">
                    {preset.label}
                  </span>
                  <span className="font-mono text-[10px] text-white/55 mt-1 tabular-nums">
                    {preset.ratio} · {preset.platform}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="h-[38px] bg-[#0D0D10] border-t-2 border-[#282832] text-white/60 flex items-center justify-between px-4 sm:px-8 font-mono text-[10px] tracking-[0.12em] uppercase shrink-0">
        <span>Phân Cảnh VN — Trình biên tập bảng phân cảnh</span>
        <span className="text-white font-bold">{projects.length} dự án đã lưu</span>
      </footer>
    </div>
  );
};
