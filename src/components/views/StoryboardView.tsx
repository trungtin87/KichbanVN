import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Copy,
  ExternalLink,
  FilePlus2,
  GripVertical,
  Heart,
  LayoutGrid,
  PenSquare,
  Plus,
  ScrollText,
  Trash2,
} from 'lucide-react';
import {
  CameraMotionPreset,
  Project,
  Shot,
  ShotTransitionType,
  StoryboardLayout,
} from '../../types/storyboard';
import {
  CAMERA_ANGLES,
  LOOK_STYLES,
  SHOT_SIZES,
} from '../../data/presets';
import {
  CAMERA_MOTION_PRESETS,
  SHOT_TRANSITION_OPTIONS,
  buildCameraMotionFromPreset,
  getMovementLabelForPreset,
  resolveShotCameraMotion,
  resolveShotTransition,
} from '../../utils/cameraMotion';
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
  const sourceUrl =
    project.sourceUrl ||
    (project.screenplayMeta?.source && /^https?:\/\//i.test(project.screenplayMeta.source)
      ? project.screenplayMeta.source
      : undefined);
  const hasAttribution = Boolean(sourceUrl || project.attribution);

  return (
    <div className="relative flex flex-col flex-1 min-h-0 ledger-grid">
      {/* Segmented Toggle: Đọc | Ô lưới (Variation 4 dark architectural strip) */}
      <div className="flex items-center justify-center pt-5 pb-4 px-4 shrink-0">
        <div className="inline-flex items-center bg-[#181820] border-2 border-[#363644] shadow-[3px_3px_0_#000000]">
          <button
            onClick={() => onChangeLayout('read')}
            className={`inline-flex items-center gap-2 px-5 sm:px-6 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.1em] transition-colors whitespace-nowrap cursor-pointer ${
              layout === 'read'
                ? 'bg-white text-[#0c0c0e]'
                : 'text-white/70 hover:text-white hover:bg-[#22222c]'
            }`}
          >
            <ScrollText className="w-3.5 h-3.5" />
            Đọc
          </button>
          <button
            onClick={() => onChangeLayout('tiles')}
            className={`inline-flex items-center gap-2 px-5 sm:px-6 py-2 border-l-2 border-[#363644] font-mono text-[11px] font-bold uppercase tracking-[0.1em] transition-colors whitespace-nowrap cursor-pointer ${
              layout === 'tiles'
                ? 'bg-white text-[#0c0c0e]'
                : 'text-white/70 hover:text-white hover:bg-[#22222c]'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            Ô lưới
          </button>
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto studio-scroll px-4 sm:px-12 pt-2 pb-32">
        {layout === 'tiles' ? (
          <div className="max-w-[1120px] mx-auto">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 sm:gap-7">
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
                      className={`relative overflow-hidden bg-white border-2 transition-all ${
                        active
                          ? 'border-white shadow-[5px_5px_0_#000000,0_0_0_1px_rgba(255,255,255,0.28)]'
                          : 'border-[#363644] shadow-[4px_4px_0_#000000] group-hover:border-white/75'
                      }`}
                    >
                      <ShotArtboardPreview
                        shot={shot}
                        canvasWidth={project.canvasWidth}
                        canvasHeight={project.canvasHeight}
                        strokeColor={lookStroke}
                      />
                    </div>
                    <div className="flex items-center justify-between mt-3 gap-2">
                      <span
                        className={`inline-flex items-center justify-center min-w-[42px] h-[26px] px-2 font-mono tabular-nums text-[12px] font-bold shadow-[2px_2px_0_#000000] ${
                          active
                            ? 'bg-white text-[#121214]'
                            : 'bg-[#1c1c24] text-white/85 border border-[#363644]'
                        }`}
                      >
                        #{pad2(idx + 1)}
                      </span>
                      <span className="font-mono text-[12px] text-white/70 tabular-nums truncate">
                        {shot.properties.duration.toFixed(1)} giây
                        {shot.properties.shotSize ? ` · ${shot.properties.shotSize.split('(')[0].trim()}` : ''}
                        {(() => {
                          const cam = resolveShotCameraMotion(shot);
                          const tr = resolveShotTransition(shot);
                          const camMeta = CAMERA_MOTION_PRESETS.find((p) => p.id === cam.preset);
                          const trMeta = SHOT_TRANSITION_OPTIONS.find((t) => t.id === tr.type);
                          const parts: string[] = [];
                          if (cam.preset !== 'still' && camMeta) parts.push(camMeta.shortLabel);
                          if (tr.type !== 'cut' && trMeta) parts.push(trMeta.shortLabel);
                          return parts.length > 0 ? ` · ${parts.join(' · ')}` : '';
                        })()}
                      </span>
                    </div>
                  </div>
                );
              })}

              {/* Dashed "+ Cảnh quay mới" cell */}
              <button
                onClick={() => onAddShot()}
                className="flex flex-col group text-left cursor-pointer"
              >
                <div
                  className="w-full border-2 border-dashed border-[#444455] bg-[#1c1c24]/40 group-hover:border-white group-hover:bg-white/[0.06] shadow-[3px_3px_0_rgba(0,0,0,0.4)] flex items-center justify-center transition-all"
                  style={{ aspectRatio: `${project.canvasWidth} / ${project.canvasHeight}` }}
                >
                  <div className="w-11 h-11 border-[1.5px] border-[#444455] group-hover:bg-white group-hover:text-black group-hover:border-white flex items-center justify-center text-white/70 transition-colors">
                    <Plus className="w-5 h-5" />
                  </div>
                </div>
                <span className="font-mono text-[12px] font-bold uppercase tracking-[0.08em] text-white/70 group-hover:text-white mt-3">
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
                  <div className="space-y-1.5 border-b-2 border-[#363644] pb-3">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => onToggleSceneCollapse(scene.id)}
                        className="w-7 h-7 border-[1.5px] border-[#363644] bg-[#1c1c24] hover:bg-[#252530] hover:text-white inline-flex items-center justify-center text-white/75 shrink-0 cursor-pointer"
                      >
                        {scene.collapsed ? (
                          <ChevronRight className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>
                      <span className="font-mono text-xs font-bold bg-white text-[#121214] px-2.5 py-1 shadow-[2px_2px_0_#000000] whitespace-nowrap shrink-0 tabular-nums">
                        PHÂN CẢNH {pad2(sIdx + 1)}
                      </span>
                      <input
                        type="text"
                        value={scene.title}
                        onChange={(e) => onUpdateSceneTitle(scene.id, e.target.value)}
                        placeholder="PHÂN CẢNH CHƯA ĐẶT TÊN"
                        className="flex-1 min-w-0 font-serif text-lg sm:text-xl font-semibold text-white bg-transparent outline-none uppercase tracking-[-0.01em] placeholder:text-white/35"
                      />
                    </div>
                    {scene.synopsis && !scene.collapsed && (
                      <p className="text-xs italic text-white/60 pl-10">{scene.synopsis}</p>
                    )}
                  </div>

                  {!scene.collapsed && (
                    <div className="space-y-6">
                      {sceneShots.map((shot) => {
                        const globalIdx = project.shots.findIndex((x) => x.id === shot.id);
                        const primaryLine = shot.scriptLines[0];
                        const propsOpen = openPropShotId === shot.id;
                        return (
                          <div
                            key={shot.id}
                            className="bg-[#1a1a1f] border-2 border-[#363644] shadow-[5px_5px_0_#000000] overflow-hidden"
                          >
                            {/* Artboard Preview (kept white for crisp ink drawing visibility) */}
                            <div
                              onClick={() => onEditShot(shot.id)}
                              className="relative cursor-pointer group border-b-2 border-[#363644] bg-white"
                            >
                              <ShotArtboardPreview
                                shot={shot}
                                canvasWidth={project.canvasWidth}
                                canvasHeight={project.canvasHeight}
                                strokeColor={lookStroke}
                              />
                              <div className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 bg-[#141418] border-[1.5px] border-white shadow-[2px_2px_0_#000000] font-mono tabular-nums text-xs font-bold text-white">
                                <GripVertical className="w-3 h-3 text-white/60" />
                                #{pad2(globalIdx + 1)}
                              </div>
                              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/15 transition-colors flex items-center justify-center">
                                <span className="opacity-0 group-hover:opacity-100 transition-opacity px-4 py-2 bg-white text-[#0c0c0e] border-2 border-black shadow-[4px_4px_0_#000000] font-mono text-xs font-bold uppercase tracking-[0.06em]">
                                  Mở bàn dựng khung hình
                                </span>
                              </div>
                            </div>

                            {/* Inline Script Text */}
                            <div className="px-5 py-4 border-b border-dashed border-[#363644]">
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
                                className="w-full font-serif text-[1.08rem] text-white placeholder:text-white/35 bg-transparent resize-none outline-none leading-relaxed"
                              />
                            </div>

                            {/* Metadata Summary & + Property */}
                            <div className="px-5 py-3 bg-[#141418] flex items-center justify-between gap-2 flex-wrap">
                              <div className="flex items-center gap-2 font-mono text-[11px] text-white/65 flex-wrap tabular-nums">
                                <button
                                  onClick={() =>
                                    setOpenPropShotId((cur) => (cur === shot.id ? null : shot.id))
                                  }
                                  className="inline-flex items-center gap-1 text-white hover:text-white/80 font-bold uppercase tracking-[0.06em] cursor-pointer"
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
                                    {(() => {
                                      const cam = resolveShotCameraMotion(shot);
                                      const tr = resolveShotTransition(shot);
                                      const camMeta = CAMERA_MOTION_PRESETS.find((p) => p.id === cam.preset);
                                      const trMeta = SHOT_TRANSITION_OPTIONS.find((t) => t.id === tr.type);
                                      return (
                                        <>
                                          {camMeta && cam.preset !== 'still' && (
                                            <>
                                              <span aria-hidden="true">·</span>
                                              <span className="text-sky-300">{camMeta.shortLabel}</span>
                                            </>
                                          )}
                                          {trMeta && tr.type !== 'cut' && (
                                            <>
                                              <span aria-hidden="true">·</span>
                                              <span className="text-amber-300">
                                                {trMeta.shortLabel} ({tr.durationSec.toFixed(1)}s)
                                              </span>
                                            </>
                                          )}
                                        </>
                                      );
                                    })()}
                                  </>
                                )}
                              </div>
                              <button
                                onClick={() => onEditShot(shot.id)}
                                className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-white hover:underline whitespace-nowrap cursor-pointer"
                              >
                                Vẽ khung hình →
                              </button>
                            </div>

                            {/* Expandable Properties Editor */}
                            {propsOpen && (
                              <div className="px-5 py-4 bg-[#181820] border-t-2 border-[#363644] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                <label className="space-y-1">
                                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-white/60">Cỡ cảnh</span>
                                  <select
                                    value={shot.properties.shotSize || ''}
                                    onChange={(e) =>
                                      onUpdateShot(shot.id, (prev) => ({
                                        ...prev,
                                        properties: { ...prev.properties, shotSize: e.target.value },
                                      }))
                                    }
                                    className="w-full px-2.5 py-2 border border-[#363644] bg-[#121214] outline-none text-white focus:border-white"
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
                                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-white/60">Góc máy</span>
                                  <select
                                    value={shot.properties.cameraAngle || ''}
                                    onChange={(e) =>
                                      onUpdateShot(shot.id, (prev) => ({
                                        ...prev,
                                        properties: { ...prev.properties, cameraAngle: e.target.value },
                                      }))
                                    }
                                    className="w-full px-2.5 py-2 border border-[#363644] bg-[#121214] outline-none text-white focus:border-white"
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
                                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-white/60">Camera 2D</span>
                                  <select
                                    value={resolveShotCameraMotion(shot).preset}
                                    onChange={(e) => {
                                      const preset = e.target.value as CameraMotionPreset;
                                      const nextMotion = buildCameraMotionFromPreset(preset);
                                      onUpdateShot(shot.id, (prev) => ({
                                        ...prev,
                                        properties: {
                                          ...prev.properties,
                                          movement: getMovementLabelForPreset(preset),
                                          cameraMotion: nextMotion,
                                        },
                                      }));
                                    }}
                                    className="w-full px-2.5 py-2 border border-[#363644] bg-[#121214] outline-none text-white focus:border-white"
                                  >
                                    {CAMERA_MOTION_PRESETS.map((p) => (
                                      <option key={p.id} value={p.id}>
                                        {p.label}
                                      </option>
                                    ))}
                                  </select>
                                </label>
                                <label className="space-y-1">
                                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-white/60">Thời lượng (giây)</span>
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
                                    className="w-full px-2.5 py-2 border border-[#363644] bg-[#121214] outline-none font-mono tabular-nums text-white focus:border-white"
                                  />
                                </label>
                                <label className="space-y-1">
                                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-white/60">Chuyển cảnh sang cảnh sau</span>
                                  <select
                                    value={resolveShotTransition(shot).type}
                                    onChange={(e) => {
                                      const nextType = e.target.value as ShotTransitionType;
                                      const curTr = resolveShotTransition(shot);
                                      onUpdateShot(shot.id, (prev) => ({
                                        ...prev,
                                        properties: {
                                          ...prev.properties,
                                          transitionOut: {
                                            type: nextType,
                                            durationSec: curTr.durationSec,
                                          },
                                        },
                                      }));
                                    }}
                                    className="w-full px-2.5 py-2 border border-[#363644] bg-[#121214] outline-none text-white focus:border-white"
                                  >
                                    {SHOT_TRANSITION_OPTIONS.map((tr) => (
                                      <option key={tr.id} value={tr.id}>
                                        {tr.label}
                                      </option>
                                    ))}
                                  </select>
                                </label>
                                <label className="space-y-1">
                                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-white/60">Thời lượng chuyển cảnh (giây)</span>
                                  <input
                                    type="number"
                                    min={0.2}
                                    max={2.0}
                                    step={0.1}
                                    disabled={resolveShotTransition(shot).type === 'cut'}
                                    value={resolveShotTransition(shot).durationSec}
                                    onChange={(e) => {
                                      const dur = Math.max(0.2, Math.min(2.0, Number(e.target.value) || 0.5));
                                      const curTr = resolveShotTransition(shot);
                                      onUpdateShot(shot.id, (prev) => ({
                                        ...prev,
                                        properties: {
                                          ...prev.properties,
                                          transitionOut: {
                                            type: curTr.type,
                                            durationSec: dur,
                                          },
                                        },
                                      }));
                                    }}
                                    className="w-full px-2.5 py-2 border border-[#363644] bg-[#121214] outline-none font-mono tabular-nums text-white focus:border-white disabled:opacity-40"
                                  />
                                </label>
                                <label className="sm:col-span-2 space-y-1">
                                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-white/60">Ghi chú đạo diễn</span>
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
                                    className="w-full px-2.5 py-2 border border-[#363644] bg-[#121214] outline-none text-white placeholder:text-white/35 focus:border-white"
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
                          className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.1em] px-6 py-2.5 bg-[#1c1c24] border-2 border-dashed border-[#444455] text-white/80 hover:border-white hover:text-white shadow-[3px_3px_0_#000000] transition-all cursor-pointer"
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

        {hasAttribution && (
          <div className="max-w-[1120px] mx-auto mt-10">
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
                {project.screenplayMeta?.copyright && (
                  <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-white/45">
                    {project.screenplayMeta.copyright}
                  </div>
                )}
              </div>
              {sourceUrl && (
                <a
                  href={sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-ink-outline inline-flex items-center gap-2 px-4 py-2.5 font-mono text-[11px] font-bold uppercase tracking-[0.06em] shrink-0 self-start sm:self-center"
                >
                  <span>Xem nguồn tham chiếu</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </footer>
          </div>
        )}
      </div>

      {/* Floating Bottom Action Dock (Variation 4 dark architectural deck) */}
      {layout === 'tiles' && (
        <div className="fixed bottom-11 left-1/2 -translate-x-1/2 z-20 flex items-center bg-[#181820] border-2 border-[#363644] shadow-[6px_6px_0_#000000] max-w-[calc(100vw-24px)]">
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
    className={`flex flex-col items-center justify-center gap-1 px-4 sm:px-6 py-2.5 sm:py-3 border-r-[1.5px] last:border-r-0 border-[#282834] transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer ${
      danger
        ? 'text-white/75 hover:bg-red-500/20 hover:text-red-300'
        : 'text-white/75 hover:bg-[#252530] hover:text-white'
    }`}
  >
    {icon}
    <span className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] whitespace-nowrap">
      {label}
    </span>
  </button>
);
