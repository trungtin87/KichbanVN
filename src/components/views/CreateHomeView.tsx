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

interface CreateHomeViewProps {
  projects: Project[];
  onOpenProject: (projectId: string, startView?: 'storyboard' | 'canvas') => void;
  onCreateBlank: (width: number, height: number, style: LookStyle, title?: string) => void;
  onCreateFromText: (text: string, style: LookStyle) => void;
  onOpenImport: () => void;
  onDuplicateProject: (projectId: string) => void;
  onDeleteProject: (projectId: string) => void;
}

/**
 * Hand-drawn black-and-white vector faces cluster banner inspired by StoryTribe's Create screen.
 */
const FacesBannerSvg: React.FC = () => (
  <svg viewBox="0 0 360 92" className="w-64 sm:w-72 h-auto mx-auto" fill="none">
    {/* Little idea bulb */}
    <g stroke="#14171A" strokeWidth="1.8" strokeLinecap="round">
      <circle cx="28" cy="36" r="8" fill="#FFFFFF" />
      <line x1="25" y1="46" x2="31" y2="46" />
      <line x1="28" y1="20" x2="28" y2="24" />
      <line x1="15" y1="27" x2="18" y2="30" />
      <line x1="12" y1="39" x2="16" y2="39" />
    </g>
    {/* Face 1: Jim with glasses */}
    <g transform="translate(46, 18)">
      <ellipse cx="28" cy="34" rx="22" ry="26" fill="#FFFFFF" stroke="#14171A" strokeWidth="2.4" />
      <path d="M6 28 C4 4, 24 0, 32 4 C46 2, 54 12, 50 28 C44 16, 32 14, 26 22 C18 14, 10 18, 6 28 Z" fill="#FFFFFF" stroke="#14171A" strokeWidth="2.2" />
      <rect x="12" y="28" width="13" height="10" rx="2.5" stroke="#14171A" strokeWidth="2" />
      <rect x="30" y="28" width="13" height="10" rx="2.5" stroke="#14171A" strokeWidth="2" />
      <line x1="25" y1="33" x2="30" y2="33" stroke="#14171A" strokeWidth="2" />
      <circle cx="18.5" cy="33" r="1.8" fill="#14171A" />
      <circle cx="36.5" cy="33" r="1.8" fill="#14171A" />
      <path d="M22 47 Q28 52 34 47" stroke="#14171A" strokeWidth="2" strokeLinecap="round" />
    </g>
    {/* Face 2: Long hair relaxed */}
    <g transform="translate(94, 16)">
      <path d="M6 34 C0 6, 20 2, 34 4 C48 6, 54 20, 50 48 L4 48 Z" fill="#14171A" />
      <ellipse cx="28" cy="34" rx="19" ry="24" fill="#FFFFFF" stroke="#14171A" strokeWidth="2.4" />
      <path d="M16 32 Q20 35 24 32 M32 32 Q36 35 40 32" stroke="#14171A" strokeWidth="2" strokeLinecap="round" />
      <path d="M23 45 Q28 49 33 45" stroke="#14171A" strokeWidth="2" strokeLinecap="round" />
    </g>
    {/* Face 3: Bearded glasses */}
    <g transform="translate(138, 22)">
      <ellipse cx="26" cy="30" rx="21" ry="25" fill="#FFFFFF" stroke="#14171A" strokeWidth="2.4" />
      <path d="M6 30 C4 48, 20 58, 26 58 C36 58, 48 48, 46 30 C42 40, 34 42, 26 40 C18 42, 10 40, 6 30 Z" fill="#FFFFFF" stroke="#14171A" strokeWidth="2" />
      <rect x="12" y="24" width="12" height="10" rx="2" stroke="#14171A" strokeWidth="2" />
      <rect x="28" y="24" width="12" height="10" rx="2" stroke="#14171A" strokeWidth="2" />
      <circle cx="18" cy="29" r="1.6" fill="#14171A" />
      <circle cx="34" cy="29" r="1.6" fill="#14171A" />
      <path d="M20 44 Q26 47 32 44" stroke="#14171A" strokeWidth="2" strokeLinecap="round" />
    </g>
    {/* Face 4: Smile bob */}
    <g transform="translate(182, 18)">
      <path d="M4 32 C2 6, 22 0, 38 6 C50 12, 54 34, 48 54 L6 54 Z" fill="#14171A" />
      <ellipse cx="27" cy="35" rx="19" ry="23" fill="#FFFFFF" stroke="#14171A" strokeWidth="2.3" />
      <circle cx="20" cy="32" r="2" fill="#14171A" />
      <circle cx="34" cy="32" r="2" fill="#14171A" />
      <path d="M20 44 Q27 51 34 44" stroke="#14171A" strokeWidth="2" strokeLinecap="round" />
    </g>
    {/* Face 5: Sunglasses bun */}
    <g transform="translate(226, 14)">
      <circle cx="44" cy="14" r="10" fill="#14171A" />
      <path d="M8 32 C6 8, 48 4, 50 32 L50 56 L6 56 Z" fill="#14171A" />
      <ellipse cx="28" cy="36" rx="19" ry="23" fill="#FFFFFF" stroke="#14171A" strokeWidth="2.3" />
      <path d="M12 31 H26 V37 Q19 42 12 37 Z" fill="#14171A" />
      <path d="M30 31 H44 V37 Q37 42 30 37 Z" fill="#14171A" />
      <line x1="26" y1="33" x2="30" y2="33" stroke="#14171A" strokeWidth="2.2" />
      <path d="M21 48 Q28 53 35 48" stroke="#14171A" strokeWidth="2" strokeLinecap="round" />
    </g>
    {/* Little music note bubble */}
    <g transform="translate(284, 34)">
      <ellipse cx="22" cy="16" rx="18" ry="12" fill="#14171A" />
      <polygon points="8,24 2,31 14,27" fill="#14171A" />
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
    <div className="min-h-screen bg-[#F5F6F8] flex flex-col">
      {/* Minimal clean top bar */}
      <header className="sticky top-0 z-30 h-14 px-6 bg-white/95 backdrop-blur border-b border-black/[0.06] flex items-center justify-between gap-8">
        <span className="text-lg font-bold tracking-tight text-[#14171A] whitespace-nowrap shrink-0">
          InkBoard
        </span>
        <nav className="hidden sm:flex items-center gap-6 text-sm font-medium text-neutral-600">
          <a href="#create" className="hover:text-[#14171A] whitespace-nowrap shrink-0">
            Tạo mới
          </a>
          <a href="#projects" className="hover:text-[#14171A] whitespace-nowrap shrink-0">
            Dự án
          </a>
          <a href="#templates" className="hover:text-[#14171A] whitespace-nowrap shrink-0">
            Kích thước
          </a>
        </nav>
        <button
          onClick={() => onCreateBlank(1280, 720, selectedStyle)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#14171A] hover:bg-neutral-800 rounded-xl transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Dự án mới
        </button>
      </header>

      <main className="flex-1 px-4 sm:px-6 py-8 sm:py-12 max-w-4xl w-full mx-auto space-y-12">
        {/* Hero Create Section (matching screenshot 11!) */}
        <section id="create" className="space-y-6">
          <div className="text-center space-y-3">
            <FacesBannerSvg />
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#14171A] text-balance">
              Hôm nay bạn muốn tạo gì?
            </h1>
            <p className="text-sm text-neutral-600 max-w-lg mx-auto">
              Dựng phân cảnh storyboard bằng nhân vật vector nét mực vẽ tay, xoay góc thân, góc đầu và xuất hình ảnh tức thì.
            </p>
          </div>

          {/* Look / Style Selector */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs px-1">
              <span className="font-semibold text-neutral-700">Chọn nét vẽ</span>
              <span className="text-neutral-500">
                Phong cách: <strong className="text-[#14171A]">{LOOK_STYLES.find((s) => s.id === selectedStyle)?.label}</strong>
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {LOOK_STYLES.map((st) => {
                const active = selectedStyle === st.id;
                return (
                  <button
                    key={st.id}
                    onClick={() => setSelectedStyle(st.id)}
                    className={`relative flex flex-col items-start p-3.5 rounded-2xl border text-left transition-all bg-white ${
                      active
                        ? 'border-[#14171A] ring-1 ring-[#14171A] shadow-sm'
                        : 'border-black/[0.08] hover:border-black/25'
                    }`}
                  >
                    {active && (
                      <span className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full bg-[#14171A] text-white flex items-center justify-center">
                        <Check className="w-3 h-3" />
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
                    <span className="text-xs font-bold text-[#14171A]">{st.label}</span>
                    <span className="text-[11px] text-neutral-500 mt-0.5 line-clamp-1">{st.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Story Idea / Quick Breakdown Box */}
          <div className="bg-white rounded-2xl border border-black/[0.08] shadow-[0_4px_24px_rgba(0,0,0,0.04)] p-4 sm:p-5 space-y-4">
            <textarea
              rows={4}
              value={storyIdea}
              onChange={(e) => setStoryIdea(e.target.value)}
              placeholder="Bắt đầu với ý tưởng câu chuyện, từng phân cảnh hoặc dán toàn bộ kịch bản vào đây. Các đoạn cách dòng sẽ được tách thành từng cảnh quay..."
              className="w-full text-sm sm:text-base text-[#14171A] placeholder:text-neutral-400 bg-transparent outline-none resize-none leading-relaxed"
            />
            <div className="flex items-center justify-between gap-3 flex-wrap pt-2 border-t border-black/[0.05]">
              <button
                onClick={onOpenImport}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-black/15 hover:bg-neutral-50 rounded-xl transition-colors"
              >
                <FileUp className="w-3.5 h-3.5" />
                Tải kịch bản lên
              </button>
              <button
                onClick={handleBreakdown}
                disabled={!storyIdea.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-[#14171A] text-white hover:bg-neutral-800 disabled:bg-neutral-200 disabled:text-neutral-500 transition-colors"
              >
                Tách phân cảnh
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="text-center">
            <button
              onClick={() => onCreateBlank(1280, 720, selectedStyle)}
              className="text-sm font-medium text-neutral-700 hover:text-[#14171A] underline underline-offset-4 decoration-neutral-400 hover:decoration-[#14171A]"
            >
              Tự tạo thủ công từ canvas trống
            </button>
          </div>
        </section>

        {/* Saved Projects Shelf */}
        <section id="projects" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#14171A] flex items-center gap-2">
              <FolderOpen className="w-4 h-4 text-neutral-500" />
              Dự án đã lưu ({projects.length})
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {projects.map((proj) => {
              const firstShot = proj.shots[0];
              const stroke = LOOK_STYLES.find((s) => s.id === proj.style)?.stroke || '#14171A';
              return (
                <div
                  key={proj.id}
                  onClick={() => onOpenProject(proj.id, 'storyboard')}
                  className="group bg-white rounded-2xl border border-black/[0.08] hover:border-black/25 overflow-hidden cursor-pointer shadow-[0_1px_4px_rgba(0,0,0,0.03)] hover:shadow-md transition-all flex flex-col"
                >
                  <div className="bg-neutral-100 border-b border-black/[0.06] overflow-hidden">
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
                  <div className="p-3.5 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-[#14171A] truncate">
                        {proj.title || 'Chưa có tiêu đề'}
                      </h3>
                      <div className="text-[11px] text-neutral-500 mt-0.5 tabular-nums">
                        {proj.shots.length} cảnh quay · {proj.canvasWidth}×{proj.canvasHeight}
                      </div>
                    </div>
                    <div
                      className="flex items-center gap-0.5 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        onClick={() => onDuplicateProject(proj.id)}
                        className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-800 hover:bg-neutral-100"
                        title="Nhân bản"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      {projects.length > 1 && (
                        <button
                          onClick={() => onDeleteProject(proj.id)}
                          className="p-1.5 rounded-lg text-neutral-400 hover:text-red-600 hover:bg-red-50"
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

        {/* Format Templates Grid (matching screenshot 8!) */}
        <section id="templates" className="space-y-4">
          <h2 className="text-base font-bold text-[#14171A]">
            Bắt đầu nhanh theo tỷ lệ khung hình
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
            {CANVAS_PRESETS.map((preset) => {
              const isPortrait = preset.height > preset.width;
              const isSquare = preset.height === preset.width;
              return (
                <button
                  key={preset.id}
                  onClick={() =>
                    onCreateBlank(preset.width, preset.height, selectedStyle, preset.label)
                  }
                  className="group flex flex-col items-center p-4 rounded-2xl bg-white border border-black/[0.06] hover:border-black/25 hover:shadow-sm transition-all text-center"
                >
                  <div className="w-full h-24 flex items-center justify-center mb-3">
                    <div
                      className="rounded-lg border border-black/10 shadow-sm flex flex-col overflow-hidden bg-white transition-transform group-hover:scale-105"
                      style={{
                        width: isPortrait ? '50px' : isSquare ? '68px' : '84px',
                        height: isPortrait ? '82px' : isSquare ? '68px' : '58px',
                      }}
                    >
                      <div
                        className="flex-1"
                        style={{ backgroundColor: preset.previewColor }}
                      />
                      <div className="h-3.5 bg-white border-t border-black/[0.06] px-1.5 flex items-center gap-1">
                        <div className="w-1.5 h-1.5 rounded-full bg-black/20" />
                        <div className="h-1 flex-1 rounded bg-black/10" />
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-[#14171A]">{preset.label}</span>
                  <span className="text-[11px] text-neutral-500 mt-0.5 tabular-nums">
                    {preset.ratio} · {preset.platform}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
};
