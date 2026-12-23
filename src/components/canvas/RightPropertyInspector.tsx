import React from 'react';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  Box,
  Copy,
  Crop,
  Eye,
  EyeOff,
  FlipHorizontal2,
  FlipVertical2,
  Group,
  Lock,
  PanelRightClose,
  Pencil,
  RotateCcw,
  RotateCw,
  Scissors,
  Trash2,
  Ungroup,
  Unlock,
} from 'lucide-react';
import {
  BubbleElement,
  CanvasElement,
  CustomAssetItem,
  ImageElement,
  Shot,
  TextElement,
} from '../../types/storyboard';
import { AlignMode } from '../../utils/canvasTools';
import { inspectSvgColors, isSvgDataUrl } from '../../utils/svgColorizer';
import { SvgColorPopover } from './SvgColorPopover';
import { MeoMapPoseInspector } from './MeoMapPoseInspector';
import { MEO_MAP_CHARACTER_ID } from '../../data/meoMapCharacter';

interface RightPropertyInspectorProps {
  shot: Shot;
  canvasWidth: number;
  canvasHeight: number;
  selectedElements: CanvasElement[];
  selectedElement: CanvasElement | null;
  imageCropActive: boolean;
  isGeneratingSvgFill: boolean;
  findMasterAssetForImage: (el: ImageElement) => CustomAssetItem | null;
  onUpdateElement: <T extends CanvasElement>(
    id: string,
    updater: (el: T) => T,
    recordHistory?: boolean
  ) => void;
  onUpdateShotBackground: (bg: string) => void;
  onAlign: (mode: AlignMode) => void;
  onMoveLayer: (id: string, dir: 'up' | 'down' | 'front' | 'back') => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onGroup: () => void;
  onUngroup: () => void;
  onToggleCrop: () => void;
  onResetCrop: (el: ImageElement) => void;
  onOpenPerspective: () => void;
  onOpenTextEdit: (id: string) => void;
  onOpenSheetImport: () => void;
  onChangeSvgFill: (el: ImageElement, color: string) => void;
  onChangeSvgStroke: (el: ImageElement, color: string) => void;
  onGenerateSvgSilhouette: (el: ImageElement) => void;
  onApplySvgColorsToMaster: (el: ImageElement) => void;
  onSwitchInkToRig?: (el: ImageElement) => void;
  onSwitchMeoToRig?: (el: ImageElement) => void;
  hasInkRigMatch?: boolean;
  onCollapse: () => void;
}

const SHOT_BG_SWATCHES = ['#FFFFFF', '#F8F9FA', '#FEF9C3', '#E0F2FE', '#FCE7F3', '#1E293B'];

