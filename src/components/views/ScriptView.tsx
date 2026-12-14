import React, { useState } from 'react';
import {
  AlignLeft,
  Check,
  FileText,
  GripVertical,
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
  { id: 'action', label: 'Hành động', icon: <AlignLeft className="w-4 h-4" />, hint: 'Mô tả hình ảnh & chuyển động' },
  { id: 'dialogue', label: 'Thoại', icon: <MessageSquare className="w-4 h-4" />, hint: 'Lời nói nhân vật' },
  { id: 'caption', label: 'Chú thích', icon: <Subtitles className="w-4 h-4" />, hint: 'Chữ hiển thị trên màn hình' },
  { id: 'note', label: 'Ghi chú', icon: <StickyNote className="w-4 h-4" />, hint: 'Ghi chú sản xuất nội bộ' },
  { id: 'lyric', label: 'Lời bài hát', icon: <Music className="w-4 h-4" />, hint: 'Âm nhạc & lời hát' },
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

  return (
    <div className="relative flex flex-col flex-1 min-h-0 bg-[#F5F6F8]">
      <div className="flex-1 overflow-y-auto studio-scroll px-4 sm:px-6 py-5 pb-24">
        <div className="max-w-3xl mx-auto space-y-6">
          {/* Action Row (matching screenshot 6!) */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <h2 className="text-lg font-bold text-[#14171A]">Kịch bản</h2>
              <p className="text-xs text-neutral-500">
                {project.scenes.length} phân cảnh · {project.shots.length} cảnh quay
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={onAddScene}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-black/15 hover:bg-neutral-50 rounded-xl transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Phân cảnh mới
              </button>
              <button
                onClick={onOpenImport}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#14171A] text-white hover:bg-neutral-800 rounded-xl transition-colors whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" />
                Nhập kịch bản
              </button>
            </div>
          </div>

          {/* Scenes & Shots */}
          {project.scenes.map((scene, sIdx) => {
            const sceneShots = project.shots.filter((sh) => sh.sceneId === scene.id);
            return (
              <div key={scene.id} className="space-y-3">
                <div className="flex items-center gap-2 group">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#2D333B] text-white text-xs font-mono tabular-nums font-semibold shrink-0">
                    {sIdx + 1}
                  </span>
                  <input
                    type="text"
                    value={scene.title}
                    onChange={(e) => onUpdateSceneTitle(scene.id, e.target.value)}
                    placeholder="PHÂN CẢNH CHƯA ĐẶT TÊN"
                    className="flex-1 bg-transparent text-sm font-semibold text-neutral-700 focus:text-neutral-900 outline-none uppercase tracking-wide"
                  />
                  {project.scenes.length > 1 && (
                    <button
                      onClick={() => onDeleteScene(scene.id)}
                      className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-neutral-400 hover:text-red-600 hover:bg-red-50 transition-all"
                      title="Xóa phân cảnh"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="space-y-2.5">
                  {sceneShots.map((shot) => {
                    const globalIdx = project.shots.findIndex((x) => x.id === shot.id);
                    return (
                      <div
                        key={shot.id}
                        className="bg-white rounded-xl border border-black/[0.08] p-3 sm:p-4 shadow-[0_1px_3px_rgba(0,0,0,0.03)] space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2 pb-2 border-b border-black/[0.05]">
                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-neutral-100 text-neutral-700 text-xs font-mono tabular-nums font-semibold">
                              <GripVertical className="w-3 h-3 text-neutral-400" />
                              {globalIdx + 1}
                            </span>
                            <span className="text-[11px] text-neutral-500">
                              {shot.elements.length} phần tử vector · {shot.properties.duration}s
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => onEditShotCanvas(shot.id)}
                              className="text-xs font-medium text-violet-700 hover:bg-violet-50 px-2.5 py-1 rounded-md transition-colors whitespace-nowrap"
                            >
                              Mở Canvas
                            </button>
                            {project.shots.length > 1 && (
                              <button
                                onClick={() => onDeleteShot(shot.id)}
                                className="p-1.5 rounded-md text-neutral-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                                title="Xóa cảnh quay"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Script lines */}
                        <div className="space-y-2">
                          {shot.scriptLines.map((line) => {
                            const meta = getLineMeta(line.type);
                            return (
                              <div key={line.id} className="flex items-start gap-2 group/line">
                                <button
                                  onClick={() =>
                                    setLineTypePicker({
                                      shotId: shot.id,
                                      lineId: line.id,
                                      currentType: line.type,
                                    })
                                  }
                                  className="mt-1 inline-flex items-center gap-1 px-2 py-1 rounded-md bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-[11px] font-medium shrink-0 transition-colors whitespace-nowrap"
                                  title="Đổi loại dòng"
                                >
                                  {meta.icon}
                                  <span className="hidden sm:inline">{meta.label}</span>
                                </button>
                                <div className="flex-1 min-w-0 space-y-1">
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
                                      className="w-40 text-[11px] font-bold uppercase tracking-wider text-violet-700 bg-transparent outline-none placeholder:text-neutral-400"
                                    />
                                  )}
                                  <textarea
                                    rows={Math.max(1, Math.ceil((line.text.length || 1) / 68))}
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
                                    className={`w-full text-sm bg-transparent resize-none outline-none leading-relaxed ${
                                      line.type === 'note'
                                        ? 'italic text-neutral-500'
                                        : line.type === 'caption'
                                          ? 'font-semibold text-neutral-800'
                                          : 'text-neutral-900'
                                    }`}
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
                                    className="opacity-0 group-hover/line:opacity-100 p-1 rounded text-neutral-400 hover:text-red-500 transition-opacity"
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
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-neutral-500 hover:text-neutral-900 pt-1"
                          >
                            <Plus className="w-3 h-3" />
                            Thêm dòng thoại / ghi chú
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex justify-center pt-1">
                  <button
                    onClick={() => onAddShot(scene.id)}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-white border border-black/10 hover:border-black/25 text-xs font-medium text-neutral-700 shadow-sm transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Thêm cảnh quay
                  </button>
                </div>
              </div>
            );
          })}

          {project.shots.length === 0 && (
            <div className="text-center py-12 text-sm text-neutral-500">
              <FileText className="w-8 h-8 mx-auto mb-2 text-neutral-300" />
              Chưa có nội dung kịch bản.
            </div>
          )}
        </div>
      </div>

      {/* Bottom Sheet: Line Type Picker (matching screenshot 6!) */}
      {lineTypePicker && (
        <div
          className="fixed inset-0 z-50 bg-black/35 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setLineTypePicker(null)}
        >
          <div
            className="w-full sm:max-w-sm bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-black/[0.06]">
              <span className="text-sm font-bold text-[#14171A]">Loại dòng kịch bản</span>
              <button
                onClick={() => setLineTypePicker(null)}
                className="p-1 rounded-full hover:bg-neutral-100"
              >
                <X className="w-4 h-4 text-neutral-500" />
              </button>
            </div>
            <div className="p-2">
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
                    className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl text-left transition-colors ${
                      active ? 'bg-violet-50 text-violet-900' : 'hover:bg-neutral-50 text-neutral-800'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className={active ? 'text-violet-700' : 'text-neutral-500'}>
                        {lt.icon}
                      </span>
                      <div>
                        <div className="text-sm font-semibold">{lt.label}</div>
                        <div className="text-[11px] text-neutral-500">{lt.hint}</div>
                      </div>
                    </div>
                    {active && <Check className="w-4 h-4 text-violet-700" />}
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
