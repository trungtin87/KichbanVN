import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Copy,
  FilePlus2,
  GripVertical,
  LayoutGrid,
  PenSquare,
  Plus,
  ScrollText,
  Trash2,
} from 'lucide-react';
import { Project, Shot, StoryboardLayout } from '../../types/storyboard';
import {
  CAMERA_ANGLES,
  CAMERA_MOVEMENTS,
  LOOK_STYLES,
  SHOT_SIZES,
} from '../../data/presets';
import { ShotArtboardPreview } from '../canvas/ShotArtboardPreview';

interface StoryboardViewProps {
  project: Project;
  activeShotId: string;
  layout: StoryboardLayout;
  onChangeLayout: (layout: StoryboardLayout) => void;
  onSelectShot: (shotId: string) => void;
  onEditShot: (shotId: string) => void;
  onAddShot: (sceneId?: string) => void;
  onDuplicateShot: (shotId: string) => void;
  onDeleteShot: (shotId: string) => void;
  onUpdateShot: (shotId: string, updater: (shot: Shot) => Shot) => void;
  onUpdateSceneTitle: (sceneId: string, title: string) => void;
  onToggleSceneCollapse: (sceneId: string) => void;
  onReorderShots: (fromId: string, toId: string) => void;
}

const pad2 = (n: number) => String(n).padStart(2, '0');