export const RightPropertyInspector: React.FC<RightPropertyInspectorProps> = React.memo(
  ({
    shot,
    canvasWidth,
    canvasHeight,
    selectedElements,
    selectedElement,
    imageCropActive,
    isGeneratingSvgFill,
    findMasterAssetForImage,
    onUpdateElement,
    onUpdateShotBackground,
    onAlign,
    onMoveLayer,
    onDuplicate,
    onDelete,
    onGroup,
    onUngroup,
    onToggleCrop,
    onResetCrop,
    onOpenPerspective,
    onOpenTextEdit,
    onOpenSheetImport,
    onChangeSvgFill,
    onChangeSvgStroke,
    onGenerateSvgSilhouette,
    onApplySvgColorsToMaster,
    onSwitchInkToRig,
    onSwitchMeoToRig,
    hasInkRigMatch = false,
    onCollapse,
  }) => {
    const isImage = selectedElement?.type === 'image' && !selectedElement.isBackground;
    const isSvg = isImage && isSvgDataUrl(selectedElement.src);
    const svgColors = isSvg ? inspectSvgColors(selectedElement.src) : null;
    const svgMaster = isSvg ? findMasterAssetForImage(selectedElement) : null;
    const hasCustomCrop =
      isImage &&
      (Boolean(selectedElement.cropInsets) ||
        (selectedElement.cropMode && selectedElement.cropMode !== 'full'));
    const hasGroup = selectedElements.some((el) => Boolean(el.groupId));

    const numInputCls =
      'w-full px-2 py-1 bg-[#121217] border border-[#2f2f3d] focus:border-white text-[11px] font-mono tabular-nums text-white outline-none';
    const smallBtnCls = (active?: boolean, danger?: boolean) =>
      `h-7 px-2 inline-flex items-center justify-center gap-1 border text-[10px] font-mono font-bold uppercase whitespace-nowrap cursor-pointer transition-colors ${
        danger
          ? 'bg-red-950/35 border-red-500/40 text-red-300 hover:bg-red-500/25'
          : active
            ? 'bg-white text-[#121214] border-white'
            : 'bg-[#1a1a22] text-white/80 border-[#2e2e3a] hover:border-white/70 hover:text-white'
      }`;

    return (
      <div className="flex flex-col h-full min-h-0 text-white">
        {/* Header */}
        <div className="h-9 px-3 bg-[#121217] border-b border-[#2b2b36] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-white/90 truncate">
              {selectedElements.length > 1
                ? `Nhiều lớp (${selectedElements.length})`
                : selectedElement
                  ? selectedElement.name || 'Thuộc tính'
                  : 'Thuộc tính cảnh'}
            </span>
          </div>
          <button
            type="button"
            onClick={onCollapse}
            title="Thu gọn bảng Thuộc tính bên phải"
            aria-label="Thu gọn bảng Thuộc tính"
            className="w-7 h-7 flex items-center justify-center text-white/65 hover:bg-white hover:text-[#121214] cursor-pointer transition-colors shrink-0"
          >
            <PanelRightClose className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Inspector Body */}
        <div className="flex-1 min-h-0 overflow-y-auto studio-scroll p-3 space-y-4">
          {selectedElements.length === 0 && (
            <>
              <div className="space-y-2">
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-white/50">
                  Khung hình hiện tại
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                  <div className="px-2.5 py-2 bg-[#121217] border border-[#2a2a36]">
                    <div className="text-[9px] font-mono uppercase text-white/40">Kích thước</div>
                    <div className="font-mono font-bold tabular-nums text-white/90">
                      {canvasWidth} × {canvasHeight}
                    </div>
                  </div>
                  <div className="px-2.5 py-2 bg-[#121217] border border-[#2a2a36]">
                    <div className="text-[9px] font-mono uppercase text-white/40">Số lớp</div>
                    <div className="font-mono font-bold tabular-nums text-white/90">
                      {shot.elements.length} thành phần
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-3 border-t border-[#262632]">
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-white/50">
                  Màu nền cảnh
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {SHOT_BG_SWATCHES.map((bg) => (
                    <button
                      key={bg}
                      type="button"
                      onClick={() => onUpdateShotBackground(bg)}
                      title={bg}
                      className={`w-7 h-7 rounded-full border cursor-pointer ${
                        shot.background === bg
                          ? 'ring-2 ring-offset-2 ring-offset-[#16161d] ring-white border-white'
                          : 'border-white/25 hover:border-white/70'
                      }`}
                      style={{ backgroundColor: bg }}
                    />
                  ))}
                  <label
                    className="w-7 h-7 rounded-full border border-[#3a3a4a] bg-[#1c1c24] flex items-center justify-center text-[10px] font-mono cursor-pointer hover:border-white overflow-hidden"
                    title="Chọn màu nền tùy ý"
                  >
                    <input
                      type="color"
                      value={shot.background || '#FFFFFF'}
                      onChange={(e) => onUpdateShotBackground(e.target.value)}
                      className="w-10 h-10 -m-1 cursor-pointer bg-transparent"
                    />
                  </label>
                </div>
              </div>

              <div className="space-y-2 pt-3 border-t border-[#262632]">
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-white/50">
                  Tách & Vector hóa Power Stroke
                </div>
                <button
                  type="button"
                  onClick={onOpenSheetImport}
                  className="w-full h-8 inline-flex items-center justify-center gap-1.5 border border-sky-400/60 bg-sky-500/12 hover:bg-sky-500/22 text-sky-200 font-mono text-[10px] font-bold uppercase cursor-pointer"
                >
                  <Scissors className="w-3.5 h-3.5" />
                  Mở Tách sheet → SVG (Power Stroke)
                </button>
              </div>

              <div className="p-2.5 bg-[#121217] border border-[#262632] text-[11px] text-white/50 leading-relaxed">
                Chọn một đối tượng trên khung vẽ để chỉnh vị trí, kích thước, độ mờ, màu SVG, cắt khung, phối cảnh hoặc phím tắt nhanh. Nhấn <kbd className="px-1 bg-[#1e1e28] border border-[#3a3a4a] font-mono text-[10px] text-white">?</kbd> để xem bảng phím tắt.
              </div>
            </>
          )}

          {selectedElements.length > 1 && (
            <>
              <div className="space-y-2">
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-white/50">
                  Căn lề ({selectedElements.length} lớp)
                </div>
                <div className="grid grid-cols-6 gap-1">
                  <button onClick={() => onAlign('left')} title="Căn trái" className={smallBtnCls()}><AlignStartVertical className="w-3.5 h-3.5" /></button>
                  <button onClick={() => onAlign('centerX')} title="Căn giữa ngang" className={smallBtnCls()}><AlignCenterVertical className="w-3.5 h-3.5" /></button>
                  <button onClick={() => onAlign('right')} title="Căn phải" className={smallBtnCls()}><AlignEndVertical className="w-3.5 h-3.5" /></button>
                  <button onClick={() => onAlign('top')} title="Căn trên" className={smallBtnCls()}><AlignStartHorizontal className="w-3.5 h-3.5" /></button>
                  <button onClick={() => onAlign('centerY')} title="Căn giữa dọc" className={smallBtnCls()}><AlignCenterHorizontal className="w-3.5 h-3.5" /></button>
                  <button onClick={() => onAlign('bottom')} title="Căn dưới" className={smallBtnCls()}><AlignEndHorizontal className="w-3.5 h-3.5" /></button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1.5 pt-3 border-t border-[#262632]">
                <button onClick={onGroup} className={smallBtnCls()}>
                  <Group className="w-3.5 h-3.5" />
                  Nhóm (Ctrl+G)
                </button>
                {hasGroup && (
                  <button onClick={onUngroup} className={smallBtnCls()}>
                    <Ungroup className="w-3.5 h-3.5" />
                    Bỏ nhóm
                  </button>
                )}
                <button onClick={onDuplicate} className={smallBtnCls()}>
                  <Copy className="w-3.5 h-3.5" />
                  Nhân bản
                </button>
                <button onClick={onDelete} className={smallBtnCls(false, true)}>
                  <Trash2 className="w-3.5 h-3.5" />
                  Xóa hết
                </button>
              </div>
            </>
          )}

          {selectedElement && selectedElements.length === 1 && (
            <>
              {/* Position / Size / Rotation */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-white/50">
                    Biến đổi (Transform)
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => onUpdateElement(selectedElement.id, (el) => ({ ...el, hidden: !el.hidden }))}
                      title={selectedElement.hidden ? 'Hiện' : 'Ẩn (Alt+H)'}
                      className="w-6 h-6 flex items-center justify-center text-white/65 hover:bg-white/10 hover:text-white cursor-pointer"
                    >
                      {selectedElement.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      onClick={() => onUpdateElement(selectedElement.id, (el) => ({ ...el, locked: !el.locked }))}
                      title={selectedElement.locked ? 'Mở khóa (Ctrl+L)' : 'Khóa (Ctrl+L)'}
                      className="w-6 h-6 flex items-center justify-center text-white/65 hover:bg-white/10 hover:text-white cursor-pointer"
                    >
                      {selectedElement.locked ? <Lock className="w-3.5 h-3.5 text-amber-400" /> : <Unlock className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <label className="space-y-0.5">
                    <span className="text-[9px] font-mono uppercase text-white/40">X</span>
                    <input
                      type="number"
                      value={Math.round(selectedElement.x)}
                      disabled={selectedElement.locked}
                      onChange={(e) =>
                        onUpdateElement(selectedElement.id, (el) => ({
                          ...el,
                          x: Number(e.target.value) || 0,
                        }))
                      }
                      className={numInputCls}
                    />
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-[9px] font-mono uppercase text-white/40">Y</span>
                    <input
                      type="number"
                      value={Math.round(selectedElement.y)}
                      disabled={selectedElement.locked}
                      onChange={(e) =>
                        onUpdateElement(selectedElement.id, (el) => ({
                          ...el,
                          y: Number(e.target.value) || 0,
                        }))
                      }
                      className={numInputCls}
                    />
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-[9px] font-mono uppercase text-white/40">Rộng (W)</span>
                    <input
                      type="number"
                      min={12}
                      value={Math.round(selectedElement.width)}
                      disabled={selectedElement.locked}
                      onChange={(e) =>
                        onUpdateElement(selectedElement.id, (el) => ({
                          ...el,
                          width: Math.max(12, Number(e.target.value) || 12),
                        }))
                      }
                      className={numInputCls}
                    />
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-[9px] font-mono uppercase text-white/40">Cao (H)</span>
                    <input
                      type="number"
                      min={12}
                      value={Math.round(selectedElement.height)}
                      disabled={selectedElement.locked}
                      onChange={(e) =>
                        onUpdateElement(selectedElement.id, (el) => ({
                          ...el,
                          height: Math.max(12, Number(e.target.value) || 12),
                        }))
                      }
                      className={numInputCls}
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <label className="space-y-1">
                    <div className="flex justify-between text-[9px] font-mono uppercase text-white/45">
                      <span>Xoay</span>
                      <span className="tabular-nums text-white/80">{Math.round(selectedElement.rotation || 0)}°</span>
                    </div>
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      value={Math.round(selectedElement.rotation || 0)}
                      disabled={selectedElement.locked}
                      onChange={(e) =>
                        onUpdateElement(
                          selectedElement.id,
                          (el) => ({ ...el, rotation: Number(e.target.value) }),
                          false
                        )
                      }
                      className="w-full accent-sky-400 cursor-pointer"
                    />
                  </label>
                  <label className="space-y-1">
                    <div className="flex justify-between text-[9px] font-mono uppercase text-white/45">
                      <span>Độ mờ</span>
                      <span className="tabular-nums text-white/80">
                        {Math.round((selectedElement.opacity ?? 1) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={100}
                      value={Math.round((selectedElement.opacity ?? 1) * 100)}
                      onChange={(e) =>
                        onUpdateElement(
                          selectedElement.id,
                          (el) => ({ ...el, opacity: Number(e.target.value) / 100 }),
                          false
                        )
                      }
                      className="w-full accent-sky-400 cursor-pointer"
                    />
                  </label>
                </div>
              </div>

              {/* Alignment */}
              <div className="space-y-1.5 pt-3 border-t border-[#262632]">
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-white/50">
                  Căn lề trên khung
                </div>
                <div className="grid grid-cols-6 gap-1">
                  <button onClick={() => onAlign('left')} title="Căn trái" className={smallBtnCls()}><AlignStartVertical className="w-3.5 h-3.5" /></button>
                  <button onClick={() => onAlign('centerX')} title="Căn giữa ngang" className={smallBtnCls()}><AlignCenterVertical className="w-3.5 h-3.5" /></button>
                  <button onClick={() => onAlign('right')} title="Căn phải" className={smallBtnCls()}><AlignEndVertical className="w-3.5 h-3.5" /></button>
                  <button onClick={() => onAlign('top')} title="Căn trên" className={smallBtnCls()}><AlignStartHorizontal className="w-3.5 h-3.5" /></button>
                  <button onClick={() => onAlign('centerY')} title="Căn giữa dọc" className={smallBtnCls()}><AlignCenterHorizontal className="w-3.5 h-3.5" /></button>
                  <button onClick={() => onAlign('bottom')} title="Căn dưới" className={smallBtnCls()}><AlignEndHorizontal className="w-3.5 h-3.5" /></button>
                </div>
              </div>

              {/* Quick Transforms & Actions */}
              {!selectedElement.locked && (
                <div className="space-y-1.5 pt-3 border-t border-[#262632]">
                  <div className="font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-white/50">
                    Thao tác nhanh
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      onClick={() => onUpdateElement(selectedElement.id, (el) => ({ ...el, flipX: !el.flipX }))}
                      className={smallBtnCls(Boolean(selectedElement.flipX))}
                      title="Lật ngang (Shift+H)"
                    >
                      <FlipHorizontal2 className="w-3.5 h-3.5" />
                      Lật ngang
                    </button>
                    <button
                      onClick={() => onUpdateElement(selectedElement.id, (el) => ({ ...el, flipY: !el.flipY }))}
                      className={smallBtnCls(Boolean(selectedElement.flipY))}
                      title="Lật dọc (Shift+V)"
                    >
                      <FlipVertical2 className="w-3.5 h-3.5" />
                      Lật dọc
                    </button>
                    <button onClick={onOpenPerspective} className={smallBtnCls(Boolean(selectedElement.perspective && selectedElement.perspective.plane !== 'none'))}>
                      <Box className="w-3.5 h-3.5" />
                      Phối cảnh
                    </button>
                    {isImage && (
                      <button onClick={onToggleCrop} className={smallBtnCls(imageCropActive)}>
                        <Crop className="w-3.5 h-3.5" />
                        Cắt khung
                      </button>
                    )}
                    {isImage && hasCustomCrop && (
                      <button onClick={() => onResetCrop(selectedElement)} className={smallBtnCls()}>
                        <RotateCcw className="w-3.5 h-3.5" />
                        Khung gốc
                      </button>
                    )}
                    {hasInkRigMatch && isImage && onSwitchInkToRig && (
                      <button onClick={() => onSwitchInkToRig(selectedElement)} className={smallBtnCls()}>
                        <RotateCw className="w-3.5 h-3.5" />
                        Xoay góc 3D
                      </button>
                    )}
                    {(selectedElement.type === 'text' || selectedElement.type === 'bubble') && (
                      <button onClick={() => onOpenTextEdit(selectedElement.id)} className={smallBtnCls()}>
                        <Pencil className="w-3.5 h-3.5" />
                        Sửa chữ
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Inline Text/Bubble Editor */}
              {(selectedElement.type === 'text' || selectedElement.type === 'bubble') && (
                <div className="space-y-2 pt-3 border-t border-[#262632]">
                  <div className="font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-white/50">
                    Nội dung chữ & Thoại
                  </div>
                  <textarea
                    rows={3}
                    value={selectedElement.text}
                    onChange={(e) =>
                      onUpdateElement(
                        selectedElement.id,
                        (el) => ({ ...(el as BubbleElement | TextElement), text: e.target.value }),
                        false
                      )
                    }
                    className="w-full px-2.5 py-1.5 bg-[#121217] border border-[#2f2f3d] focus:border-white text-xs text-white outline-none resize-y"
                  />
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() =>
                        onUpdateElement(selectedElement.id, (el) => ({
                          ...(el as BubbleElement | TextElement),
                          fontSize: Math.max(10, (el as BubbleElement | TextElement).fontSize - 2),
                        }))
                      }
                      className={smallBtnCls()}
                    >
                      A-
                    </button>
                    <span className="font-mono text-[11px] tabular-nums px-1.5 text-white/80">
                      {(selectedElement as BubbleElement | TextElement).fontSize}px
                    </span>
                    <button
                      onClick={() =>
                        onUpdateElement(selectedElement.id, (el) => ({
                          ...(el as BubbleElement | TextElement),
                          fontSize: Math.min(120, (el as BubbleElement | TextElement).fontSize + 2),
                        }))
                      }
                      className={smallBtnCls()}
                    >
                      A+
                    </button>
                  </div>
                </div>
              )}

              {/* Inline SVG Color + Auto-Fill Inspector */}
              {isSvg && svgColors && (
                <div className="space-y-2 pt-3 border-t border-[#262632]">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-sky-300">
                      Màu SVG & Nét mực
                    </span>
                    <button
                      onClick={onOpenSheetImport}
                      className="text-[10px] font-mono text-white/55 hover:text-sky-300 underline underline-offset-2 cursor-pointer"
                    >
                      Power Stroke
                    </button>
                  </div>
                  <div className="border border-[#2b2b36] bg-[#121217] overflow-hidden">
                    <SvgColorPopover
                      variant="sheet"
                      hasFillLayer={svgColors.hasFillLayer}
                      fillColor={selectedElement.svgFillColor || svgColors.fillColor}
                      strokeColor={selectedElement.svgStrokeColor || svgColors.strokeColor}
                      isGeneratingFill={isGeneratingSvgFill}
                      canUpdateMaster={Boolean(svgMaster)}
                      masterLabel={svgMaster?.name}
                      onChangeFill={(c) => onChangeSvgFill(selectedElement, c)}
                      onChangeStroke={(c) => onChangeSvgStroke(selectedElement, c)}
                      onGenerateSilhouette={() => onGenerateSvgSilhouette(selectedElement)}
                      onApplyToMaster={
                        svgMaster ? () => onApplySvgColorsToMaster(selectedElement) : undefined
                      }
                      onClose={() => {}}
                    />
                  </div>
                </div>
              )}

              {/* Mèo Mập Flexible Pose & 12-Mouth Lip-Sync Controls (PNG Preset) */}
              {selectedElement.type === 'image' &&
                selectedElement.characterPackId === MEO_MAP_CHARACTER_ID && (
                  <MeoMapPoseInspector
                    element={selectedElement}
                    onUpdateElement={(updater) =>
                      onUpdateElement<ImageElement>(selectedElement.id, updater, true)
                    }
                    onSwitchToRig={
                      onSwitchMeoToRig ? () => onSwitchMeoToRig(selectedElement) : undefined
                    }
                  />
                )}

              {/* Layer Order & Lifecycle */}
              <div className="space-y-1.5 pt-3 border-t border-[#262632]">
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-white/50">
                  Thứ tự lớp
                </div>
                <div className="grid grid-cols-4 gap-1">
                  <button onClick={() => onMoveLayer(selectedElement.id, 'back')} title="Dưới cùng (Ctrl+[)" className={smallBtnCls()}>
                    <ArrowDownToLine className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => onMoveLayer(selectedElement.id, 'down')} title="Xuống 1 ([)" className={smallBtnCls()}>
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => onMoveLayer(selectedElement.id, 'up')} title="Lên 1 (])" className={smallBtnCls()}>
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => onMoveLayer(selectedElement.id, 'front')} title="Trên cùng (Ctrl+])" className={smallBtnCls()}>
                    <ArrowUpToLine className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  <button onClick={onDuplicate} className={smallBtnCls()}>
                    <Copy className="w-3.5 h-3.5" />
                    Nhân bản
                  </button>
                  <button onClick={onDelete} className={smallBtnCls(false, true)}>
                    <Trash2 className="w-3.5 h-3.5" />
                    Xóa (Del)
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }
);
RightPropertyInspector.displayName = 'RightPropertyInspector';
