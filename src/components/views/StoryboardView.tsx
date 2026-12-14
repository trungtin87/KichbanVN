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
  const lookStroke = LOOK_STYLES.find((s) => s.id === project.style)?.stroke || '#14171A';

  return (
    <div className="relative flex flex-col flex-1 min-h-0 bg-[#F5F6F8]">
      {/* Segmented Toggle: Đọc | Ô lưới (matching screenshots 1 & 3!) */}
      <div className="flex items-center justify-center py-3 px-4 shrink-0">
        <div className="inline-flex items-center p-1 bg-black/[0.06] rounded-xl">
          <button
            onClick={() => onChangeLayout('read')}
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
              layout === 'read'
                ? 'bg-white text-[#14171A] shadow-sm'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            <ScrollText className="w-3.5 h-3.5" />
            Đọc
          </button>
          <button
            onClick={() => onChangeLayout('tiles')}
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
              layout === 'tiles'
                ? 'bg-white text-[#14171A] shadow-sm'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            Ô lưới
          </button>
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto studio-scroll px-4 sm:px-6 pb-28">
        {layout === 'tiles' ? (
          <div className="max-w-5xl mx-auto">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 sm:gap-5">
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
                      className={`relative rounded-xl overflow-hidden bg-white transition-all ${
                        active
                          ? 'ring-2 ring-violet-600 shadow-md'
                          : 'ring-1 ring-black/10 hover:ring-black/25 shadow-sm'
                      }`}
                    >
                      <ShotArtboardPreview
                        shot={shot}
                        canvasWidth={project.canvasWidth}
                        canvasHeight={project.canvasHeight}
                        strokeColor={lookStroke}
                      />
                    </div>
                    <div className="flex items-center justify-between mt-2 px-0.5 gap-2">
                      <span
                        className={`inline-flex items-center justify-center min-w-[28px] h-6 px-2 rounded-md text-xs font-mono tabular-nums font-semibold ${
                          active
                            ? 'bg-violet-600 text-white'
                            : 'bg-white text-neutral-700 border border-black/10'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <span className="text-[11px] text-neutral-500 font-mono tabular-nums truncate">
                        {shot.properties.duration}s
                        {shot.properties.shotSize ? ` · ${shot.properties.shotSize.split('(')[1]?.replace(')', '') || ''}` : ''}
                      </span>
                    </div>
                  </div>
                );
              })}

              {/* Dashed "+ Cảnh quay mới" card (matching screenshot 1!) */}
              <button
                onClick={() => onAddShot()}
                className="flex flex-col group text-left"
              >
                <div
                  className="w-full rounded-xl border-2 border-dashed border-black/20 hover:border-violet-500 bg-white/50 hover:bg-violet-50/40 flex items-center justify-center transition-colors"
                  style={{ aspectRatio: `${project.canvasWidth} / ${project.canvasHeight}` }}
                >
                  <div className="w-10 h-10 rounded-full border border-black/25 group-hover:border-violet-500 flex items-center justify-center text-neutral-500 group-hover:text-violet-600 transition-colors">
                    <Plus className="w-5 h-5" />
                  </div>
                </div>
                <span className="text-xs font-medium text-neutral-500 group-hover:text-violet-700 mt-2 text-center">
                  Cảnh quay mới
                </span>
              </button>
            </div>
          </div>
        ) : (
          /* READ VIEW (matching screenshot 3!) */
          <div className="max-w-2xl mx-auto space-y-6">
            {project.scenes.map((scene, sIdx) => {
              const sceneShots = project.shots.filter((sh) => sh.sceneId === scene.id);
              return (
                <div key={scene.id} className="space-y-3">
                  {/* Collapsible Scene Header */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onToggleSceneCollapse(scene.id)}
                      className="p-1 rounded hover:bg-black/5 text-neutral-600"
                    >
                      {scene.collapsed ? (
                        <ChevronRight className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#2D333B] text-white text-xs font-mono tabular-nums font-semibold">
                      {sIdx + 1}
                    </span>
                    <input
                      type="text"
                      value={scene.title}
                      onChange={(e) => onUpdateSceneTitle(scene.id, e.target.value)}
                      placeholder="PHÂN CẢNH CHƯA ĐẶT TÊN"
                      className="flex-1 bg-transparent text-xs sm:text-sm font-semibold text-neutral-600 focus:text-neutral-900 outline-none uppercase tracking-wide"
                    />
                  </div>

                  {!scene.collapsed && (
                    <div className="space-y-4">
                      {sceneShots.map((shot) => {
                        const globalIdx = project.shots.findIndex((x) => x.id === shot.id);
                        const primaryLine = shot.scriptLines[0];
                        const propsOpen = openPropShotId === shot.id;
                        return (
                          <div
                            key={shot.id}
                            className="bg-white rounded-2xl border border-black/[0.08] overflow-hidden shadow-[0_1px_4px_rgba(0,0,0,0.03)]"
                          >
                            {/* Artboard Preview */}
                            <div
                              onClick={() => onEditShot(shot.id)}
                              className="relative cursor-pointer group border-b border-black/[0.06]"
                            >
                              <ShotArtboardPreview
                                shot={shot}
                                canvasWidth={project.canvasWidth}
                                canvasHeight={project.canvasHeight}
                                strokeColor={lookStroke}
                              />
                              <div className="absolute top-3 left-3 inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/95 backdrop-blur border border-black/10 text-xs font-mono tabular-nums font-semibold text-neutral-800 shadow-sm">
                                <GripVertical className="w-3 h-3 text-neutral-400" />
                                {globalIdx + 1}
                              </div>
                              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/[0.03] transition-colors flex items-center justify-center">
                                <span className="opacity-0 group-hover:opacity-100 transition-opacity px-3 py-1.5 rounded-full bg-[#14171A] text-white text-xs font-medium shadow-md">
                                  Mở trong Canvas
                                </span>
                              </div>
                            </div>

                            {/* Inline Script Text */}
                            <div className="px-4 py-3 border-b border-black/[0.05]">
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
                                className="w-full text-sm text-neutral-800 placeholder:text-neutral-400 bg-transparent resize-none outline-none leading-relaxed"
                              />
                            </div>

                            {/* Metadata Summary & + Property */}
                            <div className="px-4 py-2.5 flex items-center justify-between gap-2 flex-wrap">
                              <div className="flex items-center gap-2 text-xs text-neutral-500 flex-wrap">
                                <button
                                  onClick={() =>
                                    setOpenPropShotId((cur) => (cur === shot.id ? null : shot.id))
                                  }
                                  className="inline-flex items-center gap-1 text-neutral-600 hover:text-neutral-900 font-medium"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                  Thuộc tính
                                </button>
                                {(shot.properties.shotSize ||
                                  shot.properties.cameraAngle ||
                                  shot.properties.duration) && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span>{shot.properties.duration}s</span>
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
                                className="text-xs font-medium text-violet-700 hover:underline whitespace-nowrap"
                              >
                                Vẽ khung hình
                              </button>
                            </div>

                            {/* Expandable Properties Editor */}
                            {propsOpen && (
                              <div className="px-4 py-3 bg-neutral-50 border-t border-black/[0.06] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                <label className="space-y-1">
                                  <span className="text-neutral-500 font-medium">Cỡ cảnh</span>
                                  <select
                                    value={shot.properties.shotSize || ''}
                                    onChange={(e) =>
                                      onUpdateShot(shot.id, (prev) => ({
                                        ...prev,
                                        properties: { ...prev.properties, shotSize: e.target.value },
                                      }))
                                    }
                                    className="w-full px-2.5 py-1.5 rounded-lg border border-black/10 bg-white outline-none"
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
                                  <span className="text-neutral-500 font-medium">Góc máy</span>
                                  <select
                                    value={shot.properties.cameraAngle || ''}
                                    onChange={(e) =>
                                      onUpdateShot(shot.id, (prev) => ({
                                        ...prev,
                                        properties: { ...prev.properties, cameraAngle: e.target.value },
                                      }))
                                    }
                                    className="w-full px-2.5 py-1.5 rounded-lg border border-black/10 bg-white outline-none"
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
                                  <span className="text-neutral-500 font-medium">Chuyển động máy</span>
                                  <select
                                    value={shot.properties.movement || ''}
                                    onChange={(e) =>
                                      onUpdateShot(shot.id, (prev) => ({
                                        ...prev,
                                        properties: { ...prev.properties, movement: e.target.value },
                                      }))
                                    }
                                    className="w-full px-2.5 py-1.5 rounded-lg border border-black/10 bg-white outline-none"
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
                                  <span className="text-neutral-500 font-medium">Thời lượng (giây)</span>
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
                                    className="w-full px-2.5 py-1.5 rounded-lg border border-black/10 bg-white outline-none font-mono tabular-nums"
                                  />
                                </label>
                                <label className="sm:col-span-2 space-y-1">
                                  <span className="text-neutral-500 font-medium">Ghi chú đạo diễn</span>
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
                                    className="w-full px-2.5 py-1.5 rounded-lg border border-black/10 bg-white outline-none"
                                  />
                                </label>
                              </div>
                            )}
                          </div>
                        );
                      })}
                      <button
                        onClick={() => onAddShot(scene.id)}
                        className="w-full py-2.5 rounded-xl border border-dashed border-black/20 hover:border-violet-500 text-xs font-medium text-neutral-600 hover:text-violet-700 bg-white/60 transition-colors"
                      >
                        + Thêm cảnh quay vào phân cảnh này
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Floating Bottom Action Dock (matching screenshot 1: Edit, Add new, Duplicate, Delete!) */}
      {layout === 'tiles' && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center bg-white rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.12)] border border-black/[0.06] px-2 py-1.5 gap-1">
          <DockBtn
            icon={<PenSquare className="w-5 h-5" />}
            label="Chỉnh sửa"
            onClick={() => onEditShot(activeShotId)}
          />
          <DockBtn
            icon={<FilePlus2 className="w-5 h-5" />}
            label="Thêm mới"
            onClick={() => onAddShot()}
          />
          <DockBtn
            icon={<Copy className="w-5 h-5" />}
            label="Nhân bản"
            onClick={() => onDuplicateShot(activeShotId)}
          />
          <DockBtn
            icon={<Trash2 className="w-5 h-5" />}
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
    className={`flex flex-col items-center justify-center gap-0.5 px-4 sm:px-5 py-2 rounded-xl transition-colors disabled:opacity-30 disabled:cursor-not-allowed ${
      danger
        ? 'text-neutral-700 hover:bg-red-50 hover:text-red-600'
        : 'text-neutral-800 hover:bg-neutral-100'
    }`}
  >
    {icon}
    <span className="text-[11px] font-medium whitespace-nowrap">{label}</span>
  </button>
);
