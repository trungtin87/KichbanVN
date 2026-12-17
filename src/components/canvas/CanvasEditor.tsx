import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Box,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Compass,
  Copy,
  Crop,
  Check,
  Download,
  Eye,
  EyeOff,
  FileCode2,
  FlipHorizontal2,
  FlipVertical2,
  Folder,
  FolderPlus,
  Grid3x3,
  Image as ImageIcon,
  Layers,
  Lock,
  Magnet,
  Maximize2,
  MessageCircle,
  MessageSquare,
  MoreHorizontal,
  Move,
  MoveHorizontal,
  Package,
  Pencil,
  Plus,
  Redo2,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Ruler,
  Search,
  SlidersHorizontal,
  Smile,
  Sparkles,
  Tag,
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
  CharacterId,
  CharacterParts,
  CharacterPose,
  CustomAssetCategory,
  CustomAssetItem,
  CustomLibraryCategory,
  ElementPerspective,
  HeadTurnValue,
  ImageCropInsets,
  ImageElement,
  LibraryCategoryPlacement,
  PerspectiveGridMode,
  PerspectivePlane,
  Shot,
  ShotPerspectiveGrid,
  StickRigPose,
  TemplateId,
  TextElement,
  Project,
} from '../../types/storyboard';
import {
  CHARACTER_CATALOG,
  computeStickSkeleton,
  getCharacterBounds,
  STICK_EXPRESSION_CATALOG,
  StickExpressionGroup,
  StickJointKey,
  VectorCharacter,
  viewDeltaToRigDelta,
} from '../vector/VectorCharacter';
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
import {
  getStickPoseMeta,
  STICK_POSE_CATALOG,
  STICK_POSE_CATEGORIES,
  StickPoseCategory,
} from '../../data/stickPoses';
import { createId, LOOK_STYLES } from '../../data/presets';
import { exportArtboardElementToPng, exportSelectedSvg, slugify } from '../../utils/export';
import { exportProjectToVectorSvg, exportShotToVectorSvg } from '../../utils/vectorExport';
import { exportStoryboardProPackage } from '../../utils/storyboardProExport';
import { AUTO_LIBRARY_ASSETS } from '../../data/autoAssets';
import {
  addUploadedAssets,
  buildAssetSearchIndex,
  extractKeywordsFromText,
  loadCustomCategories,
  loadHiddenBuiltInIds,
  loadUploadedAssets,
  matchesAssetSearch,
  normalizeSearchText,
  readAssetFiles,
  removeUploadedAsset,
  removeUploadedAssetsByIds,
  rescanAssetIndex,
  resolveAssetAspect,
  saveCustomCategories,
  saveHiddenBuiltInIds,
  updateUploadedAsset,
} from '../../utils/customAssetStore';
import { ShotArtboardPreview } from './ShotArtboardPreview';
import { fitBubbleTextLines, getBubbleSafeBox } from '../vector/bubbleLayout';
import {
  buildElementTransformCss,
  computeElementPerspectiveForPlane,
  computePerspectiveDepthScale,
  getPerspectivePlaneLabel,
  PERSPECTIVE_PRESETS,
  resolvePerspectiveGrid,
} from '../../utils/perspective';
import { PerspectiveGridOverlay } from './PerspectiveGridOverlay';
import { PerspectiveHud } from './PerspectiveHud';
import { ElementPerspectivePanel } from './ElementPerspectivePanel';
import { LayersDrawer } from './LayersDrawer';
import { TransformAlignPanel } from './TransformAlignPanel';
import { SmartGuidesOverlay } from './SmartGuidesOverlay';
import {
  alignElements,
  AlignMode,
  computeSmartSnap,
  copyElementsToClipboard,
  distributeElements,
  DistributeAxis,
  expandSelectionWithGroups,
  getSelectionBounds,
  hasClipboardElements,
  instantiatePastedElements,
  SmartSnapLine,
} from '../../utils/canvasTools';
import { cloneSnapshot } from '../../utils/projectStore';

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

const EXPRESSION_GROUPS: { id: StickExpressionGroup; label: string }[] = [
  { id: 'all', label: 'Tất cả (21)' },
  { id: 'positive', label: 'Tích cực' },
  { id: 'reactive', label: 'Phản ứng' },
  { id: 'intense', label: 'Cảm xúc mạnh' },
];