export const StoryboardView: React.FC<StoryboardViewProps> = ({
  project,
  activeShotId,
  layout,
  onChangeLayout,
  onSelectShot,
  onEditShot,
  onAddShot,
  onDuplicateShot,
  onDeleteShot,
  onUpdateShot,
  onUpdateSceneTitle,
  onToggleSceneCollapse,
  onReorderShots,
}) => {
  const [dragShotId, setDragShotId] = useState<string | null>(null);
  const [openPropShotId, setOpenPropShotId] = useState<string | null>(null);
  const lookStroke = LOOK_STYLES.find((s) => s.id === project.style)?.stroke || '#1B1814';

  return (
    <div className="relative flex flex-col flex-1 min-h-0 ledger-grid">
      {/* Segmented Toggle: Đọc | Ô lưới */}
      <div className="flex items-center justify-center py-4 px-4 shrink-0">
        <div className="inline-flex items-center bg-white border-[1.5px] border-[#1B1814] shadow-[2px_2px_0_#1B1814]">
          <button
            onClick={() => onChangeLayout('read')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.08em] transition-colors whitespace-nowrap cursor-pointer ${
              layout === 'read'
                ? 'bg-[#1B1814] text-white'
                : 'text-[#1B1814] hover:bg-[#F2EFE9]'
            }`}
          >
            <ScrollText className="w-3.5 h-3.5" />
            Đọc
          </button>
          <button
            onClick={() => onChangeLayout('tiles')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 border-l-[1.5px] border-[#1B1814] font-mono text-[11px] font-bold uppercase tracking-[0.08em] transition-colors whitespace-nowrap cursor-pointer ${
              layout === 'tiles'
                ? 'bg-[#1B1814] text-white'
                : 'text-[#1B1814] hover:bg-[#F2EFE9]'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            Ô lưới
          </button>
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto studio-scroll px-3.5 sm:px-10 pb-28">
        {layout === 'tiles' ? (
          <div className="max-w-[1080px] mx-auto">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5 sm:gap-5">
              {project.shots.map((shot, idx) => {
                const active = shot.id === activeShotId;
                return (
                  <div
                    key={shot.id}
                    draggable
                    onDragStart={() => setDragShotId(shot.id)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragShotId && dragShotId !== shot.id) {
                        onReorderShots(dragShotId, shot.id);
                      }
                      setDragShotId(null);
                    }}
                    onClick={() => onSelectShot(shot.id)}
                    onDoubleClick={() => onEditShot(shot.id)}
                    className="group flex flex-col cursor-pointer"
                  >
                    <div
                      className={`relative overflow-hidden bg-white border-[1.5px] transition-all ${
                        active
                          ? 'border-[#B23A22] shadow-[4px_4px_0_#B23A22]'
                          : 'border-[#1B1814] shadow-[3px_3px_0_rgba(27,24,20,0.15)] group-hover:shadow-[3px_3px_0_#1B1814]'
                      }`}
                    >
                      <ShotArtboardPreview
                        shot={shot}
                        canvasWidth={project.canvasWidth}
                        canvasHeight={project.canvasHeight}
                        strokeColor={lookStroke}
                      />
                    </div>
                    <div className="flex items-center justify-between mt-2.5 gap-2">
                      <span
                        className={`inline-flex items-center justify-center min-w-[34px] h-6 px-2 font-mono tabular-nums text-[11px] font-bold border border-[#1B1814] ${
                          active
                            ? 'bg-[#B23A22] text-white'
                            : 'bg-[#F2EFE9] text-[#1B1814]'
                        }`}
                      >
                        #{pad2(idx + 1)}
                      </span>
                      <span className="font-mono text-[11px] text-[#1B1814]/65 tabular-nums truncate">
                        {shot.properties.duration.toFixed(1)} giây
                        {shot.properties.shotSize ? ` · ${shot.properties.shotSize.split('(')[0].trim()}` : ''}
                      </span>
                    </div>
                  </div>
                );
              })}

              {/* Dashed "+ Cảnh quay mới" card */}
              <button
                onClick={() => onAddShot()}
                className="flex flex-col group text-left cursor-pointer"
              >
                <div
                  className="w-full border-[1.5px] border-dashed border-[#1B1814] bg-white/70 hover:bg-white shadow-[3px_3px_0_rgba(27,24,20,0.1)] hover:shadow-[3px_3px_0_#1B1814] flex items-center justify-center transition-all"
                  style={{ aspectRatio: `${project.canvasWidth} / ${project.canvasHeight}` }}
                >
                  <div className="w-10 h-10 border border-[#1B1814] group-hover:bg-[#1B1814] group-hover:text-white flex items-center justify-center text-[#1B1814] transition-colors">
                    <Plus className="w-5 h-5" />
                  </div>
                </div>
                <span className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-[#1B1814]/70 group-hover:text-[#B23A22] mt-2.5">
                  + Cảnh quay mới
                </span>
              </button>
            </div>
          </div>
        ) : (
          /* READ VIEW */
          <div className="max-w-3xl mx-auto space-y-10">
            {project.scenes.map((scene, sIdx) => {
              const sceneShots = project.shots.filter((sh) => sh.sceneId === scene.id);
              return (
                <div key={scene.id} className="space-y-5">
                  {/* Collapsible Scene Header */}
                  <div className="flex items-center gap-3 border-b-2 border-[#1B1814] pb-3">
                    <button
                      onClick={() => onToggleSceneCollapse(scene.id)}
                      className="w-7 h-7 border border-[#1B1814] bg-white hover:bg-[#F2EFE9] inline-flex items-center justify-center text-[#1B1814] shrink-0 cursor-pointer"
                    >
                      {scene.collapsed ? (
                        <ChevronRight className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>
                    <span className="font-mono text-xs font-bold bg-[#B23A22] text-white px-2.5 py-1 shadow-[2px_2px_0_#1B1814] whitespace-nowrap shrink-0 tabular-nums">
                      PHÂN CẢNH {pad2(sIdx + 1)}
                    </span>
                    <input
                      type="text"
                      value={scene.title}
                      onChange={(e) => onUpdateSceneTitle(scene.id, e.target.value)}
                      placeholder="PHÂN CẢNH CHƯA ĐẶT TÊN"
                      className="flex-1 min-w-0 font-serif text-lg sm:text-xl font-semibold text-[#1B1814] bg-transparent outline-none uppercase tracking-[-0.01em]"
                    />
                  </div>

                  {!scene.collapsed && (
                    <div className="space-y-5">
                      {sceneShots.map((shot) => {
                        const globalIdx = project.shots.findIndex((x) => x.id === shot.id);
                        const primaryLine = shot.scriptLines[0];
                        const propsOpen = openPropShotId === shot.id;
                        return (
                          <div
                            key={shot.id}
                            className="bg-white border-[1.5px] border-[#1B1814] shadow-[3px_3px_0_rgba(27,24,20,0.15)] overflow-hidden"
                          >
                            {/* Artboard Preview */}
                            <div
                              onClick={() => onEditShot(shot.id)}
                              className="relative cursor-pointer group border-b-[1.5px] border-[#1B1814]"
                            >
                              <ShotArtboardPreview
                                shot={shot}
                                canvasWidth={project.canvasWidth}
                                canvasHeight={project.canvasHeight}
                                strokeColor={lookStroke}
                              />
                              <div className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 bg-white border-[1.5px] border-[#1B1814] shadow-[2px_2px_0_#1B1814] font-mono tabular-nums text-xs font-bold text-[#1B1814]">
                                <GripVertical className="w-3 h-3 text-[#1B1814]/50" />
                                #{pad2(globalIdx + 1)}
                              </div>
                              <div className="absolute inset-0 bg-[#1B1814]/0 group-hover:bg-[#1B1814]/5 transition-colors flex items-center justify-center">
                                <span className="opacity-0 group-hover:opacity-100 transition-opacity px-4 py-2 bg-[#1B1814] text-white border-[1.5px] border-[#1B1814] shadow-[3px_3px_0_#B23A22] font-mono text-xs font-bold uppercase tracking-[0.06em]">
                                  Mở bàn dựng khung hình
                                </span>
                              </div>
                            </div>

                            {/* Inline Script Text */}
                            <div className="px-5 py-4 border-b border-dashed border-[#1B1814]/20">
                              <textarea
                                rows={2}
                                value={primaryLine?.text || ''}
                                onChange={(e) =>
                                  onUpdateShot(shot.id, (prev) => {
                                    const nextLines =
                                      prev.scriptLines.length > 0
                                        ? prev.scriptLines.map((l, i) =>
                                            i === 0 ? { ...l, text: e.target.value } : l
                                          )
                                        : [
                                            {
                                              id: `ln_${Date.now()}`,
                                              type: 'action' as const,
                                              text: e.target.value,
                                            },
                                          ];
                                    return { ...prev, scriptLines: nextLines };
                                  })
                                }
                                placeholder="Viết mô tả kịch bản cho cảnh quay này..."
                                className="w-full font-serif text-[1.1rem] text-[#1B1814] placeholder:text-[#1B1814]/35 bg-transparent resize-none outline-none leading-relaxed"
                              />
                            </div>

                            {/* Metadata Summary & + Property */}
                            <div className="px-5 py-3 bg-[#F2EFE9] flex items-center justify-between gap-2 flex-wrap">
                              <div className="flex items-center gap-2 font-mono text-[11px] text-[#1B1814]/70 flex-wrap tabular-nums">
                                <button
                                  onClick={() =>
                                    setOpenPropShotId((cur) => (cur === shot.id ? null : shot.id))
                                  }
                                  className="inline-flex items-center gap-1 text-[#1B1814] hover:text-[#B23A22] font-bold uppercase tracking-[0.06em] cursor-pointer"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                  Thuộc tính
                                </button>
                                {(shot.properties.shotSize ||
                                  shot.properties.cameraAngle ||
                                  shot.properties.duration) && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span>{shot.properties.duration.toFixed(1)} giây</span>
                                    {shot.properties.shotSize && (
                                      <>
                                        <span aria-hidden="true">·</span>
                                        <span>{shot.properties.shotSize}</span>
                                      </>
                                    )}
                                    {shot.properties.cameraAngle && (
                                      <>
                                        <span aria-hidden="true">·</span>
                                        <span>{shot.properties.cameraAngle}</span>
                                      </>
                                    )}
                                  </>
                                )}
                              </div>
                              <button
                                onClick={() => onEditShot(shot.id)}
                                className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-[#B23A22] hover:underline whitespace-nowrap cursor-pointer"
                              >
                                Vẽ khung hình →
                              </button>
                            </div>

                            {/* Expandable Properties Editor */}
                            {propsOpen && (
                              <div className="px-5 py-4 bg-[#F7F5F0] border-t-[1.5px] border-[#1B1814] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                <label className="space-y-1">
                                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#1B1814]/70">Cỡ cảnh</span>
                                  <select
                                    value={shot.properties.shotSize || ''}
                                    onChange={(e) =>
                                      onUpdateShot(shot.id, (prev) => ({
                                        ...prev,
                                        properties: { ...prev.properties, shotSize: e.target.value },
                                      }))
                                    }
                                    className="w-full px-2.5 py-2 border border-[#1B1814] bg-white outline-none text-[#1B1814]"
                                  >
                                    <option value="">Chọn cỡ cảnh</option>
                                    {SHOT_SIZES.map((s) => (
                                      <option key={s} value={s}>
                                        {s}
                                      </option>
                                    ))}
                                  </select>
                                </label>
                                <label className="space-y-1">
                                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#1B1814]/70">Góc máy</span>
                                  <select
                                    value={shot.properties.cameraAngle || ''}
                                    onChange={(e) =>
                                      onUpdateShot(shot.id, (prev) => ({
                                        ...prev,
                                        properties: { ...prev.properties, cameraAngle: e.target.value },
                                      }))
                                    }
                                    className="w-full px-2.5 py-2 border border-[#1B1814] bg-white outline-none text-[#1B1814]"
                                  >
                                    <option value="">Chọn góc máy</option>
                                    {CAMERA_ANGLES.map((a) => (
                                      <option key={a} value={a}>
                                        {a}
                                      </option>
                                    ))}
                                  </select>
                                </label>
                                <label className="space-y-1">
                                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#1B1814]/70">Chuyển động máy</span>
                                  <select
                                    value={shot.properties.movement || ''}
                                    onChange={(e) =>
                                      onUpdateShot(shot.id, (prev) => ({
                                        ...prev,
                                        properties: { ...prev.properties, movement: e.target.value },
                                      }))
                                    }
                                    className="w-full px-2.5 py-2 border border-[#1B1814] bg-white outline-none text-[#1B1814]"
                                  >
                                    <option value="">Chọn chuyển động</option>
                                    {CAMERA_MOVEMENTS.map((m) => (
                                      <option key={m} value={m}>
                                        {m}
                                      </option>
                                    ))}
                                  </select>
                                </label>
                                <label className="space-y-1">
                                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#1B1814]/70">Thời lượng (giây)</span>
                                  <input
                                    type="number"
                                    min={0.5}
                                    max={30}
                                    step={0.5}
                                    value={shot.properties.duration}
                                    onChange={(e) =>
                                      onUpdateShot(shot.id, (prev) => ({
                                        ...prev,
                                        properties: {
                                          ...prev.properties,
                                          duration: Math.max(0.5, Number(e.target.value) || 1),
                                        },
                                      }))
                                    }
                                    className="w-full px-2.5 py-2 border border-[#1B1814] bg-white outline-none font-mono tabular-nums text-[#1B1814]"
                                  />
                                </label>
                                <label className="sm:col-span-2 space-y-1">
                                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#1B1814]/70">Ghi chú đạo diễn</span>
                                  <input
                                    type="text"
                                    value={shot.properties.notes || ''}
                                    onChange={(e) =>
                                      onUpdateShot(shot.id, (prev) => ({
                                        ...prev,
                                        properties: { ...prev.properties, notes: e.target.value },
                                      }))
                                    }
                                    placeholder="Ánh sáng, âm thanh, cảm xúc..."
                                    className="w-full px-2.5 py-2 border border-[#1B1814] bg-white outline-none text-[#1B1814]"
                                  />
                                </label>
                              </div>
                            )}
                          </div>
                        );
                      })}
                      <div className="flex justify-center pt-1">
                        <button
                          onClick={() => onAddShot(scene.id)}
                          className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.1em] px-6 py-2.5 bg-white border-[1.5px] border-dashed border-[#1B1814] text-[#1B1814] shadow-[3px_3px_0_rgba(27,24,20,0.12)] hover:shadow-[3px_3px_0_#1B1814] transition-all cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Thêm cảnh quay vào phân cảnh này
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Floating Bottom Action Dock */}
      {layout === 'tiles' && (
        <div className="fixed bottom-12 left-1/2 -translate-x-1/2 z-20 flex items-center bg-white border-[1.5px] border-[#1B1814] shadow-[4px_4px_0_#1B1814]">
          <DockBtn
            icon={<PenSquare className="w-4 h-4" />}
            label="Chỉnh sửa"
            onClick={() => onEditShot(activeShotId)}
          />
          <DockBtn
            icon={<FilePlus2 className="w-4 h-4" />}
            label="Thêm mới"
            onClick={() => onAddShot()}
          />
          <DockBtn
            icon={<Copy className="w-4 h-4" />}
            label="Nhân bản"
            onClick={() => onDuplicateShot(activeShotId)}
          />
          <DockBtn
            icon={<Trash2 className="w-4 h-4" />}
            label="Xóa"
            disabled={project.shots.length <= 1}
            danger
            onClick={() => onDeleteShot(activeShotId)}
          />
        </div>
      )}
    </div>
  );
};

const DockBtn: React.FC<{
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
}> = ({ icon, label, onClick, disabled, danger }) => (
  <button
    onClick={onClick}
    disabled={disabled}
    className={`flex flex-col items-center justify-center gap-1 px-4 sm:px-5 py-2.5 border-r last:border-r-0 border-[#1B1814]/15 transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer ${
      danger
        ? 'text-[#1B1814] hover:bg-[#B23A22] hover:text-white'
        : 'text-[#1B1814] hover:bg-[#F2EFE9]'
    }`}
  >
    {icon}
    <span className="font-mono text-[10px] font-bold uppercase tracking-[0.06em] whitespace-nowrap">
      {label}
    </span>
  </button>
);
