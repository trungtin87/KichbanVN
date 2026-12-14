import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Circle,
  Cloud,
  Copy,
  Crop,
  Download,
  Eraser,
  Eye,
  EyeOff,
  FileCode2,
  FlipHorizontal2,
  FolderPlus,
  Grid3x3,
  Image as ImageIcon,
  Layers,
  Lock,
  Maximize2,
  MessageCircle,
  MessageSquare,
  Minus,
  MoreHorizontal,
  MoveHorizontal,
  PenTool,
  Plus,
  Redo2,
  RotateCw,
  Search,
  Smile,
  Sparkles,
  Square,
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
  CustomAssetItem,
  HeadTurnValue,
  ImageElement,
  PathElement,
  ShapeKind,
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
import { ShotArtboardPreview } from './ShotArtboardPreview';

type DrawerTab = 'none' | 'search' | 'add' | 'pen' | 'elements' | 'more';
type CharSubTab = 'none' | 'customize' | 'bodyTurn' | 'headTurn' | 'pose' | 'expression' | 'crop';

const CUSTOM_ASSETS_KEY = 'inkboard_custom_assets_v1';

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
  { id: 'phone', label: 'Cầm ĐT' },
  { id: 'laptop', label: 'Laptop' },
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

function loadCustomAssets(): CustomAssetItem[] {
  try {
    const raw = localStorage.getItem(CUSTOM_ASSETS_KEY);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) return arr;
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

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

  // Active two-finger touch pinch tracking
  const activeTouchesRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{ dist: number; zoom: number } | null>(null);
  const dragHistorySavedRef = useRef<boolean>(false);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawer, setDrawer] = useState<DrawerTab>('none');
  const [addMode, setAddMode] = useState<'rig' | 'ink'>('rig');
  const [charSubTab, setCharSubTab] = useState<CharSubTab>('none');
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [customAssets, setCustomAssets] = useState<CustomAssetItem[]>(loadCustomAssets);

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

  // Pen tool state
  const [penMode, setPenMode] = useState<'draw' | 'erase'>('draw');
  const [penColor, setPenColor] = useState<string>('#14171A');
  const [penWidth, setPenWidth] = useState<number>(4);
  const [activeStroke, setActiveStroke] = useState<{ x: number; y: number }[] | null>(null);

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
    handle?: 'nw' | 'ne' | 'sw' | 'se';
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

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_ASSETS_KEY, JSON.stringify(customAssets));
    } catch {
      // ignore quota errors
    }
  }, [customAssets]);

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

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) onRedo();
        else onUndo();
        return;
      }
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
        const aspect = dragState.origW / Math.max(1, dragState.origH);
        let newX = dragState.origX;
        let newY = dragState.origY;
        let newW = dragState.origW;
        let newH = dragState.origH;

        const el = shot.elements.find((x) => x.id === dragState.elementId);
        const keepAspect =
          e.shiftKey || el?.type === 'character' || el?.type === 'prop' || el?.type === 'image';

        if (dragState.handle.includes('e')) {
          newW = Math.max(40, dragState.origW + dx);
        }
        if (dragState.handle.includes('s')) {
          newH = Math.max(40, dragState.origH + dy);
        }
        if (dragState.handle.includes('w')) {
          const proposed = Math.max(40, dragState.origW - dx);
          newX = dragState.origX + (dragState.origW - proposed);
          newW = proposed;
        }
        if (dragState.handle.includes('n')) {
          const proposed = Math.max(40, dragState.origH - dy);
          newY = dragState.origY + (dragState.origH - proposed);
          newH = proposed;
        }

        if (keepAspect) {
          newH = Math.max(40, newW / aspect);
          if (dragState.handle.includes('n')) {
            newY = dragState.origY + (dragState.origH - newH);
          }
        }

        onUpdateShot(
          (prev) => ({
            ...prev,
            elements: prev.elements.map((item) =>
              item.id === dragState.elementId
                ? {
                    ...item,
                    x: Math.round(newX),
                    y: Math.round(newY),
                    width: Math.round(newW),
                    height: Math.round(newH),
                  }
                : item
            ),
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
  }, [dragState, scale, onUpdateShot, shot.elements]);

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

  const addCustomAssetToCanvas = (asset: CustomAssetItem) => {
    const h = Math.round(project.canvasHeight * 0.62);
    const w = Math.round(h * asset.aspect);
    addElement({
      id: createId('custom'),
      type: 'image',
      name: asset.name,
      src: asset.src,
      objectFit: 'contain',
      blendMultiply: true,
      cropMode: 'full',
      x: Math.round((project.canvasWidth - w) / 2),
      y: Math.round((project.canvasHeight - h) / 2),
      width: w,
      height: h,
      rotation: 0,
    });
  };

  const addShape = (shape: ShapeKind) => {
    const isLine = shape === 'line' || shape === 'arrow' || shape === 'double-arrow';
    const w = isLine ? 280 : 180;
    const h = isLine ? 48 : 180;
    addElement({
      id: createId('shape'),
      type: 'shape',
      name:
        shape === 'rect'
          ? 'Hình vuông'
          : shape === 'circle'
            ? 'Hình tròn'
            : shape === 'line'
              ? 'Đường thẳng'
              : shape === 'arrow'
                ? 'Mũi tên'
                : 'Mũi tên 2 chiều',
      shape,
      strokeColor: '#14171A',
      fillColor: isLine ? 'transparent' : '#FFFFFF',
      strokeWidth: 4,
      x: Math.round((project.canvasWidth - w) / 2),
      y: Math.round((project.canvasHeight - h) / 2),
      width: w,
      height: h,
      rotation: 0,
    });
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

  const handleImportCustomPack = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        const src = String(reader.result || '');
        const img = new Image();
        img.onload = () => {
          const item: CustomAssetItem = {
            id: createId('myasset'),
            name: file.name.replace(/\.[^.]+$/, ''),
            src,
            aspect: img.width / Math.max(1, img.height),
            createdAt: Date.now(),
          };
          setCustomAssets((prev) => [item, ...prev]);
        };
        img.src = src;
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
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

  // Freehand Pen drawing pointer handlers on artboard
  const toArtboardCoords = (clientX: number, clientY: number) => {
    const rect = artboardRef.current!.getBoundingClientRect();
    return {
      x: (clientX - rect.left) / scale,
      y: (clientY - rect.top) / scale,
    };
  };

  const handleArtboardPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (drawer === 'pen') {
      e.stopPropagation();
      const pt = toArtboardCoords(e.clientX, e.clientY);
      setActiveStroke([pt]);
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      return;
    }
    if (e.target === e.currentTarget) {
      setSelectedId(null);
      setCharSubTab('none');
      setEditingTextId(null);
      setShowMoreMenu(false);
    }
  };

  const handleArtboardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (drawer === 'pen' && activeStroke) {
      const pt = toArtboardCoords(e.clientX, e.clientY);
      setActiveStroke((prev) => (prev ? [...prev, pt] : [pt]));
    }
  };

  const handleArtboardPointerUp = () => {
    if (drawer === 'pen' && activeStroke && activeStroke.length >= 2) {
      const xs = activeStroke.map((p) => p.x);
      const ys = activeStroke.map((p) => p.y);
      const minX = Math.min(...xs) - penWidth;
      const minY = Math.min(...ys) - penWidth;
      const maxX = Math.max(...xs) + penWidth;
      const maxY = Math.max(...ys) + penWidth;
      const pathEl: PathElement = {
        id: createId('path'),
        type: 'path',
        name: penMode === 'erase' ? 'Nét tẩy' : 'Nét vẽ tay',
        x: Math.round(minX),
        y: Math.round(minY),
        width: Math.max(8, Math.round(maxX - minX)),
        height: Math.max(8, Math.round(maxY - minY)),
        rotation: 0,
        strokeColor: penMode === 'erase' ? shot.background || '#FFFFFF' : penColor,
        strokeWidth: penMode === 'erase' ? penWidth * 3 : penWidth,
        eraser: penMode === 'erase',
        points: activeStroke.map((p) => ({
          x: Math.round((p.x - minX) * 10) / 10,
          y: Math.round((p.y - minY) * 10) / 10,
        })),
      };
      onUpdateShot((prev) => ({ ...prev, elements: [...prev.elements, pathEl] }), true);
    }
    setActiveStroke(null);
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
    handle?: 'nw' | 'ne' | 'sw' | 'se'
  ) => {
    if (drawer === 'pen' || el.locked || editingTextId === el.id) return;
    if (activeTouchesRef.current.size >= 2) return;
    e.stopPropagation();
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
    });
  };

  return (
    <div className="relative flex flex-col flex-1 min-h-0 bg-[#F3F4F6] overflow-hidden select-none overscroll-none">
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
        accept="image/svg+xml,image/png,image/webp,image/jpeg"
        multiple
        className="hidden"
        onChange={handleImportCustomPack}
      />

      {/* Compact Shot Switcher Bar */}
      <div className="flex items-center justify-between px-3 sm:px-4 py-1.5 bg-white border-b border-black/[0.06] shrink-0">
        <div className="flex items-center gap-1">
          <button
            onClick={() => onSelectShotByIndex(Math.max(0, shotIndex - 1))}
            disabled={shotIndex === 0}
            className="w-9 h-9 flex items-center justify-center rounded-xl text-neutral-600 hover:bg-neutral-100 disabled:opacity-30"
            title="Cảnh trước"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-semibold text-neutral-800 whitespace-nowrap font-mono tabular-nums px-1">
            {shotIndex + 1} / {totalShots}
          </span>
          <button
            onClick={() => onSelectShotByIndex(Math.min(totalShots - 1, shotIndex + 1))}
            disabled={shotIndex >= totalShots - 1}
            className="w-9 h-9 flex items-center justify-center rounded-xl text-neutral-600 hover:bg-neutral-100 disabled:opacity-30"
            title="Cảnh tiếp"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            onClick={onAddNewShot}
            className="ml-1 inline-flex items-center gap-1 px-2.5 h-8 text-xs font-medium text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-lg whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden xs:inline">Cảnh mới</span>
          </button>
        </div>

        <div className="flex items-center gap-1 text-xs text-neutral-600">
          <button
            onClick={() => setShowGrid((v) => !v)}
            className={`hidden sm:inline-flex items-center gap-1 px-2.5 h-8 rounded-lg transition-colors ${
              showGrid ? 'bg-sky-50 text-sky-700 font-medium' : 'hover:bg-neutral-100'
            }`}
          >
            <Grid3x3 className="w-3.5 h-3.5" />
            Lưới
          </button>
          <button
            onClick={() => setShowSafeGuides((v) => !v)}
            title="Hiện khung an toàn dùng chung cho 16:9 & 9:16"
            className={`hidden sm:inline-flex items-center gap-1 px-2.5 h-8 rounded-lg transition-colors whitespace-nowrap ${
              showSafeGuides ? 'bg-blue-50 text-blue-700 font-medium' : 'hover:bg-neutral-100'
            }`}
          >
            16:9 / 9:16
          </button>
          <button
            onClick={() => setShowOnionSkin((v) => !v)}
            disabled={!previousShot}
            className={`hidden sm:inline-flex items-center gap-1 px-2.5 h-8 rounded-lg transition-colors disabled:opacity-35 ${
              showOnionSkin ? 'bg-violet-50 text-violet-700 font-medium' : 'hover:bg-neutral-100'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Bóng mờ
          </button>
          <div className="hidden md:flex items-center gap-1 mx-1">
            <button
              onClick={() => setZoomMultiplier((z) => Math.max(0.5, +(z - 0.15).toFixed(2)))}
              className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-neutral-100"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setZoomMultiplier(1)}
              className="px-1.5 font-mono tabular-nums text-[11px] hover:bg-neutral-100 rounded min-w-[42px] h-8"
            >
              {Math.round(zoomMultiplier * 100)}%
            </button>
            <button
              onClick={() => setZoomMultiplier((z) => Math.min(2.8, +(z + 0.15).toFixed(2)))}
              className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-neutral-100"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
          <button
            onClick={handleExportShotSvg}
            disabled={exportingSvg}
            title="Xuất cảnh hiện tại ra file Vector SVG (Illustrator / Inkscape)"
            className="inline-flex items-center gap-1 px-2.5 h-8 text-xs font-semibold text-[#14171A] bg-neutral-100 hover:bg-neutral-200 rounded-lg whitespace-nowrap disabled:opacity-50"
          >
            <FileCode2 className="w-3.5 h-3.5" />
            SVG
          </button>
          <button
            onClick={handleExportFrame}
            className="inline-flex items-center gap-1.5 px-3 h-8 text-xs font-semibold text-white bg-[#14171A] hover:bg-neutral-800 rounded-lg whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            PNG
          </button>
        </div>
      </div>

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
          className="relative shrink-0 shadow-[0_8px_36px_rgba(0,0,0,0.08)] ring-1 ring-black/[0.06]"
          style={{
            width: `${project.canvasWidth * scale}px`,
            height: `${project.canvasHeight * scale}px`,
          }}
        >
          {/* Real-scale inner artboard */}
          <div
            ref={artboardRef}
            onPointerDown={handleArtboardPointerDown}
            onPointerMove={handleArtboardPointerMove}
            onPointerUp={handleArtboardPointerUp}
            className={`relative origin-top-left ${
              drawer === 'pen' ? 'cursor-crosshair touch-none' : 'cursor-default'
            }`}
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
                      el.locked
                        ? 'pointer-events-auto'
                        : drawer === 'pen'
                          ? 'pointer-events-none'
                          : 'cursor-move touch-none'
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
                      ) : isEditing && el.type === 'bubble' ? (
                        <div className="relative w-full h-full">
                          <ElementVisual element={{ ...el, text: '' }} strokeColor={lookStroke} />
                          <textarea
                            autoFocus
                            value={el.text}
                            onChange={(e) =>
                              updateElement<BubbleElement>(el.id, (b) => ({ ...b, text: e.target.value }), false)
                            }
                            onBlur={() => setEditingTextId(null)}
                            className="absolute inset-0 bg-transparent resize-none outline-none text-center px-[16%] pt-[18%] pb-[26%] leading-snug font-medium text-[#14171A]"
                            style={{ fontSize: `${el.fontSize}px` }}
                          />
                        </div>
                      ) : (
                        <ElementVisual element={el} strokeColor={lookStroke} />
                      )}
                    </div>

                    {/* Selection Bounding Box + Smart Clamped Floating Blue Bar + Generous Touch Handles */}
                    {isSelected && !el.locked && (
                      <div
                        data-export-exclude="true"
                        className="absolute inset-0 pointer-events-none"
                      >
                        <div
                          className="absolute inset-0 border-[#2196F3]"
                          style={{ borderWidth: `${Math.max(1.5, 2 / scale)}px` }}
                        />

                        {/* Smart Floating Blue Action Pill on Desktop (mobile uses pinned top bar below shot switcher) */}
                        <div
                          className="hidden sm:flex absolute left-1/2 pointer-events-auto items-center gap-0.5 bg-[#2196F3] text-white rounded-full shadow-lg px-2 py-1 touch-none"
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
                            title="Tải SVG"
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
                              <div className="absolute right-0 top-11 w-44 bg-white text-[#14171A] rounded-xl shadow-xl border border-black/10 py-1.5 text-xs font-medium z-50">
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

                        {/* 4 Corner Resize Handles with invisible 44×44px touch hitboxes */}
                        {(['nw', 'ne', 'sw', 'se'] as const).map((h) => {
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
                                className="rounded-full bg-white border-2 border-[#2196F3] shadow-sm pointer-events-none"
                                style={{
                                  width: `${15 / scale}px`,
                                  height: `${15 / scale}px`,
                                  borderWidth: `${Math.max(1.8, 2.2 / scale)}px`,
                                }}
                              />
                            </div>
                          );
                        })}

                        {/* Blue live dimension pill */}
                        {!nearTopEdge && (
                          <div
                            className="absolute left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-[#2196F3] text-white text-[11px] font-mono tabular-nums font-semibold whitespace-nowrap shadow-sm"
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

            {/* Active Pen Stroke Preview */}
            {activeStroke && activeStroke.length >= 2 && (
              <svg
                viewBox={`0 0 ${project.canvasWidth} ${project.canvasHeight}`}
                className="absolute inset-0 w-full h-full pointer-events-none z-40"
              >
                <path
                  d={activeStroke.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')}
                  fill="none"
                  stroke={penMode === 'erase' ? '#FFFFFF' : penColor}
                  strokeWidth={penMode === 'erase' ? penWidth * 3 : penWidth}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </div>
        </div>

        {/* Mobile Non-Overlapping Selection Action Bar (pinned cleanly under Shot Switcher) */}
        {selectedElement && !selectedElement.locked && drawer === 'none' && (
          <div
            data-export-exclude="true"
            className="sm:hidden absolute top-2.5 left-1/2 -translate-x-1/2 z-30 flex items-center gap-0.5 bg-[#2196F3] text-white rounded-full shadow-lg px-2 py-1 touch-none"
            onPointerDown={(e) => e.stopPropagation()}
          >
            {selectedElement.type === 'character' && (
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
              onClick={() => duplicateElement(selectedElement.id)}
              className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-white/20 active:bg-white/30"
              title="Nhân bản"
            >
              <Copy className="w-4 h-4" />
            </button>
            <button
              onClick={() => updateElement(selectedElement.id, (x) => ({ ...x, flipX: !x.flipX }))}
              className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-white/20 active:bg-white/30"
              title="Lật ngang"
            >
              <FlipHorizontal2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => moveLayer(selectedElement.id, 'up')}
              className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-white/20 active:bg-white/30"
              title="Đưa lên"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
            <button
              onClick={() => moveLayer(selectedElement.id, 'down')}
              className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-white/20 active:bg-white/30"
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
              className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-white/20 active:bg-white/30"
              title="Căn giữa ngang"
            >
              <MoveHorizontal className="w-4 h-4" />
            </button>
            <button
              onClick={() => deleteElement(selectedElement.id)}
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
                <div className="absolute right-0 top-11 w-44 bg-white text-[#14171A] rounded-xl shadow-xl border border-black/10 py-1.5 text-xs font-medium z-50">
                  <button
                    onClick={(e) => {
                      const wrapper = (e.currentTarget as HTMLElement)
                        .closest('.relative.flex.flex-col')
                        ?.querySelector('.relative.origin-top-left');
                      if (wrapper) exportSelectedSvg(wrapper as HTMLElement, selectedElement.name);
                      setShowMoreMenu(false);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2.5 hover:bg-neutral-100 text-left"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Tải SVG
                  </button>
                  <button
                    onClick={() => {
                      updateElement(selectedElement.id, (x) => ({ ...x, locked: true }));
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
        )}

        {/* Floating Undo / Redo capsule */}
        <div className="absolute right-3 bottom-3 flex items-center bg-white/95 backdrop-blur rounded-full shadow-md border border-black/[0.08] p-0.5 z-20">
          <button
            onClick={onUndo}
            disabled={!canUndo}
            className="w-10 h-10 flex items-center justify-center rounded-full text-neutral-700 hover:bg-neutral-100 disabled:opacity-30"
            title="Hoàn tác"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <div className="w-px h-4 bg-black/10" />
          <button
            onClick={onRedo}
            disabled={!canRedo}
            className="w-10 h-10 flex items-center justify-center rounded-full text-neutral-700 hover:bg-neutral-100 disabled:opacity-30"
            title="Làm lại"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* BACKDROP FOR MOBILE BOTTOM SHEETS */}
      {(drawer === 'add' || drawer === 'search' || drawer === 'elements' || drawer === 'more') && (
        <div
          className="fixed inset-0 bg-black/20 z-30 sm:hidden"
          onClick={() => setDrawer('none')}
        />
      )}

      {/* STORYTRIBE-STYLE 8-TAB VECTOR CHARACTER CUSTOMIZER */}
      {selectedElement?.type === 'character' && charSubTab === 'customize' && drawer === 'none' && (
        <CharacterBuilderSheet
          character={selectedElement}
          onUpdateParts={(nextParts) =>
            updateElement<CharacterElement>(selectedElement.id, (c) =>
              fitCharacterToBounds(c, nextParts, c.crop, c.cropBox)
            )
          }
          onClose={() => setCharSubTab('none')}
        />
      )}

      {/* RIG CHARACTER CONTEXTUAL SUB-PANEL */}
      {selectedElement?.type === 'character' && charSubTab !== 'none' && charSubTab !== 'customize' && (
        <div className="bg-white border-t border-black/[0.07] px-4 py-3 shrink-0 z-30">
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
                        className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-colors ${
                          active ? 'bg-violet-50 ring-1 ring-violet-300 text-violet-800' : 'hover:bg-neutral-100 text-neutral-600'
                        }`}
                      >
                        <BodyTurnIcon angle={opt.key} active={active} />
                        <span className="text-[10px] font-medium whitespace-nowrap">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center gap-3 px-2">
                  <span className="text-[11px] text-neutral-500 w-14 shrink-0">Xoay</span>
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
                    className="flex-1 accent-violet-600 h-6"
                  />
                  <span className="text-[11px] font-mono tabular-nums text-neutral-500 w-9 text-right">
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
                        className={`p-2 rounded-xl shrink-0 ${
                          active ? 'bg-violet-50 ring-1 ring-violet-300' : 'hover:bg-neutral-100'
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
                  className="w-full accent-violet-600 h-6"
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
                    className={`px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 snap-start ${
                      selectedElement.pose === p.id
                        ? 'bg-[#14171A] text-white'
                        : 'bg-neutral-100 text-neutral-700'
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
                      className={`px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 ${
                        selectedElement.expression === exp.id
                          ? 'bg-[#14171A] text-white'
                          : 'bg-neutral-100 text-neutral-700'
                      }`}
                    >
                      {exp.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-neutral-500">Màu áo:</span>
                  {SHIRT_COLORS.map((col) => (
                    <button
                      key={col.value}
                      onClick={() =>
                        updateElement<CharacterElement>(selectedElement.id, (c) => ({
                          ...c,
                          shirtColor: col.value,
                        }))
                      }
                      className={`w-7 h-7 rounded-full border ${
                        selectedElement.shirtColor === col.value
                          ? 'ring-2 ring-violet-500 ring-offset-1 border-black/30'
                          : 'border-black/20'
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
              const autoBounds = getCharacterBounds(currParts, 'full');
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
              const isKneePreset =
                Boolean(selectedElement.cropBox) &&
                Math.abs((selectedElement.cropBox?.bottom || 0) - 400) < 12;

              return (
                <div className="space-y-3">
                  <div className="flex items-center justify-center gap-1.5 flex-wrap">
                    <button
                      onClick={() => handleCropChange(selectedElement, 'full', undefined)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                        !selectedElement.cropBox && selectedElement.crop === 'full'
                          ? 'bg-[#14171A] text-white'
                          : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                      }`}
                    >
                      Tự động (Đầy đủ)
                    </button>
                    <button
                      onClick={() =>
                        handleCropChange(selectedElement, 'full', {
                          left: autoBounds.left,
                          top: autoBounds.top,
                          right: autoBounds.right,
                          bottom: 400,
                        })
                      }
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                        isKneePreset
                          ? 'bg-[#14171A] text-white'
                          : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                      }`}
                    >
                      Trên gối
                    </button>
                    <button
                      onClick={() => handleCropChange(selectedElement, 'medium', undefined)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                        !selectedElement.cropBox && selectedElement.crop === 'medium'
                          ? 'bg-[#14171A] text-white'
                          : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                      }`}
                    >
                      Trung cảnh
                    </button>
                    <button
                      onClick={() => handleCropChange(selectedElement, 'closeup', undefined)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                        !selectedElement.cropBox && selectedElement.crop === 'closeup'
                          ? 'bg-[#14171A] text-white'
                          : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                      }`}
                    >
                      Cận mặt
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-x-4 gap-y-2 px-1">
                    <label className="flex items-center gap-2 text-[11px] text-neutral-600">
                      <span className="w-12 shrink-0">Cắt trên</span>
                      <input
                        type="range"
                        min={-20}
                        max={240}
                        step={4}
                        value={Math.round(currBounds.top)}
                        onChange={(e) => setEdge('top', Number(e.target.value))}
                        className="flex-1 accent-violet-600 h-5"
                      />
                    </label>
                    <label className="flex items-center gap-2 text-[11px] text-neutral-600">
                      <span className="w-12 shrink-0">Cắt dưới</span>
                      <input
                        type="range"
                        min={120}
                        max={560}
                        step={4}
                        value={Math.round(currBounds.bottom)}
                        onChange={(e) => setEdge('bottom', Number(e.target.value))}
                        className="flex-1 accent-violet-600 h-5"
                      />
                    </label>
                    <label className="flex items-center gap-2 text-[11px] text-neutral-600">
                      <span className="w-12 shrink-0">Mở trái</span>
                      <input
                        type="range"
                        min={-80}
                        max={100}
                        step={4}
                        value={Math.round(currBounds.left)}
                        onChange={(e) => setEdge('left', Number(e.target.value))}
                        className="flex-1 accent-violet-600 h-5"
                      />
                    </label>
                    <label className="flex items-center gap-2 text-[11px] text-neutral-600">
                      <span className="w-12 shrink-0">Mở phải</span>
                      <input
                        type="range"
                        min={100}
                        max={300}
                        step={4}
                        value={Math.round(currBounds.right)}
                        onChange={(e) => setEdge('right', Number(e.target.value))}
                        className="flex-1 accent-violet-600 h-5"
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
        <div className="bg-white border-t border-black/[0.07] px-3 py-2.5 shrink-0 z-30">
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
              className="flex-1 min-w-[160px] px-3 py-2 text-sm bg-neutral-100 rounded-xl outline-none focus:ring-2 focus:ring-sky-500/40"
            />
            <div className="flex items-center gap-1">
              <button
                onClick={() =>
                  updateElement(selectedElement.id, (el) => ({
                    ...(el as BubbleElement | TextElement),
                    fontSize: Math.max(12, (el as BubbleElement | TextElement).fontSize - 2),
                  }))
                }
                className="w-9 h-9 text-xs font-semibold bg-neutral-100 rounded-lg"
              >
                A-
              </button>
              <button
                onClick={() =>
                  updateElement(selectedElement.id, (el) => ({
                    ...(el as BubbleElement | TextElement),
                    fontSize: Math.min(72, (el as BubbleElement | TextElement).fontSize + 2),
                  }))
                }
                className="w-9 h-9 text-xs font-semibold bg-neutral-100 rounded-lg"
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
                    className={`px-2.5 h-9 text-[11px] font-medium rounded-lg ${
                      selectedElement.tailSide === side
                        ? 'bg-[#14171A] text-white'
                        : 'bg-neutral-100 text-neutral-700'
                    }`}
                  >
                    {side === 'left' ? 'Trái' : side === 'right' ? 'Phải' : 'Giữa'}
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* PEN TOOL BAR */}
      {drawer === 'pen' && (
        <div className="bg-white border-t border-black/[0.08] px-4 py-3 shrink-0 z-40 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="max-w-xl mx-auto flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-1 p-1 bg-neutral-100 rounded-xl">
              <button
                onClick={() => setPenMode('draw')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ${
                  penMode === 'draw' ? 'bg-white text-neutral-900 shadow-sm' : 'text-neutral-600'
                }`}
              >
                <PenTool className="w-3.5 h-3.5" />
                Vẽ mực
              </button>
              <button
                onClick={() => setPenMode('erase')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ${
                  penMode === 'erase' ? 'bg-white text-neutral-900 shadow-sm' : 'text-neutral-600'
                }`}
              >
                <Eraser className="w-3.5 h-3.5" />
                Tẩy
              </button>
            </div>
            <div className="flex items-center gap-2">
              {['#14171A', '#2196F3', '#DC2626', '#16A34A', '#7C3AED'].map((c) => (
                <button
                  key={c}
                  onClick={() => {
                    setPenColor(c);
                    setPenMode('draw');
                  }}
                  className={`w-7 h-7 rounded-full border ${
                    penColor === c && penMode === 'draw'
                      ? 'ring-2 ring-offset-1 ring-neutral-900 border-white'
                      : 'border-black/15'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="range"
                min={2}
                max={16}
                value={penWidth}
                onChange={(e) => setPenWidth(Number(e.target.value))}
                className="w-20 accent-[#14171A]"
              />
              <button
                onClick={() => setDrawer('none')}
                className="px-3.5 py-2 text-xs font-semibold bg-[#14171A] text-white rounded-xl"
              >
                Xong
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD DRAWER (100% Pure Vector Characters + Custom SVG/PNG Import) */}
      {drawer === 'add' && (
        <div className="bg-white border-t border-black/[0.08] shadow-[0_-16px_40px_rgba(0,0,0,0.12)] rounded-t-3xl px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] shrink-0 z-40 max-h-[60vh] overflow-y-auto studio-scroll">
          <div className="w-10 h-1 rounded-full bg-black/15 mx-auto mb-3" />
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-1 p-1 bg-neutral-100 rounded-xl">
              <button
                onClick={() => setAddMode('rig')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                  addMode === 'rig' ? 'bg-white text-[#14171A] shadow-sm' : 'text-neutral-600'
                }`}
              >
                Nhân vật Vector
              </button>
              <button
                onClick={() => setAddMode('ink')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                  addMode === 'ink' ? 'bg-white text-[#14171A] shadow-sm' : 'text-neutral-600'
                }`}
              >
                Ảnh minh họa
              </button>
            </div>
            <button
              onClick={() => setDrawer('none')}
              className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-neutral-100 text-neutral-500"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="text-[11px] text-neutral-500 mb-2.5">
            {addMode === 'rig'
              ? '100% Vector SVG sắc nét — tùy biến 8 lớp (tóc, mặt, áo, tay, chân, nếp nhăn, râu, kính) & xoay đầu/thân mượt mà'
              : 'Ảnh PNG minh họa tách nền (dùng tạm nếu không cần xoay góc) hoặc nhập bộ SVG/PNG riêng của bạn'}
          </div>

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
                  <span className="text-xs font-bold text-neutral-900">{ch.name}</span>
                  <span className="text-[10px] text-neutral-500 mb-1.5 truncate max-w-full">{ch.role}</span>
                  <span className="w-full py-1.5 text-center text-xs font-semibold text-neutral-900 bg-white border border-black/20 rounded-lg">
                    Thêm
                  </span>
                </div>
              ))}
              <div
                onClick={() => customPackInputRef.current?.click()}
                className="flex flex-col items-center justify-center shrink-0 w-24 h-[212px] snap-start rounded-xl border-2 border-dashed border-black/20 text-neutral-600 cursor-pointer hover:border-violet-500 hover:text-violet-700 px-2.5 text-center gap-2"
              >
                <FolderPlus className="w-6 h-6" />
                <span className="text-[11px] font-semibold leading-tight">Nhập SVG / PNG riêng</span>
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
                  <div className="w-28 h-40 sm:w-32 sm:h-44 rounded-xl bg-white border border-black/[0.06] overflow-hidden flex items-center justify-center mb-1.5 p-1">
                    <img
                      src={ch.src}
                      alt={ch.name}
                      draggable={false}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <span className="text-xs font-bold text-neutral-900">{ch.name}</span>
                  <span className="text-[10px] text-neutral-500 mb-1.5">{ch.role}</span>
                  <span className="w-full py-1.5 text-center text-xs font-semibold text-neutral-900 bg-white border border-black/20 rounded-lg">
                    Thêm
                  </span>
                </div>
              ))}
              <div
                onClick={() => customPackInputRef.current?.click()}
                className="flex flex-col items-center justify-center shrink-0 w-28 h-[212px] snap-start rounded-xl border-2 border-dashed border-black/20 text-neutral-600 cursor-pointer hover:border-violet-500 hover:text-violet-700 px-3 text-center gap-2"
              >
                <FolderPlus className="w-6 h-6" />
                <span className="text-xs font-semibold leading-tight">Nhập bộ SVG / PNG riêng</span>
              </div>
            </div>
          )}

          <div className="h-px bg-black/[0.07] my-3" />

          {/* Shapes, Speech Bubbles, Upload grid */}
          <div className="grid grid-cols-5 sm:grid-cols-10 gap-1">
            <QuickToolBtn icon={<Type className="w-5 h-5" />} label="Chữ" onClick={addText} />
            <QuickToolBtn icon={<Square className="w-5 h-5" />} label="Vuông" onClick={() => addShape('rect')} />
            <QuickToolBtn icon={<Circle className="w-5 h-5" />} label="Tròn" onClick={() => addShape('circle')} />
            <QuickToolBtn icon={<Minus className="w-5 h-5 -rotate-45" />} label="Đường" onClick={() => addShape('line')} />
            <QuickToolBtn icon={<ArrowRight className="w-5 h-5 -rotate-45" />} label="Mũi tên" onClick={() => addShape('arrow')} />
            <QuickToolBtn icon={<MoveHorizontal className="w-5 h-5 -rotate-45" />} label="2 chiều" onClick={() => addShape('double-arrow')} />
            <QuickToolBtn icon={<MessageSquare className="w-5 h-5" />} label="Thoại" onClick={() => addBubble('speech-rect')} />
            <QuickToolBtn icon={<MessageCircle className="w-5 h-5" />} label="Oval" onClick={() => addBubble('speech-oval')} />
            <QuickToolBtn icon={<Cloud className="w-5 h-5" />} label="Nghĩ" onClick={() => addBubble('thought')} />
            <QuickToolBtn icon={<Upload className="w-5 h-5" />} label="Tải ảnh" onClick={() => fileInputRef.current?.click()} />
          </div>
        </div>
      )}

      {/* SEARCH & ASSET LIBRARY DRAWER (with Phông nền Pro, Đạo cụ, Thư viện riêng!) */}
      {drawer === 'search' && (
        <div className="bg-white border-t border-black/[0.08] shadow-[0_-16px_40px_rgba(0,0,0,0.12)] rounded-t-3xl px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] shrink-0 z-40 h-[62vh] flex flex-col">
          <div className="w-10 h-1 rounded-full bg-black/15 mx-auto mb-2.5 shrink-0" />
          <div className="flex items-center gap-2 mb-2.5 shrink-0">
            {activeCategory && libraryTab === 'assets' && (
              <button
                onClick={() => setActiveCategory(null)}
                className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-neutral-100 text-neutral-700"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm đạo cụ, bối cảnh, biểu tượng..."
                className="w-full pl-9 pr-8 py-2 text-sm bg-neutral-100 rounded-xl outline-none focus:ring-2 focus:ring-violet-500/30"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <button
              onClick={() => setDrawer('none')}
              className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-neutral-100 text-neutral-500"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Library Tabs */}
          <div className="flex items-center gap-1 border-b border-black/[0.07] pb-2 mb-3 overflow-x-auto shrink-0">
            {(
              [
                { id: 'templates', label: 'Bối cảnh' },
                { id: 'assets', label: 'Đạo cụ' },
                { id: 'custom', label: `Thư viện riêng (${customAssets.length})` },
                { id: 'shapes', label: 'Khung & Thoại' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setLibraryTab(t.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                  libraryTab === t.id ? 'bg-[#14171A] text-white' : 'text-neutral-600 hover:bg-neutral-100'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto studio-scroll">
            {libraryTab === 'templates' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {INK_TEMPLATE_CATALOG.map((tpl) => (
                    <button
                      key={tpl.id}
                      onClick={() => addInkTemplate(tpl)}
                      className="relative rounded-xl border border-black/15 hover:border-[#2196F3] overflow-hidden bg-white text-left transition-all"
                    >
                      <div className="aspect-video w-full bg-white">
                        <img
                          src={tpl.src}
                          alt={tpl.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <span className="absolute top-2 left-2 px-2 py-0.5 text-[10px] font-bold bg-[#14171A] text-white rounded">
                        Ảnh nền nét mực (PNG)
                      </span>
                      <div className="px-3 py-2 text-xs font-semibold text-neutral-900 border-t border-black/[0.06]">
                        {tpl.name}
                      </div>
                    </button>
                  ))}
                </div>
                <div className="text-[11px] font-semibold text-neutral-500">Mẫu vector cơ bản</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {TEMPLATE_CATALOG.map((tpl) => (
                    <button
                      key={tpl.id}
                      onClick={() => addTemplate(tpl.id)}
                      className="relative rounded-xl border border-black/10 hover:border-[#2196F3] overflow-hidden bg-white text-left"
                    >
                      <div className="aspect-video w-full">
                        <VectorTemplateSvg templateId={tpl.id} className="w-full h-full" />
                      </div>
                      <div className="px-2.5 py-1.5 text-xs font-medium text-neutral-800 border-t border-black/[0.06] truncate">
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
                      className="flex flex-col items-center p-3 rounded-xl border border-black/[0.08] hover:border-black/30 bg-white text-center"
                    >
                      <div className="w-full h-20 flex items-center justify-center gap-2 mb-2 px-1">
                        {previewProps.map((p) => (
                          <VectorPropSvg key={p.id} propId={p.id} className="w-11 h-12 shrink-0" />
                        ))}
                      </div>
                      <span className="text-xs font-bold text-neutral-900">{cat.label}</span>
                      <span className="text-[11px] text-neutral-500 mt-0.5 tabular-nums">{count} mục</span>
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
                        className="rounded-xl border border-black/10 overflow-hidden bg-white text-left"
                      >
                        <div className="aspect-video w-full">
                          <VectorTemplateSvg templateId={tpl.id} className="w-full h-full" />
                        </div>
                        <div className="px-2 py-1 text-[11px] font-medium truncate">{tpl.name}</div>
                      </button>
                    ))}
                  </div>
                )}
                <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2">
                  {filteredProps.map((prop) => (
                    <button
                      key={prop.id}
                      onClick={() => addProp(prop.id)}
                      className="flex flex-col items-center p-2.5 rounded-xl border border-black/[0.07] hover:bg-neutral-50"
                    >
                      <div className="w-14 h-14 flex items-center justify-center mb-1">
                        <VectorPropSvg propId={prop.id} className="max-w-full max-h-full" />
                      </div>
                      <span className="text-[11px] text-neutral-700 text-center leading-tight line-clamp-2">
                        {prop.name}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {libraryTab === 'custom' && (
              <div className="space-y-4">
                <button
                  onClick={() => customPackInputRef.current?.click()}
                  className="w-full py-5 border-2 border-dashed border-black/20 hover:border-violet-500 rounded-2xl flex flex-col items-center justify-center gap-1.5 text-neutral-700 hover:text-violet-700 bg-neutral-50/70"
                >
                  <FolderPlus className="w-6 h-6" />
                  <span className="text-sm font-semibold">Nhập file SVG / PNG / WebP của bạn</span>
                  <span className="text-xs text-neutral-500">Chọn nhiều file cùng lúc để lưu vào thư viện cá nhân</span>
                </button>
                {customAssets.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                    {customAssets.map((item) => (
                      <div
                        key={item.id}
                        className="relative group rounded-xl border border-black/10 p-2 bg-white flex flex-col items-center cursor-pointer hover:border-[#2196F3]"
                        onClick={() => addCustomAssetToCanvas(item)}
                      >
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setCustomAssets((prev) => prev.filter((x) => x.id !== item.id));
                          }}
                          className="absolute top-1 right-1 w-6 h-6 rounded-full bg-white/90 border border-black/10 flex items-center justify-center text-neutral-500 hover:text-red-600 opacity-80 sm:opacity-0 group-hover:opacity-100"
                        >
                          <X className="w-3 h-3" />
                        </button>
                        <img
                          src={item.src}
                          alt={item.name}
                          className="w-full h-24 object-contain mix-blend-multiply mb-1.5"
                        />
                        <span className="text-[11px] font-medium text-neutral-700 truncate w-full text-center">
                          {item.name}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {libraryTab === 'shapes' && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <QuickToolBtn icon={<Type className="w-6 h-6" />} label="Hộp văn bản" onClick={addText} large />
                <QuickToolBtn icon={<MessageSquare className="w-6 h-6" />} label="Bóng thoại vuông" onClick={() => addBubble('speech-rect')} large />
                <QuickToolBtn icon={<MessageCircle className="w-6 h-6" />} label="Bóng thoại tròn" onClick={() => addBubble('speech-oval')} large />
                <QuickToolBtn icon={<Cloud className="w-6 h-6" />} label="Bóng suy nghĩ" onClick={() => addBubble('thought')} large />
                <QuickToolBtn icon={<Square className="w-6 h-6" />} label="Hình chữ nhật" onClick={() => addShape('rect')} large />
                <QuickToolBtn icon={<Circle className="w-6 h-6" />} label="Hình tròn" onClick={() => addShape('circle')} large />
                <QuickToolBtn icon={<ArrowRight className="w-6 h-6" />} label="Mũi tên chỉ dẫn" onClick={() => addShape('arrow')} large />
                <QuickToolBtn icon={<ImageIcon className="w-6 h-6" />} label="Tải ảnh lên" onClick={() => fileInputRef.current?.click()} large />
              </div>
            )}
          </div>
        </div>
      )}

      {/* ELEMENTS / LAYERS DRAWER */}
      {drawer === 'elements' && (
        <div className="bg-white border-t border-black/[0.08] shadow-[0_-16px_40px_rgba(0,0,0,0.12)] rounded-t-3xl px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] shrink-0 z-40 max-h-[48vh] flex flex-col">
          <div className="w-10 h-1 rounded-full bg-black/15 mx-auto mb-2.5" />
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-neutral-800">
              Thành phần & Lớp ({shot.elements.length})
            </span>
            <button onClick={() => setDrawer('none')} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-neutral-100">
              <X className="w-4 h-4 text-neutral-500" />
            </button>
          </div>
          {shot.elements.length === 0 ? (
            <div className="py-8 text-center text-xs text-neutral-500">
              Khung hình chưa có thành phần nào.
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto studio-scroll divide-y divide-black/[0.05]">
              {[...shot.elements].reverse().map((el) => (
                <div
                  key={el.id}
                  onClick={() => setSelectedId(el.id)}
                  className={`flex items-center gap-3 py-2 px-2 rounded-xl cursor-pointer ${
                    el.id === selectedId ? 'bg-sky-50' : 'hover:bg-neutral-50'
                  }`}
                >
                  <div className="w-10 h-10 rounded-lg border border-black/10 bg-white flex items-center justify-center p-0.5 shrink-0 overflow-hidden">
                    <ElementVisual element={el} strokeColor={lookStroke} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold text-neutral-800 truncate">{el.name}</div>
                    <div className="text-[11px] text-neutral-500 font-mono tabular-nums">
                      {Math.round(el.width)} × {Math.round(el.height)}
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
                    <button onClick={() => moveLayer(el.id, 'up')} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-black/5">
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => moveLayer(el.id, 'down')} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-black/5">
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => updateElement(el.id, (x) => ({ ...x, hidden: !x.hidden }))} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-black/5">
                      {el.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                    <button onClick={() => updateElement(el.id, (x) => ({ ...x, locked: !x.locked }))} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-black/5">
                      {el.locked ? <Lock className="w-3.5 h-3.5 text-amber-600" /> : <Unlock className="w-3.5 h-3.5" />}
                    </button>
                    <button onClick={() => deleteElement(el.id)} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-red-50 hover:text-red-600">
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
        <div className="bg-white border-t border-black/[0.08] shadow-[0_-16px_40px_rgba(0,0,0,0.12)] rounded-t-3xl px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] shrink-0 z-40">
          <div className="w-10 h-1 rounded-full bg-black/15 mx-auto mb-2.5" />
          <div className="max-w-2xl mx-auto">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mb-3">
              <button
                onClick={handleExportProjectSvg}
                disabled={exportingSvg}
                className="flex flex-col items-center gap-1.5 p-3 rounded-xl border border-violet-200 bg-violet-50/70 text-violet-900 text-xs font-semibold disabled:opacity-50"
              >
                <FileCode2 className="w-5 h-5" />
                Xuất AI / Inkscape
              </button>
              <button
                onClick={() => {
                  setShowGrid((v) => !v);
                  setDrawer('none');
                }}
                className="flex flex-col items-center gap-1.5 p-3 rounded-xl border border-black/10 text-xs font-medium"
              >
                <Grid3x3 className="w-5 h-5" />
                {showGrid ? 'Ẩn lưới 1/3' : 'Hiện lưới 1/3'}
              </button>
              <button
                onClick={() => {
                  setShowSafeGuides((v) => !v);
                  setDrawer('none');
                }}
                className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border text-xs font-medium ${
                  showSafeGuides
                    ? 'border-sky-300 bg-sky-50 text-sky-800'
                    : 'border-black/10 text-neutral-700'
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
                className="flex flex-col items-center gap-1.5 p-3 rounded-xl border border-black/10 text-xs font-medium disabled:opacity-35"
              >
                <Layers className="w-5 h-5" />
                Bóng mờ cảnh trước
              </button>
              <button
                onClick={() => {
                  setZoomMultiplier(1);
                  setDrawer('none');
                }}
                className="flex flex-col items-center gap-1.5 p-3 rounded-xl border border-black/10 text-xs font-medium"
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
                className="flex flex-col items-center gap-1.5 p-3 rounded-xl border border-red-200 text-red-600 text-xs font-medium"
              >
                <Trash2 className="w-5 h-5" />
                Xóa sạch khung
              </button>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-neutral-500">Nền:</span>
              {['#FFFFFF', '#F8F9FA', '#FEF9C3', '#E0F2FE', '#FCE7F3', '#1E293B'].map((bg) => (
                <button
                  key={bg}
                  onClick={() => onUpdateShot((prev) => ({ ...prev, background: bg }), true)}
                  className={`w-7 h-7 rounded-full border ${
                    shot.background === bg ? 'ring-2 ring-offset-1 ring-neutral-900 border-white' : 'border-black/15'
                  }`}
                  style={{ backgroundColor: bg }}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* CONTEXTUAL BOTTOM TOOLBAR */}
      {selectedElement?.type === 'character' && charSubTab === 'customize' && drawer === 'none' ? null : selectedElement?.type === 'character' && drawer === 'none' ? (
        <div className="bg-white border-t border-black/[0.08] px-1 py-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] shrink-0 z-30">
          <div className="max-w-2xl mx-auto grid grid-cols-7 gap-0.5">
            <ToolbarBtn
              icon={<Sparkles className="w-5 h-5 text-violet-700" />}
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
          return (
            <div className="bg-white border-t border-black/[0.08] px-1.5 py-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] shrink-0 z-30">
              <div className={`max-w-2xl mx-auto grid ${matchedInk ? 'grid-cols-6' : 'grid-cols-5'} gap-0.5`}>
                {matchedInk && (
                  <ToolbarBtn
                    icon={<RotateCw className="w-5 h-5 text-violet-700" />}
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
                  label="Toàn thân"
                  active={(selectedElement.cropMode || 'full') === 'full'}
                  onClick={() =>
                    updateElement<ImageElement>(selectedElement.id, (im) => ({ ...im, cropMode: 'full' }))
                  }
                />
                <ToolbarBtn
                  icon={<UserRound className="w-5 h-5" />}
                  label="Trung cảnh"
                  active={selectedElement.cropMode === 'medium'}
                  onClick={() =>
                    updateElement<ImageElement>(selectedElement.id, (im) => ({ ...im, cropMode: 'medium' }))
                  }
                />
                <ToolbarBtn
                  icon={<Smile className="w-5 h-5" />}
                  label="Cận mặt"
                  active={selectedElement.cropMode === 'closeup'}
                  onClick={() =>
                    updateElement<ImageElement>(selectedElement.id, (im) => ({ ...im, cropMode: 'closeup' }))
                  }
                />
                <ToolbarBtn
                  icon={<X className="w-5 h-5" />}
                  label="Xong"
                  onClick={() => setSelectedId(null)}
                />
              </div>
            </div>
          );
        })()
      ) : (
        <div className="bg-white border-t border-black/[0.08] px-2 py-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] shrink-0 z-30">
          <div className="max-w-2xl mx-auto grid grid-cols-5 gap-1">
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
              icon={<PenTool className="w-5 h-5" />}
              label="Bút vẽ"
              active={drawer === 'pen'}
              onClick={() => {
                setSelectedId(null);
                setDrawer((d) => (d === 'pen' ? 'none' : 'pen'));
              }}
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
    className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] py-1 px-1 rounded-xl transition-colors active:scale-95 ${
      active ? 'text-violet-700 bg-violet-50 font-semibold' : 'text-neutral-700 hover:bg-neutral-100'
    }`}
  >
    {icon}
    <span className="text-[10px] sm:text-[11px] leading-tight whitespace-nowrap">{label}</span>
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
    className={`flex flex-col items-center justify-center gap-1 rounded-xl transition-colors active:scale-95 ${
      large
        ? 'p-4 border border-black/[0.08] hover:border-black/25 bg-white'
        : 'min-h-[48px] py-1.5 px-1 hover:bg-neutral-100 text-neutral-700'
    }`}
  >
    {icon}
    <span className="text-[10px] sm:text-[11px] font-medium whitespace-nowrap">{label}</span>
  </button>
);
