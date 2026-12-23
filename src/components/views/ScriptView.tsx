import React, { useState } from 'react';
import {
  AlignLeft,
  Check,
  ExternalLink,
  FileText,
  Heart,
  MessageSquare,
  Music,
  Plus,
  StickyNote,
  Subtitles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { LineType, Project, Shot } from '../../types/storyboard';
import { createId } from '../../data/presets';

const LINE_TYPES: { id: LineType; label: string; icon: React.ReactNode; hint: string }[] = [
  { id: 'action', label: 'Hành động', icon: <AlignLeft className="w-3 h-3" />, hint: 'Mô tả hình ảnh & chuyển động' },
  { id: 'dialogue', label: 'Thoại', icon: <MessageSquare className="w-3 h-3" />, hint: 'Lời nói nhân vật' },
  { id: 'caption', label: 'Chú thích', icon: <Subtitles className="w-3 h-3" />, hint: 'Chữ hiển thị trên màn hình' },
  { id: 'note', label: 'Ghi chú', icon: <StickyNote className="w-3 h-3" />, hint: 'Ghi chú sản xuất nội bộ' },
  { id: 'lyric', label: 'Lời bài hát', icon: <Music className="w-3 h-3" />, hint: 'Âm nhạc & lời hát' },
];

interface ScriptViewProps {
  project: Project;
  onOpenImport: () => void;
  onEditShotCanvas: (shotId: string) => void;
  onAddShot: (sceneId?: string) => void;
  onAddScene: () => void;
  onUpdateSceneTitle: (sceneId: string, title: string) => void;
  onDeleteScene: (sceneId: string) => void;
  onUpdateShot: (shotId: string, updater: (shot: Shot) => Shot) => void;
  onDeleteShot: (shotId: string) => void;
}

export const ScriptView: React.FC<ScriptViewProps> = ({
  project,
  onOpenImport,
  onEditShotCanvas,
  onAddShot,
  onAddScene,
  onUpdateSceneTitle,
  onDeleteScene,
  onUpdateShot,
  onDeleteShot,
}) => {
  const [lineTypePicker, setLineTypePicker] = useState<{
    shotId: string;
    lineId: string;
    currentType: LineType;
  } | null>(null);

  const getLineMeta = (type: LineType) =>
    LINE_TYPES.find((t) => t.id === type) || LINE_TYPES[0];

  const pad2 = (n: number) => String(n).padStart(2, '0');

  return (
    <div className="relative flex flex-col flex-1 min-h-0 ledger-grid">
      <div className="flex-1 overflow-y-auto studio-scroll px-3.5 sm:px-10 lg:px-12 py-5 sm:py-10 pb-20 flex justify-center">
        <div className="w-full max-w-[1080px] flex flex-col gap-7 sm:gap-10">
          {/* Script Hero Metadata Strip */}
          <section className="border-2 border-[#363644] bg-[#1a1a1f] px-4 sm:px-8 py-4 sm:py-6 shadow-[5px_5px_0_#000000] flex flex-wrap items-end justify-between gap-4 sm:gap-6">
            <div>
              <h1 className="font-serif text-[2.2rem] sm:text-[2.75rem] font-normal leading-[0.95] tracking-[-0.03em] text-white">
                Kịch bản
              </h1>
              <div className="font-mono text-[11px] sm:text-[0.72rem] tracking-[0.12em] uppercase text-white/55 mt-2 tabular-nums">
                {project.scenes.length} phân cảnh · {project.shots.length} cảnh quay
              </div>
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              <button
                onClick={onAddScene}
                className="btn-ink-outline inline-flex items-center gap-2 px-4 sm:px-[18px] h-[40px] font-mono text-[11px] sm:text-xs font-bold tracking-[0.06em] uppercase whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                Phân cảnh mới
              </button>
              <button
                onClick={onOpenImport}
                className="btn-ink-solid inline-flex items-center gap-2 px-4 sm:px-[18px] h-[40px] font-mono text-[11px] sm:text-xs font-bold tracking-[0.06em] uppercase whitespace-nowrap cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 stroke-[2.5]" />
                Nhập kịch bản
              </button>
            </div>
          </section>

          {/* Scenes & Shot Slate Cards */}
          {project.scenes.map((scene, sIdx) => {
            const sceneShots = project.shots.filter((sh) => sh.sceneId === scene.id);
            return (
              <section key={scene.id} className="flex flex-col gap-5">
                <div className="flex items-center gap-3 sm:gap-4 border-b-2 border-[#363644] pb-3 group">
                  <span className="font-mono text-xs sm:text-[0.82rem] font-bold bg-white text-[#121214] px-3 py-1 shadow-[2px_2px_0_#000000] whitespace-nowrap shrink-0 tabular-nums">
                    PHÂN CẢNH {pad2(sIdx + 1)}
                  </span>
                  <input
                    type="text"
                    value={scene.title}
                    onChange={(e) => onUpdateSceneTitle(scene.id, e.target.value)}
                    placeholder="PHÂN CẢNH CHƯA ĐẶT TÊN"
                    className="flex-1 min-w-0 font-serif text-lg sm:text-[1.45rem] font-semibold tracking-[-0.01em] uppercase text-white bg-transparent border-none outline-none placeholder:text-white/30"
                  />
                  {project.scenes.length > 1 && (
                    <button
                      onClick={() => onDeleteScene(scene.id)}
                      className="text-white/40 hover:text-red-400 p-1.5 transition-colors cursor-pointer shrink-0"
                      title="Xóa phân cảnh"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {scene.synopsis && (
                  <p className="font-serif italic text-sm text-white/60 -mt-2 px-1">
                    {scene.synopsis}
                  </p>
                )}

                <div className="flex flex-col gap-4">
                  {sceneShots.map((shot) => {
                    const globalIdx = project.shots.findIndex((x) => x.id === shot.id);
                    return (
                      <article
                        key={shot.id}
                        className="bg-[#1a1a1f] border-2 border-[#363644] shadow-[4px_4px_0_#000000] grid grid-cols-1 md:grid-cols-[220px_1fr]"
                      >
                        {/* Left Slate Sidebar */}
                        <div className="bg-[#141418] md:border-r-2 border-b-2 md:border-b-0 border-[#363644] p-4 sm:p-5 flex flex-col min-[420px]:flex-row md:flex-col items-stretch min-[420px]:items-center md:items-stretch justify-between gap-3 sm:gap-4">
                          <div className="min-w-0">
                            <div className="flex items-baseline gap-2">
                              <span className="inline-flex items-center justify-center px-2.5 py-0.5 bg-white text-[#121214] font-mono text-xl sm:text-[1.7rem] font-bold leading-none tabular-nums shadow-[2px_2px_0_#000000]">
                                #{pad2(globalIdx + 1)}
                              </span>
                              <span className="font-mono text-[10px] tracking-[0.1em] uppercase text-white/50">
                                CẢNH QUAY
                              </span>
                            </div>
                            <div className="font-mono text-[11px] text-white/55 leading-relaxed mt-2.5 md:pt-2.5 md:border-t md:border-dashed md:border-[#363644] tabular-nums">
                              {shot.elements.length} hình minh họa
                              <span className="hidden md:inline"><br /></span>
                              <span className="md:hidden"> · </span>
                              Thời lượng: {shot.properties.duration.toFixed(1)} giây
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0 md:mt-4">
                            <button
                              onClick={() => onEditShotCanvas(shot.id)}
                              className="btn-ink-outline flex-1 inline-flex items-center justify-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.05em] px-3 h-9 whitespace-nowrap cursor-pointer"
                            >
                              Mở bàn dựng
                              <ExternalLink className="w-3 h-3" />
                            </button>
                            {project.shots.length > 1 && (
                              <button
                                onClick={() => onDeleteShot(shot.id)}
                                className="w-9 h-9 border-[1.5px] border-[#363644] bg-[#1c1c24] text-white/50 hover:text-red-400 hover:border-red-400/70 inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
                                title="Xóa cảnh quay"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Right Script Lines Body */}
                        <div className="p-5 sm:px-[26px] sm:py-[22px] flex flex-col gap-[18px] min-w-0">
                          {shot.scriptLines.map((line) => {
                            const meta = getLineMeta(line.type);
                            return (
                              <div key={line.id} className="flex items-start gap-3 sm:gap-4 group/line">
                                <button
                                  onClick={() =>
                                    setLineTypePicker({
                                      shotId: shot.id,
                                      lineId: line.id,
                                      currentType: line.type,
                                    })
                                  }
                                  className="mt-0.5 inline-flex items-center gap-1.5 px-2.5 py-1 border-[1.5px] border-[#363644] bg-[#1c1c24] hover:bg-[#252530] hover:border-white/70 font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-white/85 w-[42px] sm:w-[118px] justify-center sm:justify-start shrink-0 transition-colors cursor-pointer whitespace-nowrap"
                                  title="Đổi loại dòng"
                                >
                                  {meta.icon}
                                  <span className="hidden sm:inline truncate">{meta.label}</span>
                                </button>
                                <div className="flex-1 min-w-0">
                                  {line.type === 'dialogue' && (
                                    <input
                                      type="text"
                                      value={line.speaker || ''}
                                      onChange={(e) =>
                                        onUpdateShot(shot.id, (prev) => ({
                                          ...prev,
                                          scriptLines: prev.scriptLines.map((l) =>
                                            l.id === line.id ? { ...l, speaker: e.target.value } : l
                                          ),
                                        }))
                                      }
                                      placeholder="TÊN NHÂN VẬT"
                                      className="font-mono text-xs font-bold tracking-[0.12em] uppercase text-white bg-transparent border-none outline-none block mb-1 w-full max-w-xs placeholder:text-white/30"
                                    />
                                  )}
                                  <textarea
                                    rows={Math.max(1, Math.ceil((line.text.length || 1) / 62))}
                                    value={line.text}
                                    onChange={(e) =>
                                      onUpdateShot(shot.id, (prev) => ({
                                        ...prev,
                                        scriptLines: prev.scriptLines.map((l) =>
                                          l.id === line.id ? { ...l, text: e.target.value } : l
                                        ),
                                      }))
                                    }
                                    placeholder={
                                      line.type === 'dialogue'
                                        ? 'Nhập lời thoại...'
                                        : line.type === 'caption'
                                          ? 'Nhập chú thích hiển thị...'
                                          : 'Viết nội dung kịch bản...'
                                    }
                                    className={`w-full border-none outline-none bg-transparent resize-none ${
                                      line.type === 'note'
                                        ? 'font-serif italic text-[1.05rem] leading-[1.45] text-white/55'
                                        : line.type === 'caption'
                                          ? 'font-sans font-semibold text-[0.95rem] leading-[1.45] text-white/85'
                                          : 'font-serif text-[1.12rem] sm:text-[1.15rem] leading-[1.45] text-white/95'
                                    } placeholder:text-white/25`}
                                  />
                                </div>
                                {shot.scriptLines.length > 1 && (
                                  <button
                                    onClick={() =>
                                      onUpdateShot(shot.id, (prev) => ({
                                        ...prev,
                                        scriptLines: prev.scriptLines.filter((l) => l.id !== line.id),
                                      }))
                                    }
                                    className="p-1 text-white/20 group-hover/line:text-white/60 hover:!text-red-400 transition-colors cursor-pointer shrink-0"
                                    title="Xóa dòng"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            );
                          })}

                          <button
                            onClick={() =>
                              onUpdateShot(shot.id, (prev) => ({
                                ...prev,
                                scriptLines: [
                                  ...prev.scriptLines,
                                  { id: createId('line'), type: 'dialogue', speaker: '', text: '' },
                                ],
                              }))
                            }
                            className="self-start inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.08em] uppercase text-white/55 hover:text-white py-1 border-b border-dashed border-[#444455] hover:border-white transition-colors cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            Thêm dòng thoại / ghi chú
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>

                <div className="flex justify-center pt-2">
                  <button
                    onClick={() => onAddShot(scene.id)}
                    className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.1em] px-6 py-2.5 bg-[#1c1c24]/60 border-2 border-dashed border-[#444455] text-white/75 shadow-[3px_3px_0_rgba(0,0,0,0.4)] hover:border-white hover:text-white hover:bg-[#1f1f26] transition-all cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                    Thêm cảnh quay
                  </button>
                </div>
              </section>
            );
          })}

          {project.shots.length === 0 && (
            <div className="border-2 border-dashed border-[#363644] bg-[#1a1a1f] py-14 text-center font-mono text-xs uppercase tracking-[0.1em] text-white/50">
              <FileText className="w-8 h-8 mx-auto mb-3 text-white/25" />
              Chưa có nội dung kịch bản.
            </div>
          )}

          {(project.sourceUrl || project.attribution) && (
            <footer className="bg-[#181820] border-2 border-[#363644] shadow-[5px_5px_0_#000000] px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div className="space-y-2 max-w-2xl">
                <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-white/65">
                  <Heart className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  <span>Nguồn phim &amp; Lời tri ân tác giả</span>
                </div>
                {project.attribution && (
                  <p className="font-serif text-sm sm:text-[15px] text-white/85 leading-relaxed">
                    {project.attribution}
                  </p>
                )}
              </div>
              {project.sourceUrl && (
                <a
                  href={project.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-ink-outline inline-flex items-center gap-2 px-4 py-2.5 font-mono text-[11px] font-bold uppercase tracking-[0.06em] shrink-0 self-start sm:self-center"
                >
                  <span>Xem nguồn tham chiếu</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </footer>
          )}
        </div>
      </div>

      {/* Line Type Picker Modal */}
      {lineTypePicker && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setLineTypePicker(null)}
        >
          <div
            className="w-full sm:max-w-sm bg-[#181820] border-2 border-[#363644] shadow-[6px_6px_0_#000000] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b-2 border-[#363644] bg-[#141418]">
              <span className="font-mono text-xs font-bold uppercase tracking-[0.08em] text-white">
                Loại dòng kịch bản
              </span>
              <button
                onClick={() => setLineTypePicker(null)}
                className="w-7 h-7 border-[1.5px] border-[#363644] bg-[#1c1c24] text-white/80 hover:bg-white hover:text-[#121214] inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="p-2 space-y-1">
              {LINE_TYPES.map((lt) => {
                const active = lt.id === lineTypePicker.currentType;
                return (
                  <button
                    key={lt.id}
                    onClick={() => {
                      onUpdateShot(lineTypePicker.shotId, (prev) => ({
                        ...prev,
                        scriptLines: prev.scriptLines.map((l) =>
                          l.id === lineTypePicker.lineId ? { ...l, type: lt.id } : l
                        ),
                      }));
                      setLineTypePicker(null);
                    }}
                    className={`w-full flex items-center justify-between gap-3 px-4 py-3 text-left transition-colors cursor-pointer border ${
                      active
                        ? 'bg-white text-[#121214] border-white'
                        : 'border-transparent hover:bg-[#252530] text-white/85'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className={active ? 'text-[#121214]' : 'text-white/60'}>
                        {lt.icon}
                      </span>
                      <div>
                        <div className="font-mono text-xs font-bold uppercase tracking-[0.05em]">
                          {lt.label}
                        </div>
                        <div className={`text-[11px] mt-0.5 ${active ? 'text-[#121214]/70' : 'text-white/45'}`}>
                          {lt.hint}
                        </div>
                      </div>
                    </div>
                    {active && <Check className="w-4 h-4 text-[#121214] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
