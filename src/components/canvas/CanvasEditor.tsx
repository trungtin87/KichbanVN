import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Copy,
  Crop,
  Check,
  Download,
  Eye,
  EyeOff,
  FileCode2,
  FlipHorizontal2,
  Folder,
  FolderPlus,
  Grid3x3,
  Image as ImageIcon,
  Layers,
  Lock,
  Maximize2,
  MessageCircle,
  MessageSquare,
  MoreHorizontal,
  MoveHorizontal,
  Package,
  Plus,
  Redo2,
  RotateCcw,
  RotateCw,
  Search,
  Smile,
  Sparkles,
  Trash2,
  Type,
  Undo2,
  Unlock,
  Upload,
  UserRound,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  AssetCategory,
  BubbleElement,
  BubbleKind,
  CanvasElement,
  CharacterCrop,
  CharacterCropBox,
  CharacterElement,
  CharacterExpression,
  CharacterId,
  CharacterParts,
  CharacterPose,
  CustomAssetCategory,
  CustomAssetItem,
  HeadTurnValue,
  ImageCropInsets,
  ImageElement,
  Shot,
  TemplateId,
  TextElement,
  Project,
} from '../../types/storyboard';
import { CHARACTER_CATALOG, getCharacterBounds, VectorCharacter } from '../vector/VectorCharacter';
import {
  CATEGORY_META,
  PROP_CATALOG,
  TEMPLATE_CATALOG,
  VectorPropSvg,
  VectorTemplateSvg,
} from '../vector/VectorAssets';
import {
  INK_CHARACTER_CATALOG,
  INK_TEMPLATE_CATALOG,
  InkCharacterAsset,
  InkTemplateAsset,
} from '../../data/inkAssets';
import { ElementVisual } from '../vector/ElementRenderer';
import { BodyTurnIcon, HeadTurnIcon } from './CharacterTurnIcons';
import { CharacterBuilderSheet } from './CharacterBuilderSheet';
import {
  DEFAULT_PARTS_BY_CHARACTER,
  expressionToFace,
  poseToParts,
  resolveCharacterParts,
} from '../../data/characterParts';
import { createId, LOOK_STYLES } from '../../data/presets';
import { exportArtboardElementToPng, exportSelectedSvg, slugify } from '../../utils/export';
import { exportProjectToVectorSvg, exportShotToVectorSvg } from '../../utils/vectorExport';
import { exportStoryboardProPackage } from '../../utils/storyboardProExport';
import { AUTO_LIBRARY_ASSETS } from '../../data/autoAssets';
import {
  addUploadedAssets,
  loadUploadedAssets,
  readAssetFiles,
  removeUploadedAsset,
  resolveAssetAspect,
} from '../../utils/customAssetStore';
import { ShotArtboardPreview } from './ShotArtboardPreview';
import { fitBubbleTextLines, getBubbleSafeBox } from '../vector/bubbleLayout';

type DrawerTab = 'none' | 'search' | 'add' | 'elements' | 'more';
type CharSubTab = 'none' | 'customize' | 'bodyTurn' | 'headTurn' | 'pose' | 'expression' | 'crop';
type ResizeHandle = 'nw' | 'ne' | 'sw' | 'se' | 'n' | 's' | 'e' | 'w';

const ASSET_FOLDER_HINT = 'src/assets/library/characters/';

interface CanvasEditorProps {
  project: Project;
  shot: Shot;
  previousShot?: Shot;
  shotIndex: number;
  totalShots: number;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onUpdateShot: (updater: (shot: Shot) => Shot, recordHistory?: boolean) => void;
  onSelectShotByIndex: (index: number) => void;
  onAddNewShot: () => void;
}

const POSE_OPTIONS: { id: CharacterPose; label: string }[] = [
  { id: 'stand', label: 'Đứng' },
  { id: 'walk', label: 'Đi bộ' },
  { id: 'run', label: 'Chạy' },
  { id: 'wave', label: 'Vẫy tay' },
  { id: 'phone', label: 'Cầm điện thoại' },
  { id: 'laptop', label: 'Dùng máy tính' },
  { id: 'sit', label: 'Ngồi' },
  { id: 'point', label: 'Chỉ tay' },
  { id: 'think', label: 'Suy nghĩ' },
];

const EXPRESSION_OPTIONS: { id: CharacterExpression; label: string }[] = [
  { id: 'neutral', label: 'Bình thường' },
  { id: 'happy', label: 'Vui' },
  { id: 'laugh', label: 'Cười lớn' },
  { id: 'surprised', label: 'Ngạc nhiên' },
  { id: 'think', label: 'Đang nghĩ' },
  { id: 'wink', label: 'Nháy mắt' },
  { id: 'sad', label: 'Buồn' },
  { id: 'angry', label: 'Giận' },
];

const SHIRT_COLORS = [
  { label: 'Mực đen', value: '#14171A' },
  { label: 'Trắng', value: '#FFFFFF' },
  { label: 'Xanh biển', value: '#1D4ED8' },
  { label: 'Tím', value: '#7C3AED' },
  { label: 'Đỏ đô', value: '#B91C1C' },
  { label: 'Xanh lá', value: '#047857' },
];

