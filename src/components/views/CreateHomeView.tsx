import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  FileUp,
  FolderOpen,
  Plus,
  Trash2,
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
}

const FacesBannerSvg: React.FC = () => (
  <svg viewBox="0 0 360 92" className="w-64 sm:w-72 h-auto mx-auto" fill="none">
    <g stroke="#1B1814" strokeWidth="1.8" strokeLinecap="round">
      <circle cx="28" cy="36" r="8" fill="#FFFFFF" />
      <line x1="25" y1="46" x2="31" y2="46" />
      <line x1="28" y1="20" x2="28" y2="24" />
      <line x1="15" y1="27" x2="18" y2="30" />
      <line x1="12" y1="39" x2="16" y2="39" />
    </g>
    <g transform="translate(46, 18)">
      <ellipse cx="28" cy="34" rx="22" ry="26" fill="#FFFFFF" stroke="#1B1814" strokeWidth="2.4" />
      <path d="M6 28 C4 4, 24 0, 32 4 C46 2, 54 12, 50 28 C44 16, 32 14, 26 22 C18 14, 10 18, 6 28 Z" fill="#FFFFFF" stroke="#1B1814" strokeWidth="2.2" />
      <rect x="12" y="28" width="13" height="10" rx="2.5" stroke="#1B1814" strokeWidth="2" />
      <rect x="30" y="28" width="13" height="10" rx="2.5" stroke="#1B1814" strokeWidth="2" />
      <line x1="25" y1="33" x2="30" y2="33" stroke="#1B1814" strokeWidth="2" />
      <circle cx="18.5" cy="33" r="1.8" fill="#1B1814" />
      <circle cx="36.5" cy="33" r="1.8" fill="#1B1814" />
      <path d="M22 47 Q28 52 34 47" stroke="#1B1814" strokeWidth="2" strokeLinecap="round" />
    </g>
    <g transform="translate(94, 16)">
      <path d="M6 34 C0 6, 20 2, 34 4 C48 6, 54 20, 50 48 L4 48 Z" fill="#1B1814" />
      <ellipse cx="28" cy="34" rx="19" ry="24" fill="#FFFFFF" stroke="#1B1814" strokeWidth="2.4" />
      <path d="M16 32 Q20 35 24 32 M32 32 Q36 35 40 32" stroke="#1B1814" strokeWidth="2" strokeLinecap="round" />
      <path d="M23 45 Q28 49 33 45" stroke="#1B1814" strokeWidth="2" strokeLinecap="round" />
    </g>
    <g transform="translate(138, 22)">
      <ellipse cx="26" cy="30" rx="21" ry="25" fill="#FFFFFF" stroke="#1B1814" strokeWidth="2.4" />
      <path d="M6 30 C4 48, 20 58, 26 58 C36 58, 48 48, 46 30 C42 40, 34 42, 26 40 C18 42, 10 40, 6 30 Z" fill="#FFFFFF" stroke="#1B1814" strokeWidth="2" />
      <rect x="12" y="24" width="12" height="10" rx="2" stroke="#1B1814" strokeWidth="2" />
      <rect x="28" y="24" width="12" height="10" rx="2" stroke="#1B1814" strokeWidth="2" />
      <circle cx="18" cy="29" r="1.6" fill="#1B1814" />
      <circle cx="34" cy="29" r="1.6" fill="#1B1814" />
      <path d="M20 44 Q26 47 32 44" stroke="#1B1814" strokeWidth="2" strokeLinecap="round" />
    </g>
    <g transform="translate(182, 18)">
      <path d="M4 32 C2 6, 22 0, 38 6 C50 12, 54 34, 48 54 L6 54 Z" fill="#1B1814" />
      <ellipse cx="27" cy="35" rx="19" ry="23" fill="#FFFFFF" stroke="#1B1814" strokeWidth="2.3" />
      <circle cx="20" cy="32" r="2" fill="#1B1814" />
      <circle cx="34" cy="32" r="2" fill="#1B1814" />
      <path d="M20 44 Q27 51 34 44" stroke="#1B1814" strokeWidth="2" strokeLinecap="round" />
    </g>
    <g transform="translate(226, 14)">
      <circle cx="44" cy="14" r="10" fill="#1B1814" />
      <path d="M8 32 C6 8, 48 4, 50 32 L50 56 L6 56 Z" fill="#1B1814" />
      <ellipse cx="28" cy="36" rx="19" ry="23" fill="#FFFFFF" stroke="#1B1814" strokeWidth="2.3" />
      <path d="M12 31 H26 V37 Q19 42 12 37 Z" fill="#1B1814" />
      <path d="M30 31 H44 V37 Q37 42 30 37 Z" fill="#1B1814" />
      <line x1="26" y1="33" x2="30" y2="33" stroke="#1B1814" strokeWidth="2.2" />
      <path d="M21 48 Q28 53 35 48" stroke="#1B1814" strokeWidth="2" strokeLinecap="round" />
    </g>
    <g transform="translate(284, 34)">
      <ellipse cx="22" cy="16" rx="18" ry="12" fill="#B23A22" />
      <polygon points="8,24 2,31 14,27" fill="#B23A22" />
      <text x="22" y="21" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="700">♫</text>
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
}) => {
  const [selectedStyle, setSelectedStyle] = useState<LookStyle>('ink');
  const [storyIdea, setStoryIdea] = useState('');

  const handleBreakdown = () => {
    if (!storyIdea.trim()) return;
    onCreateFromText(storyIdea, selectedStyle);
    setStoryIdea('');
  };

  return (
    <div className="min-h-screen ledger-grid flex flex-col text-[#1B1814]">
      {/* Architectural Header */}
      <header className="sticky top-0 z-30 h-16 px-5 sm:px-10 bg-white border-b-[1.5px] border-[#1B1814] flex items-center justify-between gap-8">
        <span className="font-serif text-xl font-semibold tracking-[-0.02em] text-[#1B1814] whitespace-nowrap shrink-0">
          Phân Cảnh VN
        </span>
        <nav className="hidden sm:flex items-center gap-7 font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-[#1B1814]/70">
          <a href="#create" className="hover:text-[#B23A22] transition-colors whitespace-nowrap shrink-0">
            Tạo mới
          </a>
          <a href="#projects" className="hover:text-[#B23A22] transition-colors whitespace-nowrap shrink-0">
            Dự án
          </a>
          <a href="#templates" className="hover:text-[#B23A22] transition-colors whitespace-nowrap shrink-0">
            Kích thước
          </a>
        </nav>
        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton variant="header" />
          <button
            onClick={() => onCreateBlank(1280, 720, selectedStyle)}
            className="btn-ink-solid inline-flex items-center gap-1.5 px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.06em] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            Dự án mới
          </button>
        </div>
      </header>

      <main className="flex-1 px-5 sm:px-10 py-10 sm:py-14 max-w-[1080px] w-full mx-auto space-y-14">
        {/* Hero Create Section */}
        <section id="create" className="space-y-8">
          <div className="text-center space-y-4">
            <FacesBannerSvg />
            <h1 className="font-serif text-4xl sm:text-5xl font-normal tracking-[-0.03em] leading-[1.05] text-[#1B1814] text-balance">
              Hôm nay bạn muốn tạo gì?
            </h1>
            <p className="text-sm sm:text-base text-[#1B1814]/70 max-w-xl mx-auto leading-relaxed">
              Dựng bảng phân cảnh bằng nhân vật nét mực vẽ tay, xoay góc thân, góc đầu và xuất hình ảnh tức thì.
            </p>
          </div>

          {/* Look / Style Selector */}
          <div className="space-y-3">
            <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.08em] px-0.5">
              <span className="font-bold text-[#1B1814]">Chọn nét vẽ</span>
              <span className="text-[#1B1814]/65">
                Phong cách: <strong className="text-[#B23A22]">{LOOK_STYLES.find((s) => s.id === selectedStyle)?.label}</strong>
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              {LOOK_STYLES.map((st) => {
                const active = selectedStyle === st.id;
                return (
                  <button
                    key={st.id}
                    onClick={() => setSelectedStyle(st.id)}
                    className={`relative flex flex-col items-start p-4 border-[1.5px] text-left transition-all bg-white cursor-pointer ${
                      active
                        ? 'border-[#B23A22] shadow-[4px_4px_0_#B23A22]'
                        : 'border-[#1B1814] shadow-[3px_3px_0_rgba(27,24,20,0.12)] hover:shadow-[3px_3px_0_#1B1814]'
                    }`}
                  >
                    {active && (
                      <span className="absolute top-2.5 right-2.5 w-5 h-5 bg-[#B23A22] text-white flex items-center justify-center">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                    )}
                    <svg viewBox="0 0 80 34" className="w-full h-9 mb-2" fill="none">
                      <path
                        d="M6 26 Q24 6 42 20 T74 14"
                        stroke={st.stroke}
                        strokeWidth={st.id === 'charcoal' ? 3.8 : st.id === 'minimal' ? 1.8 : 2.6}
                        strokeLinecap="round"
                      />
                      <circle cx="20" cy="18" r="5" fill="#FFFFFF" stroke={st.stroke} strokeWidth="2.2" />
                      <circle cx="54" cy="16" r="4" fill={st.stroke} opacity="0.16" stroke={st.stroke} strokeWidth="1.8" />
                    </svg>
                    <span className="font-mono text-xs font-bold uppercase tracking-[0.04em] text-[#1B1814]">
                      {st.label}
                    </span>
                    <span className="text-[11px] text-[#1B1814]/60 mt-0.5 line-clamp-1">
                      {st.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Story Idea / Quick Breakdown Box */}
          <div className="bg-white border-[1.5px] border-[#1B1814] shadow-[4px_4px_0_#1B1814] p-5 sm:p-6 space-y-4">
            <textarea
              rows={4}
              value={storyIdea}
              onChange={(e) => setStoryIdea(e.target.value)}
              placeholder="Bắt đầu với ý tưởng câu chuyện, từng phân cảnh hoặc dán toàn bộ kịch bản vào đây. Các đoạn cách dòng sẽ được tách thành từng cảnh quay..."
              className="w-full font-serif text-lg sm:text-[1.15rem] text-[#1B1814] placeholder:text-[#1B1814]/35 bg-transparent outline-none resize-none leading-relaxed"
            />
            <div className="flex items-center justify-between gap-3 flex-wrap pt-3 border-t border-dashed border-[#1B1814]/25">
              <button
                onClick={onOpenImport}
                className="btn-ink-outline inline-flex items-center gap-2 px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.06em] cursor-pointer"
              >
                <FileUp className="w-3.5 h-3.5" />
                Tải kịch bản lên
              </button>
              <button
                onClick={handleBreakdown}
                disabled={!storyIdea.trim()}
                className="btn-ink-solid inline-flex items-center gap-2 px-5 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.06em] disabled:opacity-40 cursor-pointer"
              >
                Tách phân cảnh
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="text-center">
            <button
              onClick={() => onCreateBlank(1280, 720, selectedStyle)}
              className="font-mono text-xs font-bold uppercase tracking-[0.08em] text-[#1B1814]/75 hover:text-[#B23A22] underline underline-offset-4 decoration-dashed cursor-pointer"
            >
              Tự tạo thủ công từ trang vẽ trống
            </button>
          </div>
        </section>

        {/* Saved Projects Shelf */}
        <section id="projects" className="space-y-5">
          <div className="flex items-center justify-between border-b-2 border-[#1B1814] pb-3">
            <h2 className="font-serif text-2xl font-semibold text-[#1B1814] flex items-center gap-2.5">
              <FolderOpen className="w-5 h-5 text-[#B23A22]" />
              Dự án đã lưu ({projects.length})
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
            {projects.map((proj) => {
              const firstShot = proj.shots[0];
              const stroke = LOOK_STYLES.find((s) => s.id === proj.style)?.stroke || '#1B1814';
              return (
                <div
                  key={proj.id}
                  onClick={() => onOpenProject(proj.id, 'storyboard')}
                  className="group bg-white border-[1.5px] border-[#1B1814] shadow-[3px_3px_0_rgba(27,24,20,0.15)] hover:shadow-[4px_4px_0_#1B1814] overflow-hidden cursor-pointer transition-all flex flex-col"
                >
                  <div className="bg-[#F2EFE9] border-b-[1.5px] border-[#1B1814] overflow-hidden">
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
                      <h3 className="font-serif text-lg font-semibold text-[#1B1814] truncate leading-snug">
                        {proj.title || 'Chưa có tiêu đề'}
                      </h3>
                      <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#1B1814]/60 mt-1 tabular-nums">
                        {proj.shots.length} cảnh quay · {proj.canvasWidth}×{proj.canvasHeight}
                      </div>
                    </div>
                    <div
                      className="flex items-center gap-1 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        onClick={() => onDuplicateProject(proj.id)}
                        className="p-1.5 text-[#1B1814]/50 hover:text-[#1B1814] hover:bg-[#F2EFE9] cursor-pointer"
                        title="Nhân bản"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      {projects.length > 1 && (
                        <button
                          onClick={() => onDeleteProject(proj.id)}
                          className="p-1.5 text-[#1B1814]/50 hover:text-[#B23A22] hover:bg-[#F2EFE9] cursor-pointer"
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
          <div className="border-b-2 border-[#1B1814] pb-3">
            <h2 className="font-serif text-2xl font-semibold text-[#1B1814]">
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
                    onCreateBlank(preset.width, preset.height, selectedStyle, preset.label)
                  }
                  className="group flex flex-col items-center p-4 bg-white border-[1.5px] border-[#1B1814] shadow-[3px_3px_0_rgba(27,24,20,0.12)] hover:shadow-[4px_4px_0_#1B1814] transition-all text-center cursor-pointer"
                >
                  <div className="w-full h-24 flex items-center justify-center mb-3">
                    <div
                      className="border-[1.5px] border-[#1B1814] flex flex-col overflow-hidden bg-white transition-transform group-hover:-translate-y-0.5 shadow-[2px_2px_0_#1B1814]"
                      style={{
                        width: isPortrait ? '50px' : isSquare ? '68px' : '84px',
                        height: isPortrait ? '82px' : isSquare ? '68px' : '58px',
                      }}
                    >
                      <div
                        className="flex-1"
                        style={{ backgroundColor: preset.previewColor }}
                      />
                      <div className="h-3.5 bg-white border-t border-[#1B1814] px-1.5 flex items-center gap-1">
                        <div className="w-1.5 h-1.5 bg-[#1B1814]" />
                        <div className="h-1 flex-1 bg-[#1B1814]/20" />
                      </div>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-bold uppercase tracking-[0.04em] text-[#1B1814]">
                    {preset.label}
                  </span>
                  <span className="font-mono text-[10px] text-[#1B1814]/60 mt-1 tabular-nums">
                    {preset.ratio} · {preset.platform}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="h-[38px] bg-[#1B1814] text-white flex items-center justify-between px-5 sm:px-10 font-mono text-[10px] tracking-[0.12em] uppercase shrink-0">
        <span>Phân Cảnh VN — Trình biên tập bảng phân cảnh</span>
        <span>{projects.length} dự án đã lưu</span>
      </footer>
    </div>
  );
};