const SHIRT_COLORS = [
  { label: 'Mực đen', value: '#14171A' },
  { label: 'Đỏ đô', value: '#B91C1C' },
  { label: 'Hồng phấn', value: '#DB2777' },
  { label: 'Xanh biển', value: '#1D4ED8' },
  { label: 'Tím', value: '#7C3AED' },
  { label: 'Trắng', value: '#FFFFFF' },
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

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const selectedId = selectedIds.length === 1 ? selectedIds[0] : null;
  const setSelectedId = (id: string | null) => setSelectedIds(id ? [id] : []);
  const [drawer, setDrawer] = useState<DrawerTab>('none');
  const [poseCategory, setPoseCategory] = useState<'all' | StickPoseCategory>('all');
  const [poseSearch, setPoseSearch] = useState<string>('');
  const [expressionGroup, setExpressionGroup] = useState<StickExpressionGroup>('all');
  const [charSubTab, setCharSubTab] = useState<CharSubTab>('none');
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [uploadedAssets, setUploadedAssets] = useState<CustomAssetItem[]>([]);
  const [customCategories, setCustomCategories] = useState<CustomLibraryCategory[]>(() =>
    loadCustomCategories()
  );
  const [uploadCategory, setUploadCategory] = useState<CustomAssetCategory>('character');
  const [customFilter, setCustomFilter] = useState<'all' | CustomAssetCategory>('all');
  const [isDraggingAssets, setIsDraggingAssets] = useState<boolean>(false);
  const [isIndexingAssets, setIsIndexingAssets] = useState<boolean>(false);
  const [uploadNotice, setUploadNotice] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);
  const [copiedFolderPath, setCopiedFolderPath] = useState<boolean>(false);

  // Category create/edit/delete inline UI state
  const [categoryFormMode, setCategoryFormMode] = useState<'closed' | 'create' | 'edit'>('closed');
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [catNameInput, setCatNameInput] = useState<string>('');
  const [catDescInput, setCatDescInput] = useState<string>('');
  const [catKeywordsInput, setCatKeywordsInput] = useState<string>('');
  const [catPlacementInput, setCatPlacementInput] = useState<LibraryCategoryPlacement>('overlay');
  const [confirmDeleteCatId, setConfirmDeleteCatId] = useState<string | null>(null);

  // Uploaded asset inline metadata/tag edit state
  const [editingAssetId, setEditingAssetId] = useState<string | null>(null);
  const [assetNameInput, setAssetNameInput] = useState<string>('');
  const [assetTagsInput, setAssetTagsInput] = useState<string>('');
  const [assetCategoryInput, setAssetCategoryInput] = useState<CustomAssetCategory>('prop');

  // View helpers & mobile touch ergonomics
  const [zoomMultiplier, setZoomMultiplier] = useState<number>(1);
  const [baseScale, setBaseScale] = useState<number>(0.65);
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );
  const [mobileTransformMode, setMobileTransformMode] = useState<'move' | 'resize' | 'crop'>('move');
  const [showGrid, setShowGrid] = useState<boolean>(() => {
    try {
      return localStorage.getItem('inkboard_show_grid_3x3') === 'true';
    } catch {
      return false;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem('inkboard_show_grid_3x3', showGrid ? 'true' : 'false');
    } catch {
      // ignore storage quota
    }
  }, [showGrid]);
  const [showSafeGuides, setShowSafeGuides] = useState<boolean>(
    project.canvasWidth === project.canvasHeight
  );
  const [showOnionSkin, setShowOnionSkin] = useState<boolean>(false);
  const [showMoreMenu, setShowMoreMenu] = useState<boolean>(false);
  const [exportingSvg, setExportingSvg] = useState<boolean>(false);

  // Search Library state
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [libraryTab, setLibraryTab] = useState<string>('all');
  const [activeCategory, setActiveCategory] = useState<AssetCategory | null>(null);
  const [allFilter, setAllFilter] = useState<string>('all');
  const [hiddenBuiltInIds, setHiddenBuiltInIds] = useState<string[]>(() => loadHiddenBuiltInIds());
  const [manageBuiltIns, setManageBuiltIns] = useState<boolean>(false);
  const uploadTargetRef = useRef<{ category: CustomAssetCategory; lock: boolean } | null>(null);

  // Free image crop mode toggle
  const [imageCropActive, setImageCropActive] = useState<boolean>(false);

  // Illustrator-style Perspective Grid & Perspective Selection Tool state
  const [perspectiveToolActive, setPerspectiveToolActive] = useState<boolean>(false);
  const [activePerspectivePlane, setActivePerspectivePlane] = useState<PerspectivePlane>('depth');
  const [perspectiveHudExpanded, setPerspectiveHudExpanded] = useState<boolean>(false);
  const [perspectivePanelOpen, setPerspectivePanelOpen] = useState<boolean>(false);

  // Illustrator-style Snapping, Rulers, Transform/Align & Marquee state
  const [smartSnapEnabled, setSmartSnapEnabled] = useState<boolean>(true);
  const [showRulers, setShowRulers] = useState<boolean>(false);
  const [transformPanelOpen, setTransformPanelOpen] = useState<boolean>(false);
  const [activeSnapLines, setActiveSnapLines] = useState<SmartSnapLine[]>([]);
  const [marqueeRect, setMarqueeRect] = useState<{
    x: number;
    y: number;
    width: number;
    height: number;
  } | null>(null);
  const [clipboardAvailable, setClipboardAvailable] = useState<boolean>(() =>
    hasClipboardElements()
  );

  const perspectiveGrid = useMemo(
    () => resolvePerspectiveGrid(shot.perspectiveGrid),
    [shot.perspectiveGrid]
  );

  // Interaction state
  const [dragState, setDragState] = useState<{
    mode:
      | 'move'
      | 'resize'
      | 'rotate'
      | 'joint'
      | 'vp1'
      | 'vp2'
      | 'vp3'
      | 'horizon'
      | 'marquee';
    elementId: string;
    pointerId: number;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
    origRot: number;
    origPositions?: Record<string, { x: number; y: number }>;
    marqueeShift?: boolean;
    handle?: ResizeHandle;
    origCropBox?: CharacterCropBox;
    origCropInsets?: ImageCropInsets;
    origFlipX?: boolean;
    origFlipY?: boolean;
    origFontSize?: number;
    centerClientX?: number;
    centerClientY?: number;
    startAngle?: number;
    jointKey?: StickJointKey;
    origRigPt?: [number, number];
    origSkeleton?: ReturnType<typeof computeStickSkeleton>;
    origBounds?: CharacterCropBox;
    origPerspectiveGrid?: ShotPerspectiveGrid;
    origElPerspective?: ElementPerspective;
  } | null>(null);

  const lookStroke = LOOK_STYLES.find((s) => s.id === project.style)?.stroke || '#14171A';
  const selectedElements = useMemo(() => {
    if (selectedIds.length === 0) return [];
    const idSet = new Set(selectedIds);
    return shot.elements.filter((el) => idSet.has(el.id) && !el.hidden);
  }, [shot.elements, selectedIds]);
  const selectedElement = useMemo(
    () => (selectedIds.length === 1 ? shot.elements.find((el) => el.id === selectedIds[0]) || null : null),
    [shot.elements, selectedIds]
  );
  const multiSelectionBounds = useMemo(
    () => (selectedElements.length > 1 ? getSelectionBounds(selectedElements) : null),
    [selectedElements]
  );
  const scale = baseScale * zoomMultiplier;

  const customCategoriesById = useMemo(() => {
    const map = new Map<string, CustomLibraryCategory>();
    for (const c of customCategories) map.set(c.id, c);
    return map;
  }, [customCategories]);

  const activeCustomCategory = useMemo(
    () =>
      libraryTab !== 'all' &&
      libraryTab !== 'templates' &&
      libraryTab !== 'assets' &&
      libraryTab !== 'custom' &&
      libraryTab !== 'shapes'
        ? customCategoriesById.get(libraryTab) || null
        : null,
    [libraryTab, customCategoriesById]
  );

  const hiddenBuiltInSet = useMemo(() => new Set(hiddenBuiltInIds), [hiddenBuiltInIds]);

  const toggleHiddenBuiltIn = (key: string) => {
    setHiddenBuiltInIds((prev) => {
      const exists = prev.includes(key);
      const next = exists ? prev.filter((x) => x !== key) : [...prev, key];
      saveHiddenBuiltInIds(next);
      return next;
    });
  };

  const restoreAllBuiltIns = () => {
    setHiddenBuiltInIds([]);
    saveHiddenBuiltInIds([]);
  };

  const getCategoryLabel = (catId?: CustomAssetCategory) => {
    const id = catId || 'character';
    if (id === 'background') return 'Bối cảnh';
    if (id === 'prop') return 'Đạo cụ';
    if (id === 'character') return 'Nhân vật';
    const builtInPropCat = CATEGORY_META.find((c) => c.id === id);
    if (builtInPropCat) return builtInPropCat.label;
    return customCategoriesById.get(id)?.name || 'Phân loại riêng';
  };

  const getCategoryPlacement = (catId?: CustomAssetCategory): LibraryCategoryPlacement => {
    const id = catId || 'character';
    if (id === 'background') return 'background';
    if (id === 'character') return 'character';
    if (id === 'prop' || CATEGORY_META.some((c) => c.id === id)) return 'overlay';
    return customCategoriesById.get(id)?.placement || 'overlay';
  };

  const customAssets = useMemo(
    () => [...AUTO_LIBRARY_ASSETS, ...uploadedAssets],
    [uploadedAssets]
  );

  const characterLibraryAssets = useMemo(
    () => customAssets.filter((a) => getCategoryPlacement(a.category) === 'character'),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [customAssets, customCategoriesById]
  );

  const backgroundLibraryAssets = useMemo(
    () => customAssets.filter((a) => getCategoryPlacement(a.category) === 'background'),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [customAssets, customCategoriesById]
  );

  const filteredCustomAssets = useMemo(() => {
    return customAssets.filter((item) => {
      const cat = item.category || 'character';
      if (customFilter !== 'all' && cat !== customFilter) return false;
      return matchesAssetSearch(item, searchQuery, customCategoriesById.get(cat));
    });
  }, [customAssets, customFilter, searchQuery, customCategoriesById]);

  const activeCategoryAssets = useMemo(() => {
    if (!activeCustomCategory) return [];
    return uploadedAssets.filter((a) => a.category === activeCustomCategory.id);
  }, [uploadedAssets, activeCustomCategory]);

  const filteredActiveCategoryAssets = useMemo(() => {
    if (!activeCustomCategory) return [];
    return activeCategoryAssets.filter((item) =>
      matchesAssetSearch(item, searchQuery, activeCustomCategory)
    );
  }, [activeCategoryAssets, activeCustomCategory, searchQuery]);

  // Cross-library search hits across all indexed uploaded assets when user types in search box
  const globalIndexedMatches = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return customAssets.filter((item) => {
      const cat = item.category || 'character';
      return matchesAssetSearch(item, searchQuery, customCategoriesById.get(cat));
    });
  }, [customAssets, searchQuery, customCategoriesById]);

  useEffect(() => {
    let active = true;
    loadUploadedAssets().then(async (items) => {
      if (!active) return;
      // Backfill automatic search index for older uploaded items that don't have one yet
      const needsIndex = items.some((it) => !it.searchIndex || !it.tags || !it.indexedAt);
      if (needsIndex) {
        const cats = loadCustomCategories();
        const catMap = new Map(cats.map((c) => [c.id, c]));
        const indexed = items.map((it) => {
          if (it.searchIndex && it.tags && it.indexedAt) return it;
          const catMeta = it.category ? catMap.get(it.category) : undefined;
          const { tags, searchIndex } = buildAssetSearchIndex(it, catMeta);
          return { ...it, tags, searchIndex, indexedAt: Date.now() };
        });
        await addUploadedAssets(indexed);
        if (active) setUploadedAssets(indexed);
      } else {
        setUploadedAssets(items);
      }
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

  // Auto-fit artboard scale to available viewport + track mobile breakpoint
  useEffect(() => {
    const computeScale = () => {
      const el = viewportRef.current;
      const winMobile = typeof window !== 'undefined' ? window.innerWidth < 640 : false;
      if (!el) {
        setIsMobileViewport(winMobile);
        return;
      }
      const isMobile = winMobile || el.clientWidth < 640;
      setIsMobileViewport(isMobile);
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
    window.addEventListener('resize', computeScale);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', computeScale);
    };
  }, [project.canvasWidth, project.canvasHeight]);

  // Clear selection if shot changes
  useEffect(() => {
    setSelectedIds([]);
    setEditingTextId(null);
    setCharSubTab('none');
    setPerspectivePanelOpen(false);
    setTransformPanelOpen(false);
    setImageCropActive(false);
    setMobileTransformMode('move');
    setActiveSnapLines([]);
    setMarqueeRect(null);
  }, [shot.id]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || editingTextId) return;
      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();

      if (mod && key === 'c' && selectedIds.length > 0) {
        e.preventDefault();
        handleCopySelected();
        return;
      }
      if (mod && key === 'v') {
        if (hasClipboardElements()) {
          e.preventDefault();
          handlePasteElements();
        }
        return;
      }
      if (mod && key === 'g' && !e.shiftKey && selectedIds.length >= 2) {
        e.preventDefault();
        handleGroupSelected();
        return;
      }
      if (mod && key === 'g' && e.shiftKey && selectedIds.length >= 1) {
        e.preventDefault();
        handleUngroupSelected();
        return;
      }
      if (mod && key === 'd' && selectedIds.length > 0) {
        e.preventDefault();
        duplicateSelectedElements();
        return;
      }
      if (e.key === 'Escape') {
        setSelectedIds([]);
        setCharSubTab('none');
        setPerspectivePanelOpen(false);
        setTransformPanelOpen(false);
        setImageCropActive(false);
        setMobileTransformMode('move');
        setDrawer('none');
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedIds.length > 0) {
        e.preventDefault();
        deleteSelectedElements();
        return;
      }
      if (selectedIds.length > 0 && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        const step = e.shiftKey ? 16 : 4;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        const idSet = new Set(selectedIds);
        onUpdateShot(
          (prev) => ({
            ...prev,
            elements: prev.elements.map((el) =>
              idSet.has(el.id) && !el.locked
                ? { ...el, x: Math.round(el.x + dx), y: Math.round(el.y + dy) }
                : el
            ),
          }),
          false
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedIds, editingTextId, onUndo, onRedo, shot.elements, shot.id]);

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

      if (dragState.mode === 'marquee') {
        const minX = Math.min(dragState.origX, dragState.origX + dx);
        const minY = Math.min(dragState.origY, dragState.origY + dy);
        const w = Math.abs(dx);
        const h = Math.abs(dy);
        if (w >= 4 || h >= 4) {
          setMarqueeRect({ x: minX, y: minY, width: w, height: h });
        }
        return;
      }

      if (dragState.mode === 'move') {
        const posMap = dragState.origPositions;
        const isMultiMove = posMap && Object.keys(posMap).length > 1;

        if (
          !isMultiMove &&
          perspectiveToolActive &&
          perspectiveGrid.enabled &&
          activePerspectivePlane !== 'none'
        ) {
          setActiveSnapLines([]);
          const cw = project.canvasWidth;
          const ch = project.canvasHeight;
          const isGroundAnchored =
            activePerspectivePlane === 'depth' || activePerspectivePlane === 'floor';
          const origAnchorX = dragState.origX + dragState.origW / 2;
          const origAnchorY = isGroundAnchored
            ? dragState.origY + dragState.origH
            : dragState.origY + dragState.origH / 2;
          const nextAnchorX = origAnchorX + dx;
          const nextAnchorY = origAnchorY + dy;

          const depthFactor = computePerspectiveDepthScale(
            origAnchorX,
            origAnchorY,
            nextAnchorX,
            nextAnchorY,
            perspectiveGrid,
            cw,
            ch,
            activePerspectivePlane
          );
          const nextW = Math.max(28, Math.min(cw * 2.2, dragState.origW * depthFactor));
          const nextH = Math.max(28, Math.min(ch * 2.2, dragState.origH * depthFactor));
          const nextX = nextAnchorX - nextW / 2;
          const nextY = isGroundAnchored ? nextAnchorY - nextH : nextAnchorY - nextH / 2;

          const nextPersp =
            activePerspectivePlane === 'depth'
              ? dragState.origElPerspective
              : computeElementPerspectiveForPlane(
                  activePerspectivePlane,
                  nextX + nextW / 2,
                  nextY + nextH / 2,
                  perspectiveGrid,
                  cw,
                  ch
                );

          onUpdateShot(
            (prev) => ({
              ...prev,
              elements: prev.elements.map((el) => {
                if (el.id !== dragState.elementId) return el;
                const nextFontSize =
                  el.type === 'bubble' && dragState.origFontSize
                    ? Math.max(10, Math.min(120, Math.round(dragState.origFontSize * depthFactor)))
                    : undefined;
                return {
                  ...el,
                  x: Math.round(nextX),
                  y: Math.round(nextY),
                  width: Math.round(nextW),
                  height: Math.round(nextH),
                  perspective: nextPersp,
                  ...(nextFontSize !== undefined ? { fontSize: nextFontSize } : {}),
                };
              }),
            }),
            shouldRecord
          );
        } else {
          let effDx = dx;
          let effDy = dy;
          if (smartSnapEnabled && !e.altKey) {
            const movingSet = new Set(posMap ? Object.keys(posMap) : [dragState.elementId]);
            const others = shot.elements.filter((el) => !movingSet.has(el.id));
            const snap = computeSmartSnap({
              x: dragState.origX + dx,
              y: dragState.origY + dy,
              width: dragState.origW,
              height: dragState.origH,
              canvasWidth: project.canvasWidth,
              canvasHeight: project.canvasHeight,
              otherElements: others,
              guides: showRulers ? shot.guides : undefined,
              threshold: Math.max(6, 9 / scale),
              includeThirds: showGrid,
            });
            effDx = snap.x - dragState.origX;
            effDy = snap.y - dragState.origY;
            setActiveSnapLines(snap.snapLines);
          } else {
            setActiveSnapLines([]);
          }

          onUpdateShot(
            (prev) => ({
              ...prev,
              elements: prev.elements.map((el) => {
                const origPt = posMap ? posMap[el.id] : el.id === dragState.elementId ? { x: dragState.origX, y: dragState.origY } : null;
                if (!origPt) return el;
                return {
                  ...el,
                  x: Math.round(origPt.x + effDx),
                  y: Math.round(origPt.y + effDy),
                };
              }),
            }),
            shouldRecord
          );
        }
      } else if (
        (dragState.mode === 'vp1' ||
          dragState.mode === 'vp2' ||
          dragState.mode === 'vp3' ||
          dragState.mode === 'horizon') &&
        dragState.origPerspectiveGrid
      ) {
        const og = dragState.origPerspectiveGrid;
        const cw = Math.max(1, project.canvasWidth);
        const ch = Math.max(1, project.canvasHeight);
        const ndx = dx / cw;
        const ndy = dy / ch;
        const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

        const patch: Partial<ShotPerspectiveGrid> = {};
        if (dragState.mode === 'horizon') {
          patch.horizonY = Math.round(clamp(og.horizonY + ndy, 0.05, 0.95) * 1000) / 1000;
        } else if (dragState.mode === 'vp1') {
          patch.vp1X = Math.round(clamp(og.vp1X + ndx, -0.6, 1.6) * 1000) / 1000;
          patch.horizonY = Math.round(clamp(og.horizonY + ndy, 0.05, 0.95) * 1000) / 1000;
        } else if (dragState.mode === 'vp2') {
          patch.vp2X = Math.round(clamp(og.vp2X + ndx, -0.4, 1.8) * 1000) / 1000;
          patch.horizonY = Math.round(clamp(og.horizonY + ndy, 0.05, 0.95) * 1000) / 1000;
        } else if (dragState.mode === 'vp3') {
          patch.vp3X = Math.round(clamp(og.vp3X + ndx, 0.0, 1.0) * 1000) / 1000;
          patch.vp3Y = Math.round(clamp(og.vp3Y + ndy, -1.4, 2.4) * 1000) / 1000;
        }

        onUpdateShot(
          (prev) => ({
            ...prev,
            perspectiveGrid: {
              ...resolvePerspectiveGrid(prev.perspectiveGrid),
              ...patch,
            },
          }),
          shouldRecord
        );
      } else if (dragState.mode === 'resize' && dragState.handle) {
        const el = shot.elements.find((x) => x.id === dragState.elementId);
        const handle = dragState.handle;
        const isEdge = handle === 'n' || handle === 's' || handle === 'e' || handle === 'w';
        const isCropActive =
          el &&
          ((el.type === 'character' && charSubTab === 'crop') ||
            (el.type === 'image' && !el.isBackground && imageCropActive));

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
        dragState.mode === 'joint' &&
        dragState.jointKey &&
        dragState.origRigPt &&
        dragState.origSkeleton &&
        dragState.origBounds
      ) {
        const rad = -((dragState.origRot || 0) * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        let ldx = dx * cos - dy * sin;
        let ldy = dx * sin + dy * cos;
        if (dragState.origFlipX) ldx = -ldx;
        if (dragState.origFlipY) ldy = -ldy;

        const ob = dragState.origBounds;
        const vbW = Math.max(1, ob.right - ob.left);
        const vbH = Math.max(1, ob.bottom - ob.top);
        const fitScale = Math.min(dragState.origW / vbW, dragState.origH / vbH) || 1;
        const dvx = ldx / fitScale;
        const dvy = ldy / fitScale;

        const [rx, ry] = viewDeltaToRigDelta(dvx, dvy, dragState.origSkeleton);
        const jKey = dragState.jointKey;
        const basePt = dragState.origRigPt;

        onUpdateShot(
          (prev) => ({
            ...prev,
            elements: prev.elements.map((item) => {
              if (item.id !== dragState.elementId || item.type !== 'character') return item;
              const currParts = resolveCharacterParts(
                item.characterId,
                item.pose,
                item.expression,
                item.parts
              );
              const nextCustom: Partial<StickRigPose> = { ...(currParts.customRig || {}) };
              if (jKey === 'head') {
                nextCustom.headDx = Math.round(Math.max(-90, Math.min(90, basePt[0] + rx)) * 10) / 10;
                nextCustom.headDy = Math.round(Math.max(-90, Math.min(90, basePt[1] + ry)) * 10) / 10;
              } else {
                nextCustom[jKey] = [
                  Math.round((basePt[0] + rx) * 10) / 10,
                  Math.round((basePt[1] + ry) * 10) / 10,
                ];
              }
              return {
                ...item,
                parts: {
                  ...currParts,
                  customRig: nextCustom,
                },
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
        if (dragState.mode === 'marquee') {
          const dx = (e.clientX - dragState.startClientX) / scale;
          const dy = (e.clientY - dragState.startClientY) / scale;
          const minX = Math.min(dragState.origX, dragState.origX + dx);
          const minY = Math.min(dragState.origY, dragState.origY + dy);
          const w = Math.abs(dx);
          const h = Math.abs(dy);
          if (w >= 6 || h >= 6) {
            const boxRight = minX + w;
            const boxBottom = minY + h;
            const hits = shot.elements
              .filter((el) => {
                if (el.hidden || el.locked) return false;
                const isBg = el.type === 'template' || (el.type === 'image' && el.isBackground);
                if (isBg) return false;
                return (
                  el.x < boxRight &&
                  el.x + el.width > minX &&
                  el.y < boxBottom &&
                  el.y + el.height > minY
                );
              })
              .map((el) => el.id);
            const expanded = expandSelectionWithGroups(shot.elements, hits);
            setSelectedIds((prev) =>
              dragState.marqueeShift ? Array.from(new Set([...prev, ...expanded])) : expanded
            );
          } else if (!dragState.marqueeShift) {
            setSelectedIds([]);
          }
          setMarqueeRect(null);
        }
        setActiveSnapLines([]);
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
  }, [
    dragState,
    scale,
    onUpdateShot,
    shot.elements,
    shot.guides,
    charSubTab,
    imageCropActive,
    perspectiveToolActive,
    perspectiveGrid,
    activePerspectivePlane,
    project.canvasWidth,
    project.canvasHeight,
    smartSnapEnabled,
    showRulers,
    showGrid,
  ]);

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
    setImageCropActive(false);
    setMobileTransformMode('move');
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
    const bounds = getCharacterBounds(parts, crop, undefined, meta.defaultPose, 0, 0);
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
      expression: 'none',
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
    setCharSubTab('pose');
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
    const meta = CHARACTER_CATALOG.find((c) => c.id === characterId) || CHARACTER_CATALOG[0];
    const parts = { ...DEFAULT_PARTS_BY_CHARACTER[characterId] };
    const bounds = getCharacterBounds(parts, 'full', undefined, meta.defaultPose, 0, 0);
    const aspect = (bounds.right - bounds.left) / Math.max(1, bounds.bottom - bounds.top);
    const h = Math.round(project.canvasHeight * 0.72 * meta.heightRatio);
    const w = Math.round(h * aspect);
    const el: CharacterElement = {
      id: createId('char'),
      type: 'character',
      name: meta.name,
      characterId,
      pose: meta.defaultPose,
      bodyTurn: 0,
      headTurn: 0,
      expression: 'none',
      crop: 'full',
      shirtColor: meta.defaultShirt,
      parts,
      x: Math.round((project.canvasWidth - w) / 2),
      y: Math.round(project.canvasHeight - h - project.canvasHeight * 0.04),
      width: w,
      height: h,
      rotation: 0,
    };
    addElement(el);
    setCharSubTab('pose');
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
    const placement = getCategoryPlacement(asset.category);
    if (placement === 'background') {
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

    const isChar = placement === 'character';
    const heightRatio = isChar ? 0.78 : 0.42;
    const maxW = project.canvasWidth * (isChar ? 0.78 : 0.6);
    let h = Math.round(project.canvasHeight * heightRatio);
    let w = Math.round(h * aspect);
    if (w > maxW) {
      w = Math.round(maxW);
      h = Math.max(40, Math.round(w / Math.max(0.05, aspect)));
    }
    const y = isChar
      ? Math.round(project.canvasHeight - h - project.canvasHeight * 0.025)
      : Math.round((project.canvasHeight - h) / 2);

    addElement({
      id: createId(isChar ? 'charimg' : 'custom'),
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

  const importFilesIntoLibrary = async (
    files: File[],
    targetCategory: CustomAssetCategory,
    lockCategory = false
  ) => {
    if (files.length === 0) return;
    setIsIndexingAssets(true);
    try {
      const categoryMeta = customCategoriesById.get(targetCategory) || null;
      const { items, skipped, totalKeywords } = await readAssetFiles(
        files,
        targetCategory,
        () => createId('myasset'),
        { categoryMeta, lockCategory }
      );
      if (items.length > 0) {
        await addUploadedAssets(items);
        setUploadedAssets((prev) => [...items, ...prev]);
        const catLabel = getCategoryLabel(targetCategory);
        const skipNote = skipped > 0 ? ` (bỏ qua ${skipped} tệp không hỗ trợ)` : '';
        setUploadNotice({
          text: `Đã tải lên và quét lập chỉ mục ${items.length} ảnh (${totalKeywords} từ khóa) vào mục "${catLabel}"${skipNote}.`,
          tone: 'ok',
        });
      } else {
        setUploadNotice({
          text: 'Không tìm thấy tệp ảnh (.svg, .png, .webp hoặc .jpg) hợp lệ.',
          tone: 'err',
        });
      }
    } finally {
      setIsIndexingAssets(false);
    }
  };

  const handleImportCustomPack = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    const override = uploadTargetRef.current;
    uploadTargetRef.current = null;
    const targetCat = override
      ? override.category
      : activeCustomCategory
        ? activeCustomCategory.id
        : uploadCategory;
    const lock = override
      ? override.lock
      : Boolean(activeCustomCategory || CATEGORY_META.some((c) => c.id === targetCat));
    await importFilesIntoLibrary(files, targetCat, lock);
  };

  const triggerCategoryUpload = (category: CustomAssetCategory, lock = true) => {
    uploadTargetRef.current = { category, lock };
    setUploadCategory(category);
    customPackInputRef.current?.click();
  };

  const handleDeleteUploadedAsset = async (id: string) => {
    await removeUploadedAsset(id);
    setUploadedAssets((prev) => prev.filter((x) => x.id !== id));
    if (editingAssetId === id) setEditingAssetId(null);
  };

  const openCreateCategoryForm = () => {
    setCategoryFormMode('create');
    setEditingCategoryId(null);
    setCatNameInput('');
    setCatDescInput('');
    setCatKeywordsInput('');
    setCatPlacementInput('overlay');
    setConfirmDeleteCatId(null);
  };

  const openEditCategoryForm = (cat: CustomLibraryCategory) => {
    setCategoryFormMode('edit');
    setEditingCategoryId(cat.id);
    setCatNameInput(cat.name);
    setCatDescInput(cat.description || '');
    setCatKeywordsInput((cat.keywords || []).join(', '));
    setCatPlacementInput(cat.placement);
    setConfirmDeleteCatId(null);
  };

  const handleSaveCategoryForm = async () => {
    const name = catNameInput.trim();
    if (!name) return;
    const keywords = catKeywordsInput
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const now = Date.now();

    if (categoryFormMode === 'create') {
      const newCat: CustomLibraryCategory = {
        id: createId('cat'),
        name,
        description: catDescInput.trim(),
        keywords,
        placement: catPlacementInput,
        createdAt: now,
        updatedAt: now,
      };
      const next = [...customCategories, newCat];
      setCustomCategories(next);
      saveCustomCategories(next);
      setLibraryTab(newCat.id);
      setUploadCategory(newCat.id);
      setCategoryFormMode('closed');
      setUploadNotice({
        text: `Đã tạo phân loại "${newCat.name}". Bạn có thể tải ảnh lên để tự động quét và lập chỉ mục.`,
        tone: 'ok',
      });
    } else if (categoryFormMode === 'edit' && editingCategoryId) {
      const updatedCat: CustomLibraryCategory = {
        ...(customCategoriesById.get(editingCategoryId) || {
          id: editingCategoryId,
          createdAt: now,
        }),
        name,
        description: catDescInput.trim(),
        keywords,
        placement: catPlacementInput,
        updatedAt: now,
      };
      const nextCats = customCategories.map((c) => (c.id === editingCategoryId ? updatedCat : c));
      setCustomCategories(nextCats);
      saveCustomCategories(nextCats);

      // Re-index all uploaded assets belonging to this category
      const impacted = uploadedAssets.filter((a) => a.category === editingCategoryId);
      if (impacted.length > 0) {
        const reindexed = impacted.map((it) => {
          const { tags, searchIndex } = buildAssetSearchIndex(it, updatedCat);
          return { ...it, tags, searchIndex, indexedAt: Date.now() };
        });
        await addUploadedAssets(reindexed);
        const mapById = new Map(reindexed.map((r) => [r.id, r]));
        setUploadedAssets((prev) => prev.map((it) => mapById.get(it.id) || it));
      }

      setCategoryFormMode('closed');
      setEditingCategoryId(null);
      setUploadNotice({
        text: `Đã cập nhật phân loại "${updatedCat.name}" và lập lại chỉ mục ${impacted.length} ảnh.`,
        tone: 'ok',
      });
    }
  };

  const handleDeleteCustomCategory = async (catId: string, deleteAssets: boolean) => {
    const cat = customCategoriesById.get(catId);
    const catAssets = uploadedAssets.filter((a) => a.category === catId);

    if (catAssets.length > 0) {
      if (deleteAssets) {
        await removeUploadedAssetsByIds(catAssets.map((a) => a.id));
        setUploadedAssets((prev) => prev.filter((a) => a.category !== catId));
      } else {
        const moved = catAssets.map((a) => {
          const nextCat: CustomAssetCategory =
            cat?.placement === 'background'
              ? 'background'
              : cat?.placement === 'character'
                ? 'character'
                : 'prop';
          const { tags, searchIndex } = buildAssetSearchIndex({ ...a, category: nextCat }, null);
          return { ...a, category: nextCat, tags, searchIndex, indexedAt: Date.now() };
        });
        await addUploadedAssets(moved);
        const mapById = new Map(moved.map((m) => [m.id, m]));
        setUploadedAssets((prev) => prev.map((a) => mapById.get(a.id) || a));
      }
    }

    const nextCats = customCategories.filter((c) => c.id !== catId);
    setCustomCategories(nextCats);
    saveCustomCategories(nextCats);
    setConfirmDeleteCatId(null);
    if (libraryTab === catId) setLibraryTab('custom');
    if (customFilter === catId) setCustomFilter('all');
    if (uploadCategory === catId) setUploadCategory('prop');
    setUploadNotice({
      text: deleteAssets
        ? `Đã xóa phân loại "${cat?.name || ''}" và ${catAssets.length} ảnh bên trong.`
        : `Đã xóa phân loại "${cat?.name || ''}". ${catAssets.length} ảnh đã được chuyển về Thư viện riêng.`,
      tone: 'ok',
    });
  };

  const handleRescanCategoryIndex = async (cat: CustomLibraryCategory) => {
    const targets = uploadedAssets.filter((a) => a.category === cat.id);
    if (targets.length === 0) {
      setUploadNotice({
        text: `Chưa có ảnh nào trong "${cat.name}" để quét chỉ mục.`,
        tone: 'err',
      });
      return;
    }
    setIsIndexingAssets(true);
    try {
      const updatedList: CustomAssetItem[] = [];
      let totalKeywords = 0;
      for (const item of targets) {
        const rescanned = await rescanAssetIndex(item, cat);
        updatedList.push(rescanned);
        totalKeywords += (rescanned.tags || []).length;
      }
      await addUploadedAssets(updatedList);
      const mapById = new Map(updatedList.map((u) => [u.id, u]));
      setUploadedAssets((prev) => prev.map((it) => mapById.get(it.id) || it));
      setUploadNotice({
        text: `Đã quét lại và lập chỉ mục ${updatedList.length} ảnh (${totalKeywords} từ khóa) trong "${cat.name}".`,
        tone: 'ok',
      });
    } finally {
      setIsIndexingAssets(false);
    }
  };

  const openEditAssetModal = (item: CustomAssetItem) => {
    setEditingAssetId(item.id);
    setAssetNameInput(item.name);
    setAssetTagsInput((item.tags || []).join(', '));
    setAssetCategoryInput(item.category || 'character');
  };

  const handleSaveAssetEdit = async () => {
    if (!editingAssetId) return;
    const orig = uploadedAssets.find((a) => a.id === editingAssetId);
    if (!orig) return;
    const nextName = assetNameInput.trim() || orig.name;
    const nextCategory = assetCategoryInput || orig.category || 'prop';
    const rawTags = assetTagsInput
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const catMeta = customCategoriesById.get(nextCategory) || null;
    const { tags, searchIndex } = buildAssetSearchIndex(
      {
        ...orig,
        category: nextCategory,
        name: nextName,
        tags: [...rawTags, ...extractKeywordsFromText(nextName)],
      },
      catMeta
    );
    const updated: CustomAssetItem = {
      ...orig,
      category: nextCategory,
      name: nextName,
      tags,
      searchIndex,
      indexedAt: Date.now(),
    };
    await updateUploadedAsset(updated);
    setUploadedAssets((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
    setEditingAssetId(null);
    setUploadNotice({
      text: `Đã cập nhật thông tin và chỉ mục tìm kiếm cho "${updated.name}".`,
      tone: 'ok',
    });
  };

  const openQuickCharacterUpload = () => {
    triggerCategoryUpload('character', true);
  };

  const scaleElementByFactor = (el: CanvasElement, factor: number) => {
    const cx = el.x + el.width / 2;
    const cy = el.y + el.height / 2;
    const nextW = Math.max(32, Math.min(project.canvasWidth * 1.8, Math.round(el.width * factor)));
    const ratio = nextW / Math.max(1, el.width);
    const nextH = Math.max(32, Math.min(project.canvasHeight * 1.8, Math.round(el.height * ratio)));
    const nextX = Math.round(cx - nextW / 2);
    const nextY = Math.round(cy - nextH / 2);
    updateElement(el.id, (item) => {
      if (item.type === 'bubble' || item.type === 'text') {
        const nextFs = Math.max(10, Math.min(120, Math.round((item.fontSize || 24) * ratio)));
        return { ...item, x: nextX, y: nextY, width: nextW, height: nextH, fontSize: nextFs };
      }
      return { ...item, x: nextX, y: nextY, width: nextW, height: nextH };
    });
  };

  const rotateElementByDeg = (el: CanvasElement, deltaDeg: number) => {
    updateElement(el.id, (item) => ({
      ...item,
      rotation: Math.round(((item.rotation || 0) + deltaDeg) % 360),
    }));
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
      ...cloneSnapshot(found),
      id: createId(found.type),
      groupId: undefined,
      x: found.x + 28,
      y: found.y + 24,
      locked: false,
    };
    addElement(copy);
  };

  const duplicateSelectedElements = () => {
    if (selectedElements.length <= 1) {
      if (selectedId) duplicateElement(selectedId);
      return;
    }
    const groupRemap = new Map<string, string>();
    const clones: CanvasElement[] = selectedElements.map((orig) => {
      const copy = cloneSnapshot(orig);
      if (copy.groupId) {
        if (!groupRemap.has(copy.groupId)) groupRemap.set(copy.groupId, createId('grp'));
        copy.groupId = groupRemap.get(copy.groupId);
      }
      return {
        ...copy,
        id: createId(copy.type),
        x: Math.round(copy.x + 28),
        y: Math.round(copy.y + 24),
        locked: false,
      };
    });
    onUpdateShot((prev) => ({ ...prev, elements: [...prev.elements, ...clones] }), true);
    setSelectedIds(clones.map((c) => c.id));
  };

  const deleteElement = (id: string) => {
    onUpdateShot(
      (prev) => ({
        ...prev,
        elements: prev.elements.filter((el) => el.id !== id),
      }),
      true
    );
    setSelectedIds((prev) => prev.filter((x) => x !== id));
    if (selectedId === id) {
      setCharSubTab('none');
    }
  };

  const deleteSelectedElements = () => {
    if (selectedIds.length === 0) return;
    const idSet = new Set(selectedIds);
    onUpdateShot(
      (prev) => ({
        ...prev,
        elements: prev.elements.filter((el) => !idSet.has(el.id) || el.locked),
      }),
      true
    );
    setSelectedIds([]);
    setCharSubTab('none');
    setPerspectivePanelOpen(false);
    setTransformPanelOpen(false);
  };

  const handleGroupSelected = () => {
    if (selectedIds.length < 2) return;
    const gid = createId('grp');
    const idSet = new Set(selectedIds);
    onUpdateShot(
      (prev) => ({
        ...prev,
        elements: prev.elements.map((el) =>
          idSet.has(el.id) && !el.locked ? { ...el, groupId: gid } : el
        ),
      }),
      true
    );
  };

  const handleUngroupSelected = () => {
    if (selectedIds.length === 0) return;
    const idSet = new Set(selectedIds);
    const groupIds = new Set(
      shot.elements.filter((el) => idSet.has(el.id) && el.groupId).map((el) => el.groupId!)
    );
    if (groupIds.size === 0) return;
    onUpdateShot(
      (prev) => ({
        ...prev,
        elements: prev.elements.map((el) =>
          el.groupId && groupIds.has(el.groupId) ? { ...el, groupId: undefined } : el
        ),
      }),
      true
    );
  };

  const handleCopySelected = () => {
    if (selectedElements.length === 0) return;
    copyElementsToClipboard(selectedElements, shot.id);
    setClipboardAvailable(true);
  };

  const handlePasteElements = () => {
    const clones = instantiatePastedElements(shot.id);
    if (clones.length === 0) return;
    onUpdateShot((prev) => ({ ...prev, elements: [...prev.elements, ...clones] }), true);
    setSelectedIds(clones.map((c) => c.id));
    setCharSubTab('none');
    setImageCropActive(false);
  };

  const handleAlignSelected = (mode: AlignMode) => {
    if (selectedIds.length === 0) return;
    onUpdateShot(
      (prev) => ({
        ...prev,
        elements: alignElements(
          prev.elements,
          selectedIds,
          mode,
          project.canvasWidth,
          project.canvasHeight
        ),
      }),
      true
    );
  };

  const handleDistributeSelected = (axis: DistributeAxis) => {
    if (selectedIds.length < 3) return;
    onUpdateShot(
      (prev) => ({
        ...prev,
        elements: distributeElements(prev.elements, selectedIds, axis),
      }),
      true
    );
  };

  const handleAddGuide = (axis: 'x' | 'y', pos: number) => {
    onUpdateShot(
      (prev) => {
        const curr = prev.guides || { x: [], y: [] };
        const nextList = curr[axis].includes(pos) ? curr[axis] : [...curr[axis], pos];
        return { ...prev, guides: { ...curr, [axis]: nextList } };
      },
      true
    );
  };

  const handleRemoveGuide = (axis: 'x' | 'y', index: number) => {
    onUpdateShot(
      (prev) => {
        const curr = prev.guides || { x: [], y: [] };
        return {
          ...prev,
          guides: { ...curr, [axis]: curr[axis].filter((_, idx) => idx !== index) },
        };
      },
      true
    );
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
    nextCropBox?: CharacterCropBox,
    nextPose?: CharacterPose
  ): CharacterElement => {
    const currParts = resolveCharacterParts(el.characterId, el.pose, el.expression, el.parts);
    const targetPose = nextPose ?? el.pose;
    const currBounds = getCharacterBounds(
      currParts,
      el.crop,
      el.cropBox,
      el.pose,
      el.bodyTurn,
      el.headTurn
    );
    const nextBounds = getCharacterBounds(
      nextParts,
      nextCrop,
      nextCropBox,
      targetPose,
      el.bodyTurn,
      el.headTurn
    );
    const currW = Math.max(1, currBounds.right - currBounds.left);
    const currH = Math.max(1, currBounds.bottom - currBounds.top);
    const nextW = Math.max(1, nextBounds.right - nextBounds.left);
    const nextH = Math.max(1, nextBounds.bottom - nextBounds.top);

    const currSkel = computeStickSkeleton(currParts, el.pose, el.bodyTurn, el.headTurn);
    const nextSkel = computeStickSkeleton(nextParts, targetPose, el.bodyTurn, el.headTurn);
    const worldAnchorX = el.x + ((currSkel.hip[0] - currBounds.left) / currW) * el.width;
    const nextAnchorRatioX = (nextSkel.hip[0] - nextBounds.left) / nextW;

    // Preserve uniform Stick Figure scale & floor anchor when switching poses in unconstrained full mode
    if (!nextCropBox && el.crop === nextCrop && nextCrop === 'full') {
      const currScale = Math.min(el.width / currW, el.height / currH);
      const newWidth = Math.max(52, Math.min(project.canvasWidth * 0.92, Math.round(nextW * currScale)));
      const newHeight = Math.max(52, Math.min(project.canvasHeight * 0.94, Math.round(nextH * currScale)));
      const currBottom = el.y + el.height;
      return {
        ...el,
        parts: nextParts,
        crop: nextCrop,
        cropBox: undefined,
        width: newWidth,
        height: newHeight,
        x: Math.round(
          Math.max(-newWidth * 0.35, Math.min(project.canvasWidth - newWidth * 0.65, worldAnchorX - nextAnchorRatioX * newWidth))
        ),
        y: Math.round(Math.max(-newHeight * 0.25, currBottom - newHeight)),
      };
    }

    // For explicit crop presets or custom cropBox sliders, update aspect cleanly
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
        Math.max(-newWidth * 0.35, Math.min(project.canvasWidth - newWidth * 0.35, worldAnchorX - nextAnchorRatioX * newWidth))
      ),
    };
  };

  const handleCropChange = (charEl: CharacterElement, crop: CharacterCrop, cropBox?: CharacterCropBox) => {
    const parts = resolveCharacterParts(charEl.characterId, charEl.pose, charEl.expression, charEl.parts);
    updateElement<CharacterElement>(charEl.id, (el) => fitCharacterToBounds(el, parts, crop, cropBox));
  };

  const handleArtboardPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activeTouchesRef.current.size >= 2) return;
    if (e.target === e.currentTarget && artboardRef.current) {
      setCharSubTab('none');
      setPerspectivePanelOpen(false);
      setImageCropActive(false);
      setMobileTransformMode('move');
      setEditingTextId(null);
      setShowMoreMenu(false);
      if (!e.shiftKey) {
        setSelectedIds([]);
      }
      const rect = artboardRef.current.getBoundingClientRect();
      const artX = (e.clientX - rect.left) / scale;
      const artY = (e.clientY - rect.top) / scale;
      setDragState({
        mode: 'marquee',
        elementId: '__marquee__',
        pointerId: e.pointerId,
        startClientX: e.clientX,
        startClientY: e.clientY,
        origX: artX,
        origY: artY,
        origW: 0,
        origH: 0,
        origRot: 0,
        marqueeShift: e.shiftKey,
      });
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

  // Filtered library props & templates (diacritic-insensitive Vietnamese matching)
  const filteredProps = useMemo(() => {
    const q = normalizeSearchText(searchQuery);
    return PROP_CATALOG.filter((p) => {
      if (activeCategory && p.category !== activeCategory && !q) return false;
      if (!q) return true;
      const hay = normalizeSearchText(`${p.name} ${p.keywords.join(' ')} ${p.category}`);
      return q.split(' ').every((term) => hay.includes(term));
    });
  }, [searchQuery, activeCategory]);

  const filteredTemplates = useMemo(() => {
    const q = normalizeSearchText(searchQuery);
    return TEMPLATE_CATALOG.filter((t) => {
      if (activeCategory && t.category !== activeCategory && !q) return false;
      if (!q) return true;
      const hay = normalizeSearchText(`${t.name} ${t.keywords.join(' ')}`);
      return q.split(' ').every((term) => hay.includes(term));
    });
  }, [searchQuery, activeCategory]);

  const filteredInkTemplates = useMemo(() => {
    const q = normalizeSearchText(searchQuery);
    if (!q) return INK_TEMPLATE_CATALOG;
    return INK_TEMPLATE_CATALOG.filter((t) => {
      const hay = normalizeSearchText(`${t.name} boi canh net muc`);
      return q.split(' ').every((term) => hay.includes(term));
    });
  }, [searchQuery]);

  const filteredBackgroundAssets = useMemo(() => {
    if (!searchQuery.trim()) return backgroundLibraryAssets;
    return backgroundLibraryAssets.filter((bg) =>
      matchesAssetSearch(bg, searchQuery, bg.category ? customCategoriesById.get(bg.category) : null)
    );
  }, [backgroundLibraryAssets, searchQuery, customCategoriesById]);

  const filteredPropCustomAssets = useMemo(() => {
    const q = normalizeSearchText(searchQuery);
    return customAssets.filter((item) => {
      const cat = item.category || 'character';
      if (activeCategory) {
        if (cat !== activeCategory) return false;
      } else {
        const isPropOrSubcat = cat === 'prop' || CATEGORY_META.some((m) => m.id === cat);
        if (!isPropOrSubcat) return false;
      }
      if (!q) return true;
      return matchesAssetSearch(item, searchQuery, customCategoriesById.get(cat));
    });
  }, [customAssets, activeCategory, searchQuery, customCategoriesById]);

  const handleStartDrag = (
    e: React.PointerEvent,
    el: CanvasElement,
    mode: 'move' | 'resize' | 'rotate',
    handle?: ResizeHandle
  ) => {
    if (el.locked || editingTextId === el.id) return;
    if (activeTouchesRef.current.size >= 2) return;
    e.stopPropagation();

    let nextSelectedIds = selectedIds;
    if (mode === 'move' && e.shiftKey) {
      const groupMembers = el.groupId
        ? shot.elements
            .filter((x) => x.groupId === el.groupId && !x.hidden && !x.locked)
            .map((x) => x.id)
        : [el.id];
      const hasAll = groupMembers.every((id) => selectedIds.includes(id));
      nextSelectedIds = hasAll
        ? selectedIds.filter((id) => !groupMembers.includes(id))
        : Array.from(new Set([...selectedIds, ...groupMembers]));
      setSelectedIds(nextSelectedIds);
      if (!nextSelectedIds.includes(el.id)) return;
    } else if (!selectedIds.includes(el.id)) {
      nextSelectedIds = expandSelectionWithGroups(shot.elements, [el.id]);
      setSelectedIds(nextSelectedIds);
      setImageCropActive(false);
      setMobileTransformMode('move');
      setCharSubTab('none');
      setPerspectivePanelOpen(false);
    }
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
        origCropBox = getCharacterBounds(parts, el.crop, el.cropBox, el.pose, el.bodyTurn, el.headTurn);
      } else if (el.type === 'image' && !el.isBackground) {
        origCropInsets = el.cropInsets
          ? { ...el.cropInsets }
          : { top: 0, right: 0, bottom: 0, left: 0 };
      } else if (el.type === 'bubble') {
        origFontSize = el.fontSize || 24;
      }
    }

    const movingIds = mode === 'move' ? nextSelectedIds : [el.id];
    const movingEls = shot.elements.filter((x) => movingIds.includes(x.id) && !x.locked);
    const origPositions: Record<string, { x: number; y: number }> = {};
    for (const m of movingEls) {
      origPositions[m.id] = { x: m.x, y: m.y };
    }
    const groupBounds = movingEls.length > 1 ? getSelectionBounds(movingEls) : null;

    setDragState({
      mode,
      elementId: el.id,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: groupBounds ? groupBounds.x : el.x,
      origY: groupBounds ? groupBounds.y : el.y,
      origW: groupBounds ? groupBounds.width : el.width,
      origH: groupBounds ? groupBounds.height : el.height,
      origRot: el.rotation || 0,
      origPositions: mode === 'move' ? origPositions : undefined,
      handle,
      origCropBox,
      origCropInsets,
      origFlipX: el.flipX,
      origFlipY: el.flipY,
      origFontSize: el.type === 'bubble' ? el.fontSize || 24 : origFontSize,
      origElPerspective: el.perspective ? { ...el.perspective } : undefined,
    });
  };

  const handleStartJointDrag = (
    e: React.PointerEvent,
    el: CharacterElement,
    jointKey: StickJointKey
  ) => {
    if (el.locked) return;
    if (activeTouchesRef.current.size >= 2) return;
    e.stopPropagation();
    dragHistorySavedRef.current = false;

    const parts = resolveCharacterParts(el.characterId, el.pose, el.expression, el.parts);
    const skel = computeStickSkeleton(parts, el.pose, el.bodyTurn, el.headTurn);
    const bounds = getCharacterBounds(parts, el.crop, el.cropBox, el.pose, el.bodyTurn, el.headTurn);
    const meta = getStickPoseMeta(el.pose);
    const origRigPt: [number, number] =
      jointKey === 'head'
        ? [
            parts.customRig?.headDx ?? meta.rig.headDx ?? 0,
            parts.customRig?.headDy ?? meta.rig.headDy ?? 0,
          ]
        : [...(parts.customRig?.[jointKey] || meta.rig[jointKey])] as [number, number];

    setDragState({
      mode: 'joint',
      elementId: el.id,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: el.x,
      origY: el.y,
      origW: el.width,
      origH: el.height,
      origRot: el.rotation || 0,
      origFlipX: el.flipX,
      origFlipY: el.flipY,
      jointKey,
      origRigPt,
      origSkeleton: skel,
      origBounds: bounds,
    });
  };

  const updatePerspectiveGrid = (
    patch: Partial<ShotPerspectiveGrid>,
    recordHistory = true
  ) => {
    onUpdateShot(
      (prev) => ({
        ...prev,
        perspectiveGrid: {
          ...resolvePerspectiveGrid(prev.perspectiveGrid),
          ...patch,
        },
      }),
      recordHistory
    );
  };

  const handleStartPerspectiveHandleDrag = (
    e: React.PointerEvent,
    mode: 'vp1' | 'vp2' | 'vp3' | 'horizon'
  ) => {
    if (perspectiveGrid.locked) return;
    if (activeTouchesRef.current.size >= 2) return;
    e.stopPropagation();
    dragHistorySavedRef.current = false;
    setDragState({
      mode,
      elementId: '__perspective_grid__',
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: 0,
      origY: 0,
      origW: 0,
      origH: 0,
      origRot: 0,
      origPerspectiveGrid: { ...perspectiveGrid },
    });
  };

  const applyPerspectivePlaneToElement = (el: CanvasElement, plane: PerspectivePlane) => {
    const nextPersp =
      plane === 'none'
        ? undefined
        : computeElementPerspectiveForPlane(
            plane,
            el.x + el.width / 2,
            el.y + el.height / 2,
            perspectiveGrid,
            project.canvasWidth,
            project.canvasHeight
          );
    updateElement(el.id, (item) => ({ ...item, perspective: nextPersp }));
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
            onClick={() => setSmartSnapEnabled((v) => !v)}
            title={smartSnapEnabled ? 'Tắt Hít lề thông minh (Smart Guides)' : 'Bật Hít lề thông minh (Smart Guides)'}
            aria-pressed={smartSnapEnabled}
            className={`hidden sm:inline-flex items-center justify-center gap-1 px-2.5 h-8 border-[1.5px] font-mono text-[11px] font-bold uppercase transition-colors cursor-pointer shadow-[2px_2px_0_#000000] ${
              smartSnapEnabled
                ? 'bg-pink-400 text-[#121214] border-pink-300'
                : 'bg-[#1c1c24] border-[#363644] text-white/80 hover:border-white/70 hover:text-white'
            }`}
          >
            <Magnet className="w-3.5 h-3.5 shrink-0" />
            <span>Hít lề</span>
          </button>
          <button
            onClick={() => setShowRulers((v) => !v)}
            title={showRulers ? 'Ẩn thước đo & đường gióng' : 'Hiện thước đo & đường gióng'}
            aria-pressed={showRulers}
            className={`hidden sm:inline-flex items-center justify-center gap-1 px-2.5 h-8 border-[1.5px] font-mono text-[11px] font-bold uppercase transition-colors cursor-pointer shadow-[2px_2px_0_#000000] ${
              showRulers
                ? 'bg-cyan-400 text-[#121214] border-cyan-300'
                : 'bg-[#1c1c24] border-[#363644] text-white/80 hover:border-white/70 hover:text-white'
            }`}
          >
            <Ruler className="w-3.5 h-3.5 shrink-0" />
            <span>Thước</span>
          </button>
          {(selectedElements.length > 0 || clipboardAvailable) && (
            <button
              onClick={() => {
                setCharSubTab('none');
                setPerspectivePanelOpen(false);
                setTransformPanelOpen((v) => !v);
              }}
              title="Mở bảng Căn lề, Nhóm, Độ mờ & Tọa độ chính xác"
              aria-pressed={transformPanelOpen}
              className={`inline-flex items-center justify-center gap-1 w-8 sm:w-auto sm:px-2.5 h-8 border-[1.5px] font-mono text-[11px] font-bold uppercase transition-colors cursor-pointer shadow-[2px_2px_0_#000000] ${
                transformPanelOpen
                  ? 'bg-white text-[#121214] border-white'
                  : 'bg-[#1c1c24] border-[#363644] text-white/80 hover:border-white/70 hover:text-white'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden md:inline">Căn lề</span>
            </button>
          )}
          <button
            onClick={() => {
              const nextEnabled = !perspectiveGrid.enabled;
              updatePerspectiveGrid({ enabled: nextEnabled });
              if (nextEnabled) {
                setPerspectiveToolActive(true);
              } else {
                setPerspectiveToolActive(false);
              }
            }}
            title={perspectiveGrid.enabled ? 'Ẩn lưới phối cảnh (Perspective Grid)' : 'Bật lưới phối cảnh (Perspective Grid)'}
            aria-pressed={perspectiveGrid.enabled}
            className={`inline-flex items-center justify-center gap-1 w-8 sm:w-auto sm:px-2.5 h-8 border-[1.5px] font-mono text-[11px] font-bold uppercase transition-colors cursor-pointer shadow-[2px_2px_0_#000000] ${
              perspectiveGrid.enabled
                ? 'bg-sky-400 text-[#121214] border-sky-300'
                : 'bg-[#1c1c24] border-[#363644] text-white/80 hover:border-white/70 hover:text-white'
            }`}
          >
            <Box className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Phối cảnh</span>
          </button>
          <button
            onClick={() => setShowGrid((v) => !v)}
            title={showGrid ? 'Ẩn lưới 3×3' : 'Hiện lưới 3×3'}
            aria-pressed={showGrid}
            className={`inline-flex items-center justify-center gap-1 w-8 sm:w-auto sm:px-2.5 h-8 border-[1.5px] font-mono text-[11px] font-bold uppercase transition-colors cursor-pointer shadow-[2px_2px_0_#000000] ${
              showGrid
                ? 'bg-white text-[#121214] border-white'
                : 'bg-[#1c1c24] border-[#363644] text-white/80 hover:border-white/70 hover:text-white'
            }`}
          >
            <Grid3x3 className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Lưới 3×3</span>
          </button>
          <button
            onClick={() => setShowSafeGuides((v) => !v)}
            title="Hiện khung an toàn dùng chung cho 16:9 & 9:16"
            className={`hidden lg:inline-flex items-center gap-1 px-2.5 h-8 border-[1.5px] font-mono text-[11px] font-bold uppercase transition-colors whitespace-nowrap cursor-pointer shadow-[2px_2px_0_#000000] ${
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
          {/* Real-scale inner artboard (strictly clips any overflowing element parts outside canvas bounds) */}
          <div
            ref={artboardRef}
            onPointerDown={handleArtboardPointerDown}
            className="relative origin-top-left cursor-default overflow-hidden"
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

            {/* Illustrator-style 1/2/3-point Perspective Grid */}
            <PerspectiveGridOverlay
              grid={perspectiveGrid}
              activePlane={activePerspectivePlane}
              canvasWidth={project.canvasWidth}
              canvasHeight={project.canvasHeight}
              scale={scale}
            />

            {/* Toggleable 3x3 Rule-of-Thirds composition grid (scale-compensated & crisp at any zoom) */}
            {showGrid && (() => {
              const cw = project.canvasWidth;
              const ch = project.canvasHeight;
              const sw = Math.max(1.2, 1.6 / scale);
              const crossHalf = Math.max(10, 12 / scale);
              const x1 = cw / 3;
              const x2 = (cw * 2) / 3;
              const y1 = ch / 3;
              const y2 = (ch * 2) / 3;
              return (
                <svg
                  data-export-exclude="true"
                  viewBox={`0 0 ${cw} ${ch}`}
                  className="absolute inset-0 w-full h-full pointer-events-none z-40"
                >
                  <g stroke="rgba(255,255,255,0.65)" strokeWidth={sw * 2} fill="none">
                    <line x1={x1} y1={0} x2={x1} y2={ch} />
                    <line x1={x2} y1={0} x2={x2} y2={ch} />
                    <line x1={0} y1={y1} x2={cw} y2={y1} />
                    <line x1={0} y1={y2} x2={cw} y2={y2} />
                  </g>
                  <g
                    stroke="rgba(20,23,26,0.36)"
                    strokeWidth={sw}
                    strokeDasharray={`${8 / scale} ${6 / scale}`}
                    fill="none"
                  >
                    <line x1={x1} y1={0} x2={x1} y2={ch} />
                    <line x1={x2} y1={0} x2={x2} y2={ch} />
                    <line x1={0} y1={y1} x2={cw} y2={y1} />
                    <line x1={0} y1={y2} x2={cw} y2={y2} />
                  </g>
                  <g stroke="rgba(178,58,34,0.68)" strokeWidth={sw * 1.3} fill="none">
                    {[
                      [x1, y1],
                      [x2, y1],
                      [x1, y2],
                      [x2, y2],
                    ].map(([ix, iy], idx) => (
                      <g key={idx}>
                        <line x1={ix - crossHalf} y1={iy} x2={ix + crossHalf} y2={iy} />
                        <line x1={ix} y1={iy - crossHalf} x2={ix} y2={iy + crossHalf} />
                      </g>
                    ))}
                  </g>
                </svg>
              );
            })()}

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
                const isSelected = selectedIds.includes(el.id);
                const isEditing = el.id === editingTextId;
                const isBg = el.type === 'template' || (el.type === 'image' && el.isBackground);
                const flip = `${el.flipX ? 'scaleX(-1)' : ''} ${el.flipY ? 'scaleY(-1)' : ''}`.trim();

                return (
                  <div
                    key={el.id}
                    data-element-id={el.id}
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
                        ? isBg
                          ? 'pointer-events-none'
                          : 'pointer-events-auto'
                        : 'cursor-move touch-none'
                    }`}
                    style={{
                      left: `${el.x}px`,
                      top: `${el.y}px`,
                      width: `${el.width}px`,
                      height: `${el.height}px`,
                      opacity: el.opacity ?? 1,
                      transform: buildElementTransformCss(el),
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
                  </div>
                );
              })}
          </div>

          {/* Smart Snap Lines, Rulers, User Guides & Marquee Selection Overlay */}
          <SmartGuidesOverlay
            canvasWidth={project.canvasWidth}
            canvasHeight={project.canvasHeight}
            scale={scale}
            snapLines={activeSnapLines}
            showRulers={showRulers}
            guides={shot.guides}
            marqueeRect={marqueeRect}
            onAddGuide={handleAddGuide}
            onRemoveGuide={handleRemoveGuide}
          />

          {/* Interactive Vanishing Point & Horizon Handles (Unclipped so VPs can sit outside frame edge!) */}
          {perspectiveGrid.enabled && !perspectiveGrid.locked && (() => {
            const cw = project.canvasWidth;
            const ch = project.canvasHeight;
            const hy = perspectiveGrid.horizonY * ch;
            const vp1X = perspectiveGrid.vp1X * cw;
            const vp2X = perspectiveGrid.vp2X * cw;
            const vp3X = perspectiveGrid.vp3X * cw;
            const vp3Y = perspectiveGrid.vp3Y * ch;
            const touchW = (isMobileViewport ? 34 : 28) / scale;
            const invScale = 1 / scale;

            return (
              <div
                data-export-exclude="true"
                className="absolute top-0 left-0 origin-top-left pointer-events-none z-25"
                style={{
                  width: `${cw}px`,
                  height: `${ch}px`,
                  transform: `scale(${scale})`,
                }}
              >
                {/* Horizon Level Grip Handle (on right border) */}
                <div
                  onPointerDown={(e) => handleStartPerspectiveHandleDrag(e, 'horizon')}
                  title="Kéo lên/xuống để chỉnh Đường chân trời (tầm mắt camera)"
                  className="absolute pointer-events-auto cursor-ns-resize touch-none flex items-center"
                  style={{
                    left: `${cw}px`,
                    top: `${hy}px`,
                    transform: `translate(-20%, -50%) scale(${invScale})`,
                    transformOrigin: 'left center',
                  }}
                >
                  <div className="px-2 py-1 bg-sky-500 text-[#0c0c0e] border-2 border-[#0c0c0e] shadow-[2px_2px_0_#000] font-mono text-[10px] font-bold uppercase whitespace-nowrap">
                    ↕ Chân trời
                  </div>
                </div>

                {/* VP1 Handle */}
                <div
                  onPointerDown={(e) => handleStartPerspectiveHandleDrag(e, 'vp1')}
                  title="Kéo Điểm tụ 1 (VP1)"
                  className="absolute pointer-events-auto cursor-move touch-none flex items-center justify-center"
                  style={{
                    left: `${vp1X}px`,
                    top: `${hy}px`,
                    width: `${touchW}px`,
                    height: `${touchW}px`,
                    transform: 'translate(-50%, -50%)',
                  }}
                >
                  <div
                    className="flex flex-col items-center pointer-events-none"
                    style={{ transform: `scale(${invScale})` }}
                  >
                    <div className="w-5 h-5 rotate-45 bg-sky-500 border-2 border-white shadow-[2px_2px_0_#000] flex items-center justify-center">
                      <div className="w-1.5 h-1.5 bg-white" />
                    </div>
                    <span className="mt-1 px-1 bg-[#121214]/90 text-sky-300 border border-sky-400/50 font-mono text-[9px] font-bold">
                      {perspectiveGrid.mode === '1-point' ? 'TỤ' : 'VP1'}
                    </span>
                  </div>
                </div>

                {/* VP2 Handle (2-point & 3-point) */}
                {perspectiveGrid.mode !== '1-point' && (
                  <div
                    onPointerDown={(e) => handleStartPerspectiveHandleDrag(e, 'vp2')}
                    title="Kéo Điểm tụ 2 (VP2)"
                    className="absolute pointer-events-auto cursor-move touch-none flex items-center justify-center"
                    style={{
                      left: `${vp2X}px`,
                      top: `${hy}px`,
                      width: `${touchW}px`,
                      height: `${touchW}px`,
                      transform: 'translate(-50%, -50%)',
                    }}
                  >
                    <div
                      className="flex flex-col items-center pointer-events-none"
                      style={{ transform: `scale(${invScale})` }}
                    >
                      <div className="w-5 h-5 rotate-45 bg-orange-500 border-2 border-white shadow-[2px_2px_0_#000] flex items-center justify-center">
                        <div className="w-1.5 h-1.5 bg-white" />
                      </div>
                      <span className="mt-1 px-1 bg-[#121214]/90 text-orange-300 border border-orange-400/50 font-mono text-[9px] font-bold">
                        VP2
                      </span>
                    </div>
                  </div>
                )}

                {/* VP3 Handle (3-point vertical vanishing point) */}
                {perspectiveGrid.mode === '3-point' && (
                  <div
                    onPointerDown={(e) => handleStartPerspectiveHandleDrag(e, 'vp3')}
                    title="Kéo Điểm tụ thứ 3 (VP3 — Góc mắt chim / mắt kiến)"
                    className="absolute pointer-events-auto cursor-move touch-none flex items-center justify-center"
                    style={{
                      left: `${vp3X}px`,
                      top: `${vp3Y}px`,
                      width: `${touchW}px`,
                      height: `${touchW}px`,
                      transform: 'translate(-50%, -50%)',
                    }}
                  >
                    <div
                      className="flex flex-col items-center pointer-events-none"
                      style={{ transform: `scale(${invScale})` }}
                    >
                      <div className="w-5 h-5 rotate-45 bg-violet-500 border-2 border-white shadow-[2px_2px_0_#000] flex items-center justify-center">
                        <div className="w-1.5 h-1.5 bg-white" />
                      </div>
                      <span className="mt-1 px-1 bg-[#121214]/90 text-violet-300 border border-violet-400/50 font-mono text-[9px] font-bold">
                        VP3
                      </span>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* Unclipped Selection & Handles Overlay (keeps handles usable even if element extends beyond canvas edge) */}
          {selectedElement && !selectedElement.hidden && !selectedElement.locked && (() => {
            const el = selectedElement;
            const nearTopEdge = el.y * scale < 74;
            const isElCropping =
              (el.type === 'character' && charSubTab === 'crop') ||
              (el.type === 'image' && !el.isBackground && imageCropActive);
            const isMobileMoveOnly = isMobileViewport && mobileTransformMode === 'move' && !isElCropping;
            const showTransformHandles = !isMobileMoveOnly;
            const isSmallOnScreen = el.width * scale < 96 || el.height * scale < 96;
            const cornerList: readonly ('nw' | 'ne' | 'sw' | 'se')[] =
              !isElCropping && isMobileViewport && isSmallOnScreen
                ? ['se']
                : ['nw', 'ne', 'sw', 'se'];
            const showEdgeHandles =
              isElCropping || (!isMobileViewport && (el.type === 'text' || el.type === 'bubble'));
            const cornerOutOffset = isElCropping ? 0 : (isMobileViewport ? 12 : 7) / scale;
            const cornerTouchBox = (isMobileViewport ? 34 : 36) / scale;
            const cornerDotSize = (isMobileViewport ? 15 : 13) / scale;

            return (
              <div
                data-export-exclude="true"
                className="absolute top-0 left-0 origin-top-left pointer-events-none z-30"
                style={{
                  width: `${project.canvasWidth}px`,
                  height: `${project.canvasHeight}px`,
                  transform: `scale(${scale})`,
                }}
              >
                <div
                  className="absolute origin-center pointer-events-none"
                  style={{
                    left: `${el.x}px`,
                    top: `${el.y}px`,
                    width: `${el.width}px`,
                    height: `${el.height}px`,
                    transform: `rotate(${el.rotation || 0}deg)`,
                  }}
                >
                  {/* Expanded invisible touch grab area when in Mobile Move mode (skip while editing text) */}
                  {isMobileMoveOnly && editingTextId !== el.id && (
                    <div
                      onPointerDown={(e) => handleStartDrag(e, el, 'move')}
                      className="absolute pointer-events-auto cursor-move touch-none"
                      style={{ inset: `${-12 / scale}px` }}
                    />
                  )}

                  <div
                    className={`absolute inset-0 ${
                      isElCropping ? 'border-[#14171A] border-dashed' : 'border-[#B23A22]'
                    }`}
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
                        onClick={() => {
                          setPerspectivePanelOpen(false);
                          setCharSubTab((t) => (t === 'customize' ? 'none' : 'customize'));
                        }}
                        className={`w-9 h-9 flex items-center justify-center rounded-full hover:bg-white/20 active:bg-white/30 ${
                          charSubTab === 'customize' ? 'bg-white/25' : ''
                        }`}
                        title="Tùy biến nhân vật"
                      >
                        <Sparkles className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setCharSubTab('none');
                        setPerspectivePanelOpen(false);
                        setTransformPanelOpen((v) => !v);
                      }}
                      className={`w-9 h-9 flex items-center justify-center rounded-full hover:bg-white/20 active:bg-white/30 ${
                        transformPanelOpen ? 'bg-white text-[#121214]' : ''
                      }`}
                      title="Biến đổi, Độ mờ, Căn lề & Sao chép"
                    >
                      <SlidersHorizontal className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => {
                        setCharSubTab('none');
                        setTransformPanelOpen(false);
                        setPerspectivePanelOpen((v) => !v);
                      }}
                      className={`w-9 h-9 flex items-center justify-center rounded-full hover:bg-white/20 active:bg-white/30 ${
                        perspectivePanelOpen || (el.perspective && el.perspective.plane !== 'none')
                          ? 'bg-sky-500/80 text-white'
                          : ''
                      }`}
                      title="Phối cảnh vật thể (Áp mặt phẳng / Xa-gần)"
                    >
                      <Box className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => duplicateElement(el.id)}
                      className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-white/20 active:bg-white/30"
                      title="Nhân bản"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => {
                        const target = artboardRef.current?.querySelector(`[data-element-id="${el.id}"]`);
                        if (target) exportSelectedSvg(target as HTMLElement, el.name);
                      }}
                      className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-white/20 active:bg-white/30"
                      title="Tải hình vẽ (.svg)"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => updateElement(el.id, (x) => ({ ...x, flipX: !x.flipX }))}
                      className={`w-9 h-9 flex items-center justify-center rounded-full hover:bg-white/20 active:bg-white/30 ${
                        el.flipX ? 'bg-white/25' : ''
                      }`}
                      title="Lật ngang"
                    >
                      <FlipHorizontal2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => updateElement(el.id, (x) => ({ ...x, flipY: !x.flipY }))}
                      className={`w-9 h-9 flex items-center justify-center rounded-full hover:bg-white/20 active:bg-white/30 ${
                        el.flipY ? 'bg-white/25' : ''
                      }`}
                      title="Lật dọc"
                    >
                      <FlipVertical2 className="w-4 h-4" />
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

                  {/* Rotation Handle (hidden in Mobile Move mode & Crop mode; sits clearly outside box) */}
                  {showTransformHandles && !isElCropping && (
                    <div
                      onPointerDown={(e) => handleStartDrag(e, el, 'rotate')}
                      className="absolute left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-auto cursor-grab active:cursor-grabbing touch-none"
                      style={{
                        top: `${-(isMobileViewport ? 44 : 36) / scale}px`,
                        transform: `translateX(-50%) scale(${1 / scale})`,
                        transformOrigin: 'center bottom',
                      }}
                    >
                      <div className="w-9 h-9 flex items-center justify-center">
                        <div className="w-7 h-7 rounded-full bg-white border-2 border-[#14171A] shadow-sm flex items-center justify-center">
                          <RotateCw className="w-3.5 h-3.5 text-[#14171A]" />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Corner Handles (pushed outward in resize mode so small elements remain draggable) */}
                  {showTransformHandles &&
                    cornerList.map((h) => {
                      const posStyle: React.CSSProperties =
                        h === 'nw'
                          ? { top: `${-cornerOutOffset}px`, left: `${-cornerOutOffset}px`, transform: 'translate(-50%, -50%)', cursor: 'nwse-resize' }
                          : h === 'ne'
                            ? { top: `${-cornerOutOffset}px`, right: `${-cornerOutOffset}px`, transform: 'translate(50%, -50%)', cursor: 'nesw-resize' }
                            : h === 'sw'
                              ? { bottom: `${-cornerOutOffset}px`, left: `${-cornerOutOffset}px`, transform: 'translate(-50%, 50%)', cursor: 'nesw-resize' }
                              : { bottom: `${-cornerOutOffset}px`, right: `${-cornerOutOffset}px`, transform: 'translate(50%, 50%)', cursor: 'nwse-resize' };
                      return (
                        <div
                          key={h}
                          onPointerDown={(e) => handleStartDrag(e, el, 'resize', h)}
                          className="absolute pointer-events-auto touch-none flex items-center justify-center"
                          style={{
                            ...posStyle,
                            width: `${cornerTouchBox}px`,
                            height: `${cornerTouchBox}px`,
                          }}
                        >
                          <div
                            className={`bg-white shadow-sm pointer-events-none ${
                              isElCropping
                                ? 'rounded-none border-[#1B1814]'
                                : 'rounded-full border-[#B23A22]'
                            }`}
                            style={{
                              width: `${cornerDotSize}px`,
                              height: `${cornerDotSize}px`,
                              borderWidth: `${Math.max(2, 2.5 / scale)}px`,
                            }}
                          />
                        </div>
                      );
                    })}

                  {/* 4 Edge Handles (ONLY shown in explicit Crop mode, or desktop Text/Bubble resize) */}
                  {showTransformHandles &&
                    showEdgeHandles &&
                    (['n', 's', 'w', 'e'] as const).map((h) => {
                      const isHoriz = h === 'n' || h === 's';
                      const posClass =
                        h === 'n'
                          ? 'top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 cursor-ns-resize'
                          : h === 's'
                            ? 'bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 cursor-ns-resize'
                            : h === 'w'
                              ? 'left-0 top-1/2 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize'
                              : 'right-0 top-1/2 translate-x-1/2 -translate-y-1/2 cursor-ew-resize';
                      return (
                        <div
                          key={h}
                          onPointerDown={(e) => handleStartDrag(e, el, 'resize', h)}
                          title={isElCropping ? 'Kéo để cắt / mở rộng cạnh này' : 'Kéo để chỉnh kích thước'}
                          className={`absolute pointer-events-auto touch-none flex items-center justify-center ${posClass}`}
                          style={{
                            width: `${(isHoriz ? 48 : 32) / scale}px`,
                            height: `${(isHoriz ? 32 : 48) / scale}px`,
                          }}
                        >
                          <div
                            className={`shadow-sm pointer-events-none border ${
                              isElCropping
                                ? 'bg-[#1B1814] border-white'
                                : 'bg-white border-[#B23A22]'
                            }`}
                            style={{
                              width: `${(isHoriz ? 26 : 8) / scale}px`,
                              height: `${(isHoriz ? 8 : 26) / scale}px`,
                              borderWidth: `${Math.max(1.5, 2 / scale)}px`,
                            }}
                          />
                        </div>
                      );
                    })}

                  {/* Interactive On-Canvas Joint Pins for Stick Figures in Customize mode */}
                  {el.type === 'character' && charSubTab === 'customize' && !isElCropping && (() => {
                    const parts = resolveCharacterParts(el.characterId, el.pose, el.expression, el.parts);
                    const skel = computeStickSkeleton(parts, el.pose, el.bodyTurn, el.headTurn);
                    const b = getCharacterBounds(parts, el.crop, el.cropBox, el.pose, el.bodyTurn, el.headTurn);
                    const vbW = Math.max(1, b.right - b.left);
                    const vbH = Math.max(1, b.bottom - b.top);
                    const fitScale = Math.min(el.width / vbW, el.height / vbH);
                    const offsetX = (el.width - vbW * fitScale) / 2;
                    const offsetY = (el.height - vbH * fitScale) / 2;

                    const jointPins: { key: StickJointKey; pt: [number, number]; label: string; accent?: boolean }[] = [
                      { key: 'head', pt: skel.head, label: 'Đầu', accent: true },
                      { key: 'shoulder', pt: skel.shoulder, label: 'Vai' },
                      { key: 'hip', pt: skel.hip, label: 'Hông' },
                      { key: 'lElbow', pt: skel.lElbow, label: 'Khuỷu trái' },
                      { key: 'lHand', pt: skel.lHand, label: 'Tay trái', accent: true },
                      { key: 'rElbow', pt: skel.rElbow, label: 'Khuỷu phải' },
                      { key: 'rHand', pt: skel.rHand, label: 'Tay phải', accent: true },
                      { key: 'lKnee', pt: skel.lKnee, label: 'Gối trái' },
                      { key: 'lFoot', pt: skel.lFoot, label: 'Chân trái', accent: true },
                      { key: 'rKnee', pt: skel.rKnee, label: 'Gối phải' },
                      { key: 'rFoot', pt: skel.rFoot, label: 'Chân phải', accent: true },
                    ];

                    const touchSize = (isMobileViewport ? 28 : 22) / scale;
                    const dotSize = (isMobileViewport ? 12 : 10) / scale;
                    const borderW = Math.max(1.5, 2 / scale);

                    return jointPins.map((jp) => {
                      let px = offsetX + (jp.pt[0] - b.left) * fitScale;
                      let py = offsetY + (jp.pt[1] - b.top) * fitScale;
                      if (el.flipX) px = el.width - px;
                      if (el.flipY) py = el.height - py;
                      return (
                        <div
                          key={jp.key}
                          onPointerDown={(e) => handleStartJointDrag(e, el, jp.key)}
                          title={`Kéo khớp: ${jp.label}`}
                          className="absolute pointer-events-auto touch-none flex items-center justify-center cursor-grab active:cursor-grabbing"
                          style={{
                            left: `${px}px`,
                            top: `${py}px`,
                            width: `${touchSize}px`,
                            height: `${touchSize}px`,
                            transform: 'translate(-50%, -50%)',
                          }}
                        >
                          <div
                            className={`rounded-full shadow-sm pointer-events-none ${
                              jp.accent
                                ? 'bg-[#B23A22] border-white'
                                : 'bg-white border-[#14171A]'
                            }`}
                            style={{
                              width: `${dotSize}px`,
                              height: `${dotSize}px`,
                              borderWidth: `${borderW}px`,
                            }}
                          />
                        </div>
                      );
                    });
                  })()}

                  {/* Live dimension tag */}
                  {!nearTopEdge && !isMobileMoveOnly && (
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
              </div>
            );
          })()}

          {/* Multi-Select Bounding Box Overlay */}
          {multiSelectionBounds && (() => {
            const b = multiSelectionBounds;
            const sw = Math.max(1.5, 2 / scale);
            return (
              <div
                data-export-exclude="true"
                className="absolute top-0 left-0 origin-top-left pointer-events-none z-30"
                style={{
                  width: `${project.canvasWidth}px`,
                  height: `${project.canvasHeight}px`,
                  transform: `scale(${scale})`,
                }}
              >
                {/* Individual item subtle outlines */}
                {selectedElements.map((sel) => (
                  <div
                    key={`msel-${sel.id}`}
                    className="absolute border-sky-400/70 border-dashed"
                    style={{
                      left: `${sel.x}px`,
                      top: `${sel.y}px`,
                      width: `${sel.width}px`,
                      height: `${sel.height}px`,
                      borderWidth: `${Math.max(1, 1.2 / scale)}px`,
                    }}
                  />
                ))}
                {/* Combined multi-select bounds */}
                <div
                  className="absolute border-sky-400"
                  style={{
                    left: `${b.x}px`,
                    top: `${b.y}px`,
                    width: `${b.width}px`,
                    height: `${b.height}px`,
                    borderWidth: `${sw}px`,
                  }}
                >
                  <div
                    className="absolute left-1/2 px-2.5 py-0.5 bg-sky-400 text-[#121214] font-mono text-[10px] font-bold uppercase whitespace-nowrap shadow-[2px_2px_0_#000]"
                    style={{
                      top: `${-26 / scale}px`,
                      transform: `translateX(-50%) scale(${1 / scale})`,
                      transformOrigin: 'center bottom',
                    }}
                  >
                    Đang chọn {selectedElements.length} đối tượng
                  </div>
                </div>
              </div>
            );
          })()}
        </div>

        {/* Multi-Select Floating Bar */}
        {selectedElements.length > 1 && drawer === 'none' && (
          <div
            data-export-exclude="true"
            className="absolute top-2.5 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 bg-[#181820] text-white border-2 border-sky-400 shadow-[4px_4px_0_#000000] px-2 py-1 touch-none"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <span className="font-mono text-[10px] font-bold uppercase text-sky-300 px-1.5">
              {selectedElements.length} chọn
            </span>
            <button
              onClick={() => setTransformPanelOpen((v) => !v)}
              className={`h-8 px-2 font-mono text-[10px] font-bold uppercase border cursor-pointer ${
                transformPanelOpen
                  ? 'bg-white text-[#121214] border-white'
                  : 'bg-[#1c1c24] border-[#363644] hover:border-white'
              }`}
            >
              Căn lề
            </button>
            <button
              onClick={handleGroupSelected}
              className="h-8 px-2 font-mono text-[10px] font-bold uppercase bg-[#1c1c24] border border-[#363644] hover:border-white cursor-pointer"
              title="Nhóm (Ctrl+G)"
            >
              Nhóm
            </button>
            <button
              onClick={handleCopySelected}
              className="h-8 px-2 font-mono text-[10px] font-bold uppercase bg-[#1c1c24] border border-[#363644] hover:border-white cursor-pointer"
              title="Sao chép (Ctrl+C)"
            >
              Chép
            </button>
            <button
              onClick={duplicateSelectedElements}
              className="h-8 px-2 font-mono text-[10px] font-bold uppercase bg-[#1c1c24] border border-[#363644] hover:border-white cursor-pointer"
              title="Nhân bản (Ctrl+D)"
            >
              Nhân bản
            </button>
            <button
              onClick={deleteSelectedElements}
              className="w-8 h-8 flex items-center justify-center bg-[#1c1c24] border border-[#363644] text-red-300 hover:bg-red-600 hover:text-white cursor-pointer"
              title="Xóa tất cả đã chọn"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Mobile Non-Overlapping Selection Action Bar (pinned cleanly under Shot Switcher) */}
        {selectedElement && !selectedElement.locked && drawer === 'none' && (
          <div
            data-export-exclude="true"
            className="sm:hidden absolute top-2.5 left-1/2 -translate-x-1/2 z-30 flex items-center gap-0.5 bg-[#181820] text-white border-2 border-[#363644] shadow-[4px_4px_0_#000000] px-1 py-1 touch-none max-w-[calc(100vw-16px)]"
            onPointerDown={(e) => e.stopPropagation()}
          >
            {selectedElement.type === 'character' && (
              <button
                onClick={() => {
                  setPerspectivePanelOpen(false);
                  setCharSubTab((t) => (t === 'customize' ? 'none' : 'customize'));
                }}
                className={`w-8 h-9 flex items-center justify-center hover:bg-white/15 active:bg-white/25 ${
                  charSubTab === 'customize' ? 'bg-white text-[#121214]' : ''
                }`}
                title="Tùy biến nhân vật"
              >
                <Sparkles className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={() => {
                setCharSubTab('none');
                setPerspectivePanelOpen((v) => !v);
              }}
              className={`w-8 h-9 flex items-center justify-center hover:bg-white/15 active:bg-white/25 ${
                perspectivePanelOpen ||
                (selectedElement.perspective && selectedElement.perspective.plane !== 'none')
                  ? 'bg-sky-400 text-[#121214]'
                  : ''
              }`}
              title="Phối cảnh vật thể"
            >
              <Box className="w-4 h-4" />
            </button>
            <button
              onClick={() => duplicateElement(selectedElement.id)}
              className="w-8 h-9 flex items-center justify-center hover:bg-white/15 active:bg-white/25"
              title="Nhân bản"
            >
              <Copy className="w-4 h-4" />
            </button>
            <button
              onClick={() => updateElement(selectedElement.id, (x) => ({ ...x, flipX: !x.flipX }))}
              className={`w-8 h-9 flex items-center justify-center hover:bg-white/15 active:bg-white/25 ${
                selectedElement.flipX ? 'bg-white text-[#121214]' : ''
              }`}
              title="Lật ngang"
            >
              <FlipHorizontal2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => updateElement(selectedElement.id, (x) => ({ ...x, flipY: !x.flipY }))}
              className={`w-8 h-9 flex items-center justify-center hover:bg-white/15 active:bg-white/25 ${
                selectedElement.flipY ? 'bg-white text-[#121214]' : ''
              }`}
              title="Lật dọc"
            >
              <FlipVertical2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => moveLayer(selectedElement.id, 'up')}
              className="w-8 h-9 flex items-center justify-center hover:bg-white/15 active:bg-white/25"
              title="Đưa lên"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
            <button
              onClick={() => moveLayer(selectedElement.id, 'down')}
              className="w-8 h-9 flex items-center justify-center hover:bg-white/15 active:bg-white/25"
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
              className="w-8 h-9 flex items-center justify-center hover:bg-white/15 active:bg-white/25"
              title="Căn giữa ngang"
            >
              <MoveHorizontal className="w-4 h-4" />
            </button>
            <button
              onClick={() => deleteElement(selectedElement.id)}
              className="w-8 h-9 flex items-center justify-center hover:bg-red-500/80 active:bg-red-600"
              title="Xóa"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <div className="relative">
              <button
                onClick={() => setShowMoreMenu((v) => !v)}
                className="w-8 h-9 flex items-center justify-center hover:bg-white/15"
                title="Thêm"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
              {showMoreMenu && (
                <div className="absolute right-0 top-11 w-48 bg-[#181820] text-white border-2 border-[#363644] shadow-[5px_5px_0_#000000] py-1 text-xs font-medium z-50">
                  <button
                    onClick={() => {
                      const target = artboardRef.current?.querySelector(`[data-element-id="${selectedElement.id}"]`);
                      if (target) exportSelectedSvg(target as HTMLElement, selectedElement.name);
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

        {/* Illustrator-style Perspective Plane & Tool Floating HUD Widget */}
        {perspectiveGrid.enabled && drawer === 'none' && (
          <PerspectiveHud
            perspectiveGrid={perspectiveGrid}
            perspectiveToolActive={perspectiveToolActive}
            activePerspectivePlane={activePerspectivePlane}
            expanded={perspectiveHudExpanded}
            onToggleTool={() => setPerspectiveToolActive((v) => !v)}
            onSelectPlane={(pl) => {
              setActivePerspectivePlane(pl);
              setPerspectiveToolActive(true);
            }}
            onUpdateGrid={updatePerspectiveGrid}
            onToggleExpanded={() => setPerspectiveHudExpanded((v) => !v)}
            onDisableGrid={() => {
              updatePerspectiveGrid({ enabled: false });
              setPerspectiveToolActive(false);
              setPerspectiveHudExpanded(false);
            }}
          />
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

      {/* TRANSFORM, ALIGN, OPACITY, GROUP & CROSS-SHOT CLIPBOARD PANEL */}
      {transformPanelOpen && drawer === 'none' && (selectedElements.length > 0 || clipboardAvailable) && (
        <TransformAlignPanel
          selectedElements={selectedElements}
          canvasWidth={project.canvasWidth}
          canvasHeight={project.canvasHeight}
          hasClipboard={clipboardAvailable}
          onAlign={handleAlignSelected}
          onDistribute={handleDistributeSelected}
          onGroup={handleGroupSelected}
          onUngroup={handleUngroupSelected}
          onCopy={handleCopySelected}
          onPaste={handlePasteElements}
          onUpdateTransform={(id, patch, record = true) =>
            updateElement(id, (el) => ({ ...el, ...patch }), record)
          }
          onClose={() => setTransformPanelOpen(false)}
        />
      )}

      {/* SELECTED ELEMENT PERSPECTIVE TRANSFORM PANEL */}
      {selectedElement && !selectedElement.locked && perspectivePanelOpen && drawer === 'none' && (
        <ElementPerspectivePanel
          element={selectedElement}
          onApplyPlane={(plane) => {
            if (plane !== 'none' && !perspectiveGrid.enabled) {
              updatePerspectiveGrid({ enabled: true });
            }
            if (plane !== 'none') {
              setActivePerspectivePlane(plane);
              setPerspectiveToolActive(true);
            }
            applyPerspectivePlaneToElement(selectedElement, plane);
          }}
          onChangeField={(patch, record = false) => {
            const currPersp: ElementPerspective = selectedElement.perspective || {
              plane: 'none',
              rotateX: 0,
              rotateY: 0,
              skewX: 0,
              skewY: 0,
              focalLength: 720,
            };
            updateElement(
              selectedElement.id,
              (item) => ({
                ...item,
                perspective: {
                  plane: currPersp.plane === 'none' ? 'depth' : currPersp.plane,
                  rotateX: currPersp.rotateX || 0,
                  rotateY: currPersp.rotateY || 0,
                  skewX: currPersp.skewX || 0,
                  skewY: currPersp.skewY || 0,
                  focalLength: currPersp.focalLength || 720,
                  ...patch,
                },
              }),
              record
            );
          }}
          onClose={() => setPerspectivePanelOpen(false)}
        />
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

            {charSubTab === 'pose' && (() => {
              const currCharParts = resolveCharacterParts(
                selectedElement.characterId,
                selectedElement.pose,
                selectedElement.expression,
                selectedElement.parts
              );
              const qPose = normalizeSearchText(poseSearch);
              const filteredPoses = STICK_POSE_CATALOG.filter((p) => {
                if (poseCategory !== 'all' && p.category !== poseCategory) return false;
                if (!qPose) return true;
                const hay = normalizeSearchText(`${p.label} ${p.keywords.join(' ')}`);
                return qPose.split(' ').every((t) => hay.includes(t));
              });
              return (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <Search className="w-3.5 h-3.5 text-white/40 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={poseSearch}
                        onChange={(e) => setPoseSearch(e.target.value)}
                        placeholder="Tìm tư thế: chạy, ngồi, nhảy, đá, ngã, đọc..."
                        className="w-full pl-8 pr-7 py-1.5 text-xs text-white placeholder:text-white/35 bg-[#121214] border border-[#363644] outline-none focus:border-white"
                      />
                      {poseSearch && (
                        <button
                          onClick={() => setPoseSearch('')}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-white/50 hover:text-white cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <span className="font-mono text-[10px] font-bold text-white/60 whitespace-nowrap">
                      {filteredPoses.length} dáng
                    </span>
                  </div>

                  <div className="flex items-center gap-1 overflow-x-auto pb-1 studio-scroll">
                    {STICK_POSE_CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        onClick={() => setPoseCategory(cat.id)}
                        className={`px-2.5 py-1 border text-[10px] font-mono font-bold uppercase whitespace-nowrap shrink-0 cursor-pointer ${
                          poseCategory === cat.id
                            ? 'bg-white text-[#121214] border-white'
                            : 'bg-[#1c1c24] text-white/70 border-[#363644] hover:border-white/70 hover:text-white'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5 max-h-[34vh] overflow-y-auto pr-0.5 studio-scroll">
                    {filteredPoses.map((p) => {
                      const active = selectedElement.pose === p.id;
                      const previewParts = { ...currCharParts, customRig: undefined };
                      return (
                        <button
                          key={p.id}
                          onClick={() =>
                            updateElement<CharacterElement>(selectedElement.id, (c) => {
                              const curr = resolveCharacterParts(c.characterId, c.pose, c.expression, c.parts);
                              const nextParts = { ...curr, ...poseToParts(p.id, curr) };
                              return {
                                ...fitCharacterToBounds(c, nextParts, c.crop, c.cropBox, p.id),
                                pose: p.id,
                              };
                            })
                          }
                          className={`flex flex-col items-center p-1.5 border-[1.5px] transition-colors cursor-pointer ${
                            active
                              ? 'bg-white text-[#121214] border-white shadow-[2px_2px_0_#000000]'
                              : 'bg-[#1c1c24] text-white/85 border-[#363644] hover:border-white/80'
                          }`}
                        >
                          <div className="w-full h-14 bg-white border border-black/10 flex items-center justify-center p-1 mb-1">
                            <VectorCharacter
                              characterId={selectedElement.characterId}
                              pose={p.id}
                              parts={previewParts}
                              expression="none"
                              className="w-full h-full"
                            />
                          </div>
                          <span className="text-[10px] font-semibold leading-tight text-center line-clamp-2 w-full">
                            {p.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {charSubTab === 'expression' && (() => {
              const currParts = resolveCharacterParts(
                selectedElement.characterId,
                selectedElement.pose,
                selectedElement.expression,
                selectedElement.parts
              );
              const filteredExpressions =
                expressionGroup === 'all'
                  ? STICK_EXPRESSION_CATALOG
                  : STICK_EXPRESSION_CATALOG.filter((exp) => exp.group === expressionGroup);
              const previewHeadTurn: HeadTurnValue =
                Math.abs(selectedElement.headTurn) === 3 ? 0 : selectedElement.headTurn;

              return (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 studio-scroll">
                    {EXPRESSION_GROUPS.map((grp) => {
                      const active = expressionGroup === grp.id;
                      return (
                        <button
                          key={grp.id}
                          onClick={() => setExpressionGroup(grp.id)}
                          className={`px-2.5 py-1 border-[1.5px] font-mono text-[10px] font-bold uppercase whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-white text-[#121214] border-white shadow-[2px_2px_0_#000000]'
                              : 'bg-[#1c1c24] text-white/75 border-[#363644] hover:border-white/70 hover:text-white'
                          }`}
                        >
                          {grp.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5 max-h-[30vh] overflow-y-auto pr-0.5 studio-scroll">
                    {filteredExpressions.map((exp) => {
                      const active = selectedElement.expression === exp.id;
                      const previewParts = {
                        ...currParts,
                        face: expressionToFace(exp.id),
                        customRig: undefined,
                      };
                      return (
                        <button
                          key={exp.id}
                          onClick={() =>
                            updateElement<CharacterElement>(selectedElement.id, (c) => {
                              const curr = resolveCharacterParts(
                                c.characterId,
                                c.pose,
                                c.expression,
                                c.parts
                              );
                              return {
                                ...c,
                                expression: exp.id,
                                parts: { ...curr, face: expressionToFace(exp.id) },
                              };
                            })
                          }
                          className={`flex flex-col items-center p-1.5 border-[1.5px] transition-colors cursor-pointer ${
                            active
                              ? 'bg-white text-[#121214] border-white shadow-[2px_2px_0_#000000]'
                              : 'bg-[#1c1c24] text-white/85 border-[#363644] hover:border-white/80'
                          }`}
                        >
                          <div className="w-full h-11 bg-white border border-black/10 flex items-center justify-center p-0.5 mb-1">
                            <VectorCharacter
                              characterId={selectedElement.characterId}
                              pose="stand"
                              parts={previewParts}
                              expression={exp.id}
                              crop="closeup"
                              headTurn={previewHeadTurn}
                              className="w-full h-full"
                            />
                          </div>
                          <span className="text-[10px] font-semibold leading-tight text-center line-clamp-1 w-full">
                            {exp.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2 flex-wrap pt-0.5 border-t border-dashed border-[#363644]">
                    <span className="text-[11px] text-white/55">Màu nơ:</span>
                    {SHIRT_COLORS.map((col) => {
                      const activeColor = (currParts.bowColor || selectedElement.shirtColor) === col.value;
                      return (
                        <button
                          key={col.value}
                          onClick={() =>
                            updateElement<CharacterElement>(selectedElement.id, (c) => {
                              const curr = resolveCharacterParts(
                                c.characterId,
                                c.pose,
                                c.expression,
                                c.parts
                              );
                              return {
                                ...c,
                                shirtColor: col.value,
                                parts: { ...curr, hasBow: true, bowColor: col.value },
                              };
                            })
                          }
                          title={col.label}
                          className={`w-7 h-7 rounded-full border cursor-pointer ${
                            activeColor
                              ? 'ring-2 ring-white ring-offset-2 ring-offset-[#181820] border-white'
                              : 'border-white/25'
                          }`}
                          style={{ backgroundColor: col.value }}
                        />
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {charSubTab === 'crop' && (() => {
              const currParts = resolveCharacterParts(
                selectedElement.characterId,
                selectedElement.pose,
                selectedElement.expression,
                selectedElement.parts
              );
              const currBounds = getCharacterBounds(
                currParts,
                selectedElement.crop,
                selectedElement.cropBox,
                selectedElement.pose,
                selectedElement.bodyTurn,
                selectedElement.headTurn
              );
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

      {/* ADD DRAWER (Stick Figure Characters + Custom SVG/PNG/WebP Import) */}
      {drawer === 'add' && (
        <div className="pointer-events-auto bg-[#181820] border-t-2 border-[#363644] shadow-[0_-6px_0_rgba(0,0,0,0.45)] px-4 pt-2 pb-4 max-h-[60vh] overflow-y-auto studio-scroll text-white">
          <div className="w-10 h-1 bg-white/25 mx-auto mb-3" />
          <div className="flex items-center justify-between gap-2 mb-2">
            <div>
              <span className="font-mono text-xs font-bold uppercase tracking-[0.06em] text-white">
                Nhân vật Stick (Người lớn & Trẻ con)
              </span>
            </div>
            <button
              onClick={() => setDrawer('none')}
              className="w-8 h-8 flex items-center justify-center border border-[#363644] bg-[#1c1c24] hover:bg-white hover:text-[#121214] text-white/80 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="text-[11px] text-white/55 mb-2.5">
            Phân biệt Nam/Nữ bằng nơ tóc · 70 tư thế có sẵn + kéo trực tiếp từng khớp tay, chân, đầu trên khung hình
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

          {/* Stick Figure Character Horizontal Snap Carousel */}
          <div className="flex items-stretch gap-3.5 overflow-x-auto pb-3 snap-x snap-mandatory studio-scroll">
            {CHARACTER_CATALOG.map((ch) => (
              <div
                key={ch.id}
                onClick={() => addRigCharacter(ch.id)}
                className="flex flex-col items-center shrink-0 w-24 sm:w-28 snap-start cursor-pointer active:scale-[0.98] transition-transform"
              >
                <div className="w-24 h-40 sm:w-28 sm:h-44 rounded-xl bg-white border border-black/[0.08] flex items-end justify-center mb-1.5 p-2">
                  <VectorCharacter
                    characterId={ch.id}
                    pose={ch.defaultPose}
                    parts={DEFAULT_PARTS_BY_CHARACTER[ch.id]}
                    expression="none"
                    className="w-full h-full"
                  />
                </div>
                <span className="text-xs font-bold text-white text-center truncate max-w-full">{ch.name}</span>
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

      {/* SEARCH & ASSET LIBRARY DRAWER (with Phông nền Pro, Đạo cụ, Thư viện riêng & Custom Categories!) */}
      {drawer === 'search' && (
        <div className="pointer-events-auto bg-[#181820] border-t-2 border-[#363644] shadow-[0_-6px_0_rgba(0,0,0,0.45)] px-4 pt-2 pb-4 h-[68vh] sm:h-[64vh] max-h-full flex flex-col text-white">
          <div className="w-10 h-1 bg-white/25 mx-auto mb-2.5 shrink-0" />
          <div className="flex items-center gap-2 mb-2.5 shrink-0">
            {activeCategory && libraryTab === 'assets' && (
              <button
                onClick={() => setActiveCategory(null)}
                className="h-9 px-2.5 inline-flex items-center gap-1.5 border border-[#363644] bg-[#1c1c24] hover:bg-white hover:text-[#121214] text-white font-mono text-[11px] font-bold uppercase shrink-0 cursor-pointer"
                title="Quay lại danh mục Đạo cụ"
              >
                <ArrowLeft className="w-4 h-4" />
                <span className="hidden xs:inline">Quay lại</span>
              </button>
            )}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-white/40 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm đạo cụ, bối cảnh, từ khóa ảnh đã tải..."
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

          {/* Library Tabs + Custom Categories + Add Category */}
          <div className="flex items-center gap-1 border-b border-[#2e2e38] pb-2 mb-3 overflow-x-auto shrink-0">
            {(
              [
                { id: 'all', label: 'Tất cả' },
                { id: 'templates', label: 'Bối cảnh' },
                { id: 'assets', label: 'Đạo cụ' },
                { id: 'custom', label: `Thư viện riêng (${customAssets.length})` },
                { id: 'shapes', label: 'Chữ & Thoại' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  setLibraryTab(t.id);
                  if (t.id === 'assets') {
                    setActiveCategory(null);
                  }
                  setCategoryFormMode('closed');
                  setConfirmDeleteCatId(null);
                }}
                className={`px-3 py-1.5 font-mono text-[11px] font-bold uppercase whitespace-nowrap shrink-0 transition-colors border cursor-pointer ${
                  libraryTab === t.id
                    ? 'bg-white text-[#121214] border-white'
                    : 'text-white/65 border-transparent hover:bg-[#252530] hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}

            {customCategories.map((cat) => {
              const count = uploadedAssets.filter((a) => a.category === cat.id).length;
              const isActive = libraryTab === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => {
                    setLibraryTab(cat.id);
                    setUploadCategory(cat.id);
                    setCategoryFormMode('closed');
                    setConfirmDeleteCatId(null);
                  }}
                  className={`px-3 py-1.5 font-mono text-[11px] font-bold uppercase whitespace-nowrap shrink-0 transition-colors border inline-flex items-center gap-1.5 cursor-pointer ${
                    isActive
                      ? 'bg-white text-[#121214] border-white'
                      : 'text-white/80 border-[#363644] bg-[#141418] hover:bg-[#252530] hover:text-white'
                  }`}
                >
                  <span>{cat.name}</span>
                  <span className={isActive ? 'text-[#121214]/65' : 'text-white/45'}>
                    ({count})
                  </span>
                </button>
              );
            })}

            <button
              onClick={openCreateCategoryForm}
              className="px-2.5 py-1.5 font-mono text-[11px] font-bold uppercase whitespace-nowrap shrink-0 transition-colors border border-dashed border-[#555566] text-white/75 hover:border-white hover:text-white hover:bg-[#252530] inline-flex items-center gap-1 cursor-pointer ml-1"
              title="Thêm phân loại thư viện mới"
            >
              <Plus className="w-3.5 h-3.5" />
              Thêm mục
            </button>
          </div>

          <div className="flex-1 overflow-y-auto studio-scroll space-y-3">
            {/* Notice Banner */}
            {uploadNotice && (
              <div
                className={`px-3 py-2 text-xs font-medium border flex items-center justify-between gap-2 ${
                  uploadNotice.tone === 'ok'
                    ? 'bg-emerald-950/70 text-emerald-200 border-emerald-500/40'
                    : 'bg-red-950/70 text-red-200 border-red-500/40'
                }`}
              >
                <span>{uploadNotice.text}</span>
                <button
                  onClick={() => setUploadNotice(null)}
                  className="text-current opacity-70 hover:opacity-100 cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Inline Create / Edit Category Form */}
            {categoryFormMode !== 'closed' && (
              <div className="bg-[#141418] border-2 border-white/80 shadow-[4px_4px_0_#000000] p-3.5 sm:p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-mono text-xs font-bold uppercase tracking-[0.06em] text-white">
                    {categoryFormMode === 'create'
                      ? 'Tạo phân loại thư viện mới'
                      : 'Sửa phân loại thư viện'}
                  </div>
                  <button
                    onClick={() => setCategoryFormMode('closed')}
                    className="w-7 h-7 border border-[#363644] bg-[#1c1c24] text-white/70 hover:text-white inline-flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-white/70">
                      Tên phân loại *
                    </label>
                    <input
                      type="text"
                      value={catNameInput}
                      onChange={(e) => setCatNameInput(e.target.value)}
                      placeholder="VD: Phương tiện, Hiệu ứng, Kiến trúc..."
                      className="w-full px-3 py-2 text-sm text-white placeholder:text-white/30 bg-[#121214] border border-[#363644] outline-none focus:border-white"
                      autoFocus
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-white/70">
                      Kiểu chèn vào khung hình
                    </label>
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          { id: 'overlay', label: 'Vật thể' },
                          { id: 'background', label: 'Ảnh nền' },
                          { id: 'character', label: 'Nhân vật' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setCatPlacementInput(opt.id)}
                          className={`py-2 px-1.5 border font-mono text-[10px] font-bold uppercase transition-colors cursor-pointer ${
                            catPlacementInput === opt.id
                              ? 'bg-white text-[#121214] border-white'
                              : 'bg-[#1c1c24] text-white/70 border-[#363644] hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-white/70">
                      Từ khóa tự động lập chỉ mục (cách nhau dấu phẩy)
                    </label>
                    <input
                      type="text"
                      value={catKeywordsInput}
                      onChange={(e) => setCatKeywordsInput(e.target.value)}
                      placeholder="VD: xe máy, ô tô, giao thông, phố"
                      className="w-full px-3 py-2 text-xs text-white placeholder:text-white/30 bg-[#121214] border border-[#363644] outline-none focus:border-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-white/70">
                      Mô tả ngắn (tùy chọn)
                    </label>
                    <input
                      type="text"
                      value={catDescInput}
                      onChange={(e) => setCatDescInput(e.target.value)}
                      placeholder="VD: Bộ ảnh tham khảo phương tiện đô thị"
                      className="w-full px-3 py-2 text-xs text-white placeholder:text-white/30 bg-[#121214] border border-[#363644] outline-none focus:border-white"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    onClick={() => setCategoryFormMode('closed')}
                    className="btn-ink-outline px-3.5 py-1.5 font-mono text-[11px] font-bold uppercase cursor-pointer"
                  >
                    Hủy
                  </button>
                  <button
                    onClick={handleSaveCategoryForm}
                    disabled={!catNameInput.trim()}
                    className="btn-ink-solid px-4 py-1.5 font-mono text-[11px] font-bold uppercase disabled:opacity-40 cursor-pointer"
                  >
                    {categoryFormMode === 'create' ? 'Tạo phân loại' : 'Lưu thay đổi'}
                  </button>
                </div>
              </div>
            )}

            {/* Inline Edit Uploaded Asset Metadata, Category & Tags */}
            {editingAssetId && (
              <div className="bg-[#141418] border-2 border-[#666678] shadow-[4px_4px_0_#000000] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-white inline-flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5" />
                    Sửa tên, phân loại & từ khóa ảnh
                  </div>
                  <button
                    onClick={() => setEditingAssetId(null)}
                    className="w-6 h-6 border border-[#363644] bg-[#1c1c24] text-white/70 hover:text-white inline-flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    value={assetNameInput}
                    onChange={(e) => setAssetNameInput(e.target.value)}
                    placeholder="Tên hiển thị"
                    className="px-3 py-1.5 text-xs text-white placeholder:text-white/30 bg-[#121214] border border-[#363644] outline-none focus:border-white"
                  />
                  <select
                    value={assetCategoryInput}
                    onChange={(e) => setAssetCategoryInput(e.target.value)}
                    className="px-3 py-1.5 text-xs text-white bg-[#121214] border border-[#363644] outline-none focus:border-white"
                  >
                    <option value="character">Nhân vật</option>
                    <option value="background">Bối cảnh</option>
                    <option value="prop">Đạo cụ (chung)</option>
                    {CATEGORY_META.map((m) => (
                      <option key={m.id} value={m.id}>
                        Đạo cụ · {m.label}
                      </option>
                    ))}
                    {customCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        Mục riêng · {c.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={assetTagsInput}
                    onChange={(e) => setAssetTagsInput(e.target.value)}
                    placeholder="Từ khóa cách nhau dấu phẩy..."
                    className="px-3 py-1.5 text-xs text-white placeholder:text-white/30 bg-[#121214] border border-[#363644] outline-none focus:border-white"
                  />
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    onClick={() => setEditingAssetId(null)}
                    className="btn-ink-outline px-3 py-1 font-mono text-[10px] font-bold uppercase cursor-pointer"
                  >
                    Hủy
                  </button>
                  <button
                    onClick={handleSaveAssetEdit}
                    className="btn-ink-solid px-3.5 py-1 font-mono text-[10px] font-bold uppercase cursor-pointer"
                  >
                    Lưu & lập chỉ mục
                  </button>
                </div>
              </div>
            )}

            {/* Cross-Library Search Results Banner (shown on built-in tabs other than 'all' & 'custom') */}
            {searchQuery.trim() &&
              libraryTab !== 'all' &&
              libraryTab !== 'custom' &&
              !activeCustomCategory &&
              globalIndexedMatches.length > 0 && (
                <div className="bg-[#141418] border border-[#363644] p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-white">
                      Kết quả tìm trong thư viện đã tải ({globalIndexedMatches.length})
                    </span>
                    <button
                      onClick={() => {
                        setAllFilter('all');
                        setLibraryTab('all');
                      }}
                      className="font-mono text-[10px] font-bold uppercase text-white/65 hover:text-white underline underline-offset-2 cursor-pointer"
                    >
                      Xem tất cả
                    </button>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2">
                    {globalIndexedMatches.slice(0, 12).map((item) => (
                      <button
                        key={item.id}
                        onClick={() => addCustomAssetToCanvas(item)}
                        className="flex flex-col items-center p-2 border-[1.5px] border-[#363644] hover:border-white bg-white text-center cursor-pointer"
                      >
                        <img
                          src={item.src}
                          alt={item.name}
                          className={`w-full h-14 object-contain mb-1 ${
                            item.format === 'svg' ? '' : 'mix-blend-multiply'
                          }`}
                        />
                        <span className="text-[11px] font-semibold text-[#1B1814] truncate w-full">
                          {item.name}
                        </span>
                        <span className="text-[9px] font-mono uppercase text-[#1B1814]/55 truncate w-full">
                          {getCategoryLabel(item.category)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

            {/* UNIFIED ALL-IN-ONE TAB: Tất cả (chọn nhanh mọi thứ trong 1 thư mục chung) */}
            {libraryTab === 'all' && (() => {
              const q = normalizeSearchText(searchQuery);
              const matchTerm = (text: string) =>
                !q || q.split(' ').every((t) => normalizeSearchText(text).includes(t));

              const visibleInkTpls = filteredInkTemplates.filter(
                (t) => manageBuiltIns || !hiddenBuiltInSet.has(`inktpl:${t.id}`)
              );
              const visibleTpls = TEMPLATE_CATALOG.filter(
                (t) =>
                  (manageBuiltIns || !hiddenBuiltInSet.has(`tpl:${t.id}`)) &&
                  matchTerm(`${t.name} ${t.keywords.join(' ')} ${t.category}`)
              );
              const visibleProps = PROP_CATALOG.filter(
                (p) =>
                  (manageBuiltIns || !hiddenBuiltInSet.has(`prop:${p.id}`)) &&
                  matchTerm(`${p.name} ${p.keywords.join(' ')} ${p.category}`)
              );
              const visibleRigChars = CHARACTER_CATALOG.filter((c) =>
                matchTerm(`${c.name} ${c.role} nhan vat`)
              );
              const visibleInkChars = INK_CHARACTER_CATALOG.filter((c) =>
                matchTerm(`${c.name} ${c.role} nhan vat`)
              );
              const visibleCustom = customAssets.filter((item) =>
                matchesAssetSearch(
                  item,
                  searchQuery,
                  item.category ? customCategoriesById.get(item.category) : null
                )
              );

              const showBgs = allFilter === 'all' || allFilter === 'background';
              const showChars = allFilter === 'all' || allFilter === 'character';
              const showProps =
                allFilter === 'all' ||
                allFilter === 'prop' ||
                CATEGORY_META.some((m) => m.id === allFilter);
              const showCustomOnly = allFilter === 'uploaded';
              const isCustomCatFilter = customCategories.some((c) => c.id === allFilter);

              const propList = CATEGORY_META.some((m) => m.id === allFilter)
                ? visibleProps.filter((p) => p.category === allFilter)
                : visibleProps;
              const filteredCustomForAll = visibleCustom.filter((item) => {
                const cat = item.category || 'character';
                if (allFilter === 'all' || allFilter === 'uploaded') return true;
                if (allFilter === 'background') return getCategoryPlacement(cat) === 'background';
                if (allFilter === 'character') return getCategoryPlacement(cat) === 'character';
                if (allFilter === 'prop')
                  return cat === 'prop' || CATEGORY_META.some((m) => m.id === cat);
                return cat === allFilter;
              });

              return (
                <div className="space-y-3">
                  {/* Action bar + Quick Filter Pills */}
                  <div className="flex items-center justify-between gap-2 flex-wrap bg-[#141418] border border-[#363644] px-3 py-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        onClick={() => triggerCategoryUpload(isCustomCatFilter ? allFilter : CATEGORY_META.some((m) => m.id === allFilter) ? allFilter : allFilter === 'background' ? 'background' : allFilter === 'character' ? 'character' : 'prop', true)}
                        className="btn-ink-solid inline-flex items-center gap-1 px-2.5 py-1 font-mono text-[10px] font-bold uppercase cursor-pointer"
                      >
                        <Upload className="w-3 h-3" />
                        Tải ảnh lên
                      </button>
                      <button
                        onClick={openCreateCategoryForm}
                        className="btn-ink-outline inline-flex items-center gap-1 px-2.5 py-1 font-mono text-[10px] font-bold uppercase cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        Tạo mục mới
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setManageBuiltIns((v) => !v)}
                        className={`px-2.5 py-1 border font-mono text-[10px] font-bold uppercase cursor-pointer ${
                          manageBuiltIns
                            ? 'bg-white text-[#121214] border-white'
                            : 'bg-[#1c1c24] text-white/75 border-[#363644] hover:border-white'
                        }`}
                      >
                        {manageBuiltIns ? 'Xong thêm bớt' : 'Thêm bớt mẫu'}
                      </button>
                      {hiddenBuiltInIds.length > 0 && (
                        <button
                          onClick={restoreAllBuiltIns}
                          className="px-2 py-1 border border-[#363644] bg-[#1c1c24] text-[10px] font-mono text-amber-300 hover:border-amber-300 cursor-pointer"
                        >
                          Hiện lại ({hiddenBuiltInIds.length})
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Unified filter pills */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                    {(
                      [
                        { id: 'all', label: 'Tất cả' },
                        { id: 'background', label: 'Bối cảnh' },
                        { id: 'prop', label: 'Đạo cụ' },
                        { id: 'character', label: 'Nhân vật' },
                        { id: 'uploaded', label: `Đã tải (${customAssets.length})` },
                        ...CATEGORY_META.map((m) => ({ id: m.id, label: m.label })),
                        ...customCategories.map((c) => ({ id: c.id, label: c.name })),
                      ] as { id: string; label: string }[]
                    ).map((f) => (
                      <button
                        key={f.id}
                        onClick={() => setAllFilter(f.id)}
                        className={`px-2.5 py-1 border font-mono text-[10px] font-bold uppercase whitespace-nowrap shrink-0 cursor-pointer ${
                          allFilter === f.id
                            ? 'bg-white text-[#121214] border-white'
                            : 'bg-[#1c1c24] text-white/70 border-[#363644] hover:border-white/70 hover:text-white'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  {/* Quick Text/Bubbles row when filter is all */}
                  {allFilter === 'all' && !q && (
                    <div className="grid grid-cols-4 gap-1.5">
                      <button
                        onClick={addText}
                        className="flex items-center justify-center gap-1.5 py-2 border border-[#363644] bg-[#1c1c24] hover:border-white text-[11px] font-mono font-bold uppercase text-white cursor-pointer"
                      >
                        <Type className="w-3.5 h-3.5" />
                        Chữ
                      </button>
                      <button
                        onClick={() => addBubble('speech-rect')}
                        className="flex items-center justify-center gap-1.5 py-2 border border-[#363644] bg-[#1c1c24] hover:border-white text-[11px] font-mono font-bold uppercase text-white cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        Thoại
                      </button>
                      <button
                        onClick={() => addBubble('speech-oval')}
                        className="flex items-center justify-center gap-1.5 py-2 border border-[#363644] bg-[#1c1c24] hover:border-white text-[11px] font-mono font-bold uppercase text-white cursor-pointer"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        Tròn
                      </button>
                      <button
                        onClick={() => addBubble('thought')}
                        className="flex items-center justify-center gap-1.5 py-2 border border-[#363644] bg-[#1c1c24] hover:border-white text-[11px] font-mono font-bold uppercase text-white cursor-pointer"
                      >
                        <Cloud className="w-3.5 h-3.5" />
                        Nghĩ
                      </button>
                    </div>
                  )}

                  {/* Combined Unified Asset Grid */}
                  <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2">
                    {/* Uploaded & Custom Indexed Assets */}
                    {filteredCustomForAll.map((item) => (
                      <div
                        key={`cu-${item.id}`}
                        onClick={() => addCustomAssetToCanvas(item)}
                        className="relative group flex flex-col items-center p-2 border-[1.5px] border-[#363644] hover:border-white bg-white cursor-pointer"
                      >
                        {item.source !== 'folder' && (
                          <div
                            className="absolute top-1 right-1 flex items-center gap-0.5 opacity-90 sm:opacity-0 group-hover:opacity-100"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              onClick={() => openEditAssetModal(item)}
                              title="Sửa tên, mục & từ khóa"
                              className="w-5 h-5 bg-white/95 border border-black/20 flex items-center justify-center text-[#1B1814] hover:bg-[#1B1814] hover:text-white cursor-pointer"
                            >
                              <Pencil className="w-2.5 h-2.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteUploadedAsset(item.id)}
                              title="Xóa ảnh"
                              className="w-5 h-5 bg-white/95 border border-black/20 flex items-center justify-center text-neutral-600 hover:text-red-600 cursor-pointer"
                            >
                              <X className="w-2.5 h-2.5" />
                            </button>
                          </div>
                        )}
                        <img
                          src={item.src}
                          alt={item.name}
                          className={`w-full h-14 object-contain mb-1 ${
                            item.format === 'svg' ? '' : 'mix-blend-multiply'
                          }`}
                        />
                        <span className="text-[11px] font-semibold text-[#1B1814] truncate w-full text-center">
                          {item.name}
                        </span>
                        <span className="text-[9px] font-mono uppercase text-[#1B1814]/55 truncate w-full text-center">
                          {getCategoryLabel(item.category)}
                        </span>
                      </div>
                    ))}

                    {/* Stick Figure Characters */}
                    {!showCustomOnly &&
                      !isCustomCatFilter &&
                      showChars &&
                      visibleRigChars.map((ch) => (
                        <button
                          key={`rig-${ch.id}`}
                          onClick={() => addRigCharacter(ch.id)}
                          className="flex flex-col items-center p-2 border-[1.5px] border-[#363644] hover:border-white bg-white cursor-pointer"
                        >
                          <div className="w-12 h-14 flex items-center justify-center mb-1">
                            <VectorCharacter
                              characterId={ch.id}
                              pose={ch.defaultPose}
                              parts={DEFAULT_PARTS_BY_CHARACTER[ch.id]}
                              expression="none"
                              className="w-full h-full"
                            />
                          </div>
                          <span className="text-[11px] font-semibold text-[#1B1814] truncate w-full text-center">
                            {ch.name}
                          </span>
                          <span className="text-[9px] font-mono uppercase text-[#1B1814]/55 truncate w-full text-center">
                            {ch.id.includes('female') ? 'Stick · Có nơ' : 'Stick · Không nơ'}
                          </span>
                        </button>
                      ))}

                    {/* Ink & Vector Backgrounds */}
                    {!showCustomOnly &&
                      !isCustomCatFilter &&
                      showBgs &&
                      visibleInkTpls.map((tpl) => {
                        const key = `inktpl:${tpl.id}`;
                        const isHidden = hiddenBuiltInSet.has(key);
                        return (
                          <div
                            key={key}
                            onClick={() => (manageBuiltIns ? toggleHiddenBuiltIn(key) : addInkTemplate(tpl))}
                            className={`relative flex flex-col items-center p-2 border-[1.5px] border-[#363644] hover:border-white bg-white cursor-pointer ${
                              isHidden ? 'opacity-45' : ''
                            }`}
                          >
                            {manageBuiltIns && (
                              <span className="absolute top-1 right-1 px-1.5 py-0.5 bg-[#1B1814] text-white font-mono text-[9px] font-bold uppercase z-10">
                                {isHidden ? 'Hiện' : 'Ẩn'}
                              </span>
                            )}
                            <img src={tpl.src} alt={tpl.name} className="w-full h-14 object-cover mb-1" />
                            <span className="text-[11px] font-semibold text-[#1B1814] truncate w-full text-center">
                              {tpl.name}
                            </span>
                            <span className="text-[9px] font-mono uppercase text-[#1B1814]/55">Bối cảnh</span>
                          </div>
                        );
                      })}

                    {!showCustomOnly &&
                      !isCustomCatFilter &&
                      showBgs &&
                      visibleTpls.map((tpl) => {
                        const key = `tpl:${tpl.id}`;
                        const isHidden = hiddenBuiltInSet.has(key);
                        return (
                          <div
                            key={key}
                            onClick={() => (manageBuiltIns ? toggleHiddenBuiltIn(key) : addTemplate(tpl.id))}
                            className={`relative flex flex-col items-center p-2 border-[1.5px] border-[#363644] hover:border-white bg-white cursor-pointer ${
                              isHidden ? 'opacity-45' : ''
                            }`}
                          >
                            {manageBuiltIns && (
                              <span className="absolute top-1 right-1 px-1.5 py-0.5 bg-[#1B1814] text-white font-mono text-[9px] font-bold uppercase z-10">
                                {isHidden ? 'Hiện' : 'Ẩn'}
                              </span>
                            )}
                            <div className="w-full h-14 mb-1 overflow-hidden">
                              <VectorTemplateSvg templateId={tpl.id} className="w-full h-full" />
                            </div>
                            <span className="text-[11px] font-semibold text-[#1B1814] truncate w-full text-center">
                              {tpl.name}
                            </span>
                            <span className="text-[9px] font-mono uppercase text-[#1B1814]/55">Bối cảnh</span>
                          </div>
                        );
                      })}

                    {/* Vector Props */}
                    {!showCustomOnly &&
                      !isCustomCatFilter &&
                      showProps &&
                      propList.map((prop) => {
                        const key = `prop:${prop.id}`;
                        const isHidden = hiddenBuiltInSet.has(key);
                        return (
                          <div
                            key={key}
                            onClick={() => (manageBuiltIns ? toggleHiddenBuiltIn(key) : addProp(prop.id))}
                            className={`relative flex flex-col items-center p-2 border-[1.5px] border-[#363644] hover:border-white bg-white cursor-pointer ${
                              isHidden ? 'opacity-45' : ''
                            }`}
                          >
                            {manageBuiltIns && (
                              <span className="absolute top-1 right-1 px-1.5 py-0.5 bg-[#1B1814] text-white font-mono text-[9px] font-bold uppercase z-10">
                                {isHidden ? 'Hiện' : 'Ẩn'}
                              </span>
                            )}
                            <div className="w-12 h-14 flex items-center justify-center mb-1">
                              <VectorPropSvg propId={prop.id} className="max-w-full max-h-full" />
                            </div>
                            <span className="text-[11px] font-semibold text-[#1B1814] truncate w-full text-center">
                              {prop.name}
                            </span>
                            <span className="text-[9px] font-mono uppercase text-[#1B1814]/55">
                              {getCategoryLabel(prop.category)}
                            </span>
                          </div>
                        );
                      })}
                  </div>
                </div>
              );
            })()}

            {/* BUILT-IN TAB: Bối cảnh */}
            {libraryTab === 'templates' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 flex-wrap bg-[#141418] border border-[#363644] px-3 py-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      onClick={() => triggerCategoryUpload('background', true)}
                      className="btn-ink-solid inline-flex items-center gap-1 px-2.5 py-1 font-mono text-[10px] font-bold uppercase cursor-pointer"
                    >
                      <Upload className="w-3 h-3" />
                      Bổ sung ảnh bối cảnh
                    </button>
                    <button
                      onClick={openCreateCategoryForm}
                      className="btn-ink-outline inline-flex items-center gap-1 px-2.5 py-1 font-mono text-[10px] font-bold uppercase cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      Tạo mục mới
                    </button>
                  </div>
                  <button
                    onClick={() => setManageBuiltIns((v) => !v)}
                    className={`px-2.5 py-1 border font-mono text-[10px] font-bold uppercase cursor-pointer ${
                      manageBuiltIns
                        ? 'bg-white text-[#121214] border-white'
                        : 'bg-[#1c1c24] text-white/75 border-[#363644] hover:border-white'
                    }`}
                  >
                    {manageBuiltIns ? 'Xong thêm bớt' : 'Thêm bớt mẫu'}
                  </button>
                </div>

                {filteredBackgroundAssets.length > 0 && (
                  <div className="space-y-2">
                    <div className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-white/60">
                      Bối cảnh từ thư mục & tải lên ({filteredBackgroundAssets.length})
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {filteredBackgroundAssets.map((bg) => (
                        <div
                          key={bg.id}
                          onClick={() => addCustomAssetToCanvas(bg)}
                          className="relative group border-[1.5px] border-[#363644] hover:border-white overflow-hidden bg-white text-left transition-all cursor-pointer"
                        >
                          <div className="aspect-video w-full bg-white">
                            <img
                              src={bg.src}
                              alt={bg.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <span className="absolute top-2 left-2 px-2 py-0.5 font-mono text-[10px] font-bold uppercase bg-[#1B1814] text-white">
                            {bg.source === 'folder' ? 'Thư mục' : getCategoryLabel(bg.category)}
                          </span>
                          {bg.source !== 'folder' && (
                            <div
                              className="absolute top-2 right-2 flex items-center gap-1 opacity-90 sm:opacity-0 group-hover:opacity-100"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                onClick={() => openEditAssetModal(bg)}
                                title="Sửa tên, mục & từ khóa"
                                className="w-7 h-7 bg-white/95 border border-black/20 flex items-center justify-center text-[#1B1814] hover:bg-[#1B1814] hover:text-white cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteUploadedAsset(bg.id)}
                                title="Xóa bối cảnh"
                                className="w-7 h-7 bg-white/95 border border-black/20 flex items-center justify-center text-neutral-600 hover:text-red-600 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                          <div className="px-3 py-2 text-xs font-semibold text-[#1B1814] border-t border-[#1B1814]/15 truncate">
                            {bg.name}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {filteredInkTemplates.filter((t) => manageBuiltIns || !hiddenBuiltInSet.has(`inktpl:${t.id}`)).length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {filteredInkTemplates
                      .filter((t) => manageBuiltIns || !hiddenBuiltInSet.has(`inktpl:${t.id}`))
                      .map((tpl) => {
                        const key = `inktpl:${tpl.id}`;
                        const isHidden = hiddenBuiltInSet.has(key);
                        return (
                          <button
                            key={tpl.id}
                            onClick={() => (manageBuiltIns ? toggleHiddenBuiltIn(key) : addInkTemplate(tpl))}
                            className={`relative border-[1.5px] border-[#363644] hover:border-white overflow-hidden bg-white text-left transition-all cursor-pointer ${
                              isHidden ? 'opacity-45' : ''
                            }`}
                          >
                            <div className="aspect-video w-full bg-white">
                              <img
                                src={tpl.src}
                                alt={tpl.name}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <span className="absolute top-2 left-2 px-2 py-0.5 font-mono text-[10px] font-bold uppercase bg-[#1B1814] text-white">
                              {manageBuiltIns ? (isHidden ? 'Nhấn để hiện lại' : 'Nhấn để ẩn') : 'Ảnh nền nét mực'}
                            </span>
                            <div className="px-3 py-2 text-xs font-semibold text-[#1B1814] border-t border-[#1B1814]/15">
                              {tpl.name}
                            </div>
                          </button>
                        );
                      })}
                  </div>
                )}
                {filteredTemplates.filter((t) => manageBuiltIns || !hiddenBuiltInSet.has(`tpl:${t.id}`)).length > 0 && (
                  <>
                    <div className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-white/60">
                      Mẫu bối cảnh cơ bản
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {filteredTemplates
                        .filter((t) => manageBuiltIns || !hiddenBuiltInSet.has(`tpl:${t.id}`))
                        .map((tpl) => {
                          const key = `tpl:${tpl.id}`;
                          const isHidden = hiddenBuiltInSet.has(key);
                          return (
                            <button
                              key={tpl.id}
                              onClick={() => (manageBuiltIns ? toggleHiddenBuiltIn(key) : addTemplate(tpl.id))}
                              className={`relative border-[1.5px] border-[#363644] hover:border-white overflow-hidden bg-white text-left cursor-pointer ${
                                isHidden ? 'opacity-45' : ''
                              }`}
                            >
                              {manageBuiltIns && (
                                <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 bg-[#1B1814] text-white font-mono text-[9px] font-bold uppercase z-10">
                                  {isHidden ? 'Hiện' : 'Ẩn'}
                                </span>
                              )}
                              <div className="aspect-video w-full">
                                <VectorTemplateSvg templateId={tpl.id} className="w-full h-full" />
                              </div>
                              <div className="px-2.5 py-1.5 text-xs font-medium text-[#1B1814] border-t border-black/[0.08] truncate">
                                {tpl.name}
                              </div>
                            </button>
                          );
                        })}
                    </div>
                  </>
                )}
                {searchQuery.trim() &&
                  filteredBackgroundAssets.length === 0 &&
                  filteredInkTemplates.length === 0 &&
                  filteredTemplates.length === 0 && (
                    <div className="py-8 text-center text-xs text-white/45">
                      Không tìm thấy bối cảnh nào khớp với &ldquo;{searchQuery}&rdquo;.
                    </div>
                  )}
              </div>
            )}

            {/* BUILT-IN TAB: Đạo cụ OVERVIEW */}
            {libraryTab === 'assets' && !activeCategory && !searchQuery.trim() && (
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-2 flex-wrap bg-[#141418] border border-[#363644] px-3 py-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      onClick={() => triggerCategoryUpload('prop', true)}
                      className="btn-ink-solid inline-flex items-center gap-1 px-2.5 py-1 font-mono text-[10px] font-bold uppercase cursor-pointer"
                    >
                      <Upload className="w-3 h-3" />
                      Bổ sung ảnh đạo cụ
                    </button>
                    <button
                      onClick={openCreateCategoryForm}
                      className="btn-ink-outline inline-flex items-center gap-1 px-2.5 py-1 font-mono text-[10px] font-bold uppercase cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      Tạo mục mới
                    </button>
                  </div>
                  <button
                    onClick={() => setLibraryTab('all')}
                    className="px-2.5 py-1 border border-[#363644] bg-[#1c1c24] hover:border-white font-mono text-[10px] font-bold uppercase text-white cursor-pointer"
                  >
                    Xem tất cả trong 1 bảng
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {CATEGORY_META.map((cat) => {
                    const previewProps = PROP_CATALOG.filter((p) => p.category === cat.id).slice(0, 3);
                    const uploadedInSub = uploadedAssets.filter((a) => a.category === cat.id).length;
                    const count =
                      PROP_CATALOG.filter((p) => p.category === cat.id).length +
                      TEMPLATE_CATALOG.filter((t) => t.category === cat.id).length +
                      uploadedInSub;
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

                  {customCategories
                    .filter((c) => c.placement === 'overlay')
                    .map((cat) => {
                      const items = uploadedAssets.filter((a) => a.category === cat.id);
                      return (
                        <button
                          key={cat.id}
                          onClick={() => {
                            setLibraryTab(cat.id);
                            setUploadCategory(cat.id);
                          }}
                          className="flex flex-col items-center justify-between p-3 border-[1.5px] border-dashed border-[#555566] hover:border-white bg-[#141418] text-white text-center cursor-pointer"
                        >
                          <div className="w-full h-20 flex items-center justify-center gap-1.5 mb-2 overflow-hidden">
                            {items.length > 0 ? (
                              items.slice(0, 2).map((it) => (
                                <img
                                  key={it.id}
                                  src={it.src}
                                  alt={it.name}
                                  className="w-12 h-14 object-contain bg-white p-0.5"
                                />
                              ))
                            ) : (
                              <FolderPlus className="w-7 h-7 text-white/40" />
                            )}
                          </div>
                          <span className="text-xs font-bold text-white truncate max-w-full">{cat.name}</span>
                          <span className="text-[11px] text-white/60 mt-0.5 tabular-nums">{items.length} ảnh</span>
                        </button>
                      );
                    })}
                </div>

                {filteredPropCustomAssets.length > 0 && (
                  <div className="space-y-2">
                    <div className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-white/60">
                      Đạo cụ đã tải lên ({filteredPropCustomAssets.length})
                    </div>
                    <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2">
                      {filteredPropCustomAssets.map((item) => (
                        <div
                          key={item.id}
                          onClick={() => addCustomAssetToCanvas(item)}
                          className="relative group flex flex-col items-center p-2 border-[1.5px] border-[#363644] hover:border-white bg-white cursor-pointer"
                        >
                          {item.source !== 'folder' && (
                            <div
                              className="absolute top-1 right-1 flex items-center gap-0.5 opacity-90 sm:opacity-0 group-hover:opacity-100"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                onClick={() => openEditAssetModal(item)}
                                title="Sửa tên, mục & từ khóa"
                                className="w-5 h-5 bg-white/95 border border-black/20 flex items-center justify-center text-[#1B1814] hover:bg-[#1B1814] hover:text-white cursor-pointer"
                              >
                                <Pencil className="w-2.5 h-2.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteUploadedAsset(item.id)}
                                title="Xóa"
                                className="w-5 h-5 bg-white/95 border border-black/20 flex items-center justify-center text-neutral-600 hover:text-red-600 cursor-pointer"
                              >
                                <X className="w-2.5 h-2.5" />
                              </button>
                            </div>
                          )}
                          <img
                            src={item.src}
                            alt={item.name}
                            className={`w-full h-14 object-contain mb-1 ${
                              item.format === 'svg' ? '' : 'mix-blend-multiply'
                            }`}
                          />
                          <span className="text-[11px] text-[#1B1814] text-center leading-tight line-clamp-2 w-full">
                            {item.name}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* BUILT-IN TAB: Đạo cụ SUBCATEGORY OR SEARCH */}
            {libraryTab === 'assets' && (activeCategory || searchQuery.trim()) && (
              <div className="space-y-3">
                {/* Explicit Back + Category Controls + Quick Switcher */}
                <div className="bg-[#141418] border border-[#363644] p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 min-w-0">
                      <button
                        onClick={() => setActiveCategory(null)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 border border-white bg-white text-[#121214] font-mono text-[10px] font-bold uppercase shrink-0 cursor-pointer"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        Quay lại
                      </button>
                      <span className="text-xs sm:text-sm font-bold text-white truncate">
                        {activeCategory
                          ? CATEGORY_META.find((c) => c.id === activeCategory)?.label
                          : 'Kết quả đạo cụ'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        onClick={() => triggerCategoryUpload(activeCategory || 'prop', true)}
                        className="btn-ink-solid inline-flex items-center gap-1 px-2.5 py-1 font-mono text-[10px] font-bold uppercase cursor-pointer"
                      >
                        <Upload className="w-3 h-3" />
                        Bổ sung ảnh
                      </button>
                      <button
                        onClick={openCreateCategoryForm}
                        className="btn-ink-outline inline-flex items-center gap-1 px-2.5 py-1 font-mono text-[10px] font-bold uppercase cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        Tạo mục mới
                      </button>
                      <button
                        onClick={() => setManageBuiltIns((v) => !v)}
                        className={`px-2 py-1 border font-mono text-[10px] font-bold uppercase cursor-pointer ${
                          manageBuiltIns
                            ? 'bg-white text-[#121214] border-white'
                            : 'bg-[#1c1c24] text-white/75 border-[#363644] hover:border-white'
                        }`}
                      >
                        {manageBuiltIns ? 'Xong' : 'Thêm bớt'}
                      </button>
                    </div>
                  </div>

                  {/* Quick Switcher across all Đạo cụ categories */}
                  <div className="flex items-center gap-1 overflow-x-auto pt-1">
                    <button
                      onClick={() => setLibraryTab('all')}
                      className="px-2 py-1 border border-[#363644] bg-[#1c1c24] text-white/75 hover:border-white hover:text-white font-mono text-[10px] font-bold uppercase whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Tất cả
                    </button>
                    <button
                      onClick={() => setActiveCategory(null)}
                      className={`px-2 py-1 border font-mono text-[10px] font-bold uppercase whitespace-nowrap shrink-0 cursor-pointer ${
                        !activeCategory
                          ? 'bg-white text-[#121214] border-white'
                          : 'border-[#363644] bg-[#1c1c24] text-white/75 hover:border-white'
                      }`}
                    >
                      Danh mục
                    </button>
                    {CATEGORY_META.map((cat) => (
                      <button
                        key={cat.id}
                        onClick={() => setActiveCategory(cat.id)}
                        className={`px-2 py-1 border font-mono text-[10px] font-bold uppercase whitespace-nowrap shrink-0 cursor-pointer ${
                          activeCategory === cat.id
                            ? 'bg-white text-[#121214] border-white'
                            : 'border-[#363644] bg-[#1c1c24] text-white/75 hover:border-white hover:text-white'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredTemplates.filter((t) => manageBuiltIns || !hiddenBuiltInSet.has(`tpl:${t.id}`)).length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {filteredTemplates
                      .filter((t) => manageBuiltIns || !hiddenBuiltInSet.has(`tpl:${t.id}`))
                      .map((tpl) => {
                        const key = `tpl:${tpl.id}`;
                        const isHidden = hiddenBuiltInSet.has(key);
                        return (
                          <button
                            key={tpl.id}
                            onClick={() => (manageBuiltIns ? toggleHiddenBuiltIn(key) : addTemplate(tpl.id))}
                            className={`relative border-[1.5px] border-[#363644] hover:border-white overflow-hidden bg-white text-left cursor-pointer ${
                              isHidden ? 'opacity-45' : ''
                            }`}
                          >
                            {manageBuiltIns && (
                              <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 bg-[#1B1814] text-white font-mono text-[9px] font-bold uppercase z-10">
                                {isHidden ? 'Hiện' : 'Ẩn'}
                              </span>
                            )}
                            <div className="aspect-video w-full">
                              <VectorTemplateSvg templateId={tpl.id} className="w-full h-full" />
                            </div>
                            <div className="px-2 py-1 text-[11px] font-medium text-[#1B1814] truncate">{tpl.name}</div>
                          </button>
                        );
                      })}
                  </div>
                )}

                <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2">
                  {/* Uploaded images inside this subcategory */}
                  {filteredPropCustomAssets.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => addCustomAssetToCanvas(item)}
                      className="relative group flex flex-col items-center p-2.5 border-[1.5px] border-[#363644] hover:border-white bg-white cursor-pointer"
                    >
                      {item.source !== 'folder' && (
                        <div
                          className="absolute top-1 right-1 flex items-center gap-0.5 opacity-90 sm:opacity-0 group-hover:opacity-100"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            onClick={() => openEditAssetModal(item)}
                            title="Sửa tên, mục & từ khóa"
                            className="w-5 h-5 bg-white/95 border border-black/20 flex items-center justify-center text-[#1B1814] hover:bg-[#1B1814] hover:text-white cursor-pointer"
                          >
                            <Pencil className="w-2.5 h-2.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteUploadedAsset(item.id)}
                            title="Xóa"
                            className="w-5 h-5 bg-white/95 border border-black/20 flex items-center justify-center text-neutral-600 hover:text-red-600 cursor-pointer"
                          >
                            <X className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      )}
                      <img
                        src={item.src}
                        alt={item.name}
                        className={`w-14 h-14 object-contain mb-1 ${
                          item.format === 'svg' ? '' : 'mix-blend-multiply'
                        }`}
                      />
                      <span className="text-[11px] text-[#1B1814] text-center leading-tight line-clamp-2 w-full">
                        {item.name}
                      </span>
                    </div>
                  ))}

                  {/* Built-in props in this subcategory */}
                  {filteredProps
                    .filter((p) => manageBuiltIns || !hiddenBuiltInSet.has(`prop:${p.id}`))
                    .map((prop) => {
                      const key = `prop:${prop.id}`;
                      const isHidden = hiddenBuiltInSet.has(key);
                      return (
                        <button
                          key={prop.id}
                          onClick={() => (manageBuiltIns ? toggleHiddenBuiltIn(key) : addProp(prop.id))}
                          className={`relative flex flex-col items-center p-2.5 border-[1.5px] border-[#363644] hover:border-white bg-white cursor-pointer ${
                            isHidden ? 'opacity-45' : ''
                          }`}
                        >
                          {manageBuiltIns && (
                            <span className="absolute top-1 right-1 px-1.5 py-0.5 bg-[#1B1814] text-white font-mono text-[9px] font-bold uppercase z-10">
                              {isHidden ? 'Hiện' : 'Ẩn'}
                            </span>
                          )}
                          <div className="w-14 h-14 flex items-center justify-center mb-1">
                            <VectorPropSvg propId={prop.id} className="max-w-full max-h-full" />
                          </div>
                          <span className="text-[11px] text-[#1B1814] text-center leading-tight line-clamp-2">
                            {prop.name}
                          </span>
                        </button>
                      );
                    })}
                </div>
              </div>
            )}

            {/* BUILT-IN TAB: Thư viện riêng */}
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
                    await importFilesIntoLibrary(
                      files,
                      uploadCategory,
                      Boolean(
                        customCategoriesById.get(uploadCategory) ||
                          CATEGORY_META.some((c) => c.id === uploadCategory)
                      )
                    );
                  }}
                  className={`w-full p-4 border-2 border-dashed flex flex-col items-center justify-center gap-2.5 text-center transition-colors ${
                    isDraggingAssets
                      ? 'border-white bg-[#252530] text-white'
                      : 'border-[#444455] bg-[#121214] text-white'
                  }`}
                >
                  <div className="flex items-center gap-1.5 flex-wrap justify-center">
                    <span className="font-mono text-[10px] uppercase text-white/60">Lưu vào mục:</span>
                    <select
                      value={uploadCategory}
                      onChange={(e) => setUploadCategory(e.target.value)}
                      className="px-2.5 py-1.5 bg-[#181820] border border-[#363644] font-mono text-[11px] font-bold uppercase text-white outline-none focus:border-white cursor-pointer"
                    >
                      <option value="character">Nhân vật</option>
                      <option value="background">Bối cảnh</option>
                      <option value="prop">Đạo cụ (chung)</option>
                      {CATEGORY_META.map((m) => (
                        <option key={m.id} value={m.id}>
                          Đạo cụ · {m.label}
                        </option>
                      ))}
                      {customCategories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="text-xs text-white/60">
                    Kéo thả tệp ảnh (.svg, .png, .webp, .jpg) — ứng dụng tự động quét và lập chỉ mục tìm kiếm
                  </div>
                  <div className="flex items-center gap-2 flex-wrap justify-center">
                    <button
                      onClick={() => customPackInputRef.current?.click()}
                      disabled={isIndexingAssets}
                      className="btn-ink-solid inline-flex items-center gap-1.5 px-3.5 py-2 font-mono text-[11px] font-bold uppercase cursor-pointer disabled:opacity-50"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      {isIndexingAssets ? 'Đang quét...' : 'Chọn tệp ảnh từ máy'}
                    </button>
                    <button
                      onClick={() => customFolderInputRef.current?.click()}
                      disabled={isIndexingAssets}
                      className="btn-ink-outline inline-flex items-center gap-1.5 px-3.5 py-2 font-mono text-[11px] font-bold uppercase cursor-pointer disabled:opacity-50"
                    >
                      <FolderPlus className="w-3.5 h-3.5" />
                      Chọn cả thư mục
                    </button>
                  </div>
                </div>

                {customAssets.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                      {(
                        [
                          { id: 'all', label: `Tất cả (${customAssets.length})` },
                          { id: 'character', label: 'Nhân vật' },
                          { id: 'background', label: 'Bối cảnh' },
                          { id: 'prop', label: 'Đạo cụ' },
                          ...CATEGORY_META.filter((m) =>
                            customAssets.some((a) => a.category === m.id)
                          ).map((m) => ({ id: m.id, label: m.label })),
                          ...customCategories.map((c) => ({ id: c.id, label: c.name })),
                        ] as { id: 'all' | CustomAssetCategory; label: string }[]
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
                      <div className="py-6 text-center text-xs text-white/45">
                        Không có tài nguyên nào khớp với bộ lọc hiện tại.
                      </div>
                    ) : (
                      <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                        {filteredCustomAssets.map((item) => (
                          <div
                            key={item.id}
                            className="relative group border-[1.5px] border-[#363644] hover:border-white p-2 bg-white flex flex-col items-center cursor-pointer"
                            onClick={() => addCustomAssetToCanvas(item)}
                          >
                            {item.source === 'folder' ? (
                              <span
                                title="Tự động quét từ thư mục src/assets/library"
                                className="absolute top-1.5 left-1.5 w-5 h-5 bg-neutral-100 border border-black/15 flex items-center justify-center text-neutral-600"
                              >
                                <Folder className="w-2.5 h-2.5" />
                              </span>
                            ) : (
                              <div
                                className="absolute top-1 right-1 flex items-center gap-1 opacity-90 sm:opacity-0 group-hover:opacity-100 transition-opacity"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  onClick={() => openEditAssetModal(item)}
                                  title="Sửa tên & từ khóa"
                                  className="w-6 h-6 bg-white/95 border border-black/20 flex items-center justify-center text-[#1B1814] hover:bg-[#1B1814] hover:text-white cursor-pointer"
                                >
                                  <Pencil className="w-3 h-3" />
                                </button>
                                <button
                                  onClick={() => handleDeleteUploadedAsset(item.id)}
                                  title="Xóa khỏi thư viện"
                                  className="w-6 h-6 bg-white/95 border border-black/20 flex items-center justify-center text-neutral-600 hover:text-red-600 cursor-pointer"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            )}
                            <img
                              src={item.src}
                              alt={item.name}
                              className={`w-full h-24 object-contain mb-1.5 ${
                                item.format === 'svg' ? '' : 'mix-blend-multiply'
                              }`}
                            />
                            <span className="text-[11px] font-semibold text-[#1B1814] truncate w-full text-center">
                              {item.name}
                            </span>
                            <span className="text-[10px] text-[#1B1814]/55 truncate w-full text-center">
                              {item.group ? item.group : getCategoryLabel(item.category)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* USER-CREATED CUSTOM CATEGORY TAB */}
            {activeCustomCategory && (
              <div className="space-y-3.5">
                {/* Category header with Edit, Re-scan Index, Delete */}
                <div className="bg-[#141418] border border-[#363644] px-3.5 py-2.5 flex items-start sm:items-center justify-between gap-3 flex-col sm:flex-row">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-serif text-base font-semibold text-white">
                        {activeCustomCategory.name}
                      </span>
                      <span className="px-1.5 py-0.5 border border-[#444455] bg-[#1c1c24] font-mono text-[9px] font-bold uppercase text-white/75">
                        {activeCustomCategory.placement === 'background'
                          ? 'Ảnh nền'
                          : activeCustomCategory.placement === 'character'
                            ? 'Nhân vật'
                            : 'Vật thể'}
                      </span>
                      <span className="font-mono text-[10px] text-white/50 tabular-nums">
                        {activeCategoryAssets.length} ảnh đã lập chỉ mục
                      </span>
                    </div>
                    {(activeCustomCategory.description ||
                      (activeCustomCategory.keywords && activeCustomCategory.keywords.length > 0)) && (
                      <p className="text-[11px] text-white/55 mt-0.5 truncate">
                        {activeCustomCategory.description}
                        {activeCustomCategory.description &&
                        activeCustomCategory.keywords &&
                        activeCustomCategory.keywords.length > 0
                          ? ' · '
                          : ''}
                        {activeCustomCategory.keywords && activeCustomCategory.keywords.length > 0
                          ? `Từ khóa: ${activeCustomCategory.keywords.join(', ')}`
                          : ''}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                    <button
                      onClick={() => openEditCategoryForm(activeCustomCategory)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#1c1c24] border border-[#363644] font-mono text-[10px] font-bold uppercase text-white/85 hover:border-white hover:text-white cursor-pointer"
                      title="Sửa tên, mô tả và từ khóa phân loại"
                    >
                      <Pencil className="w-3 h-3" />
                      Sửa mục
                    </button>
                    <button
                      onClick={() => handleRescanCategoryIndex(activeCustomCategory)}
                      disabled={isIndexingAssets}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#1c1c24] border border-[#363644] font-mono text-[10px] font-bold uppercase text-white/85 hover:border-white hover:text-white disabled:opacity-40 cursor-pointer"
                      title="Quét lại và cập nhật chỉ mục tìm kiếm cho tất cả ảnh trong mục này"
                    >
                      <RefreshCw className={`w-3 h-3 ${isIndexingAssets ? 'animate-spin' : ''}`} />
                      Quét lại
                    </button>
                    <button
                      onClick={() =>
                        setConfirmDeleteCatId((cur) =>
                          cur === activeCustomCategory.id ? null : activeCustomCategory.id
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#1c1c24] border border-[#363644] font-mono text-[10px] font-bold uppercase text-red-300 hover:border-red-400 hover:text-red-200 cursor-pointer"
                      title="Xóa phân loại"
                    >
                      <Trash2 className="w-3 h-3" />
                      Xóa
                    </button>
                  </div>
                </div>

                {/* Inline Confirm Delete Category */}
                {confirmDeleteCatId === activeCustomCategory.id && (
                  <div className="bg-red-950/50 border border-red-500/50 px-3.5 py-3 flex items-center justify-between gap-3 flex-wrap text-xs text-red-100">
                    <span>
                      Xóa phân loại <strong>&ldquo;{activeCustomCategory.name}&rdquo;</strong>
                      {activeCategoryAssets.length > 0
                        ? ` (${activeCategoryAssets.length} ảnh bên trong)?`
                        : '?'}
                    </span>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        onClick={() => setConfirmDeleteCatId(null)}
                        className="px-2.5 py-1 border border-white/25 bg-[#1c1c24] font-mono text-[10px] font-bold uppercase text-white cursor-pointer"
                      >
                        Hủy
                      </button>
                      {activeCategoryAssets.length > 0 && (
                        <button
                          onClick={() => handleDeleteCustomCategory(activeCustomCategory.id, false)}
                          className="px-2.5 py-1 border border-white/40 bg-white text-[#121214] font-mono text-[10px] font-bold uppercase cursor-pointer"
                        >
                          Xóa mục, giữ ảnh
                        </button>
                      )}
                      <button
                        onClick={() => handleDeleteCustomCategory(activeCustomCategory.id, true)}
                        className="px-2.5 py-1 border border-red-400 bg-red-600 text-white font-mono text-[10px] font-bold uppercase cursor-pointer"
                      >
                        {activeCategoryAssets.length > 0 ? 'Xóa tất cả' : 'Xóa mục'}
                      </button>
                    </div>
                  </div>
                )}

                {/* Per-Category Upload Dropzone */}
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
                    await importFilesIntoLibrary(files, activeCustomCategory.id, true);
                  }}
                  className={`w-full p-4 border-2 border-dashed flex flex-col items-center justify-center gap-2 text-center transition-colors ${
                    isDraggingAssets
                      ? 'border-white bg-[#252530]'
                      : 'border-[#444455] bg-[#121214]'
                  }`}
                >
                  <div className="text-xs text-white/75 font-medium">
                    Tải ảnh thuộc chủ đề <strong className="text-white">{activeCustomCategory.name}</strong> lên đây
                  </div>
                  <div className="text-[11px] text-white/50">
                    Hỗ trợ .svg, .png, .webp, .jpg — tự động quét tên tệp, kích thước, nội dung SVG và lập chỉ mục tìm kiếm
                  </div>
                  <div className="flex items-center gap-2 flex-wrap justify-center pt-1">
                    <button
                      onClick={() => {
                        setUploadCategory(activeCustomCategory.id);
                        customPackInputRef.current?.click();
                      }}
                      disabled={isIndexingAssets}
                      className="btn-ink-solid inline-flex items-center gap-1.5 px-3.5 py-2 font-mono text-[11px] font-bold uppercase cursor-pointer disabled:opacity-50"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      {isIndexingAssets ? 'Đang quét chỉ mục...' : 'Tải ảnh lên'}
                    </button>
                    <button
                      onClick={() => {
                        setUploadCategory(activeCustomCategory.id);
                        customFolderInputRef.current?.click();
                      }}
                      disabled={isIndexingAssets}
                      className="btn-ink-outline inline-flex items-center gap-1.5 px-3.5 py-2 font-mono text-[11px] font-bold uppercase cursor-pointer disabled:opacity-50"
                    >
                      <FolderPlus className="w-3.5 h-3.5" />
                      Tải cả thư mục
                    </button>
                  </div>
                </div>

                {/* Indexed Images Grid for this Custom Category */}
                {filteredActiveCategoryAssets.length === 0 ? (
                  <div className="py-8 text-center space-y-2 text-xs text-white/45">
                    {searchQuery.trim() ? (
                      <>
                        <div>
                          Không tìm thấy ảnh nào trong &ldquo;{activeCustomCategory.name}&rdquo; khớp với &ldquo;{searchQuery}&rdquo;.
                        </div>
                        <button
                          onClick={() => {
                            setCustomFilter('all');
                            setLibraryTab('custom');
                          }}
                          className="font-mono text-[11px] font-bold uppercase text-white underline underline-offset-4 cursor-pointer"
                        >
                          Tìm trong tất cả mục
                        </button>
                      </>
                    ) : (
                      <span>Chưa có ảnh nào trong mục này. Hãy tải ảnh lên ở khung phía trên!</span>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
                    {filteredActiveCategoryAssets.map((item) => (
                      <div
                        key={item.id}
                        className="relative group border-[1.5px] border-[#363644] hover:border-white p-2 bg-white flex flex-col items-center cursor-pointer"
                        onClick={() => addCustomAssetToCanvas(item)}
                      >
                        <div
                          className="absolute top-1 right-1 flex items-center gap-1 opacity-90 sm:opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            onClick={() => openEditAssetModal(item)}
                            title="Sửa tên & từ khóa"
                            className="w-6 h-6 bg-white/95 border border-black/20 flex items-center justify-center text-[#1B1814] hover:bg-[#1B1814] hover:text-white cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => handleDeleteUploadedAsset(item.id)}
                            title="Xóa ảnh"
                            className="w-6 h-6 bg-white/95 border border-black/20 flex items-center justify-center text-neutral-600 hover:text-red-600 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>

                        <img
                          src={item.src}
                          alt={item.name}
                          className={`w-full h-24 mb-1.5 ${
                            activeCustomCategory.placement === 'background'
                              ? 'object-cover'
                              : `object-contain ${item.format === 'svg' ? '' : 'mix-blend-multiply'}`
                          }`}
                        />
                        <span className="text-[11px] font-semibold text-[#1B1814] truncate w-full text-center">
                          {item.name}
                        </span>
                        <span className="font-mono text-[9px] uppercase text-[#1B1814]/55 truncate w-full text-center tabular-nums">
                          {item.width && item.height
                            ? `${item.width}×${item.height} · ${(item.format || 'img').toUpperCase()}`
                            : (item.format || 'img').toUpperCase()}
                        </span>
                        {item.tags && item.tags.length > 0 && (
                          <div className="w-full mt-1 flex items-center justify-center gap-1 overflow-hidden">
                            {item.tags.slice(0, 2).map((tag) => (
                              <span
                                key={tag}
                                className="px-1.5 py-0.5 bg-[#1B1814]/[0.06] text-[9px] text-[#1B1814]/70 truncate max-w-[72px]"
                              >
                                {tag}
                              </span>
                            ))}
                            {item.tags.length > 2 && (
                              <span className="text-[9px] font-mono text-[#1B1814]/45 shrink-0">
                                +{item.tags.length - 2}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* BUILT-IN TAB: Chữ & Thoại */}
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
        <LayersDrawer
          elements={shot.elements}
          selectedIds={selectedIds}
          lookStroke={lookStroke}
          onSelectElement={(id, toggleMulti) => {
            if (toggleMulti) {
              setSelectedIds((prev) =>
                prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
              );
            } else {
              setSelectedIds(expandSelectionWithGroups(shot.elements, [id]));
            }
          }}
          onMoveLayer={moveLayer}
          onToggleHidden={(id) => updateElement(id, (x) => ({ ...x, hidden: !x.hidden }))}
          onToggleLocked={(id) => updateElement(id, (x) => ({ ...x, locked: !x.locked }))}
          onRenameElement={(id, name) => updateElement(id, (x) => ({ ...x, name }))}
          onDeleteElement={deleteElement}
          onGroupSelected={handleGroupSelected}
          onUngroupSelected={handleUngroupSelected}
          onClose={() => setDrawer('none')}
        />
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
                  const next = !perspectiveGrid.enabled;
                  updatePerspectiveGrid({ enabled: next });
                  setPerspectiveToolActive(next);
                  setDrawer('none');
                }}
                className={`flex flex-col items-center gap-1.5 p-3 border-[1.5px] font-mono text-[11px] font-bold uppercase cursor-pointer ${
                  perspectiveGrid.enabled
                    ? 'border-sky-300 bg-sky-400 text-[#121214]'
                    : 'border-[#363644] bg-[#1c1c24] text-white/85 hover:bg-[#252530] hover:border-white'
                }`}
              >
                <Box className="w-5 h-5" />
                {perspectiveGrid.enabled ? 'Ẩn phối cảnh' : 'Lưới phối cảnh'}
              </button>
              <button
                onClick={() => {
                  setSmartSnapEnabled((v) => !v);
                  setDrawer('none');
                }}
                className={`flex flex-col items-center gap-1.5 p-3 border-[1.5px] font-mono text-[11px] font-bold uppercase cursor-pointer ${
                  smartSnapEnabled
                    ? 'border-pink-300 bg-pink-400 text-[#121214]'
                    : 'border-[#363644] bg-[#1c1c24] text-white/85 hover:bg-[#252530] hover:border-white'
                }`}
              >
                <Magnet className="w-5 h-5" />
                {smartSnapEnabled ? 'Tắt Hít lề' : 'Bật Hít lề'}
              </button>
              <button
                onClick={() => {
                  setShowRulers((v) => !v);
                  setDrawer('none');
                }}
                className={`flex flex-col items-center gap-1.5 p-3 border-[1.5px] font-mono text-[11px] font-bold uppercase cursor-pointer ${
                  showRulers
                    ? 'border-cyan-300 bg-cyan-400 text-[#121214]'
                    : 'border-[#363644] bg-[#1c1c24] text-white/85 hover:bg-[#252530] hover:border-white'
                }`}
              >
                <Ruler className="w-5 h-5" />
                {showRulers ? 'Ẩn thước đo' : 'Thước & Đường gióng'}
              </button>
              {clipboardAvailable && (
                <button
                  onClick={() => {
                    handlePasteElements();
                    setDrawer('none');
                  }}
                  className="flex flex-col items-center gap-1.5 p-3 border-[1.5px] border-white bg-white text-[#121214] font-mono text-[11px] font-bold uppercase cursor-pointer"
                >
                  <Copy className="w-5 h-5" />
                  Dán vào cảnh này
                </button>
              )}
              <button
                onClick={() => {
                  setShowGrid((v) => !v);
                  setDrawer('none');
                }}
                className={`flex flex-col items-center gap-1.5 p-3 border-[1.5px] font-mono text-[11px] font-bold uppercase cursor-pointer ${
                  showGrid
                    ? 'border-white bg-white text-[#121214]'
                    : 'border-[#363644] bg-[#1c1c24] text-white/85 hover:bg-[#252530] hover:border-white'
                }`}
              >
                <Grid3x3 className="w-5 h-5" />
                {showGrid ? 'Ẩn lưới 3×3' : 'Hiện lưới 3×3'}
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

      {/* MOBILE TOUCH MODE SWITCHER BAR (Move vs Resize vs Crop + Quick Size/Rotate buttons) */}
      {selectedElement && !selectedElement.locked && drawer === 'none' && (
        <div className="sm:hidden bg-[#181820] border-t border-[#2e2e38] px-2 py-1.5 shrink-0 z-40">
          <div className="flex items-center justify-between gap-1.5 flex-wrap">
            <div className="flex items-center gap-1">
              <button
                onClick={() => {
                  setMobileTransformMode('move');
                  setImageCropActive(false);
                  if (charSubTab === 'crop') setCharSubTab('none');
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 border font-mono text-[10px] font-bold uppercase cursor-pointer ${
                  mobileTransformMode === 'move' && charSubTab !== 'crop' && !imageCropActive
                    ? 'bg-white text-[#121214] border-white'
                    : 'bg-[#1c1c24] text-white/75 border-[#363644]'
                }`}
              >
                <Move className="w-3.5 h-3.5" />
                Di chuyển
              </button>
              <button
                onClick={() => {
                  setMobileTransformMode('resize');
                  setImageCropActive(false);
                  if (charSubTab === 'crop') setCharSubTab('none');
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 border font-mono text-[10px] font-bold uppercase cursor-pointer ${
                  mobileTransformMode === 'resize' && charSubTab !== 'crop' && !imageCropActive
                    ? 'bg-white text-[#121214] border-white'
                    : 'bg-[#1c1c24] text-white/75 border-[#363644]'
                }`}
              >
                <Maximize2 className="w-3.5 h-3.5" />
                Thu phóng
              </button>
              {(selectedElement.type === 'character' ||
                (selectedElement.type === 'image' && !selectedElement.isBackground)) && (
                <button
                  onClick={() => {
                    setMobileTransformMode('crop');
                    if (selectedElement.type === 'character') {
                      setCharSubTab('crop');
                    } else {
                      setImageCropActive(true);
                    }
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 border font-mono text-[10px] font-bold uppercase cursor-pointer ${
                    mobileTransformMode === 'crop' || charSubTab === 'crop' || imageCropActive
                      ? 'bg-white text-[#121214] border-white'
                      : 'bg-[#1c1c24] text-white/75 border-[#363644]'
                  }`}
                >
                  <Crop className="w-3.5 h-3.5" />
                  Cắt
                </button>
              )}
            </div>

            {mobileTransformMode === 'resize' && charSubTab !== 'crop' && !imageCropActive && (
              <div className="flex items-center gap-1">
                <button
                  onClick={() => scaleElementByFactor(selectedElement, 0.88)}
                  className="w-8 h-7 flex items-center justify-center border border-[#363644] bg-[#1c1c24] text-white font-mono text-xs font-bold active:bg-white active:text-[#121214] cursor-pointer"
                  title="Thu nhỏ 12%"
                >
                  -
                </button>
                <button
                  onClick={() => scaleElementByFactor(selectedElement, 1.12)}
                  className="w-8 h-7 flex items-center justify-center border border-[#363644] bg-[#1c1c24] text-white font-mono text-xs font-bold active:bg-white active:text-[#121214] cursor-pointer"
                  title="Phóng to 12%"
                >
                  +
                </button>
                <button
                  onClick={() => rotateElementByDeg(selectedElement, -15)}
                  className="w-8 h-7 flex items-center justify-center border border-[#363644] bg-[#1c1c24] text-white active:bg-white active:text-[#121214] cursor-pointer"
                  title="Xoay trái 15°"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => rotateElementByDeg(selectedElement, 15)}
                  className="w-8 h-7 flex items-center justify-center border border-[#363644] bg-[#1c1c24] text-white active:bg-white active:text-[#121214] cursor-pointer"
                  title="Xoay phải 15°"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CONTEXTUAL BOTTOM TOOLBAR (fixed height so canvas never jumps) */}
      {selectedElement?.type === 'character' && drawer === 'none' ? (
        <div className="relative bg-[#141418] border-t-2 border-[#282832] px-1 py-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] shrink-0 z-40">
          <div className="max-w-2xl mx-auto grid grid-cols-7 gap-0.5">
            <ToolbarBtn
              icon={<Sparkles className="w-5 h-5" />}
              label="Chỉnh khớp"
              active={charSubTab === 'customize'}
              onClick={() => setCharSubTab((t) => (t === 'customize' ? 'none' : 'customize'))}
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
              onClick={() =>
                setCharSubTab((t) => {
                  const next = t === 'crop' ? 'none' : 'crop';
                  setMobileTransformMode(next === 'crop' ? 'crop' : 'move');
                  return next;
                })
              }
            />
            <ToolbarBtn
              icon={<X className="w-5 h-5" />}
              label="Xong"
              onClick={() => {
                setSelectedId(null);
                setCharSubTab('none');
                setMobileTransformMode('move');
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
            <div className="relative bg-[#141418] border-t-2 border-[#282832] px-1.5 py-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] shrink-0 z-40">
              <div className={`max-w-2xl mx-auto grid ${matchedInk ? 'grid-cols-6' : 'grid-cols-5'} gap-0.5`}>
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
                  active={Boolean(selectedElement.flipX)}
                  onClick={() =>
                    updateElement<ImageElement>(selectedElement.id, (im) => ({ ...im, flipX: !im.flipX }))
                  }
                />
                <ToolbarBtn
                  icon={<FlipVertical2 className="w-5 h-5" />}
                  label="Lật dọc"
                  active={Boolean(selectedElement.flipY)}
                  onClick={() =>
                    updateElement<ImageElement>(selectedElement.id, (im) => ({ ...im, flipY: !im.flipY }))
                  }
                />
                <ToolbarBtn
                  icon={<Crop className="w-5 h-5" />}
                  label="Cắt khung"
                  active={imageCropActive}
                  onClick={() =>
                    setImageCropActive((v) => {
                      const next = !v;
                      setMobileTransformMode(next ? 'crop' : 'move');
                      return next;
                    })
                  }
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
                    setMobileTransformMode('move');
                  }}
                />
                <ToolbarBtn
                  icon={<X className="w-5 h-5" />}
                  label="Xong"
                  onClick={() => {
                    setImageCropActive(false);
                    setMobileTransformMode('move');
                    setSelectedId(null);
                  }}
                />
              </div>
            </div>
          );
        })()
      ) : selectedElement && !selectedElement.locked && drawer === 'none' ? (
        <div className="relative bg-[#141418] border-t-2 border-[#282832] px-1.5 py-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] shrink-0 z-40">
          <div
            className={`max-w-2xl mx-auto grid ${
              selectedElement.type === 'text' || selectedElement.type === 'bubble'
                ? 'grid-cols-5 gap-1'
                : 'grid-cols-6 gap-0.5'
            }`}
          >
            {selectedElement.type === 'text' || selectedElement.type === 'bubble' ? (
              <ToolbarBtn
                icon={<Pencil className="w-5 h-5" />}
                label="Sửa chữ"
                onClick={() => setEditingTextId(selectedElement.id)}
              />
            ) : (
              <>
                <ToolbarBtn
                  icon={<FlipHorizontal2 className="w-5 h-5" />}
                  label="Lật ngang"
                  active={Boolean(selectedElement.flipX)}
                  onClick={() =>
                    updateElement(selectedElement.id, (el) => ({ ...el, flipX: !el.flipX }))
                  }
                />
                <ToolbarBtn
                  icon={<FlipVertical2 className="w-5 h-5" />}
                  label="Lật dọc"
                  active={Boolean(selectedElement.flipY)}
                  onClick={() =>
                    updateElement(selectedElement.id, (el) => ({ ...el, flipY: !el.flipY }))
                  }
                />
              </>
            )}
            <ToolbarBtn
              icon={<ArrowUp className="w-5 h-5" />}
              label="Lên lớp"
              onClick={() => moveLayer(selectedElement.id, 'up')}
            />
            <ToolbarBtn
              icon={<Copy className="w-5 h-5" />}
              label="Nhân bản"
              onClick={() => duplicateElement(selectedElement.id)}
            />
            <ToolbarBtn
              icon={<Trash2 className="w-5 h-5" />}
              label="Xóa"
              onClick={() => deleteElement(selectedElement.id)}
            />
            <ToolbarBtn
              icon={<X className="w-5 h-5" />}
              label="Xong"
              onClick={() => {
                setSelectedId(null);
                setMobileTransformMode('move');
              }}
            />
          </div>
        </div>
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

      {/* STICK FIGURE CUSTOMIZER SHEET (overlays bottom without resizing canvas) */}
      {selectedElement?.type === 'character' && charSubTab === 'customize' && drawer === 'none' && (
        <div className="absolute inset-x-0 bottom-0 z-50">
          <CharacterBuilderSheet
            character={selectedElement}
            onUpdateParts={(nextParts) =>
              updateElement<CharacterElement>(selectedElement.id, (c) =>
                fitCharacterToBounds(c, nextParts, c.crop, c.cropBox)
              )
            }
            onToggleFlipX={() =>
              updateElement<CharacterElement>(selectedElement.id, (c) => ({
                ...c,
                flipX: !c.flipX,
              }))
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