export const CanvasEditor: React.FC<CanvasEditorProps> = ({
  project,
  shot,
  previousShot,
  shotIndex,
  totalShots,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onUpdateShot,
  onSelectShotByIndex,
  onAddNewShot,
}) => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const artboardRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const customPackInputRef = useRef<HTMLInputElement>(null);
  const customFolderInputRef = useRef<HTMLInputElement>(null);

  // Active two-finger touch pinch tracking
  const activeTouchesRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{ dist: number; zoom: number } | null>(null);
  const dragHistorySavedRef = useRef<boolean>(false);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawer, setDrawer] = useState<DrawerTab>('none');
  const [addMode, setAddMode] = useState<'rig' | 'ink'>('rig');
  const [charSubTab, setCharSubTab] = useState<CharSubTab>('none');
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [uploadedAssets, setUploadedAssets] = useState<CustomAssetItem[]>([]);
  const [uploadCategory, setUploadCategory] = useState<CustomAssetCategory>('character');
  const [customFilter, setCustomFilter] = useState<'all' | CustomAssetCategory>('all');
  const [isDraggingAssets, setIsDraggingAssets] = useState<boolean>(false);
  const [uploadNotice, setUploadNotice] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);
  const [copiedFolderPath, setCopiedFolderPath] = useState<boolean>(false);

  // View helpers
  const [zoomMultiplier, setZoomMultiplier] = useState<number>(1);
  const [baseScale, setBaseScale] = useState<number>(0.65);
  const [showGrid, setShowGrid] = useState<boolean>(false);
  const [showSafeGuides, setShowSafeGuides] = useState<boolean>(
    project.canvasWidth === project.canvasHeight
  );
  const [showOnionSkin, setShowOnionSkin] = useState<boolean>(false);
  const [showMoreMenu, setShowMoreMenu] = useState<boolean>(false);
  const [exportingSvg, setExportingSvg] = useState<boolean>(false);

  // Search Library state
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [libraryTab, setLibraryTab] = useState<'templates' | 'assets' | 'custom' | 'shapes'>('templates');
  const [activeCategory, setActiveCategory] = useState<AssetCategory | null>(null);

  // Free image crop mode toggle
  const [imageCropActive, setImageCropActive] = useState<boolean>(false);

  // Interaction state
  const [dragState, setDragState] = useState<{
    mode: 'move' | 'resize' | 'rotate';
    elementId: string;
    pointerId: number;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
    origRot: number;
    handle?: ResizeHandle;
    origCropBox?: CharacterCropBox;
    origCropInsets?: ImageCropInsets;
    origFlipX?: boolean;
    origFlipY?: boolean;
    origFontSize?: number;
    centerClientX?: number;
    centerClientY?: number;
    startAngle?: number;
  } | null>(null);

  const lookStroke = LOOK_STYLES.find((s) => s.id === project.style)?.stroke || '#14171A';
  const selectedElement = useMemo(
    () => shot.elements.find((el) => el.id === selectedId) || null,
    [shot.elements, selectedId]
  );
  const scale = baseScale * zoomMultiplier;

  const customAssets = useMemo(
    () => [...AUTO_LIBRARY_ASSETS, ...uploadedAssets],
    [uploadedAssets]
  );

  const characterLibraryAssets = useMemo(
    () => customAssets.filter((a) => (a.category || 'character') === 'character'),
    [customAssets]
  );

  const backgroundLibraryAssets = useMemo(
    () => customAssets.filter((a) => a.category === 'background'),
    [customAssets]
  );

  const filteredCustomAssets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return customAssets.filter((item) => {
      const cat = item.category || 'character';
      if (customFilter !== 'all' && cat !== customFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        (item.group || '').toLowerCase().includes(q) ||
        (item.format || '').toLowerCase().includes(q)
      );
    });
  }, [customAssets, customFilter, searchQuery]);

  useEffect(() => {
    let active = true;
    loadUploadedAssets().then((items) => {
      if (active) setUploadedAssets(items);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!uploadNotice) return;
    const t = window.setTimeout(() => setUploadNotice(null), 4200);
    return () => window.clearTimeout(t);
  }, [uploadNotice]);

  // Auto-fit artboard scale to available viewport
  useEffect(() => {
    const computeScale = () => {
      const el = viewportRef.current;
      if (!el) return;
      const isMobile = el.clientWidth < 640;
      const padX = isMobile ? 20 : 56;
      const padY = isMobile ? 88 : 108;
      const availW = Math.max(220, el.clientWidth - padX);
      const availH = Math.max(160, el.clientHeight - padY);
      const s = Math.min(availW / project.canvasWidth, availH / project.canvasHeight, 1.15);
      setBaseScale(Math.max(0.16, s));
    };
    computeScale();
    const ro = new ResizeObserver(computeScale);
    if (viewportRef.current) ro.observe(viewportRef.current);
    return () => ro.disconnect();
  }, [project.canvasWidth, project.canvasHeight]);

  // Clear selection if shot changes
  useEffect(() => {
    setSelectedId(null);
    setEditingTextId(null);
    setCharSubTab('none');
  }, [shot.id]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || editingTextId) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'd' && selectedId) {
        e.preventDefault();
        duplicateElement(selectedId);
        return;
      }
      if (e.key === 'Escape') {
        setSelectedId(null);
        setCharSubTab('none');
        setDrawer('none');
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        e.preventDefault();
        deleteElement(selectedId);
        return;
      }
      if (selectedId && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        const step = e.shiftKey ? 16 : 4;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        updateElement(selectedId, (el) => ({ ...el, x: Math.round(el.x + dx), y: Math.round(el.y + dy) }), false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedId, editingTextId, onUndo, onRedo, shot.elements]);

  // Global pointer drag handling for smooth mouse + touch move / resize / rotate
  useEffect(() => {
    if (!dragState) return;

    const handleMove = (e: PointerEvent) => {
      if (e.pointerId !== dragState.pointerId) return;
      const rawDx = e.clientX - dragState.startClientX;
      const rawDy = e.clientY - dragState.startClientY;
      if (dragState.mode === 'move' && !dragHistorySavedRef.current && Math.hypot(rawDx, rawDy) < 3) {
        return;
      }

      const shouldRecord = !dragHistorySavedRef.current;
      if (shouldRecord) {
        dragHistorySavedRef.current = true;
      }

      const dx = rawDx / scale;
      const dy = rawDy / scale;

      if (dragState.mode === 'move') {
        onUpdateShot(
          (prev) => ({
            ...prev,
            elements: prev.elements.map((el) =>
              el.id === dragState.elementId
                ? {
                    ...el,
                    x: Math.round(dragState.origX + dx),
                    y: Math.round(dragState.origY + dy),
                  }
                : el
            ),
          }),
          shouldRecord
        );
      } else if (dragState.mode === 'resize' && dragState.handle) {
        const el = shot.elements.find((x) => x.id === dragState.elementId);
        const handle = dragState.handle;
        const isEdge = handle === 'n' || handle === 's' || handle === 'e' || handle === 'w';
        const isCropActive =
          el &&
          ((el.type === 'character' && (charSubTab === 'crop' || isEdge)) ||
            (el.type === 'image' && !el.isBackground && (imageCropActive || isEdge)));

        // Transform delta into element local coordinates (respect rotation)
        const rad = -((dragState.origRot || 0) * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        const ldx = dx * cos - dy * sin;
        const ldy = dx * sin + dy * cos;

        if (isCropActive && el?.type === 'character' && dragState.origCropBox) {
          const ob = dragState.origCropBox;
          const bw = Math.max(1, ob.right - ob.left);
          const bh = Math.max(1, ob.bottom - ob.top);
          const sx = dragState.origW / bw;
          const sy = dragState.origH / bh;
          const flipX = Boolean(dragState.origFlipX);
          const flipY = Boolean(dragState.origFlipY);

          const effLeftDx = flipX ? -ldx : ldx;
          const effRightDx = flipX ? -ldx : ldx;
          const effTopDy = flipY ? -ldy : ldy;
          const effBottomDy = flipY ? -ldy : ldy;

          let nextLeft = ob.left;
          let nextRight = ob.right;
          let nextTop = ob.top;
          let nextBottom = ob.bottom;
          let newX = dragState.origX;
          let newY = dragState.origY;
          let newW = dragState.origW;
          let newH = dragState.origH;

          if (handle.includes('w')) {
            const delta = ldx / sx;
            if (!flipX) {
              nextLeft = Math.max(-140, Math.min(ob.right - 36, ob.left + delta));
              const used = (nextLeft - ob.left) * sx;
              newX = dragState.origX + used;
              newW = dragState.origW - used;
            } else {
              nextRight = Math.min(360, Math.max(ob.left + 36, ob.right + effLeftDx / sx));
              const used = (ob.right - nextRight) * sx;
              newX = dragState.origX + used;
              newW = dragState.origW - used;
            }
          }
          if (handle.includes('e')) {
            const delta = ldx / sx;
            if (!flipX) {
              nextRight = Math.min(360, Math.max(ob.left + 36, ob.right + delta));
              newW = (nextRight - nextLeft) * sx;
            } else {
              nextLeft = Math.max(-140, Math.min(ob.right - 36, ob.left + effRightDx / sx));
              newW = (nextRight - nextLeft) * sx;
            }
          }
          if (handle.includes('n')) {
            const delta = ldy / sy;
            if (!flipY) {
              nextTop = Math.max(-100, Math.min(ob.bottom - 36, ob.top + delta));
              const used = (nextTop - ob.top) * sy;
              newY = dragState.origY + used;
              newH = dragState.origH - used;
            } else {
              nextBottom = Math.min(620, Math.max(ob.top + 36, ob.bottom + effTopDy / sy));
              const used = (ob.bottom - nextBottom) * sy;
              newY = dragState.origY + used;
              newH = dragState.origH - used;
            }
          }
          if (handle.includes('s')) {
            const delta = ldy / sy;
            if (!flipY) {
              nextBottom = Math.min(620, Math.max(ob.top + 36, ob.bottom + delta));
              newH = (nextBottom - nextTop) * sy;
            } else {
              nextTop = Math.max(-100, Math.min(ob.bottom - 36, ob.top + effBottomDy / sy));
              newH = (nextBottom - nextTop) * sy;
            }
          }

          onUpdateShot(
            (prev) => ({
              ...prev,
              elements: prev.elements.map((item) =>
                item.id === dragState.elementId && item.type === 'character'
                  ? {
                      ...item,
                      x: Math.round(newX),
                      y: Math.round(newY),
                      width: Math.max(24, Math.round(newW)),
                      height: Math.max(24, Math.round(newH)),
                      cropBox: {
                        left: Math.round(nextLeft * 10) / 10,
                        right: Math.round(nextRight * 10) / 10,
                        top: Math.round(nextTop * 10) / 10,
                        bottom: Math.round(nextBottom * 10) / 10,
                      },
                    }
                  : item
              ),
            }),
            shouldRecord
          );
          return;
        }

        if (isCropActive && el?.type === 'image' && dragState.origCropInsets) {
          const oi = dragState.origCropInsets;
          const visW = Math.max(0.05, 1 - oi.left - oi.right);
          const visH = Math.max(0.05, 1 - oi.top - oi.bottom);
          const fullW = dragState.origW / visW;
          const fullH = dragState.origH / visH;
          const flipX = Boolean(dragState.origFlipX);
          const flipY = Boolean(dragState.origFlipY);

          let nextLeft = oi.left;
          let nextRight = oi.right;
          let nextTop = oi.top;
          let nextBottom = oi.bottom;
          let newX = dragState.origX;
          let newY = dragState.origY;

          if (handle.includes('w')) {
            if (!flipX) {
              nextLeft = Math.max(0, Math.min(1 - oi.right - 0.08, oi.left + ldx / fullW));
              newX = dragState.origX + (nextLeft - oi.left) * fullW;
            } else {
              nextRight = Math.max(0, Math.min(1 - oi.left - 0.08, oi.right + ldx / fullW));
              newX = dragState.origX + (nextRight - oi.right) * fullW;
            }
          }
          if (handle.includes('e')) {
            if (!flipX) {
              nextRight = Math.max(0, Math.min(1 - nextLeft - 0.08, oi.right - ldx / fullW));
            } else {
              nextLeft = Math.max(0, Math.min(1 - nextRight - 0.08, oi.left - ldx / fullW));
            }
          }
          if (handle.includes('n')) {
            if (!flipY) {
              nextTop = Math.max(0, Math.min(1 - oi.bottom - 0.08, oi.top + ldy / fullH));
              newY = dragState.origY + (nextTop - oi.top) * fullH;
            } else {
              nextBottom = Math.max(0, Math.min(1 - oi.top - 0.08, oi.bottom + ldy / fullH));
              newY = dragState.origY + (nextBottom - oi.bottom) * fullH;
            }
          }
          if (handle.includes('s')) {
            if (!flipY) {
              nextBottom = Math.max(0, Math.min(1 - nextTop - 0.08, oi.bottom - ldy / fullH));
            } else {
              nextTop = Math.max(0, Math.min(1 - nextBottom - 0.08, oi.top - ldy / fullH));
            }
          }

          const newW = (1 - nextLeft - nextRight) * fullW;
          const newH = (1 - nextTop - nextBottom) * fullH;
          const hasAnyCrop =
            nextTop > 0.002 || nextRight > 0.002 || nextBottom > 0.002 || nextLeft > 0.002;

          onUpdateShot(
            (prev) => ({
              ...prev,
              elements: prev.elements.map((item) =>
                item.id === dragState.elementId && item.type === 'image'
                  ? {
                      ...item,
                      x: Math.round(newX),
                      y: Math.round(newY),
                      width: Math.max(24, Math.round(newW)),
                      height: Math.max(24, Math.round(newH)),
                      cropMode: 'full',
                      cropInsets: hasAnyCrop
                        ? {
                            top: Math.round(nextTop * 1000) / 1000,
                            right: Math.round(nextRight * 1000) / 1000,
                            bottom: Math.round(nextBottom * 1000) / 1000,
                            left: Math.round(nextLeft * 1000) / 1000,
                          }
                        : undefined,
                    }
                  : item
              ),
            }),
            shouldRecord
          );
          return;
        }

        // Standard resize (corners keep aspect for characters/props/images; edges freely resize text/bubbles)
        const aspect = dragState.origW / Math.max(1, dragState.origH);
        let newX = dragState.origX;
        let newY = dragState.origY;
        let newW = dragState.origW;
        let newH = dragState.origH;

        const keepAspect =
          !isEdge &&
          (e.shiftKey || el?.type === 'character' || el?.type === 'prop' || el?.type === 'image');

        if (handle.includes('e')) {
          newW = Math.max(40, dragState.origW + ldx);
        }
        if (handle.includes('s')) {
          newH = Math.max(40, dragState.origH + ldy);
        }
        if (handle.includes('w')) {
          const proposed = Math.max(40, dragState.origW - ldx);
          newX = dragState.origX + (dragState.origW - proposed);
          newW = proposed;
        }
        if (handle.includes('n')) {
          const proposed = Math.max(40, dragState.origH - ldy);
          newY = dragState.origY + (dragState.origH - proposed);
          newH = proposed;
        }

        if (keepAspect) {
          newH = Math.max(40, newW / aspect);
          if (handle.includes('n')) {
            newY = dragState.origY + (dragState.origH - newH);
          }
        }

        const nextBubbleFont =
          el?.type === 'bubble' && dragState.origFontSize
            ? Math.max(
                10,
                Math.min(
                  120,
                  Math.round(
                    dragState.origFontSize *
                      Math.sqrt((newW / Math.max(1, dragState.origW)) * (newH / Math.max(1, dragState.origH)))
                  )
                )
              )
            : undefined;

        onUpdateShot(
          (prev) => ({
            ...prev,
            elements: prev.elements.map((item) => {
              if (item.id !== dragState.elementId) return item;
              if (item.type === 'bubble' && nextBubbleFont !== undefined) {
                return {
                  ...item,
                  x: Math.round(newX),
                  y: Math.round(newY),
                  width: Math.round(newW),
                  height: Math.round(newH),
                  fontSize: nextBubbleFont,
                };
              }
              return {
                ...item,
                x: Math.round(newX),
                y: Math.round(newY),
                width: Math.round(newW),
                height: Math.round(newH),
              };
            }),
          }),
          shouldRecord
        );
      } else if (
        dragState.mode === 'rotate' &&
        dragState.centerClientX !== undefined &&
        dragState.centerClientY !== undefined
      ) {
        const angle =
          Math.atan2(e.clientY - dragState.centerClientY, e.clientX - dragState.centerClientX) *
          (180 / Math.PI);
        let rot = Math.round(dragState.origRot + (angle - (dragState.startAngle || 0)));
        if (Math.abs(rot % 90) <= 3) {
          rot = Math.round(rot / 90) * 90;
        }
        onUpdateShot(
          (prev) => ({
            ...prev,
            elements: prev.elements.map((item) =>
              item.id === dragState.elementId ? { ...item, rotation: rot } : item
            ),
          }),
          shouldRecord
        );
      }
    };

    const handleUp = (e: PointerEvent) => {
      if (e.pointerId === dragState.pointerId) {
        setDragState(null);
      }
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [dragState, scale, onUpdateShot, shot.elements, charSubTab, imageCropActive]);

  // Two-finger pinch-to-zoom on mobile viewport
  const handleViewportPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'touch') return;
    activeTouchesRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activeTouchesRef.current.size === 2) {
      const pts = [...activeTouchesRef.current.values()];
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      pinchStartRef.current = { dist, zoom: zoomMultiplier };
      setDragState(null);
    }
  };

  const handleViewportPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'touch' || !activeTouchesRef.current.has(e.pointerId)) return;
    activeTouchesRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activeTouchesRef.current.size === 2 && pinchStartRef.current) {
      const pts = [...activeTouchesRef.current.values()];
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const ratio = dist / Math.max(10, pinchStartRef.current.dist);
      const nextZoom = Math.max(0.5, Math.min(2.8, +(pinchStartRef.current.zoom * ratio).toFixed(2)));
      setZoomMultiplier(nextZoom);
    }
  };

  const handleViewportPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    activeTouchesRef.current.delete(e.pointerId);
    if (activeTouchesRef.current.size < 2) {
      pinchStartRef.current = null;
    }
  };

  const updateElement = <T extends CanvasElement>(
    id: string,
    updater: (el: T) => T,
    recordHistory = true
  ) => {
    onUpdateShot(
      (prev) => ({
        ...prev,
        elements: prev.elements.map((el) => (el.id === id ? updater(el as T) : el)),
      }),
      recordHistory
    );
  };

  const addElement = (el: CanvasElement, insertAtBack = false) => {
    onUpdateShot(
      (prev) => ({
        ...prev,
        elements: insertAtBack ? [el, ...prev.elements] : [...prev.elements, el],
      }),
      true
    );
    setSelectedId(el.id);
    setDrawer('none');
    setShowMoreMenu(false);
  };

  const addInkCharacter = (asset: InkCharacterAsset) => {
    const h = Math.round(project.canvasHeight * 0.8 * asset.heightRatio);
    const w = Math.round(h * asset.aspect);
    const el: ImageElement = {
      id: createId('inkc'),
      type: 'image',
      name: asset.name,
      src: asset.src,
      objectFit: 'contain',
      cropMode: 'full',
      x: Math.round((project.canvasWidth - w) / 2),
      y: Math.round(project.canvasHeight - h - project.canvasHeight * 0.02),
      width: w,
      height: h,
      rotation: 0,
    };
    addElement(el);
    setCharSubTab('none');
  };

  const matchInkCharacter = (el: ImageElement): InkCharacterAsset | undefined => {
    return INK_CHARACTER_CATALOG.find(
      (ch) => ch.src === el.src || ch.name.toLowerCase() === el.name.trim().toLowerCase()
    );
  };

  const switchInkToRig = (im: ImageElement, rigId: CharacterId) => {
    const meta = CHARACTER_CATALOG.find((c) => c.id === rigId);
    if (!meta) return;
    const crop: CharacterCrop = im.cropMode || 'full';
    const parts = { ...DEFAULT_PARTS_BY_CHARACTER[rigId] };
    const bounds = getCharacterBounds(parts, crop);
    const aspect = (bounds.right - bounds.left) / Math.max(1, bounds.bottom - bounds.top);
    const nextW = Math.round(im.height * aspect);
    const clampedW = Math.max(80, Math.min(project.canvasWidth * 0.9, nextW));
    const centerX = im.x + im.width / 2;
    const rigEl: CharacterElement = {
      id: im.id,
      type: 'character',
      name: meta.name,
      characterId: rigId,
      pose: meta.defaultPose,
      bodyTurn: 0,
      headTurn: 0,
      expression: 'happy',
      crop,
      shirtColor: meta.defaultShirt,
      parts,
      flipX: im.flipX,
      flipY: im.flipY,
      opacity: im.opacity,
      x: Math.round(centerX - clampedW / 2),
      y: im.y,
      width: clampedW,
      height: im.height,
      rotation: im.rotation || 0,
    };
    onUpdateShot(
      (prev) => ({
        ...prev,
        elements: prev.elements.map((item) => (item.id === im.id ? rigEl : item)),
      }),
      true
    );
    setSelectedId(rigEl.id);
    setCharSubTab('bodyTurn');
  };

  const addInkTemplate = (tpl: InkTemplateAsset) => {
    onUpdateShot((prev) => {
      const withoutBg = prev.elements.filter(
        (el) => !(el.type === 'template' || (el.type === 'image' && el.isBackground))
      );
      const bgEl: ImageElement = {
        id: createId('bg'),
        type: 'image',
        name: tpl.name,
        src: tpl.src,
        objectFit: 'cover',
        isBackground: true,
        x: 0,
        y: 0,
        width: project.canvasWidth,
        height: project.canvasHeight,
        rotation: 0,
        locked: true,
      };
      return { ...prev, elements: [bgEl, ...withoutBg] };
    }, true);
    setDrawer('none');
  };

  const addRigCharacter = (characterId: CharacterId) => {
    const meta = CHARACTER_CATALOG.find((c) => c.id === characterId)!;
    const parts = { ...DEFAULT_PARTS_BY_CHARACTER[characterId] };
    const bounds = getCharacterBounds(parts, 'full');
    const aspect = (bounds.right - bounds.left) / Math.max(1, bounds.bottom - bounds.top);
    const h = Math.round(project.canvasHeight * 0.8 * meta.heightRatio);
    const w = Math.round(h * aspect);
    const el: CharacterElement = {
      id: createId('char'),
      type: 'character',
      name: meta.name,
      characterId,
      pose: meta.defaultPose,
      bodyTurn: 0,
      headTurn: 0,
      expression: 'happy',
      crop: 'full',
      shirtColor: meta.defaultShirt,
      parts,
      x: Math.round((project.canvasWidth - w) / 2),
      y: Math.round(project.canvasHeight - h - project.canvasHeight * 0.025),
      width: w,
      height: h,
      rotation: 0,
    };
    addElement(el);
    setCharSubTab('customize');
  };

  const addProp = (propId: string) => {
    const meta = PROP_CATALOG.find((p) => p.id === propId)!;
    const baseSize = Math.round(Math.min(project.canvasWidth, project.canvasHeight) * 0.24);
    const w = meta.aspect >= 1 ? baseSize : Math.round(baseSize * meta.aspect);
    const h = meta.aspect >= 1 ? Math.round(baseSize / meta.aspect) : baseSize;
    addElement({
      id: createId('prop'),
      type: 'prop',
      name: meta.name,
      propId,
      x: Math.round((project.canvasWidth - w) / 2),
      y: Math.round((project.canvasHeight - h) / 2),
      width: w,
      height: h,
      rotation: 0,
    });
  };

  const addTemplate = (templateId: TemplateId) => {
    const meta = TEMPLATE_CATALOG.find((t) => t.id === templateId)!;
    onUpdateShot((prev) => {
      const withoutBg = prev.elements.filter(
        (el) => !(el.type === 'template' || (el.type === 'image' && el.isBackground))
      );
      const tplEl: CanvasElement = {
        id: createId('tpl'),
        type: 'template',
        name: meta.name,
        templateId,
        x: 0,
        y: 0,
        width: project.canvasWidth,
        height: project.canvasHeight,
        rotation: 0,
        locked: true,
      };
      return { ...prev, elements: [tplEl, ...withoutBg] };
    }, true);
    setDrawer('none');
  };

  const addCustomAssetToCanvas = async (asset: CustomAssetItem) => {
    const cat = asset.category || 'character';
    if (cat === 'background') {
      onUpdateShot((prev) => {
        const withoutBg = prev.elements.filter(
          (el) => !(el.type === 'template' || (el.type === 'image' && el.isBackground))
        );
        const bgEl: ImageElement = {
          id: createId('bg'),
          type: 'image',
          name: asset.name,
          src: asset.src,
          objectFit: 'cover',
          isBackground: true,
          x: 0,
          y: 0,
          width: project.canvasWidth,
          height: project.canvasHeight,
          rotation: 0,
          locked: true,
        };
        return { ...prev, elements: [bgEl, ...withoutBg] };
      }, true);
      setDrawer('none');
      return;
    }

    const aspect =
      asset.source === 'folder'
        ? await resolveAssetAspect(asset.src, asset.format)
        : asset.aspect || 0.65;

    const heightRatio = cat === 'character' ? 0.78 : 0.42;
    const maxW = project.canvasWidth * (cat === 'character' ? 0.78 : 0.6);
    let h = Math.round(project.canvasHeight * heightRatio);
    let w = Math.round(h * aspect);
    if (w > maxW) {
      w = Math.round(maxW);
      h = Math.max(40, Math.round(w / Math.max(0.05, aspect)));
    }
    const y =
      cat === 'character'
        ? Math.round(project.canvasHeight - h - project.canvasHeight * 0.025)
        : Math.round((project.canvasHeight - h) / 2);

    addElement({
      id: createId(cat === 'character' ? 'charimg' : 'custom'),
      type: 'image',
      name: asset.group ? `${asset.group} · ${asset.name}` : asset.name,
      src: asset.src,
      objectFit: 'contain',
      blendMultiply: asset.format !== 'svg',
      cropMode: 'full',
      x: Math.round((project.canvasWidth - w) / 2),
      y,
      width: w,
      height: h,
      rotation: 0,
    });
    setDrawer('none');
  };

  const addBubble = (bubble: BubbleKind) => {
    const w = 320;
    const h = 175;
    addElement({
      id: createId('bubble'),
      type: 'bubble',
      name: bubble === 'thought' ? 'Bóng suy nghĩ' : bubble === 'shout' ? 'Bóng hét' : 'Bóng thoại',
      bubble,
      text: bubble === 'thought' ? 'Hmm...' : 'Xin chào!',
      tailSide: 'left',
      fontSize: 24,
      strokeColor: '#14171A',
      fillColor: '#FFFFFF',
      x: Math.round((project.canvasWidth - w) / 2),
      y: Math.round(project.canvasHeight * 0.14),
      width: w,
      height: h,
      rotation: 0,
    } as BubbleElement);
  };

  const addText = () => {
    const w = 360;
    const h = 76;
    const el: TextElement = {
      id: createId('text'),
      type: 'text',
      name: 'Văn bản',
      text: 'Nhập ghi chú hoặc tiêu đề...',
      fontSize: 36,
      color: '#14171A',
      align: 'center',
      bold: true,
      x: Math.round((project.canvasWidth - w) / 2),
      y: Math.round(project.canvasHeight * 0.12),
      width: w,
      height: h,
      rotation: 0,
    };
    addElement(el);
    setEditingTextId(el.id);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const src = reader.result as string;
      const img = new Image();
      img.onload = () => {
        const maxW = project.canvasWidth * 0.6;
        const maxH = project.canvasHeight * 0.6;
        const ratio = Math.min(maxW / img.width, maxH / img.height, 1);
        const w = Math.round(img.width * ratio);
        const h = Math.round(img.height * ratio);
        addElement({
          id: createId('img'),
          type: 'image',
          name: file.name.replace(/\.[^.]+$/, ''),
          src,
          objectFit: 'contain',
          blendMultiply: file.type === 'image/jpeg',
          x: Math.round((project.canvasWidth - w) / 2),
          y: Math.round((project.canvasHeight - h) / 2),
          width: w,
          height: h,
          rotation: 0,
        });
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const importFilesIntoLibrary = async (files: File[], targetCategory: CustomAssetCategory) => {
    if (files.length === 0) return;
    const { items, skipped } = await readAssetFiles(files, targetCategory, () =>
      createId('myasset')
    );
    if (items.length > 0) {
      await addUploadedAssets(items);
      setUploadedAssets((prev) => [...items, ...prev]);
      const catLabel =
        targetCategory === 'character'
          ? 'nhân vật'
          : targetCategory === 'background'
            ? 'bối cảnh'
            : 'đạo cụ';
      const skipNote = skipped > 0 ? ` (bỏ qua ${skipped} tệp không hỗ trợ)` : '';
      setUploadNotice({
        text: `Đã thêm ${items.length} tệp vào thư viện ${catLabel}${skipNote}.`,
        tone: 'ok',
      });
    } else {
      setUploadNotice({
        text: 'Không tìm thấy tệp ảnh (.svg, .png, .webp hoặc .jpg) hợp lệ.',
        tone: 'err',
      });
    }
  };

  const handleImportCustomPack = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    await importFilesIntoLibrary(files, uploadCategory);
  };

  const handleDeleteUploadedAsset = async (id: string) => {
    await removeUploadedAsset(id);
    setUploadedAssets((prev) => prev.filter((x) => x.id !== id));
  };

  const openQuickCharacterUpload = () => {
    setUploadCategory('character');
    customPackInputRef.current?.click();
  };

  const copyAssetFolderPath = async () => {
    try {
      await navigator.clipboard.writeText(ASSET_FOLDER_HINT);
      setCopiedFolderPath(true);
      window.setTimeout(() => setCopiedFolderPath(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const duplicateElement = (id: string) => {
    const found = shot.elements.find((el) => el.id === id);
    if (!found) return;
    const copy: CanvasElement = {
      ...JSON.parse(JSON.stringify(found)),
      id: createId(found.type),
      x: found.x + 28,
      y: found.y + 24,
      locked: false,
    };
    addElement(copy);
  };

  const deleteElement = (id: string) => {
    onUpdateShot(
      (prev) => ({
        ...prev,
        elements: prev.elements.filter((el) => el.id !== id),
      }),
      true
    );
    if (selectedId === id) {
      setSelectedId(null);
      setCharSubTab('none');
    }
  };

  const moveLayer = (id: string, dir: 'up' | 'down' | 'front' | 'back') => {
    onUpdateShot((prev) => {
      const idx = prev.elements.findIndex((el) => el.id === id);
      if (idx === -1) return prev;
      const arr = [...prev.elements];
      const [item] = arr.splice(idx, 1);
      if (dir === 'up') arr.splice(Math.min(arr.length, idx + 1), 0, item);
      if (dir === 'down') arr.splice(Math.max(0, idx - 1), 0, item);
      if (dir === 'front') arr.push(item);
      if (dir === 'back') arr.unshift(item);
      return { ...prev, elements: arr };
    }, true);
  };

  const fitCharacterToBounds = (
    el: CharacterElement,
    nextParts: CharacterParts,
    nextCrop: CharacterCrop,
    nextCropBox?: CharacterCropBox
  ): CharacterElement => {
    const currParts = resolveCharacterParts(el.characterId, el.pose, el.expression, el.parts);
    const currBounds = getCharacterBounds(currParts, el.crop, el.cropBox);
    const nextBounds = getCharacterBounds(nextParts, nextCrop, nextCropBox);
    const currW = Math.max(1, currBounds.right - currBounds.left);
    const currH = Math.max(1, currBounds.bottom - currBounds.top);
    const nextW = Math.max(1, nextBounds.right - nextBounds.left);
    const nextH = Math.max(1, nextBounds.bottom - nextBounds.top);

    const worldTorsoX = el.x + ((100 - currBounds.left) / currW) * el.width;
    const nextTorsoRatio = (100 - nextBounds.left) / nextW;

    // Auto-expand/contract horizontally when poses change in unconstrained full mode without shrinking the character
    if (!nextCropBox && el.crop === nextCrop && nextCrop === 'full') {
      const currScaleY = el.height / currH;
      const newWidth = Math.max(48, Math.round(nextW * currScaleY));
      return {
        ...el,
        parts: nextParts,
        crop: nextCrop,
        cropBox: undefined,
        width: newWidth,
        x: Math.round(worldTorsoX - nextTorsoRatio * newWidth),
      };
    }

    // For explicit crop presets or custom cropBox sliders, keep element height comfortable and update aspect cleanly
    const newWidth = Math.max(
      48,
      Math.min(project.canvasWidth * 0.96, Math.round(el.height * (nextW / nextH)))
    );
    return {
      ...el,
      parts: nextParts,
      crop: nextCrop,
      cropBox: nextCropBox,
      width: newWidth,
      x: Math.round(
        Math.max(-newWidth * 0.35, Math.min(project.canvasWidth - newWidth * 0.35, worldTorsoX - nextTorsoRatio * newWidth))
      ),
    };
  };

  const handleCropChange = (charEl: CharacterElement, crop: CharacterCrop, cropBox?: CharacterCropBox) => {
    const parts = resolveCharacterParts(charEl.characterId, charEl.pose, charEl.expression, charEl.parts);
    updateElement<CharacterElement>(charEl.id, (el) => fitCharacterToBounds(el, parts, crop, cropBox));
  };

  const handleArtboardPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      setSelectedId(null);
      setCharSubTab('none');
      setImageCropActive(false);
      setEditingTextId(null);
      setShowMoreMenu(false);
    }
  };

  const handleExportFrame = async () => {
    if (!artboardRef.current) return;
    const prevSelected = selectedId;
    setSelectedId(null);
    await new Promise((r) => setTimeout(r, 60));
    try {
      await exportArtboardElementToPng(
        artboardRef.current,
        project.canvasWidth,
        project.canvasHeight,
        `${slugify(project.title)}-shot-${shotIndex + 1}`
      );
    } finally {
      setSelectedId(prevSelected);
    }
  };

  const handleExportShotSvg = async () => {
    if (exportingSvg) return;
    setExportingSvg(true);
    try {
      await exportShotToVectorSvg(project, shot, shotIndex);
    } finally {
      setExportingSvg(false);
    }
  };

  const handleExportProjectSvg = async () => {
    if (exportingSvg) return;
    setExportingSvg(true);
    try {
      await exportProjectToVectorSvg(project);
    } finally {
      setExportingSvg(false);
      setDrawer('none');
    }
  };

  const handleExportStoryboardPro = async () => {
    if (exportingSvg) return;
    setExportingSvg(true);
    try {
      await exportStoryboardProPackage(project);
    } finally {
      setExportingSvg(false);
      setDrawer('none');
    }
  };

  // Filtered library props & templates
  const filteredProps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return PROP_CATALOG.filter((p) => {
      if (activeCategory && p.category !== activeCategory && !q) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.keywords.some((k) => k.toLowerCase().includes(q)) ||
        p.category.includes(q)
      );
    });
  }, [searchQuery, activeCategory]);

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return TEMPLATE_CATALOG.filter((t) => {
      if (activeCategory && t.category !== activeCategory && !q) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [searchQuery, activeCategory]);

  const handleStartDrag = (
    e: React.PointerEvent,
    el: CanvasElement,
    mode: 'move' | 'resize' | 'rotate',
    handle?: ResizeHandle
  ) => {
    if (el.locked || editingTextId === el.id) return;
    if (activeTouchesRef.current.size >= 2) return;
    e.stopPropagation();
    if (selectedId !== el.id) {
      setImageCropActive(false);
    }
    setSelectedId(el.id);
    setShowMoreMenu(false);
    // Defer history snapshot until actual movement exceeds threshold
    dragHistorySavedRef.current = false;

    if (mode === 'rotate') {
      const box = (e.currentTarget as HTMLElement).parentElement?.getBoundingClientRect();
      const cx = box ? box.left + box.width / 2 : e.clientX;
      const cy = box ? box.top + box.height / 2 : e.clientY;
      setDragState({
        mode: 'rotate',
        elementId: el.id,
        pointerId: e.pointerId,
        startClientX: e.clientX,
        startClientY: e.clientY,
        origX: el.x,
        origY: el.y,
        origW: el.width,
        origH: el.height,
        origRot: el.rotation || 0,
        centerClientX: cx,
        centerClientY: cy,
        startAngle: Math.atan2(e.clientY - cy, e.clientX - cx) * (180 / Math.PI),
      });
      return;
    }

    let origCropBox: CharacterCropBox | undefined;
    let origCropInsets: ImageCropInsets | undefined;
    let origFontSize: number | undefined;

    if (mode === 'resize') {
      if (el.type === 'character') {
        const parts = resolveCharacterParts(el.characterId, el.pose, el.expression, el.parts);
        origCropBox = getCharacterBounds(parts, el.crop, el.cropBox);
      } else if (el.type === 'image' && !el.isBackground) {
        origCropInsets = el.cropInsets
          ? { ...el.cropInsets }
          : { top: 0, right: 0, bottom: 0, left: 0 };
      } else if (el.type === 'bubble') {
        origFontSize = el.fontSize || 24;
      }
    }

    setDragState({
      mode,
      elementId: el.id,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: el.x,
      origY: el.y,
      origW: el.width,
      origH: el.height,
      origRot: el.rotation || 0,
      handle,
      origCropBox,
      origCropInsets,
      origFlipX: el.flipX,
      origFlipY: el.flipY,
      origFontSize,
    });
  };

  return (
    <div className="relative flex flex-col flex-1 min-h-0 ledger-grid overflow-hidden select-none overscroll-none">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleImageUpload}
      />
      <input
        ref={customPackInputRef}
        type="file"
        accept=".svg,.png,.webp,.jpg,.jpeg,image/svg+xml,image/png,image/webp,image/jpeg"
        multiple
        className="hidden"
        onChange={handleImportCustomPack}
      />
      <input
        ref={customFolderInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={handleImportCustomPack}
        {...({ webkitdirectory: '', directory: '' } as Record<string, string>)}
      />

      {/* Compact Shot Switcher Bar */}
      <div className="flex items-center justify-between px-3 sm:px-6 py-1.5 bg-[#141418] border-b-2 border-[#282832] shrink-0">
        <div className="flex items-center gap-1">
          <button
            onClick={() => onSelectShotByIndex(Math.max(0, shotIndex - 1))}
            disabled={shotIndex === 0}
            className="w-8 h-8 flex items-center justify-center border-[1.5px] border-[#363644] bg-[#1c1c24] text-white/85 hover:border-white/70 hover:bg-[#252530] disabled:opacity-30 cursor-pointer shadow-[2px_2px_0_#000000]"
            title="Cảnh trước"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="font-mono text-xs font-bold text-white whitespace-nowrap tabular-nums px-2">
            #{String(shotIndex + 1).padStart(2, '0')} / {String(totalShots).padStart(2, '0')}
          </span>
          <button
            onClick={() => onSelectShotByIndex(Math.min(totalShots - 1, shotIndex + 1))}
            disabled={shotIndex >= totalShots - 1}
            className="w-8 h-8 flex items-center justify-center border-[1.5px] border-[#363644] bg-[#1c1c24] text-white/85 hover:border-white/70 hover:bg-[#252530] disabled:opacity-30 cursor-pointer shadow-[2px_2px_0_#000000]"
            title="Cảnh tiếp"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            onClick={onAddNewShot}
            className="ml-1.5 inline-flex items-center gap-1 px-2.5 h-8 font-mono text-[11px] font-bold uppercase text-white/90 bg-[#1c1c24] border-[1.5px] border-[#363644] hover:bg-white hover:text-[#121214] hover:border-white transition-colors whitespace-nowrap cursor-pointer shadow-[2px_2px_0_#000000]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden xs:inline">Cảnh mới</span>
          </button>
        </div>

        <div className="flex items-center gap-1 text-xs text-white/85">
          <button
            onClick={() => setShowGrid((v) => !v)}
            className={`hidden sm:inline-flex items-center gap-1 px-2.5 h-8 border-[1.5px] font-mono text-[11px] font-bold uppercase transition-colors cursor-pointer shadow-[2px_2px_0_#000000] ${
              showGrid
                ? 'bg-white text-[#121214] border-white'
                : 'bg-[#1c1c24] border-[#363644] text-white/80 hover:border-white/70 hover:text-white'
            }`}
          >
            <Grid3x3 className="w-3.5 h-3.5" />
            Lưới
          </button>
          <button
            onClick={() => setShowSafeGuides((v) => !v)}
            title="Hiện khung an toàn dùng chung cho 16:9 & 9:16"
            className={`hidden sm:inline-flex items-center gap-1 px-2.5 h-8 border-[1.5px] font-mono text-[11px] font-bold uppercase transition-colors whitespace-nowrap cursor-pointer shadow-[2px_2px_0_#000000] ${
              showSafeGuides
                ? 'bg-white text-[#121214] border-white'
                : 'bg-[#1c1c24] border-[#363644] text-white/80 hover:border-white/70 hover:text-white'
            }`}
          >
            16:9 / 9:16
          </button>
          <button
            onClick={() => setShowOnionSkin((v) => !v)}
            disabled={!previousShot}
            className={`hidden sm:inline-flex items-center gap-1 px-2.5 h-8 border-[1.5px] font-mono text-[11px] font-bold uppercase transition-colors disabled:opacity-35 cursor-pointer shadow-[2px_2px_0_#000000] ${
              showOnionSkin
                ? 'bg-white text-[#121214] border-white'
                : 'bg-[#1c1c24] border-[#363644] text-white/80 hover:border-white/70 hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Bóng mờ
          </button>
          <div className="hidden md:flex items-center gap-1 mx-1">
            <button
              onClick={() => setZoomMultiplier((z) => Math.max(0.5, +(z - 0.15).toFixed(2)))}
              className="w-8 h-8 flex items-center justify-center bg-[#1c1c24] border-[1.5px] border-[#363644] text-white/80 hover:border-white/70 hover:text-white cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setZoomMultiplier(1)}
              className="px-1.5 font-mono tabular-nums text-[11px] font-bold bg-[#1c1c24] border-[1.5px] border-[#363644] text-white hover:border-white/70 min-w-[46px] h-8 cursor-pointer"
            >
              {Math.round(zoomMultiplier * 100)}%
            </button>
            <button
              onClick={() => setZoomMultiplier((z) => Math.min(2.8, +(z + 0.15).toFixed(2)))}
              className="w-8 h-8 flex items-center justify-center bg-[#1c1c24] border-[1.5px] border-[#363644] text-white/80 hover:border-white/70 hover:text-white cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
          <button
            onClick={handleExportShotSvg}
            disabled={exportingSvg}
            title="Xuất cảnh hiện tại ra tệp hình vẽ nét (.svg)"
            className="btn-ink-outline inline-flex items-center gap-1 px-2.5 h-8 font-mono text-[11px] font-bold uppercase whitespace-nowrap disabled:opacity-50 cursor-pointer"
          >
            <FileCode2 className="w-3.5 h-3.5" />
            Hình vẽ
          </button>
          <button
            onClick={handleExportFrame}
            title="Tải ảnh cảnh hiện tại (.png)"
            className="btn-ink-solid inline-flex items-center gap-1.5 px-3 h-8 font-mono text-[11px] font-bold uppercase whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Tải ảnh
          </button>
        </div>
      </div>

      {/* Main Canvas Stage (keeps artboard height 100% locked — panels overlay above it) */}
      <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
      {/* Main Centered Artboard Viewport with Pinch-to-Zoom */}
      <div
        ref={viewportRef}
        onPointerDown={handleViewportPointerDown}
        onPointerMove={handleViewportPointerMove}
        onPointerUp={handleViewportPointerUp}
        onPointerCancel={handleViewportPointerUp}
        className="relative flex-1 min-h-0 flex items-center justify-center overflow-auto overscroll-contain"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            setSelectedId(null);
            setCharSubTab('none');
            setEditingTextId(null);
            setShowMoreMenu(false);
          }
        }}
      >
        <div
          className="relative shrink-0 shadow-[6px_6px_0_#000000] border-2 border-white"
          style={{
            width: `${project.canvasWidth * scale}px`,
            height: `${project.canvasHeight * scale}px`,
          }}
        >
          {/* Real-scale inner artboard */}
          <div
            ref={artboardRef}
            onPointerDown={handleArtboardPointerDown}
            className="relative origin-top-left cursor-default"
            style={{
              width: `${project.canvasWidth}px`,
              height: `${project.canvasHeight}px`,
              transform: `scale(${scale})`,
              backgroundColor: shot.background || '#FFFFFF',
            }}
          >
            {/* Onion skin previous frame overlay */}
            {showOnionSkin && previousShot && (
              <div
                data-export-exclude="true"
                className="absolute inset-0 pointer-events-none opacity-20"
              >
                <ShotArtboardPreview
                  shot={previousShot}
                  canvasWidth={project.canvasWidth}
                  canvasHeight={project.canvasHeight}
                  strokeColor="#7C3AED"
                />
              </div>
            )}

            {/* Rule of thirds grid */}
            {showGrid && (
              <div
                data-export-exclude="true"
                className="absolute inset-0 pointer-events-none artboard-grid z-20"
              />
            )}

            {/* Safe-zone crop guides for dual 16:9 & 9:16 composition (ideal on 16x16 / 1:1 master canvas) */}
            {showSafeGuides && (() => {
              const cw = project.canvasWidth;
              const ch = project.canvasHeight;
              const w16 = Math.min(cw, (ch * 16) / 9);
              const h16 = Math.min(ch, (cw * 9) / 16);
              const x16 = (cw - w16) / 2;
              const y16 = (ch - h16) / 2;
              const w9 = Math.min(cw, (ch * 9) / 16);
              const h9 = Math.min(ch, (cw * 16) / 9);
              const x9 = (cw - w9) / 2;
              const y9 = (ch - h9) / 2;
              const strokePx = Math.max(1.5, 2 / scale);
              const labelFs = Math.max(12, Math.round(13 / scale));
              return (
                <div
                  data-export-exclude="true"
                  className="absolute inset-0 pointer-events-none z-20"
                >
                  {/* 16:9 Landscape Guide */}
                  <div
                    className="absolute border-dashed border-sky-600/80"
                    style={{
                      left: `${x16}px`,
                      top: `${y16}px`,
                      width: `${w16}px`,
                      height: `${h16}px`,
                      borderWidth: `${strokePx}px`,
                      backgroundColor: 'rgba(2, 132, 199, 0.03)',
                    }}
                  >
                    <span
                      className="absolute top-1 left-1.5 px-1.5 py-0.5 rounded bg-sky-600 text-white font-bold leading-none"
                      style={{ fontSize: `${labelFs}px` }}
                    >
                      16:9
                    </span>
                  </div>
                  {/* 9:16 Portrait Guide */}
                  <div
                    className="absolute border-dashed border-violet-600/80"
                    style={{
                      left: `${x9}px`,
                      top: `${y9}px`,
                      width: `${w9}px`,
                      height: `${h9}px`,
                      borderWidth: `${strokePx}px`,
                      backgroundColor: 'rgba(124, 58, 237, 0.03)',
                    }}
                  >
                    <span
                      className="absolute top-1 right-1.5 px-1.5 py-0.5 rounded bg-violet-600 text-white font-bold leading-none"
                      style={{ fontSize: `${labelFs}px` }}
                    >
                      9:16
                    </span>
                  </div>
                </div>
              );
            })()}

            {/* Rendered Elements */}
            {shot.elements
              .filter((el) => !el.hidden)
              .map((el) => {
                const isSelected = el.id === selectedId;
                const isEditing = el.id === editingTextId;
                const isBg = el.type === 'template' || (el.type === 'image' && el.isBackground);
                const flip = `${el.flipX ? 'scaleX(-1)' : ''} ${el.flipY ? 'scaleY(-1)' : ''}`.trim();
                const nearTopEdge = el.y * scale < 74;

                return (
                  <div
                    key={el.id}
                    onPointerDown={(e) => handleStartDrag(e, el, 'move')}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      if (el.type === 'text' || el.type === 'bubble') {
                        setSelectedId(el.id);
                        setEditingTextId(el.id);
                      }
                    }}
                    className={`absolute origin-center ${
                      el.locked ? 'pointer-events-auto' : 'cursor-move touch-none'
                    }`}
                    style={{
                      left: `${el.x}px`,
                      top: `${el.y}px`,
                      width: `${el.width}px`,
                      height: `${el.height}px`,
                      opacity: el.opacity ?? 1,
                      transform: `rotate(${el.rotation || 0}deg)`,
                      zIndex: isBg ? 1 : isSelected ? 30 : 10,
                    }}
                  >
                    <div className="w-full h-full" style={{ transform: flip || undefined }}>
                      {isEditing && el.type === 'text' ? (
                        <textarea
                          autoFocus
                          value={el.text}
                          onChange={(e) =>
                            updateElement<TextElement>(el.id, (t) => ({ ...t, text: e.target.value }), false)
                          }
                          onBlur={() => setEditingTextId(null)}
                          className="w-full h-full bg-white/85 resize-none outline-none px-2 py-1 leading-tight"
                          style={{
                            fontSize: `${el.fontSize}px`,
                            color: el.color,
                            textAlign: el.align,
                            fontWeight: el.bold ? 700 : 500,
                          }}
                        />
                      ) : isEditing && el.type === 'bubble' ? (() => {
                        const box = getBubbleSafeBox(el.bubble);
                        const fitted = fitBubbleTextLines(
                          el.text,
                          el.bubble,
                          el.width,
                          el.height,
                          Math.max(10, el.fontSize || 24)
                        );
                        return (
                          <div className="relative w-full h-full">
                            <ElementVisual element={{ ...el, text: '' }} strokeColor={lookStroke} />
                            <div
                              className="absolute flex items-center justify-center"
                              style={{
                                left: `${box.left * 100}%`,
                                right: `${box.right * 100}%`,
                                top: `${box.top * 100}%`,
                                bottom: `${box.bottom * 100}%`,
                              }}
                            >
                              <textarea
                                autoFocus
                                rows={Math.max(1, fitted.lines.length)}
                                value={el.text}
                                onChange={(e) =>
                                  updateElement<BubbleElement>(
                                    el.id,
                                    (b) => ({ ...b, text: e.target.value }),
                                    false
                                  )
                                }
                                onBlur={() => setEditingTextId(null)}
                                className="w-full max-h-full bg-transparent resize-none outline-none text-center font-medium text-[#14171A] overflow-hidden"
                                style={{
                                  fontSize: `${fitted.fontSize}px`,
                                  lineHeight: 1.24,
                                  overflowWrap: 'anywhere',
                                  wordBreak: 'break-word',
                                }}
                              />
                            </div>
                          </div>
                        );
                      })() : (
                        <ElementVisual element={el} strokeColor={lookStroke} />
                      )}
                    </div>

                    {/* Selection Bounding Box + Smart Clamped Floating Action Bar + Generous Touch Handles */}
                    {isSelected && !el.locked && (
                      <div
                        data-export-exclude="true"
                        className="absolute inset-0 pointer-events-none"
                      >
                        <div
                          className="absolute inset-0 border-[#B23A22]"
                          style={{ borderWidth: `${Math.max(1.5, 2 / scale)}px` }}
                        />

                        {/* Smart Floating Action Bar on Desktop (mobile uses pinned top bar below shot switcher) */}
                        <div
                          className="hidden sm:flex absolute left-1/2 pointer-events-auto items-center gap-0.5 bg-[#1B1814] text-white border border-[#1B1814] shadow-[3px_3px_0_#B23A22] px-1.5 py-1 touch-none"
                          style={{
                            ...(nearTopEdge
                              ? { bottom: `${-62 / scale}px`, transformOrigin: 'center top' }
                              : { top: `${-58 / scale}px`, transformOrigin: 'center bottom' }),
                            transform: `translateX(-50%) scale(${1 / scale})`,
                          }}
                          onPointerDown={(e) => e.stopPropagation()}
                        >
                          {el.type === 'character' && (
                            <button
                              onClick={() =>
                                setCharSubTab((t) => (t === 'customize' ? 'none' : 'customize'))
                              }
                              className={`w-9 h-9 flex items-center justify-center rounded-full hover:bg-white/20 active:bg-white/30 ${
                                charSubTab === 'customize' ? 'bg-white/25' : ''
                              }`}
                              title="Tùy biến nhân vật"
                            >
                              <Sparkles className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            onClick={() => duplicateElement(el.id)}
                            className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-white/20 active:bg-white/30"
                            title="Nhân bản"
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                          <button
                            onClick={(e) => {
                              const wrapper = (e.currentTarget as HTMLElement).closest('.relative.origin-top-left');
                              if (wrapper) exportSelectedSvg(wrapper as HTMLElement, el.name);
                            }}
                            className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-white/20 active:bg-white/30"
                            title="Tải hình vẽ (.svg)"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => updateElement(el.id, (x) => ({ ...x, flipX: !x.flipX }))}
                            className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-white/20 active:bg-white/30"
                            title="Lật ngang"
                          >
                            <FlipHorizontal2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => moveLayer(el.id, 'up')}
                            className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-white/20 active:bg-white/30"
                            title="Đưa lên"
                          >
                            <ArrowUp className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => deleteElement(el.id)}
                            className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-red-500/80 active:bg-red-600"
                            title="Xóa"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                          <div className="relative">
                            <button
                              onClick={() => setShowMoreMenu((v) => !v)}
                              className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-white/20"
                              title="Thêm"
                            >
                              <MoreHorizontal className="w-4 h-4" />
                            </button>
                            {showMoreMenu && (
                              <div className="absolute right-0 top-11 w-48 bg-white text-[#1B1814] border-[1.5px] border-[#1B1814] shadow-[4px_4px_0_#1B1814] py-1 text-xs font-medium z-50">
                                <button
                                  onClick={() => {
                                    moveLayer(el.id, 'down');
                                    setShowMoreMenu(false);
                                  }}
                                  className="w-full flex items-center gap-2 px-3 py-2.5 hover:bg-neutral-100 text-left"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" />
                                  Đưa xuống dưới
                                </button>
                                <button
                                  onClick={() => {
                                    updateElement(el.id, (x) => ({
                                      ...x,
                                      x: Math.round((project.canvasWidth - x.width) / 2),
                                    }));
                                    setShowMoreMenu(false);
                                  }}
                                  className="w-full flex items-center gap-2 px-3 py-2.5 hover:bg-neutral-100 text-left"
                                >
                                  <MoveHorizontal className="w-3.5 h-3.5" />
                                  Căn giữa ngang
                                </button>
                                <button
                                  onClick={() => {
                                    updateElement(el.id, (x) => ({ ...x, locked: true }));
                                    setShowMoreMenu(false);
                                    setSelectedId(null);
                                  }}
                                  className="w-full flex items-center gap-2 px-3 py-2.5 hover:bg-neutral-100 text-left"
                                >
                                  <Lock className="w-3.5 h-3.5" />
                                  Khóa vị trí
                                </button>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Rotation Handle with generous 44px touch target */}
                        <div
                          onPointerDown={(e) => handleStartDrag(e, el, 'rotate')}
                          className="absolute left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-auto cursor-grab active:cursor-grabbing touch-none"
                          style={{
                            top: `${-36 / scale}px`,
                            transform: `translateX(-50%) scale(${1 / scale})`,
                            transformOrigin: 'center bottom',
                          }}
                        >
                          <div className="w-10 h-10 flex items-center justify-center">
                            <div className="w-7 h-7 rounded-full bg-white border-2 border-[#14171A] shadow-sm flex items-center justify-center">
                              <RotateCw className="w-3.5 h-3.5 text-[#14171A]" />
                            </div>
                          </div>
                        </div>

                        {/* 4 Corner Handles (resize normally, free 2-axis crop in Khung/Crop mode) */}
                        {(['nw', 'ne', 'sw', 'se'] as const).map((h) => {
                          const isCropping =
                            (el.type === 'character' && charSubTab === 'crop') ||
                            (el.type === 'image' && !el.isBackground && imageCropActive);
                          const posClass =
                            h === 'nw'
                              ? 'top-0 left-0 -translate-x-1/2 -translate-y-1/2 cursor-nwse-resize'
                              : h === 'ne'
                                ? 'top-0 right-0 translate-x-1/2 -translate-y-1/2 cursor-nesw-resize'
                                : h === 'sw'
                                  ? 'bottom-0 left-0 -translate-x-1/2 translate-y-1/2 cursor-nesw-resize'
                                  : 'bottom-0 right-0 translate-x-1/2 translate-y-1/2 cursor-nwse-resize';
                          return (
                            <div
                              key={h}
                              onPointerDown={(e) => handleStartDrag(e, el, 'resize', h)}
                              className={`absolute pointer-events-auto touch-none flex items-center justify-center ${posClass}`}
                              style={{
                                width: `${44 / scale}px`,
                                height: `${44 / scale}px`,
                              }}
                            >
                              <div
                                className={`bg-white shadow-sm pointer-events-none ${
                                  isCropping
                                    ? 'rounded-none border-[#1B1814]'
                                    : 'rounded-full border-[#B23A22]'
                                }`}
                                style={{
                                  width: `${15 / scale}px`,
                                  height: `${15 / scale}px`,
                                  borderWidth: `${Math.max(2, 2.5 / scale)}px`,
                                }}
                              />
                            </div>
                          );
                        })}

                        {/* 4 Edge Pill Handles (ALWAYS drag freely Top / Bottom / Left / Right to crop characters & images, or resize bubbles/text) */}
                        {(['n', 's', 'w', 'e'] as const).map((h) => {
                          const isHoriz = h === 'n' || h === 's';
                          const posClass =
                            h === 'n'
                              ? 'top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 cursor-ns-resize'
                              : h === 's'
                                ? 'bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 cursor-ns-resize'
                                : h === 'w'
                                  ? 'left-0 top-1/2 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize'
                                  : 'right-0 top-1/2 translate-x-1/2 -translate-y-1/2 cursor-ew-resize';
                          const isCropping =
                            (el.type === 'character' && charSubTab === 'crop') ||
                            (el.type === 'image' && !el.isBackground && imageCropActive);
                          return (
                            <div
                              key={h}
                              onPointerDown={(e) => handleStartDrag(e, el, 'resize', h)}
                              title="Kéo để cắt / mở rộng cạnh này"
                              className={`absolute pointer-events-auto touch-none flex items-center justify-center ${posClass}`}
                              style={{
                                width: `${(isHoriz ? 56 : 36) / scale}px`,
                                height: `${(isHoriz ? 36 : 56) / scale}px`,
                              }}
                            >
                              <div
                                className={`shadow-sm pointer-events-none border ${
                                  isCropping
                                    ? 'bg-[#1B1814] border-white'
                                    : 'bg-white border-[#B23A22]'
                                }`}
                                style={{
                                  width: `${(isHoriz ? 28 : 8) / scale}px`,
                                  height: `${(isHoriz ? 8 : 28) / scale}px`,
                                  borderWidth: `${Math.max(1.5, 2 / scale)}px`,
                                }}
                              />
                            </div>
                          );
                        })}

                        {/* Live dimension tag */}
                        {!nearTopEdge && (
                          <div
                            className="absolute left-1/2 -translate-x-1/2 px-2.5 py-0.5 bg-[#1B1814] text-white border border-[#1B1814] text-[11px] font-mono tabular-nums font-bold whitespace-nowrap shadow-[2px_2px_0_#B23A22]"
                            style={{
                              bottom: `${-28 / scale}px`,
                              transform: `translateX(-50%) scale(${1 / scale})`,
                              transformOrigin: 'center top',
                            }}
                          >
                            {Math.round(el.width)} × {Math.round(el.height)}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
        </div>

        {/* Mobile Non-Overlapping Selection Action Bar (pinned cleanly under Shot Switcher) */}
        {selectedElement && !selectedElement.locked && drawer === 'none' && (
          <div
            data-export-exclude="true"
            className="sm:hidden absolute top-2.5 left-1/2 -translate-x-1/2 z-30 flex items-center gap-0.5 bg-[#181820] text-white border-2 border-[#363644] shadow-[4px_4px_0_#000000] px-1.5 py-1 touch-none"
            onPointerDown={(e) => e.stopPropagation()}
          >
            {selectedElement.type === 'character' && (
              <button
                onClick={() =>
                  setCharSubTab((t) => (t === 'customize' ? 'none' : 'customize'))
                }
                className={`w-9 h-9 flex items-center justify-center hover:bg-white/15 active:bg-white/25 ${
                  charSubTab === 'customize' ? 'bg-white text-[#121214]' : ''
                }`}
                title="Tùy biến nhân vật"
              >
                <Sparkles className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={() => duplicateElement(selectedElement.id)}
              className="w-9 h-9 flex items-center justify-center hover:bg-white/15 active:bg-white/25"
              title="Nhân bản"
            >
              <Copy className="w-4 h-4" />
            </button>
            <button
              onClick={() => updateElement(selectedElement.id, (x) => ({ ...x, flipX: !x.flipX }))}
              className="w-9 h-9 flex items-center justify-center hover:bg-white/15 active:bg-white/25"
              title="Lật ngang"
            >
              <FlipHorizontal2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => moveLayer(selectedElement.id, 'up')}
              className="w-9 h-9 flex items-center justify-center hover:bg-white/15 active:bg-white/25"
              title="Đưa lên"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
            <button
              onClick={() => moveLayer(selectedElement.id, 'down')}
              className="w-9 h-9 flex items-center justify-center hover:bg-white/15 active:bg-white/25"
              title="Đưa xuống"
            >
              <ArrowDown className="w-4 h-4" />
            </button>
            <button
              onClick={() =>
                updateElement(selectedElement.id, (x) => ({
                  ...x,
                  x: Math.round((project.canvasWidth - x.width) / 2),
                }))
              }
              className="w-9 h-9 flex items-center justify-center hover:bg-white/15 active:bg-white/25"
              title="Căn giữa ngang"
            >
              <MoveHorizontal className="w-4 h-4" />
            </button>
            <button
              onClick={() => deleteElement(selectedElement.id)}
              className="w-9 h-9 flex items-center justify-center hover:bg-red-500/80 active:bg-red-600"
              title="Xóa"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <div className="relative">
              <button
                onClick={() => setShowMoreMenu((v) => !v)}
                className="w-9 h-9 flex items-center justify-center hover:bg-white/15"
                title="Thêm"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
              {showMoreMenu && (
                <div className="absolute right-0 top-11 w-48 bg-[#181820] text-white border-2 border-[#363644] shadow-[5px_5px_0_#000000] py-1 text-xs font-medium z-50">
                  <button
                    onClick={(e) => {
                      const wrapper = (e.currentTarget as HTMLElement)
                        .closest('.relative.flex.flex-col')
                        ?.querySelector('.relative.origin-top-left');
                      if (wrapper) exportSelectedSvg(wrapper as HTMLElement, selectedElement.name);
                      setShowMoreMenu(false);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2.5 hover:bg-[#252530] text-left"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Tải hình vẽ (.svg)
                  </button>
                  <button
                    onClick={() => {
                      updateElement(selectedElement.id, (x) => ({ ...x, locked: true }));
                      setShowMoreMenu(false);
                      setSelectedId(null);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2.5 hover:bg-[#252530] text-left"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    Khóa vị trí
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Floating Undo / Redo box */}
        <div className="absolute right-3 bottom-3 flex items-center bg-[#181820] border-2 border-[#363644] shadow-[3px_3px_0_#000000] z-20">
          <button
            onClick={onUndo}
            disabled={!canUndo}
            className="w-10 h-10 flex items-center justify-center text-white/85 hover:bg-[#252530] hover:text-white disabled:opacity-30 cursor-pointer"
            title="Hoàn tác"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <div className="w-px h-6 bg-[#363644]" />
          <button
            onClick={onRedo}
            disabled={!canRedo}
            className="w-10 h-10 flex items-center justify-center text-white/85 hover:bg-[#252530] hover:text-white disabled:opacity-30 cursor-pointer"
            title="Làm lại"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* BACKDROP FOR MOBILE BOTTOM SHEETS */}
      {(drawer === 'add' || drawer === 'search' || drawer === 'elements' || drawer === 'more') && (
        <div
          className="absolute inset-0 bg-black/55 z-30 sm:hidden"
          onClick={() => setDrawer('none')}
        />
      )}

      {/* OVERLAY CONTROL PANELS & DRAWERS (float above canvas with zero resize jitter) */}
      <div className="absolute inset-x-0 bottom-0 z-40 flex flex-col justify-end pointer-events-none max-h-full">
        {/* Image crop floating hint */}
        {selectedElement?.type === 'image' && !selectedElement.isBackground && drawer === 'none' && imageCropActive && (
          <div className="mx-auto mb-2 px-3.5 py-1.5 bg-white text-[#121214] border-2 border-white shadow-[3px_3px_0_#000000] font-mono text-[11px] font-bold pointer-events-none">
            Kéo trực tiếp 4 cạnh hoặc 4 góc trên ảnh để cắt / mở rộng tự do
          </div>
        )}

      {/* RIG CHARACTER CONTEXTUAL SUB-PANEL */}
      {selectedElement?.type === 'character' && charSubTab !== 'none' && charSubTab !== 'customize' && (
        <div className="pointer-events-auto bg-[#181820] border-t-2 border-[#363644] shadow-[0_-6px_0_rgba(0,0,0,0.45)] px-4 py-3 text-white">
          <div className="max-w-2xl mx-auto">
            {charSubTab === 'bodyTurn' && (
              <div className="space-y-3">
                <div className="flex items-center justify-center gap-2 sm:gap-3">
                  {(
                    [
                      { key: 'back', val: -100, label: 'Sau' },
                      { key: 'left', val: -35, label: '3/4 Trái' },
                      { key: 'front', val: 0, label: 'Trước' },
                      { key: 'right', val: 35, label: '3/4 Phải' },
                    ] as const
                  ).map((opt) => {
                    const active =
                      opt.val === -100
                        ? selectedElement.bodyTurn <= -65
                        : Math.abs(selectedElement.bodyTurn - opt.val) < 25;
                    return (
                      <button
                        key={opt.key}
                        onClick={() =>
                          updateElement<CharacterElement>(selectedElement.id, (c) => ({
                            ...c,
                            bodyTurn: opt.val,
                          }))
                        }
                        className={`flex flex-col items-center gap-0.5 px-3 py-1.5 border transition-colors cursor-pointer ${
                          active ? 'bg-white border-white text-[#121214] shadow-[2px_2px_0_#000000]' : 'border-transparent hover:bg-[#252530] text-white/75'
                        }`}
                      >
                        <BodyTurnIcon angle={opt.key} active={active} />
                        <span className="text-[10px] font-medium whitespace-nowrap">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center gap-3 px-2">
                  <span className="text-[11px] text-white/55 w-14 shrink-0">Xoay</span>
                  <input
                    type="range"
                    min={-100}
                    max={60}
                    step={5}
                    value={selectedElement.bodyTurn}
                    onChange={(e) =>
                      updateElement<CharacterElement>(
                        selectedElement.id,
                        (c) => ({ ...c, bodyTurn: Number(e.target.value) }),
                        false
                      )
                    }
                    className="flex-1 accent-white h-6"
                  />
                  <span className="text-[11px] font-mono tabular-nums text-white/70 w-9 text-right">
                    {selectedElement.bodyTurn}°
                  </span>
                </div>
              </div>
            )}

            {charSubTab === 'headTurn' && (
              <div className="space-y-3">
                <div className="flex items-center justify-center gap-1 overflow-x-auto pb-1">
                  {([-3, -2, -1, 0, 1, 2, 3] as HeadTurnValue[]).map((t) => {
                    const active = selectedElement.headTurn === t;
                    return (
                      <button
                        key={t}
                        onClick={() =>
                          updateElement<CharacterElement>(selectedElement.id, (c) => ({
                            ...c,
                            headTurn: t,
                          }))
                        }
                        className={`p-2 border shrink-0 cursor-pointer ${
                          active ? 'bg-white border-white shadow-[2px_2px_0_#000000]' : 'bg-[#F7F5F0]/90 border-transparent hover:border-white/70'
                        }`}
                      >
                        <HeadTurnIcon turn={t} active={active} />
                      </button>
                    );
                  })}
                </div>
                <input
                  type="range"
                  min={-3}
                  max={3}
                  step={1}
                  value={selectedElement.headTurn}
                  onChange={(e) =>
                    updateElement<CharacterElement>(
                      selectedElement.id,
                      (c) => ({ ...c, headTurn: Number(e.target.value) as HeadTurnValue }),
                      false
                    )
                  }
                  className="w-full accent-white h-6"
                />
              </div>
            )}

            {charSubTab === 'pose' && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 studio-scroll snap-x">
                {POSE_OPTIONS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() =>
                      updateElement<CharacterElement>(selectedElement.id, (c) => {
                        const curr = resolveCharacterParts(c.characterId, c.pose, c.expression, c.parts);
                        const nextParts = { ...curr, ...poseToParts(p.id, curr) };
                        return {
                          ...fitCharacterToBounds(c, nextParts, c.crop, c.cropBox),
                          pose: p.id,
                        };
                      })
                    }
                    className={`px-3.5 py-2 border-[1.5px] text-xs font-mono font-bold uppercase whitespace-nowrap shrink-0 snap-start cursor-pointer ${
                      selectedElement.pose === p.id
                        ? 'bg-white text-[#121214] border-white shadow-[2px_2px_0_#000000]'
                        : 'bg-[#1c1c24] text-white/80 border-[#363644] hover:border-white/70 hover:text-white'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            )}

            {charSubTab === 'expression' && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 studio-scroll">
                  {EXPRESSION_OPTIONS.map((exp) => (
                    <button
                      key={exp.id}
                      onClick={() =>
                        updateElement<CharacterElement>(selectedElement.id, (c) => {
                          const curr = resolveCharacterParts(c.characterId, c.pose, c.expression, c.parts);
                          return {
                            ...c,
                            expression: exp.id,
                            parts: { ...curr, face: expressionToFace(exp.id) },
                          };
                        })
                      }
                      className={`px-3.5 py-2 border-[1.5px] text-xs font-mono font-bold uppercase whitespace-nowrap shrink-0 cursor-pointer ${
                        selectedElement.expression === exp.id
                          ? 'bg-white text-[#121214] border-white shadow-[2px_2px_0_#000000]'
                          : 'bg-[#1c1c24] text-white/80 border-[#363644] hover:border-white/70 hover:text-white'
                      }`}
                    >
                      {exp.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-white/55">Màu áo:</span>
                  {SHIRT_COLORS.map((col) => (
                    <button
                      key={col.value}
                      onClick={() =>
                        updateElement<CharacterElement>(selectedElement.id, (c) => ({
                          ...c,
                          shirtColor: col.value,
                        }))
                      }
                      className={`w-7 h-7 rounded-full border cursor-pointer ${
                        selectedElement.shirtColor === col.value
                          ? 'ring-2 ring-white ring-offset-2 ring-offset-[#181820] border-white'
                          : 'border-white/25'
                      }`}
                      style={{ backgroundColor: col.value }}
                    />
                  ))}
                </div>
              </div>
            )}

            {charSubTab === 'crop' && (() => {
              const currParts = resolveCharacterParts(
                selectedElement.characterId,
                selectedElement.pose,
                selectedElement.expression,
                selectedElement.parts
              );
              const currBounds = getCharacterBounds(currParts, selectedElement.crop, selectedElement.cropBox);
              const setEdge = (edge: keyof CharacterCropBox, val: number) => {
                const nextBox: CharacterCropBox = { ...currBounds, [edge]: val };
                if (edge === 'left') nextBox.left = Math.min(val, nextBox.right - 40);
                if (edge === 'right') nextBox.right = Math.max(val, nextBox.left + 40);
                if (edge === 'top') nextBox.top = Math.min(val, nextBox.bottom - 40);
                if (edge === 'bottom') nextBox.bottom = Math.max(val, nextBox.top + 40);
                updateElement<CharacterElement>(
                  selectedElement.id,
                  (el) => fitCharacterToBounds(el, currParts, el.crop, nextBox),
                  false
                );
              };
              return (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 px-1">
                    <span className="text-[11px] text-white/65 leading-snug">
                      Kéo trực tiếp 4 cạnh hoặc 4 góc trên khung hình để cắt / mở rộng tự do
                    </span>
                    <button
                      onClick={() => handleCropChange(selectedElement, 'full', undefined)}
                      className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 border border-[#363644] bg-[#1c1c24] hover:bg-[#252530] text-[11px] font-semibold text-white cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Đặt lại
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 px-1">
                    <label className="flex items-center gap-2 text-[11px] text-white/70">
                      <span className="w-10 shrink-0">Trên</span>
                      <input
                        type="range"
                        min={-80}
                        max={280}
                        step={2}
                        value={Math.round(currBounds.top)}
                        onChange={(e) => setEdge('top', Number(e.target.value))}
                        className="flex-1 accent-white h-5"
                      />
                    </label>
                    <label className="flex items-center gap-2 text-[11px] text-white/70">
                      <span className="w-10 shrink-0">Dưới</span>
                      <input
                        type="range"
                        min={80}
                        max={600}
                        step={2}
                        value={Math.round(currBounds.bottom)}
                        onChange={(e) => setEdge('bottom', Number(e.target.value))}
                        className="flex-1 accent-white h-5"
                      />
                    </label>
                    <label className="flex items-center gap-2 text-[11px] text-white/70">
                      <span className="w-10 shrink-0">Trái</span>
                      <input
                        type="range"
                        min={-120}
                        max={120}
                        step={2}
                        value={Math.round(currBounds.left)}
                        onChange={(e) => setEdge('left', Number(e.target.value))}
                        className="flex-1 accent-white h-5"
                      />
                    </label>
                    <label className="flex items-center gap-2 text-[11px] text-white/70">
                      <span className="w-10 shrink-0">Phải</span>
                      <input
                        type="range"
                        min={80}
                        max={340}
                        step={2}
                        value={Math.round(currBounds.right)}
                        onChange={(e) => setEdge('right', Number(e.target.value))}
                        className="flex-1 accent-white h-5"
                      />
                    </label>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* BUBBLE / TEXT QUICK EDIT BAR */}
      {selectedElement && (selectedElement.type === 'bubble' || selectedElement.type === 'text') && (
        <div className="pointer-events-auto bg-[#181820] border-t-2 border-[#363644] shadow-[0_-6px_0_rgba(0,0,0,0.45)] px-3 py-2.5">
          <div className="max-w-3xl mx-auto flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={selectedElement.text}
              onChange={(e) =>
                updateElement(
                  selectedElement.id,
                  (el) => ({ ...(el as BubbleElement | TextElement), text: e.target.value }),
                  false
                )
              }
              placeholder="Nội dung..."
              className="flex-1 min-w-[160px] px-3 py-2 text-sm text-white placeholder:text-white/30 bg-[#121214] border-[1.5px] border-[#363644] outline-none focus:border-white"
            />
            <div className="flex items-center gap-1">
              <button
                onClick={() =>
                  updateElement(selectedElement.id, (el) => ({
                    ...(el as BubbleElement | TextElement),
                    fontSize: Math.max(12, (el as BubbleElement | TextElement).fontSize - 2),
                  }))
                }
                className="w-9 h-9 text-xs font-mono font-bold bg-[#1c1c24] border border-[#363644] text-white hover:bg-[#252530] cursor-pointer"
              >
                A-
              </button>
              <button
                onClick={() =>
                  updateElement(selectedElement.id, (el) => ({
                    ...(el as BubbleElement | TextElement),
                    fontSize: Math.min(120, (el as BubbleElement | TextElement).fontSize + 2),
                  }))
                }
                className="w-9 h-9 text-xs font-mono font-bold bg-[#1c1c24] border border-[#363644] text-white hover:bg-[#252530] cursor-pointer"
              >
                A+
              </button>
              {selectedElement.type === 'bubble' &&
                (['left', 'center', 'right'] as const).map((side) => (
                  <button
                    key={side}
                    onClick={() =>
                      updateElement<BubbleElement>(selectedElement.id, (b) => ({
                        ...b,
                        tailSide: side,
                      }))
                    }
                    className={`px-2.5 h-9 text-[11px] font-mono font-bold uppercase border cursor-pointer ${
                      selectedElement.tailSide === side
                        ? 'bg-white text-[#121214] border-white'
                        : 'bg-[#1c1c24] text-white/75 border-[#363644] hover:border-white/70'
                    }`}
                  >
                    {side === 'left' ? 'Trái' : side === 'right' ? 'Phải' : 'Giữa'}
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* ADD DRAWER (100% Pure Vector Characters + Custom SVG/PNG/WebP Import) */}
      {drawer === 'add' && (
        <div className="pointer-events-auto bg-[#181820] border-t-2 border-[#363644] shadow-[0_-6px_0_rgba(0,0,0,0.45)] px-4 pt-2 pb-4 max-h-[60vh] overflow-y-auto studio-scroll text-white">
          <div className="w-10 h-1 bg-white/25 mx-auto mb-3" />
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-1 p-1 bg-[#121214] border border-[#363644]">
              <button
                onClick={() => setAddMode('rig')}
                className={`px-3 py-1.5 font-mono text-[11px] font-bold uppercase transition-all whitespace-nowrap cursor-pointer ${
                  addMode === 'rig' ? 'bg-white text-[#121214]' : 'text-white/65 hover:text-white'
                }`}
              >
                Nhân vật tùy chỉnh
              </button>
              <button
                onClick={() => setAddMode('ink')}
                className={`px-3 py-1.5 font-mono text-[11px] font-bold uppercase transition-all whitespace-nowrap cursor-pointer ${
                  addMode === 'ink' ? 'bg-white text-[#121214]' : 'text-white/65 hover:text-white'
                }`}
              >
                Ảnh minh họa
              </button>
            </div>
            <button
              onClick={() => setDrawer('none')}
              className="w-8 h-8 flex items-center justify-center border border-[#363644] bg-[#1c1c24] hover:bg-white hover:text-[#121214] text-white/80 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="text-[11px] text-white/55 mb-2.5">
            {addMode === 'rig'
              ? 'Hình vẽ sắc nét — tùy biến 8 lớp (tóc, mặt, áo, tay, chân, nếp nhăn, râu, kính) và xoay đầu/thân mượt mà'
              : 'Ảnh minh họa tách nền (dùng nhanh nếu không cần xoay góc) hoặc tải lên bộ ảnh riêng của bạn'}
          </div>

          {uploadNotice && (
            <div
              className={`mb-2.5 px-3 py-2 text-xs font-medium border ${
                uploadNotice.tone === 'ok'
                  ? 'bg-emerald-950/70 text-emerald-200 border-emerald-500/40'
                  : 'bg-red-950/70 text-red-200 border-red-500/40'
              }`}
            >
              {uploadNotice.text}
            </div>
          )}

          {/* Character Horizontal Snap Carousel */}
          {addMode === 'rig' ? (
            <div className="flex items-stretch gap-3.5 overflow-x-auto pb-3 snap-x snap-mandatory studio-scroll">
              {CHARACTER_CATALOG.map((ch) => (
                <div
                  key={ch.id}
                  onClick={() => addRigCharacter(ch.id)}
                  className="flex flex-col items-center shrink-0 w-24 sm:w-28 snap-start cursor-pointer active:scale-[0.98] transition-transform"
                >
                  <div className="w-24 h-40 sm:w-28 sm:h-44 rounded-xl bg-neutral-50 border border-black/[0.06] flex items-end justify-center mb-1.5 p-1">
                    <VectorCharacter
                      characterId={ch.id}
                      parts={DEFAULT_PARTS_BY_CHARACTER[ch.id]}
                      className="w-full h-full"
                    />
                  </div>
                  <span className="text-xs font-bold text-white">{ch.name}</span>
                  <span className="text-[10px] text-white/55 mb-1.5 truncate max-w-full">{ch.role}</span>
                  <span className="w-full py-1.5 text-center font-mono text-[10px] font-bold uppercase text-white bg-[#1c1c24] border border-[#363644]">
                    Thêm
                  </span>
                </div>
              ))}
              {characterLibraryAssets.map((item) => (
                <div
                  key={item.id}
                  onClick={() => addCustomAssetToCanvas(item)}
                  className="relative group flex flex-col items-center shrink-0 w-24 sm:w-28 snap-start cursor-pointer active:scale-[0.98] transition-transform"
                >
                  {item.source !== 'folder' && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteUploadedAsset(item.id);
                      }}
                      title="Xóa khỏi thư viện"
                      className="absolute top-1.5 right-1.5 z-10 w-6 h-6 rounded-full bg-white/95 border border-black/15 flex items-center justify-center text-neutral-500 hover:text-red-600 opacity-90 sm:opacity-0 group-hover:opacity-100"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                  <div className="w-24 h-40 sm:w-28 sm:h-44 rounded-lg bg-[#F7F5F0] border border-white/80 flex items-end justify-center mb-1.5 p-1.5 overflow-hidden">
                    <img
                      src={item.src}
                      alt={item.name}
                      draggable={false}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <span className="text-xs font-bold text-white truncate max-w-full">{item.name}</span>
                  <span className="text-[10px] text-white/55 mb-1.5 truncate max-w-full">
                    {item.group
                      ? item.group
                      : item.source === 'folder'
                        ? `Thư mục · ${(item.format || 'ảnh').toUpperCase()}`
                        : `Tải lên · ${(item.format || 'ảnh').toUpperCase()}`}
                  </span>
                  <span className="w-full py-1.5 text-center font-mono text-[10px] font-bold uppercase text-white bg-[#1c1c24] border border-[#363644]">
                    Thêm
                  </span>
                </div>
              ))}
              <div
                onClick={openQuickCharacterUpload}
                className="flex flex-col items-center justify-center shrink-0 w-24 h-[212px] snap-start border-2 border-dashed border-[#444455] text-white/65 cursor-pointer hover:border-white hover:text-white px-2.5 text-center gap-2"
              >
                <FolderPlus className="w-6 h-6" />
                <span className="text-[11px] font-semibold leading-tight">Tải ảnh nhân vật</span>
              </div>
            </div>
          ) : (
            <div className="flex items-stretch gap-3.5 overflow-x-auto pb-3 snap-x snap-mandatory studio-scroll">
              {INK_CHARACTER_CATALOG.map((ch) => (
                <div
                  key={ch.id}
                  onClick={() => addInkCharacter(ch)}
                  className="flex flex-col items-center shrink-0 w-28 sm:w-32 snap-start cursor-pointer active:scale-[0.98] transition-transform"
                >
                  <div className="w-28 h-40 sm:w-32 sm:h-44 rounded-lg bg-white border border-white/80 overflow-hidden flex items-center justify-center mb-1.5 p-1">
                    <img
                      src={ch.src}
                      alt={ch.name}
                      draggable={false}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <span className="text-xs font-bold text-white">{ch.name}</span>
                  <span className="text-[10px] text-white/55 mb-1.5">{ch.role}</span>
                  <span className="w-full py-1.5 text-center font-mono text-[10px] font-bold uppercase text-white bg-[#1c1c24] border border-[#363644]">
                    Thêm
                  </span>
                </div>
              ))}
              {characterLibraryAssets.map((item) => (
                <div
                  key={item.id}
                  onClick={() => addCustomAssetToCanvas(item)}
                  className="relative group flex flex-col items-center shrink-0 w-28 sm:w-32 snap-start cursor-pointer active:scale-[0.98] transition-transform"
                >
                  {item.source !== 'folder' && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteUploadedAsset(item.id);
                      }}
                      title="Xóa khỏi thư viện"
                      className="absolute top-1.5 right-1.5 z-10 w-6 h-6 rounded-full bg-white/95 border border-black/15 flex items-center justify-center text-neutral-500 hover:text-red-600 opacity-90 sm:opacity-0 group-hover:opacity-100"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                  <div className="w-28 h-40 sm:w-32 sm:h-44 rounded-lg bg-white border border-white/80 overflow-hidden flex items-center justify-center mb-1.5 p-1">
                    <img
                      src={item.src}
                      alt={item.name}
                      draggable={false}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <span className="text-xs font-bold text-white truncate max-w-full">{item.name}</span>
                  <span className="text-[10px] text-white/55 mb-1.5 truncate max-w-full">
                    {item.group
                      ? item.group
                      : item.source === 'folder'
                        ? `Thư mục · ${(item.format || 'ảnh').toUpperCase()}`
                        : `Tải lên · ${(item.format || 'ảnh').toUpperCase()}`}
                  </span>
                  <span className="w-full py-1.5 text-center font-mono text-[10px] font-bold uppercase text-white bg-[#1c1c24] border border-[#363644]">
                    Thêm
                  </span>
                </div>
              ))}
              <div
                onClick={openQuickCharacterUpload}
                className="flex flex-col items-center justify-center shrink-0 w-28 h-[212px] snap-start border-2 border-dashed border-[#444455] text-white/65 cursor-pointer hover:border-white hover:text-white px-3 text-center gap-2"
              >
                <FolderPlus className="w-6 h-6" />
                <span className="text-xs font-semibold leading-tight">Tải ảnh nhân vật</span>
              </div>
            </div>
          )}

          <div className="h-px bg-[#2e2e38] my-3" />

          {/* Layout essentials: Text, Speech Bubbles, Upload (geometric shapes removed) */}
          <div className="grid grid-cols-5 gap-1">
            <QuickToolBtn icon={<Type className="w-5 h-5" />} label="Chữ" onClick={addText} />
            <QuickToolBtn icon={<MessageSquare className="w-5 h-5" />} label="Thoại" onClick={() => addBubble('speech-rect')} />
            <QuickToolBtn icon={<MessageCircle className="w-5 h-5" />} label="Thoại tròn" onClick={() => addBubble('speech-oval')} />
            <QuickToolBtn icon={<Cloud className="w-5 h-5" />} label="Suy nghĩ" onClick={() => addBubble('thought')} />
            <QuickToolBtn icon={<Upload className="w-5 h-5" />} label="Tải ảnh" onClick={() => fileInputRef.current?.click()} />
          </div>
        </div>
      )}

      {/* SEARCH & ASSET LIBRARY DRAWER (with Phông nền Pro, Đạo cụ, Thư viện riêng!) */}
      {drawer === 'search' && (
        <div className="pointer-events-auto bg-[#181820] border-t-2 border-[#363644] shadow-[0_-6px_0_rgba(0,0,0,0.45)] px-4 pt-2 pb-4 h-[62vh] max-h-full flex flex-col text-white">
          <div className="w-10 h-1 bg-white/25 mx-auto mb-2.5 shrink-0" />
          <div className="flex items-center gap-2 mb-2.5 shrink-0">
            {activeCategory && libraryTab === 'assets' && (
              <button
                onClick={() => setActiveCategory(null)}
                className="w-9 h-9 flex items-center justify-center border border-[#363644] bg-[#1c1c24] hover:bg-[#252530] text-white cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-white/40 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm đạo cụ, bối cảnh, biểu tượng..."
                className="w-full pl-9 pr-8 py-2 text-sm text-white placeholder:text-white/30 bg-[#121214] border-[1.5px] border-[#363644] outline-none focus:border-white"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/50 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <button
              onClick={() => setDrawer('none')}
              className="w-9 h-9 flex items-center justify-center border border-[#363644] bg-[#1c1c24] hover:bg-white hover:text-[#121214] text-white/80 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Library Tabs */}
          <div className="flex items-center gap-1 border-b border-[#2e2e38] pb-2 mb-3 overflow-x-auto shrink-0">
            {(
              [
                { id: 'templates', label: 'Bối cảnh' },
                { id: 'assets', label: 'Đạo cụ' },
                { id: 'custom', label: `Thư viện riêng (${customAssets.length})` },
                { id: 'shapes', label: 'Chữ & Thoại' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setLibraryTab(t.id)}
                className={`px-3 py-1.5 font-mono text-[11px] font-bold uppercase whitespace-nowrap shrink-0 transition-colors border cursor-pointer ${
                  libraryTab === t.id
                    ? 'bg-white text-[#121214] border-white'
                    : 'text-white/65 border-transparent hover:bg-[#252530] hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto studio-scroll">
            {libraryTab === 'templates' && (
              <div className="space-y-4">
                {backgroundLibraryAssets.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-[11px] font-semibold text-neutral-500">
                      Bối cảnh từ thư mục & tải lên ({backgroundLibraryAssets.length})
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {backgroundLibraryAssets.map((bg) => (
                        <button
                          key={bg.id}
                          onClick={() => addCustomAssetToCanvas(bg)}
                          className="relative border-[1.5px] border-[#1B1814]/40 hover:border-[#B23A22] overflow-hidden bg-white text-left transition-all cursor-pointer"
                        >
                          <div className="aspect-video w-full bg-white">
                            <img
                              src={bg.src}
                              alt={bg.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <span className="absolute top-2 left-2 px-2 py-0.5 font-mono text-[10px] font-bold uppercase bg-[#1B1814] text-white">
                            {bg.source === 'folder' ? 'Thư mục' : 'Tải lên'}
                          </span>
                          <div className="px-3 py-2 text-xs font-semibold text-[#1B1814] border-t border-[#1B1814]/15 truncate">
                            {bg.name}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {INK_TEMPLATE_CATALOG.map((tpl) => (
                    <button
                      key={tpl.id}
                      onClick={() => addInkTemplate(tpl)}
                      className="relative border-[1.5px] border-[#1B1814]/40 hover:border-[#B23A22] overflow-hidden bg-white text-left transition-all cursor-pointer"
                    >
                      <div className="aspect-video w-full bg-white">
                        <img
                          src={tpl.src}
                          alt={tpl.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <span className="absolute top-2 left-2 px-2 py-0.5 font-mono text-[10px] font-bold uppercase bg-[#1B1814] text-white">
                        Ảnh nền nét mực
                      </span>
                      <div className="px-3 py-2 text-xs font-semibold text-[#1B1814] border-t border-[#1B1814]/15">
                        {tpl.name}
                      </div>
                    </button>
                  ))}
                </div>
                <div className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-white/60">Mẫu bối cảnh cơ bản</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {TEMPLATE_CATALOG.map((tpl) => (
                    <button
                      key={tpl.id}
                      onClick={() => addTemplate(tpl.id)}
                      className="relative border-[1.5px] border-[#363644] hover:border-white overflow-hidden bg-white text-left cursor-pointer"
                    >
                      <div className="aspect-video w-full">
                        <VectorTemplateSvg templateId={tpl.id} className="w-full h-full" />
                      </div>
                      <div className="px-2.5 py-1.5 text-xs font-medium text-[#1B1814] border-t border-black/[0.08] truncate">
                        {tpl.name}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {libraryTab === 'assets' && !activeCategory && !searchQuery.trim() && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {CATEGORY_META.map((cat) => {
                  const previewProps = PROP_CATALOG.filter((p) => p.category === cat.id).slice(0, 3);
                  const count =
                    PROP_CATALOG.filter((p) => p.category === cat.id).length +
                    TEMPLATE_CATALOG.filter((t) => t.category === cat.id).length;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setActiveCategory(cat.id)}
                      className="flex flex-col items-center p-3 border-[1.5px] border-[#363644] hover:border-white bg-white text-center cursor-pointer"
                    >
                      <div className="w-full h-20 flex items-center justify-center gap-2 mb-2 px-1">
                        {previewProps.map((p) => (
                          <VectorPropSvg key={p.id} propId={p.id} className="w-11 h-12 shrink-0" />
                        ))}
                      </div>
                      <span className="text-xs font-bold text-[#1B1814]">{cat.label}</span>
                      <span className="text-[11px] text-[#1B1814]/60 mt-0.5 tabular-nums">{count} mục</span>
                    </button>
                  );
                })}
              </div>
            )}

            {libraryTab === 'assets' && (activeCategory || searchQuery.trim()) && (
              <div className="space-y-3">
                {filteredTemplates.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {filteredTemplates.map((tpl) => (
                      <button
                        key={tpl.id}
                        onClick={() => addTemplate(tpl.id)}
                        className="border-[1.5px] border-[#363644] hover:border-white overflow-hidden bg-white text-left cursor-pointer"
                      >
                        <div className="aspect-video w-full">
                          <VectorTemplateSvg templateId={tpl.id} className="w-full h-full" />
                        </div>
                        <div className="px-2 py-1 text-[11px] font-medium text-[#1B1814] truncate">{tpl.name}</div>
                      </button>
                    ))}
                  </div>
                )}
                <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2">
                  {filteredProps.map((prop) => (
                    <button
                      key={prop.id}
                      onClick={() => addProp(prop.id)}
                      className="flex flex-col items-center p-2.5 border-[1.5px] border-[#363644] hover:border-white bg-white cursor-pointer"
                    >
                      <div className="w-14 h-14 flex items-center justify-center mb-1">
                        <VectorPropSvg propId={prop.id} className="max-w-full max-h-full" />
                      </div>
                      <span className="text-[11px] text-[#1B1814] text-center leading-tight line-clamp-2">
                        {prop.name}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {libraryTab === 'custom' && (
              <div className="space-y-3.5">
                {/* Auto-scanned folder path helper */}
                <div className="bg-[#141418] border border-[#363644] px-3 py-2.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                      <Folder className="w-3.5 h-3.5 text-white/70 shrink-0" />
                      <span>Thư mục tự động quét ảnh</span>
                    </div>
                    <p className="text-[11px] text-white/55 mt-0.5 leading-relaxed">
                      Thả tệp ảnh vào <span className="font-mono text-white">{ASSET_FOLDER_HINT}</span> (hoặc{' '}
                      <span className="font-mono text-white">backgrounds/</span>,{' '}
                      <span className="font-mono text-white">props/</span>). Ứng dụng sẽ tự động quét khi đóng gói.
                    </p>
                  </div>
                  <button
                    onClick={copyAssetFolderPath}
                    className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#1c1c24] border border-[#363644] text-[11px] font-semibold text-white hover:bg-[#252530] cursor-pointer"
                  >
                    {copiedFolderPath ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    {copiedFolderPath ? 'Đã chép' : 'Chép đường dẫn'}
                  </button>
                </div>

                {/* Upload category + drag-and-drop zone */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingAssets(true);
                  }}
                  onDragLeave={() => setIsDraggingAssets(false)}
                  onDrop={async (e) => {
                    e.preventDefault();
                    setIsDraggingAssets(false);
                    const files = Array.from(e.dataTransfer.files || []);
                    await importFilesIntoLibrary(files, uploadCategory);
                  }}
                  className={`w-full p-4 border-2 border-dashed flex flex-col items-center justify-center gap-2.5 text-center transition-colors ${
                    isDraggingAssets
                      ? 'border-white bg-[#252530] text-white'
                      : 'border-[#444455] bg-[#121214] text-white'
                  }`}
                >
                  <div className="flex items-center gap-1 p-0.5 bg-[#181820] border border-[#363644]">
                    {(
                      [
                        { id: 'character', label: 'Nhân vật' },
                        { id: 'background', label: 'Bối cảnh' },
                        { id: 'prop', label: 'Đạo cụ' },
                      ] as const
                    ).map((cat) => (
                      <button
                        key={cat.id}
                        onClick={() => setUploadCategory(cat.id)}
                        className={`px-2.5 py-1 font-mono text-[10px] font-bold uppercase transition-colors cursor-pointer ${
                          uploadCategory === cat.id
                            ? 'bg-white text-[#121214]'
                            : 'text-white/65 hover:text-white hover:bg-[#252530]'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                  <div className="text-xs text-white/60">
                    Kéo thả tệp ảnh (.svg, .png, .webp) vào đây hoặc chọn trực tiếp (lưu ngay trên trình duyệt này)
                  </div>
                  <div className="flex items-center gap-2 flex-wrap justify-center">
                    <button
                      onClick={() => customPackInputRef.current?.click()}
                      className="btn-ink-solid inline-flex items-center gap-1.5 px-3.5 py-2 font-mono text-[11px] font-bold uppercase cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Chọn tệp ảnh từ máy
                    </button>
                    <button
                      onClick={() => customFolderInputRef.current?.click()}
                      className="btn-ink-outline inline-flex items-center gap-1.5 px-3.5 py-2 font-mono text-[11px] font-bold uppercase cursor-pointer"
                    >
                      <FolderPlus className="w-3.5 h-3.5" />
                      Chọn cả thư mục
                    </button>
                  </div>
                </div>

                {uploadNotice && (
                  <div
                    className={`px-3 py-2 text-xs font-medium border ${
                      uploadNotice.tone === 'ok'
                        ? 'bg-emerald-950/70 text-emerald-200 border-emerald-500/40'
                        : 'bg-red-950/70 text-red-200 border-red-500/40'
                    }`}
                  >
                    {uploadNotice.text}
                  </div>
                )}

                {customAssets.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                      {(
                        [
                          { id: 'all', label: `Tất cả (${customAssets.length})` },
                          { id: 'character', label: 'Nhân vật' },
                          { id: 'background', label: 'Bối cảnh' },
                          { id: 'prop', label: 'Đạo cụ' },
                        ] as const
                      ).map((f) => (
                        <button
                          key={f.id}
                          onClick={() => setCustomFilter(f.id)}
                          className={`px-2.5 py-1 border text-[11px] font-mono font-bold uppercase whitespace-nowrap cursor-pointer ${
                            customFilter === f.id
                              ? 'bg-white text-[#121214] border-white'
                              : 'bg-[#1c1c24] text-white/70 border-[#363644] hover:border-white/70'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>

                    {filteredCustomAssets.length === 0 ? (
                      <div className="py-6 text-center text-xs text-neutral-400">
                        Không có tài nguyên nào trong mục này.
                      </div>
                    ) : (
                      <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                        {filteredCustomAssets.map((item) => (
                          <div
                            key={item.id}
                            className="relative group border-[1.5px] border-[#1B1814]/35 p-2 bg-white flex flex-col items-center cursor-pointer hover:border-[#B23A22]"
                            onClick={() => addCustomAssetToCanvas(item)}
                          >
                            {item.source === 'folder' ? (
                              <span
                                title="Tự động quét từ thư mục src/assets/library"
                                className="absolute top-1.5 left-1.5 w-5 h-5 rounded-full bg-neutral-100 border border-black/10 flex items-center justify-center text-neutral-600"
                              >
                                <Folder className="w-2.5 h-2.5" />
                              </span>
                            ) : (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteUploadedAsset(item.id);
                                }}
                                title="Xóa khỏi thư viện"
                                className="absolute top-1 right-1 w-6 h-6 rounded-full bg-white/90 border border-black/10 flex items-center justify-center text-neutral-500 hover:text-red-600 opacity-80 sm:opacity-0 group-hover:opacity-100"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            )}
                            <img
                              src={item.src}
                              alt={item.name}
                              className={`w-full h-24 object-contain mb-1.5 ${
                                item.format === 'svg' ? '' : 'mix-blend-multiply'
                              }`}
                            />
                            <span className="text-[11px] font-medium text-neutral-800 truncate w-full text-center">
                              {item.name}
                            </span>
                            <span className="text-[10px] text-neutral-400 truncate w-full text-center">
                              {item.group
                                ? item.group
                                : item.category === 'background'
                                  ? 'Bối cảnh'
                                  : item.category === 'prop'
                                    ? 'Đạo cụ'
                                    : 'Nhân vật'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {libraryTab === 'shapes' && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <QuickToolBtn icon={<Type className="w-6 h-6" />} label="Hộp văn bản" onClick={addText} large />
                <QuickToolBtn icon={<MessageSquare className="w-6 h-6" />} label="Bóng thoại vuông" onClick={() => addBubble('speech-rect')} large />
                <QuickToolBtn icon={<MessageCircle className="w-6 h-6" />} label="Bóng thoại tròn" onClick={() => addBubble('speech-oval')} large />
                <QuickToolBtn icon={<Cloud className="w-6 h-6" />} label="Bóng suy nghĩ" onClick={() => addBubble('thought')} large />
                <QuickToolBtn icon={<ImageIcon className="w-6 h-6" />} label="Tải ảnh lên" onClick={() => fileInputRef.current?.click()} large />
              </div>
            )}
          </div>
        </div>
      )}

      {/* ELEMENTS / LAYERS DRAWER */}
      {drawer === 'elements' && (
        <div className="pointer-events-auto bg-[#181820] border-t-2 border-[#363644] shadow-[0_-6px_0_rgba(0,0,0,0.45)] px-4 pt-2 pb-4 max-h-[48vh] flex flex-col text-white">
          <div className="w-10 h-1 bg-white/25 mx-auto mb-2.5" />
          <div className="flex items-center justify-between mb-2">
            <span className="font-mono text-xs font-bold uppercase tracking-[0.06em] text-white">
              Thành phần & Lớp ({shot.elements.length})
            </span>
            <button onClick={() => setDrawer('none')} className="w-8 h-8 flex items-center justify-center border border-[#363644] bg-[#1c1c24] hover:bg-white hover:text-[#121214] text-white/80 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          {shot.elements.length === 0 ? (
            <div className="py-8 text-center text-xs text-white/45">
              Khung hình chưa có thành phần nào.
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto studio-scroll divide-y divide-[#2e2e38]">
              {[...shot.elements].reverse().map((el) => (
                <div
                  key={el.id}
                  onClick={() => setSelectedId(el.id)}
                  className={`flex items-center gap-3 py-2 px-2 cursor-pointer border ${
                    el.id === selectedId ? 'bg-[#252530] border-white' : 'border-transparent hover:bg-[#1f1f26]'
                  }`}
                >
                  <div className="w-10 h-10 border border-white/80 bg-white flex items-center justify-center p-0.5 shrink-0 overflow-hidden">
                    <ElementVisual element={el} strokeColor={lookStroke} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold text-white truncate">{el.name}</div>
                    <div className="text-[11px] text-white/50 font-mono tabular-nums">
                      {Math.round(el.width)} × {Math.round(el.height)}
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
                    <button onClick={() => moveLayer(el.id, 'up')} className="w-8 h-8 flex items-center justify-center text-white/75 hover:bg-white/10 hover:text-white cursor-pointer">
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => moveLayer(el.id, 'down')} className="w-8 h-8 flex items-center justify-center text-white/75 hover:bg-white/10 hover:text-white cursor-pointer">
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => updateElement(el.id, (x) => ({ ...x, hidden: !x.hidden }))} className="w-8 h-8 flex items-center justify-center text-white/75 hover:bg-white/10 hover:text-white cursor-pointer">
                      {el.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                    <button onClick={() => updateElement(el.id, (x) => ({ ...x, locked: !x.locked }))} className="w-8 h-8 flex items-center justify-center text-white/75 hover:bg-white/10 hover:text-white cursor-pointer">
                      {el.locked ? <Lock className="w-3.5 h-3.5 text-amber-400" /> : <Unlock className="w-3.5 h-3.5" />}
                    </button>
                    <button onClick={() => deleteElement(el.id)} className="w-8 h-8 flex items-center justify-center text-white/75 hover:bg-red-500/20 hover:text-red-400 cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MORE ACTIONS DRAWER */}
      {drawer === 'more' && (
        <div className="pointer-events-auto bg-[#181820] border-t-2 border-[#363644] shadow-[0_-6px_0_rgba(0,0,0,0.45)] px-4 pt-2 pb-4 text-white">
          <div className="w-10 h-1 bg-white/25 mx-auto mb-2.5" />
          <div className="max-w-2xl mx-auto">
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 mb-3">
              <button
                onClick={handleExportStoryboardPro}
                disabled={exportingSvg}
                className="flex flex-col items-center gap-1.5 p-3 border-2 border-white bg-white text-[#121214] shadow-[3px_3px_0_#000000] font-mono text-[11px] font-bold uppercase disabled:opacity-50 cursor-pointer"
              >
                <Package className="w-5 h-5" />
                Gói Storyboard Pro
              </button>
              <button
                onClick={handleExportProjectSvg}
                disabled={exportingSvg}
                className="flex flex-col items-center gap-1.5 p-3 border-[1.5px] border-[#363644] bg-[#1c1c24] text-white hover:border-white shadow-[2px_2px_0_#000000] font-mono text-[11px] font-bold uppercase disabled:opacity-50 cursor-pointer"
              >
                <FileCode2 className="w-5 h-5" />
                Xuất hình vẽ (.svg)
              </button>
              <button
                onClick={() => {
                  setShowGrid((v) => !v);
                  setDrawer('none');
                }}
                className="flex flex-col items-center gap-1.5 p-3 border-[1.5px] border-[#363644] bg-[#1c1c24] text-white/85 hover:bg-[#252530] hover:border-white font-mono text-[11px] font-bold uppercase cursor-pointer"
              >
                <Grid3x3 className="w-5 h-5" />
                {showGrid ? 'Ẩn lưới 1/3' : 'Hiện lưới 1/3'}
              </button>
              <button
                onClick={() => {
                  setShowSafeGuides((v) => !v);
                  setDrawer('none');
                }}
                className={`flex flex-col items-center gap-1.5 p-3 border-[1.5px] font-mono text-[11px] font-bold uppercase cursor-pointer ${
                  showSafeGuides
                    ? 'border-white bg-white text-[#121214]'
                    : 'border-[#363644] bg-[#1c1c24] text-white/85 hover:bg-[#252530] hover:border-white'
                }`}
              >
                <Maximize2 className="w-5 h-5" />
                {showSafeGuides ? 'Ẩn khung 16:9 / 9:16' : 'Khung 16:9 & 9:16'}
              </button>
              <button
                onClick={() => {
                  setShowOnionSkin((v) => !v);
                  setDrawer('none');
                }}
                disabled={!previousShot}
                className="flex flex-col items-center gap-1.5 p-3 border-[1.5px] border-[#363644] bg-[#1c1c24] text-white/85 hover:bg-[#252530] text-xs font-medium disabled:opacity-35 cursor-pointer"
              >
                <Layers className="w-5 h-5" />
                Bóng mờ cảnh trước
              </button>
              <button
                onClick={() => {
                  setZoomMultiplier(1);
                  setDrawer('none');
                }}
                className="flex flex-col items-center gap-1.5 p-3 border-[1.5px] border-[#363644] bg-[#1c1c24] text-white/85 hover:bg-[#252530] text-xs font-medium cursor-pointer"
              >
                <Maximize2 className="w-5 h-5" />
                Vừa màn hình (100%)
              </button>
              <button
                onClick={() => {
                  onUpdateShot((prev) => ({ ...prev, elements: [] }), true);
                  setSelectedId(null);
                  setDrawer('none');
                }}
                className="flex flex-col items-center gap-1.5 p-3 border-[1.5px] border-red-500/40 bg-red-950/30 text-red-400 hover:bg-red-950/60 text-xs font-medium cursor-pointer"
              >
                <Trash2 className="w-5 h-5" />
                Xóa sạch khung
              </button>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-white/55">Nền:</span>
              {['#FFFFFF', '#F8F9FA', '#FEF9C3', '#E0F2FE', '#FCE7F3', '#1E293B'].map((bg) => (
                <button
                  key={bg}
                  onClick={() => onUpdateShot((prev) => ({ ...prev, background: bg }), true)}
                  className={`w-7 h-7 rounded-full border cursor-pointer ${
                    shot.background === bg ? 'ring-2 ring-offset-2 ring-offset-[#181820] ring-white border-white' : 'border-white/25'
                  }`}
                  style={{ backgroundColor: bg }}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      </div>
      </div>

      {/* CONTEXTUAL BOTTOM TOOLBAR (fixed height so canvas never jumps) */}
      {selectedElement?.type === 'character' && drawer === 'none' ? (
        <div className="relative bg-[#141418] border-t-2 border-[#282832] px-1 py-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] shrink-0 z-40">
          <div className="max-w-2xl mx-auto grid grid-cols-7 gap-0.5">
            <ToolbarBtn
              icon={<Sparkles className="w-5 h-5" />}
              label="Tùy biến"
              active={charSubTab === 'customize'}
              onClick={() => setCharSubTab('customize')}
            />
            <ToolbarBtn
              icon={<UserRound className="w-5 h-5" />}
              label="Dáng"
              active={charSubTab === 'pose'}
              onClick={() => setCharSubTab((t) => (t === 'pose' ? 'none' : 'pose'))}
            />
            <ToolbarBtn
              icon={<Maximize2 className="w-5 h-5" />}
              label="Xoay thân"
              active={charSubTab === 'bodyTurn'}
              onClick={() => setCharSubTab((t) => (t === 'bodyTurn' ? 'none' : 'bodyTurn'))}
            />
            <ToolbarBtn
              icon={<RotateCw className="w-5 h-5" />}
              label="Xoay đầu"
              active={charSubTab === 'headTurn'}
              onClick={() => setCharSubTab((t) => (t === 'headTurn' ? 'none' : 'headTurn'))}
            />
            <ToolbarBtn
              icon={<Smile className="w-5 h-5" />}
              label="Mặt"
              active={charSubTab === 'expression'}
              onClick={() => setCharSubTab((t) => (t === 'expression' ? 'none' : 'expression'))}
            />
            <ToolbarBtn
              icon={<Crop className="w-5 h-5" />}
              label="Khung"
              active={charSubTab === 'crop'}
              onClick={() => setCharSubTab((t) => (t === 'crop' ? 'none' : 'crop'))}
            />
            <ToolbarBtn
              icon={<X className="w-5 h-5" />}
              label="Xong"
              onClick={() => {
                setSelectedId(null);
                setCharSubTab('none');
              }}
            />
          </div>
        </div>
      ) : selectedElement?.type === 'image' && !selectedElement.isBackground && drawer === 'none' ? (
        (() => {
          const matchedInk = matchInkCharacter(selectedElement);
          const hasCustomCrop =
            Boolean(selectedElement.cropInsets) ||
            (selectedElement.cropMode && selectedElement.cropMode !== 'full');
          return (
            <div className="relative bg-[#141418] border-t-2 border-[#282832] px-2 py-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] shrink-0 z-40">
              <div className={`max-w-2xl mx-auto grid ${matchedInk ? 'grid-cols-5' : 'grid-cols-4'} gap-1`}>
                {matchedInk && (
                  <ToolbarBtn
                    icon={<RotateCw className="w-5 h-5" />}
                    label="Xoay góc"
                    onClick={() => switchInkToRig(selectedElement, matchedInk.rigId)}
                  />
                )}
                <ToolbarBtn
                  icon={<FlipHorizontal2 className="w-5 h-5" />}
                  label="Lật ngang"
                  onClick={() =>
                    updateElement<ImageElement>(selectedElement.id, (im) => ({ ...im, flipX: !im.flipX }))
                  }
                />
                <ToolbarBtn
                  icon={<Crop className="w-5 h-5" />}
                  label="Cắt khung"
                  active={imageCropActive}
                  onClick={() => setImageCropActive((v) => !v)}
                />
                <ToolbarBtn
                  icon={<RotateCcw className="w-5 h-5" />}
                  label={hasCustomCrop ? 'Khung gốc' : 'Đầy đủ'}
                  onClick={() => {
                    updateElement<ImageElement>(selectedElement.id, (im) => {
                      if (!im.cropInsets) {
                        return { ...im, cropMode: 'full', cropInsets: undefined };
                      }
                      const visW = Math.max(0.05, 1 - im.cropInsets.left - im.cropInsets.right);
                      const visH = Math.max(0.05, 1 - im.cropInsets.top - im.cropInsets.bottom);
                      const fullW = im.width / visW;
                      const fullH = im.height / visH;
                      return {
                        ...im,
                        x: Math.round(im.x - im.cropInsets.left * fullW),
                        y: Math.round(im.y - im.cropInsets.top * fullH),
                        width: Math.round(fullW),
                        height: Math.round(fullH),
                        cropMode: 'full',
                        cropInsets: undefined,
                      };
                    });
                    setImageCropActive(false);
                  }}
                />
                <ToolbarBtn
                  icon={<X className="w-5 h-5" />}
                  label="Xong"
                  onClick={() => {
                    setImageCropActive(false);
                    setSelectedId(null);
                  }}
                />
              </div>
            </div>
          );
        })()
      ) : (
        <div className="relative bg-[#141418] border-t-2 border-[#282832] px-2 py-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] shrink-0 z-40">
          <div className="max-w-2xl mx-auto grid grid-cols-4 gap-1">
            <ToolbarBtn
              icon={<Search className="w-5 h-5" />}
              label="Thư viện"
              active={drawer === 'search'}
              onClick={() => setDrawer((d) => (d === 'search' ? 'none' : 'search'))}
            />
            <ToolbarBtn
              icon={<Plus className="w-5 h-5" />}
              label="Thêm"
              active={drawer === 'add'}
              onClick={() => setDrawer((d) => (d === 'add' ? 'none' : 'add'))}
            />
            <ToolbarBtn
              icon={<Layers className="w-5 h-5" />}
              label="Thành phần"
              active={drawer === 'elements'}
              onClick={() => setDrawer((d) => (d === 'elements' ? 'none' : 'elements'))}
            />
            <ToolbarBtn
              icon={<MoreHorizontal className="w-5 h-5" />}
              label="Thêm nữa"
              active={drawer === 'more'}
              onClick={() => setDrawer((d) => (d === 'more' ? 'none' : 'more'))}
            />
          </div>
        </div>
      )}

      {/* 8-TAB VECTOR CHARACTER CUSTOMIZER (overlays bottom without resizing canvas) */}
      {selectedElement?.type === 'character' && charSubTab === 'customize' && drawer === 'none' && (
        <div className="absolute inset-x-0 bottom-0 z-50">
          <CharacterBuilderSheet
            character={selectedElement}
            onUpdateParts={(nextParts) =>
              updateElement<CharacterElement>(selectedElement.id, (c) =>
                fitCharacterToBounds(c, nextParts, c.crop, c.cropBox)
              )
            }
            onClose={() => setCharSubTab('none')}
          />
        </div>
      )}
    </div>
  );
};

const ToolbarBtn: React.FC<{
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  onClick: () => void;
}> = ({ icon, label, active, onClick }) => (
  <button
    onClick={onClick}
    className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] py-1 px-1 border-[1.5px] transition-colors active:scale-95 cursor-pointer ${
      active
        ? 'text-[#121214] bg-white border-white shadow-[2px_2px_0_#000000] font-bold'
        : 'text-white/75 border-transparent hover:bg-[#252530] hover:text-white'
    }`}
  >
    {icon}
    <span className="font-mono text-[9px] sm:text-[10px] uppercase tracking-[0.04em] leading-tight whitespace-nowrap">
      {label}
    </span>
  </button>
);

const QuickToolBtn: React.FC<{
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  large?: boolean;
}> = ({ icon, label, onClick, large }) => (
  <button
    onClick={onClick}
    className={`flex flex-col items-center justify-center gap-1 transition-colors active:scale-95 cursor-pointer ${
      large
        ? 'p-4 border-[1.5px] border-[#363644] hover:border-white hover:bg-[#252530] bg-[#1c1c24] text-white shadow-[2px_2px_0_#000000]'
        : 'min-h-[48px] py-1.5 px-1 border border-transparent hover:border-[#363644] hover:bg-[#252530] text-white/80 hover:text-white'
    }`}
  >
    {icon}
    <span className="font-mono text-[10px] uppercase tracking-[0.04em] font-bold whitespace-nowrap">
      {label}
    </span>
  </button>
);
