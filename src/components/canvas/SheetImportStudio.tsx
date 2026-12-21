import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Anchor,
  Check,
  Combine,
  Download,
  Eye,
  ImagePlus,
  Layers,
  Loader2,
  Maximize,
  Plus,
  RefreshCw,
  Scissors,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  CustomAssetCategory,
  CustomAssetItem,
  CustomLibraryCategory,
} from '../../types/storyboard';
import { buildAssetSearchIndex, extractKeywordsFromText } from '../../utils/customAssetStore';
import { ProcessingOverlay } from '../ui/ProcessingOverlay';
import {
  AnchorPreset,
  anchorPresetToPoint,
  buildCleanedPreviewDataUrl,
  computeInkMask,
  createFullImageRegion,
  DetectedRegion,
  detectSpriteRegions,
  formatBytesCompact,
  LoadedSheetSource,
  loadSheetFile,
  mergeRegionsById,
  rebuildPowerStrokeSvgFromCache,
  renderSvgThumbnail,
  SIMPLIFICATION_PRESETS,
  suggestThresholdFromPaper,
  traceRegionToVector,
  VectorizedAssetResult,
  VectorSimplificationPreset,
  VectorTraceMode,
} from '../../utils/sheetVectorizer';
import {
  CAU_HINH_POWER_STROKE_MAC_DINH,
  CauHinhPowerStroke,
} from '../../utils/power_stroke_engine';
import { recolorSvgDataUrl, SVG_FILL_SWATCHES } from '../../utils/svgColorizer';

interface SheetEntry {
  source: LoadedSheetSource;
  regions: DetectedRegion[];
  threshold: number;
  invert: boolean;
  minAreaPx: number;
  mergeGapPx: number;
  fullImageMode: boolean;
}

interface VectorDraft extends VectorizedAssetResult {
  sheetId: string;
  keep: boolean;
  category: CustomAssetCategory;
  anchorPreset: AnchorPreset | 'custom';
}

interface CategoryOption {
  id: CustomAssetCategory;
  label: string;
}

interface SheetImportStudioProps {
  open: boolean;
  defaultCategory: CustomAssetCategory;
  categoryOptions: CategoryOption[];
  customCategoriesById: Map<string, CustomLibraryCategory>;
  makeId: () => string;
  onClose: () => void;
  onSaveAssets: (items: CustomAssetItem[]) => Promise<void>;
}

const INK_SWATCHES = [
  { label: 'Mực đen', value: '#14171A' },
  { label: 'Xám than', value: '#334155' },
  { label: 'Xanh mực', value: '#1D4ED8' },
  { label: 'Đỏ son', value: '#B91C1C' },
  { label: 'Xanh rêu', value: '#047857' },
  { label: 'Tím mực', value: '#6D28D9' },
];

type BoxDragKind = 'move' | 'nw' | 'ne' | 'sw' | 'se';

export const SheetImportStudio: React.FC<SheetImportStudioProps> = ({
  open,
  defaultCategory,
  categoryOptions,
  customCategoriesById,
  makeId,
  onClose,
  onSaveAssets,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewContainerRef = useRef<HTMLDivElement>(null);
  const dragBoxRef = useRef<{
    pointerId: number;
    sheetId: string;
    regionId: string;
    kind: BoxDragKind;
    startX: number;
    startY: number;
    origBox: { x: number; y: number; w: number; h: number };
    dispToSrcX: number;
    dispToSrcY: number;
    imgW: number;
    imgH: number;
    moved: boolean;
  } | null>(null);

  const [sheets, setSheets] = useState<SheetEntry[]>([]);
  const [activeSheetId, setActiveSheetId] = useState<string | null>(null);
  const [mobilePane, setMobilePane] = useState<'split' | 'svg'>('split');
  const [viewMode, setViewMode] = useState<'cleaned' | 'original'>('cleaned');
  const [mergeSelectMode, setMergeSelectMode] = useState(false);
  const [mergeMarkedIds, setMergeMarkedIds] = useState<string[]>([]);
  const [focusedRegionId, setFocusedRegionId] = useState<string | null>(null);

  // Vectorization settings
  const [targetCategory, setTargetCategory] = useState<CustomAssetCategory>(defaultCategory);
  const [simplification, setSimplification] = useState<VectorSimplificationPreset>('balanced');
  const [optTolerance, setOptTolerance] = useState<number>(SIMPLIFICATION_PRESETS.balanced.opttolerance);
  const [turdSize, setTurdSize] = useState<number>(SIMPLIFICATION_PRESETS.balanced.turdsize);
  const [inkColor, setInkColor] = useState<string>('#14171A');
  const [fillColor, setFillColor] = useState<string>('#FFFDF7');
  const [autoFillSilhouette, setAutoFillSilhouette] = useState<boolean>(
    defaultCategory !== 'background'
  );
  const [defaultAnchorPreset, setDefaultAnchorPreset] = useState<AnchorPreset>('bottom');
  const [traceMode, setTraceMode] = useState<VectorTraceMode>('auto-trace');
  const [powerStrokeConfig, setPowerStrokeConfig] = useState<CauHinhPowerStroke>(
    CAU_HINH_POWER_STROKE_MAC_DINH
  );

  const [drafts, setDrafts] = useState<VectorDraft[]>([]);
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [isTracing, setIsTracing] = useState(false);
  const [traceProgress, setTraceProgress] = useState<{ done: number; total: number } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [cleanedPreviewUrl, setCleanedPreviewUrl] = useState<string>('');

  useEffect(() => {
    if (open) {
      setTargetCategory(defaultCategory);
      setAutoFillSilhouette(defaultCategory !== 'background');
      setErrorMsg(null);
    }
  }, [open, defaultCategory]);

  const activeSheet = useMemo(
    () => sheets.find((s) => s.source.id === activeSheetId) || sheets[0] || null,
    [sheets, activeSheetId]
  );

  // Update transparent cleaned preview whenever active sheet or threshold/invert/inkColor changes
  useEffect(() => {
    if (!open || !activeSheet || viewMode !== 'cleaned') {
      setCleanedPreviewUrl('');
      return;
    }
    const timer = window.setTimeout(() => {
      try {
        const url = buildCleanedPreviewDataUrl(
          activeSheet.source.imageData,
          activeSheet.threshold,
          activeSheet.invert,
          inkColor
        );
        setCleanedPreviewUrl(url);
      } catch {
        setCleanedPreviewUrl('');
      }
    }, 60);
    return () => window.clearTimeout(timer);
  }, [
    open,
    activeSheet?.source.id,
    activeSheet?.threshold,
    activeSheet?.invert,
    inkColor,
    viewMode,
  ]);

  // Debounced live preview: regenerate Power Stroke SVG immediately from cached skeleton when sliders move
  useEffect(() => {
    if (!open || traceMode !== 'power-stroke' || drafts.length === 0) return;
    const hasCachedSkeleton = drafts.some((d) => Boolean(d.skeletonCache));
    if (!hasCachedSkeleton) return;

    const timer = window.setTimeout(() => {
      setDrafts((prev) =>
        prev.map((d) => {
          if (!d.skeletonCache) return d;
          const rebuilt = rebuildPowerStrokeSvgFromCache({
            width: d.width,
            height: d.height,
            skeletonCache: d.skeletonCache,
            cauHinh: powerStrokeConfig,
            inkColor: d.inkColor,
            fillColor: d.hasSilhouetteFill ? d.fillColor : 'transparent',
            hasSilhouetteFill: d.hasSilhouetteFill,
            fillPathsCache: d.fillPathsCache,
            fillTransformCache: d.fillTransformCache,
          });
          return {
            ...d,
            svg: rebuilt.svg,
            svgDataUrl: rebuilt.svgDataUrl,
            nodeCount: rebuilt.nodeCount,
            byteSize: rebuilt.byteSize,
          };
        })
      );
    }, 45);

    return () => window.clearTimeout(timer);
  }, [
    open,
    traceMode,
    powerStrokeConfig.do_muot_net,
    powerStrokeConfig.he_so_do_day,
    powerStrokeConfig.do_vuot_nhon_dau,
    powerStrokeConfig.do_vuot_nhon_cuoi,
    powerStrokeConfig.bu_net_toi_thieu,
  ]);

  const totalSelectedRegions = useMemo(
    () =>
      sheets.reduce(
        (sum, sh) => sum + sh.regions.filter((r) => r.selected).length,
        0
      ),
    [sheets]
  );

  const selectedDrafts = useMemo(() => drafts.filter((d) => d.keep), [drafts]);

  if (!open) return null;

  const runDetection = (
    src: LoadedSheetSource,
    threshold: number,
    invert: boolean,
    minAreaPx: number,
    mergeGapPx: number
  ): DetectedRegion[] => {
    const mask = computeInkMask(src.imageData, threshold, invert);
    const regions = detectSpriteRegions(
      mask,
      src.width,
      src.height,
      { minAreaPx, mergeGapPx, paddingPx: 8 },
      src.baseName
    );
    return regions.length > 0 ? regions : [createFullImageRegion(src.width, src.height, src.baseName)];
  };

  const handleFilesSelected = async (files: File[]) => {
    const imageFiles = files.filter(
      (f) =>
        /^image\/(png|jpe?g|webp)$/i.test(f.type) ||
        /\.(png|jpe?g|webp)$/i.test(f.name)
    );
    if (imageFiles.length === 0) {
      setErrorMsg('Vui lòng chọn ảnh định dạng PNG, JPG hoặc WEBP.');
      return;
    }

    setErrorMsg(null);
    setIsLoadingFiles(true);
    try {
      const created: SheetEntry[] = [];
      for (const file of imageFiles) {
        const src = await loadSheetFile(file, 1360);
        const suggestedThr = suggestThresholdFromPaper(src.estimatedPaperLuma);
        const defaultMinArea = Math.max(
          100,
          Math.round((src.width * src.height) * 0.00022)
        );
        const regions = runDetection(src, suggestedThr, false, defaultMinArea, 10);
        created.push({
          source: src,
          regions,
          threshold: suggestedThr,
          invert: false,
          minAreaPx: defaultMinArea,
          mergeGapPx: 10,
          fullImageMode: regions.length === 1 && Boolean(regions[0].isFullImage),
        });
      }
      setSheets((prev) => [...prev, ...created]);
      if (created.length > 0) {
        setActiveSheetId(created[0].source.id);
        setMergeMarkedIds([]);
        setFocusedRegionId(created[0].regions[0]?.id || null);
        setMobilePane('split');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể đọc tệp ảnh.');
    } finally {
      setIsLoadingFiles(false);
    }
  };

  const updateActiveSheet = (updater: (entry: SheetEntry) => SheetEntry) => {
    if (!activeSheet) return;
    setSheets((prev) =>
      prev.map((s) => (s.source.id === activeSheet.source.id ? updater(s) : s))
    );
  };

  const handleRedetectActive = (overrides?: Partial<Pick<SheetEntry, 'threshold' | 'invert' | 'minAreaPx' | 'mergeGapPx'>>) => {
    if (!activeSheet) return;
    const thr = overrides?.threshold ?? activeSheet.threshold;
    const inv = overrides?.invert ?? activeSheet.invert;
    const minA = overrides?.minAreaPx ?? activeSheet.minAreaPx;
    const gap = overrides?.mergeGapPx ?? activeSheet.mergeGapPx;
    const regions = runDetection(activeSheet.source, thr, inv, minA, gap);
    setMergeMarkedIds([]);
    setFocusedRegionId(regions[0]?.id || null);
    updateActiveSheet((s) => ({
      ...s,
      threshold: thr,
      invert: inv,
      minAreaPx: minA,
      mergeGapPx: gap,
      fullImageMode: false,
      regions,
    }));
  };

  const handleKeepFullImage = () => {
    if (!activeSheet) return;
    const full = createFullImageRegion(
      activeSheet.source.width,
      activeSheet.source.height,
      activeSheet.source.baseName
    );
    setMergeMarkedIds([]);
    setFocusedRegionId(full.id);
    updateActiveSheet((s) => ({
      ...s,
      fullImageMode: true,
      regions: [full],
    }));
  };

  const handleAddManualBox = () => {
    if (!activeSheet) return;
    const { width, height, baseName } = activeSheet.source;
    const bw = Math.max(60, Math.round(width * 0.28));
    const bh = Math.max(60, Math.round(height * 0.28));
    const newReg: DetectedRegion = {
      id: `reg_manual_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      x: Math.round((width - bw) / 2),
      y: Math.round((height - bh) / 2),
      w: bw,
      h: bh,
      inkPixels: bw * bh,
      selected: true,
      label: `${baseName} ${activeSheet.regions.length + 1}`,
    };
    setFocusedRegionId(newReg.id);
    updateActiveSheet((s) => ({
      ...s,
      fullImageMode: false,
      regions: [...s.regions, newReg],
    }));
  };

  const handleToggleRegionSelected = (regionId: string) => {
    updateActiveSheet((s) => ({
      ...s,
      regions: s.regions.map((r) =>
        r.id === regionId ? { ...r, selected: !r.selected } : r
      ),
    }));
  };

  const handleToggleMergeMark = (regionId: string) => {
    setMergeMarkedIds((prev) =>
      prev.includes(regionId) ? prev.filter((id) => id !== regionId) : [...prev, regionId]
    );
  };

  const handleMergeMarked = () => {
    if (!activeSheet || mergeMarkedIds.length < 2) return;
    const { nextRegions, mergedId } = mergeRegionsById(activeSheet.regions, mergeMarkedIds);
    updateActiveSheet((s) => ({
      ...s,
      fullImageMode: false,
      regions: nextRegions,
    }));
    setMergeMarkedIds([]);
    setMergeSelectMode(false);
    if (mergedId) setFocusedRegionId(mergedId);
  };

  const handleRemoveSheet = (sheetId: string) => {
    setSheets((prev) => {
      const next = prev.filter((s) => s.source.id !== sheetId);
      if (activeSheetId === sheetId) setActiveSheetId(next[0]?.source.id || null);
      return next;
    });
    setDrafts((prev) => prev.filter((d) => d.sheetId !== sheetId));
    setMergeMarkedIds([]);
  };

  // Drag / Resize handlers for bounding boxes
  const handleBoxPointerDown = (
    e: React.PointerEvent,
    region: DetectedRegion,
    kind: BoxDragKind
  ) => {
    e.stopPropagation();
    if (!activeSheet || !previewContainerRef.current) return;

    // Shift+Click or Merge select mode marks box for merging
    if (kind === 'move' && (mergeSelectMode || e.shiftKey)) {
      handleToggleMergeMark(region.id);
      return;
    }

    const rect = previewContainerRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setFocusedRegionId(region.id);
    dragBoxRef.current = {
      pointerId: e.pointerId,
      sheetId: activeSheet.source.id,
      regionId: region.id,
      kind,
      startX: e.clientX,
      startY: e.clientY,
      origBox: { x: region.x, y: region.y, w: region.w, h: region.h },
      dispToSrcX: activeSheet.source.width / rect.width,
      dispToSrcY: activeSheet.source.height / rect.height,
      imgW: activeSheet.source.width,
      imgH: activeSheet.source.height,
      moved: false,
    };
  };

  const handleBoxPointerMove = (e: React.PointerEvent) => {
    const d = dragBoxRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const dx = (e.clientX - d.startX) * d.dispToSrcX;
    const dy = (e.clientY - d.startY) * d.dispToSrcY;
    if (Math.abs(e.clientX - d.startX) > 3 || Math.abs(e.clientY - d.startY) > 3) {
      d.moved = true;
    }
    if (!d.moved) return;

    const minSize = 18;
    let { x, y, w, h } = d.origBox;
    if (d.kind === 'move') {
      x = Math.max(0, Math.min(d.imgW - w, Math.round(x + dx)));
      y = Math.max(0, Math.min(d.imgH - h, Math.round(y + dy)));
    } else {
      let left = x;
      let right = x + w;
      let top = y;
      let bottom = y + h;
      if (d.kind.includes('w')) left = Math.max(0, Math.min(right - minSize, Math.round(left + dx)));
      if (d.kind.includes('e')) right = Math.min(d.imgW, Math.max(left + minSize, Math.round(right + dx)));
      if (d.kind.includes('n')) top = Math.max(0, Math.min(bottom - minSize, Math.round(top + dy)));
      if (d.kind.includes('s')) bottom = Math.min(d.imgH, Math.max(top + minSize, Math.round(bottom + dy)));
      x = left;
      y = top;
      w = Math.max(minSize, right - left);
      h = Math.max(minSize, bottom - top);
    }

    setSheets((prev) =>
      prev.map((sh) => {
        if (sh.source.id !== d.sheetId) return sh;
        return {
          ...sh,
          fullImageMode: false,
          regions: sh.regions.map((r) =>
            r.id === d.regionId ? { ...r, x, y, w, h } : r
          ),
        };
      })
    );
  };

  const handleBoxPointerUp = (e: React.PointerEvent) => {
    const d = dragBoxRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    dragBoxRef.current = null;
  };

  const applySimplificationPreset = (preset: VectorSimplificationPreset) => {
    setSimplification(preset);
    setOptTolerance(SIMPLIFICATION_PRESETS[preset].opttolerance);
    setTurdSize(SIMPLIFICATION_PRESETS[preset].turdsize);
  };

  const handleVectorizeAll = async () => {
    const jobs: { sheet: SheetEntry; region: DetectedRegion }[] = [];
    for (const sh of sheets) {
      for (const reg of sh.regions) {
        if (reg.selected) jobs.push({ sheet: sh, region: reg });
      }
    }
    if (jobs.length === 0) {
      setErrorMsg('Hãy chọn ít nhất 1 khung mẫu để chuyển sang vector SVG.');
      return;
    }

    setErrorMsg(null);
    setIsTracing(true);
    setTraceProgress({ done: 0, total: jobs.length });
    setMobilePane('svg');

    try {
      const results: VectorDraft[] = [];
      for (let i = 0; i < jobs.length; i++) {
        const { sheet, region } = jobs[i];
        const traced = await traceRegionToVector(
          sheet.source,
          region,
          {
            threshold: sheet.threshold,
            invert: sheet.invert,
            simplification,
            opttolerance: optTolerance,
            turdsize: turdSize,
            inkColor,
            svgPadding: 6,
            autoFillSilhouette,
            fillColor,
            traceMode,
            powerStroke: powerStrokeConfig,
          },
          defaultAnchorPreset
        );
        results.push({
          ...traced,
          sheetId: sheet.source.id,
          keep: traced.nodeCount > 0,
          category: targetCategory,
          anchorPreset: defaultAnchorPreset,
        });
        setTraceProgress({ done: i + 1, total: jobs.length });
        // Yield so progress overlay animates smoothly even on complex sheets
        await new Promise((r) => setTimeout(r, 0));
      }
      setDrafts(results);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Không thể chuyển sang vector SVG.'
      );
    } finally {
      setIsTracing(false);
      setTraceProgress(null);
    }
  };

  const handleSaveToLibrary = async () => {
    if (selectedDrafts.length === 0) return;
    setIsSaving(true);
    setErrorMsg(null);
    try {
      const now = Date.now();
      const items: CustomAssetItem[] = [];
      for (let idx = 0; idx < selectedDrafts.length; idx++) {
        const d = selectedDrafts[idx];
        const name = d.label.trim() || `Vector ${idx + 1}`;
        const catMeta = customCategoriesById.get(d.category) || null;
        const orientation: 'landscape' | 'portrait' | 'square' =
          d.aspect > 1.12 ? 'landscape' : d.aspect < 0.88 ? 'portrait' : 'square';
        // Refresh thumbnail for Power Stroke drafts so it matches the final slider live-preview
        const finalThumb =
          d.traceMode === 'power-stroke'
            ? await renderSvgThumbnail(d.svgDataUrl, d.aspect)
            : d.thumbnailUrl;
        const baseTags = [
          ...extractKeywordsFromText(name),
          'svg',
          'vector',
          'sheet',
          ...(d.traceMode === 'power-stroke' ? ['power-stroke'] : []),
        ];
        const { tags, searchIndex } = buildAssetSearchIndex(
          {
            name,
            group: 'Tách vector',
            format: 'svg',
            category: d.category,
            tags: baseTags,
            width: d.width,
            height: d.height,
            orientation,
          },
          catMeta
        );
        items.push({
          id: makeId(),
          name,
          src: d.svgDataUrl,
          thumbnail: finalThumb,
          aspect: d.aspect,
          createdAt: now + idx,
          category: d.category,
          group: 'Tách vector',
          source: 'upload',
          format: 'svg',
          width: d.width,
          height: d.height,
          orientation,
          viewBox: d.viewBox,
          anchor: d.anchor,
          origin: 'sheet-split',
          nodeCount: d.nodeCount,
          hasSilhouetteFill: d.hasSilhouetteFill,
          svgFillColor: d.hasSilhouetteFill ? d.fillColor : 'transparent',
          svgStrokeColor: d.inkColor,
          tags,
          searchIndex,
          indexedAt: now,
        });
      }
      await onSaveAssets(items);
      // Clear saved drafts and close studio cleanly
      setSheets([]);
      setDrafts([]);
      setActiveSheetId(null);
      setMergeMarkedIds([]);
      setMobilePane('split');
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lưu tài sản thất bại.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleDraftFill = async (regionId: string) => {
    const target = drafts.find((x) => x.regionId === regionId);
    if (!target) return;
    const nextEnabled = !target.hasSilhouetteFill;
    const nextColor = nextEnabled ? (target.fillColor && target.fillColor !== 'transparent' ? target.fillColor : fillColor) : 'transparent';
    const res = recolorSvgDataUrl(target.svgDataUrl, {
      fillColor: nextColor,
      strokeColor: target.inkColor,
    });
    if (!res) return;
    const thumb = await renderSvgThumbnail(res.svgDataUrl, target.aspect);
    setDrafts((prev) =>
      prev.map((x) =>
        x.regionId === regionId
          ? {
              ...x,
              hasSilhouetteFill: nextEnabled,
              fillColor: nextEnabled ? nextColor : (target.fillColor && target.fillColor !== 'transparent' ? target.fillColor : fillColor),
              svg: res.svg,
              svgDataUrl: res.svgDataUrl,
              thumbnailUrl: thumb,
            }
          : x
      )
    );
  };

  const handleApplyGlobalFillColor = (nextHex: string) => {
    setFillColor(nextHex);
    setAutoFillSilhouette(true);
    setDrafts((prev) =>
      prev.map((d) => {
        if (!d.hasSilhouetteFill) return { ...d, fillColor: nextHex };
        const res = recolorSvgDataUrl(d.svgDataUrl, {
          fillColor: nextHex,
          strokeColor: d.inkColor,
        });
        if (!res) return d;
        return {
          ...d,
          fillColor: nextHex,
          svg: res.svg,
          svgDataUrl: res.svgDataUrl,
        };
      })
    );
  };

  const handleApplyGlobalInkColor = (nextHex: string) => {
    setInkColor(nextHex);
    setDrafts((prev) =>
      prev.map((d) => {
        const res = recolorSvgDataUrl(d.svgDataUrl, {
          strokeColor: nextHex,
        });
        if (!res) return d;
        return {
          ...d,
          inkColor: nextHex,
          svg: res.svg,
          svgDataUrl: res.svgDataUrl,
        };
      })
    );
  };

  const handleDownloadDraftSvg = (d: VectorDraft) => {
    const blob = new Blob([d.svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(d.label || 'vector').replace(/[^\p{L}\p{N}-]+/gu, '_')}.svg`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 md:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isTracing && !isSaving) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Nhập sheet ảnh và chuyển vector SVG"
    >
      <div className="relative w-full h-[100dvh] md:w-[min(1240px,96vw)] md:h-[min(860px,92vh)] bg-[#14141a] md:border border-[#2e2e3a] shadow-[0_18px_48px_rgba(0,0,0,0.65)] flex flex-col overflow-hidden text-white">
        {/* Hidden Multi-Image Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
          multiple
          className="hidden"
          onChange={(e) => {
            const list = Array.from(e.target.files || []);
            e.target.value = '';
            if (list.length > 0) void handleFilesSelected(list);
          }}
        />

        {/* Top Header */}
        <header className="h-11 md:h-12 px-3 md:px-4 bg-[#101015] border-b border-[#2b2b36] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Scissors className="w-4 h-4 text-sky-400 shrink-0" />
            <h2 className="text-[13px] md:text-sm font-semibold text-white truncate">
              Nhập sheet ảnh & Chuyển vector SVG
            </h2>
            <div className="hidden md:flex items-center gap-1.5 text-[11px] text-white/45 whitespace-nowrap">
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{sheets.length} ảnh</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{totalSelectedRegions} khung chọn</span>
              <span aria-hidden="true">·</span>
              <span>Potrace WASM cục bộ</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isLoadingFiles || isTracing}
              className="inline-flex items-center gap-1 px-2.5 h-8 bg-[#1c1c26] border border-[#343442] hover:border-white text-[11px] font-semibold whitespace-nowrap cursor-pointer disabled:opacity-45"
            >
              <ImagePlus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Thêm ảnh</span>
            </button>
            <button
              onClick={onClose}
              disabled={isTracing || isSaving}
              className="inline-flex items-center gap-1 px-2.5 h-8 bg-[#1c1c26] border border-[#343442] hover:bg-white hover:text-[#121214] text-[11px] font-mono font-bold uppercase whitespace-nowrap cursor-pointer disabled:opacity-45"
            >
              <X className="w-3.5 h-3.5" />
              Đóng
            </button>
          </div>
        </header>

        {/* Mobile Quick Switcher: Khung tách | Xem trước SVG */}
        <div className="md:hidden grid grid-cols-2 bg-[#121218] border-b border-[#2b2b36] shrink-0">
          <button
            onClick={() => setMobilePane('split')}
            className={`h-10 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
              mobilePane === 'split'
                ? 'border-sky-400 text-white bg-[#1a1a24]'
                : 'border-transparent text-white/55'
            }`}
          >
            Khung tách ({totalSelectedRegions})
          </button>
          <button
            onClick={() => setMobilePane('svg')}
            className={`h-10 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
              mobilePane === 'svg'
                ? 'border-sky-400 text-white bg-[#1a1a24]'
                : 'border-transparent text-white/55'
            }`}
          >
            Xem trước SVG ({drafts.length})
          </button>
        </div>

        {/* Inline Error Message */}
        {errorMsg && (
          <div className="px-3 py-2 bg-rose-950/70 border-b border-rose-500/40 text-rose-200 text-xs flex items-center justify-between gap-2 shrink-0">
            <span>{errorMsg}</span>
            <button
              onClick={() => setErrorMsg(null)}
              className="text-rose-200/80 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Main 2-Column Body (Split on PC, Tabbed full-height on Mobile) */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
          {/* ==================== LEFT PANE: IMPORT & SEMI-AUTO SPLIT ==================== */}
          <section
            className={`flex-1 min-w-0 min-h-0 flex-col md:border-r border-[#2b2b36] overflow-hidden ${
              mobilePane === 'split' ? 'flex' : 'hidden md:flex'
            }`}
          >
            {/* Multi-sheet File Switcher */}
            {sheets.length > 0 && (
              <div className="flex items-center gap-1.5 px-3 py-2 bg-[#121218] border-b border-[#252530] overflow-x-auto no-scrollbar shrink-0">
                {sheets.map((sh) => {
                  const isAct = activeSheet?.source.id === sh.source.id;
                  const selCount = sh.regions.filter((r) => r.selected).length;
                  return (
                    <div
                      key={sh.source.id}
                      className={`inline-flex items-center gap-1.5 pl-2 pr-1 h-7 border shrink-0 text-[11px] transition-colors ${
                        isAct
                          ? 'bg-white text-[#121214] border-white font-semibold'
                          : 'bg-[#1c1c26] text-white/75 border-[#30303e] hover:border-white/60'
                      }`}
                    >
                      <button
                        onClick={() => {
                          setActiveSheetId(sh.source.id);
                          setMergeMarkedIds([]);
                          setFocusedRegionId(sh.regions[0]?.id || null);
                        }}
                        className="truncate max-w-[140px] whitespace-nowrap cursor-pointer"
                        title={sh.source.fileName}
                      >
                        {sh.source.baseName} · <span className="tabular-nums">{selCount}</span>
                      </button>
                      <button
                        onClick={() => handleRemoveSheet(sh.source.id)}
                        className={`w-5 h-5 flex items-center justify-center cursor-pointer ${
                          isAct ? 'hover:bg-black/10 text-[#121214]/70' : 'hover:text-rose-400 text-white/45'
                        }`}
                        title="Xóa ảnh này"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Interactive Split Preview Stage */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingFiles(true);
              }}
              onDragLeave={() => setIsDraggingFiles(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDraggingFiles(false);
                const dropped = Array.from(e.dataTransfer.files || []);
                if (dropped.length > 0) void handleFilesSelected(dropped);
              }}
              className={`relative flex-1 min-h-0 overflow-auto overscroll-contain flex items-center justify-center p-3 md:p-5 studio-scroll ${
                isDraggingFiles
                  ? 'bg-sky-950/35 ring-2 ring-inset ring-sky-400'
                  : 'bg-[#0e0e13]'
              }`}
              style={{
                backgroundImage:
                  'linear-gradient(45deg, rgba(255,255,255,0.03) 25%, transparent 25%), linear-gradient(-45deg, rgba(255,255,255,0.03) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(255,255,255,0.03) 75%), linear-gradient(-45deg, transparent 75%, rgba(255,255,255,0.03) 75%)',
                backgroundSize: '20px 20px',
                backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
              }}
            >
              {isLoadingFiles ? (
                <div className="flex flex-col items-center gap-2 text-white/75 text-xs">
                  <Loader2 className="w-6 h-6 animate-spin text-sky-400" />
                  Đang đọc ảnh & dò khung tự động...
                </div>
              ) : !activeSheet ? (
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="max-w-md w-full py-12 px-6 border-2 border-dashed border-[#3a3a4c] hover:border-white bg-[#15151d]/90 flex flex-col items-center gap-3 text-center cursor-pointer transition-colors"
                >
                  <Upload className="w-8 h-8 text-sky-400" />
                  <div className="space-y-1">
                    <div className="text-sm font-semibold text-white">
                      Chọn hoặc kéo thả 1 hay nhiều ảnh sheet
                    </div>
                    <p className="text-xs text-white/55 leading-relaxed">
                      Hỗ trợ PNG, JPG, WEBP. Tự động xóa nền trắng/giấy, tách từng đối tượng độc lập và chuyển sang SVG bằng WebAssembly ngay trên trình duyệt.
                    </p>
                  </div>
                  <span className="mt-1 inline-flex items-center gap-1.5 px-4 h-9 bg-white text-[#121214] font-mono text-[11px] font-bold uppercase">
                    <ImagePlus className="w-4 h-4" />
                    Tải ảnh lên
                  </span>
                </button>
              ) : (
                <div
                  ref={previewContainerRef}
                  className="relative select-none shadow-[0_8px_28px_rgba(0,0,0,0.55)] bg-white"
                  style={{
                    aspectRatio: `${activeSheet.source.width} / ${activeSheet.source.height}`,
                    maxWidth: '100%',
                    maxHeight: '100%',
                    width:
                      activeSheet.source.width >= activeSheet.source.height
                        ? '100%'
                        : 'auto',
                    height:
                      activeSheet.source.width < activeSheet.source.height
                        ? '100%'
                        : 'auto',
                  }}
                >
                  {/* Background image: original or transparent ink preview on crisp white/subtle grid */}
                  {viewMode === 'cleaned' && (
                    <div
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        backgroundColor: '#f8fafc',
                        backgroundImage:
                          'linear-gradient(45deg, #e2e8f0 25%, transparent 25%), linear-gradient(-45deg, #e2e8f0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e2e8f0 75%), linear-gradient(-45deg, transparent 75%, #e2e8f0 75%)',
                        backgroundSize: '14px 14px',
                        backgroundPosition: '0 0, 0 7px, 7px -7px, -7px 0',
                      }}
                    />
                  )}
                  <img
                    src={
                      viewMode === 'cleaned' && cleanedPreviewUrl
                        ? cleanedPreviewUrl
                        : activeSheet.source.previewDataUrl
                    }
                    alt={activeSheet.source.baseName}
                    draggable={false}
                    className="block w-full h-full object-contain pointer-events-none relative"
                  />

                  {/* Interactive Bounding Boxes Overlay */}
                  {activeSheet.regions.map((reg, idx) => {
                    const leftPct = (reg.x / activeSheet.source.width) * 100;
                    const topPct = (reg.y / activeSheet.source.height) * 100;
                    const wPct = (reg.w / activeSheet.source.width) * 100;
                    const hPct = (reg.h / activeSheet.source.height) * 100;
                    const isMergeMarked = mergeMarkedIds.includes(reg.id);
                    const isFocused = focusedRegionId === reg.id;

                    const borderClass = isMergeMarked
                      ? 'border-sky-400 bg-sky-400/20 border-dashed'
                      : !reg.selected
                        ? 'border-rose-400/70 bg-rose-950/35 opacity-65'
                        : isFocused
                          ? 'border-emerald-500 bg-emerald-500/10'
                          : 'border-emerald-600/80 bg-emerald-500/5 hover:border-emerald-400';

                    return (
                      <div
                        key={reg.id}
                        onPointerDown={(e) => handleBoxPointerDown(e, reg, 'move')}
                        onPointerMove={handleBoxPointerMove}
                        onPointerUp={handleBoxPointerUp}
                        onPointerCancel={handleBoxPointerUp}
                        className={`absolute border-2 touch-none ${
                          mergeSelectMode ? 'cursor-pointer' : 'cursor-move'
                        } ${borderClass}`}
                        style={{
                          left: `${leftPct}%`,
                          top: `${topPct}%`,
                          width: `${wPct}%`,
                          height: `${hPct}%`,
                        }}
                      >
                        {/* Index label */}
                        <span
                          className={`absolute -top-5 left-0 px-1 py-0.5 text-[10px] font-mono font-bold leading-none whitespace-nowrap pointer-events-none ${
                            isMergeMarked
                              ? 'bg-sky-400 text-[#09131c]'
                              : !reg.selected
                                ? 'bg-rose-600 text-white line-through'
                                : 'bg-emerald-600 text-white'
                          }`}
                        >
                          #{idx + 1}
                        </span>

                        {/* Quick include/exclude toggle (for watermark / stray label) */}
                        <button
                          type="button"
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (mergeSelectMode) handleToggleMergeMark(reg.id);
                            else handleToggleRegionSelected(reg.id);
                          }}
                          className={`absolute -top-2.5 -right-2.5 w-5 h-5 flex items-center justify-center border text-[10px] cursor-pointer shadow-sm ${
                            isMergeMarked
                              ? 'bg-sky-400 border-sky-200 text-[#09131c]'
                              : reg.selected
                                ? 'bg-emerald-600 border-white text-white hover:bg-emerald-500'
                                : 'bg-[#1a1a24] border-rose-400 text-rose-300'
                          }`}
                          title={
                            mergeSelectMode
                              ? 'Chọn / bỏ chọn để gộp khung'
                              : reg.selected
                                ? 'Bỏ chọn mẫu này (watermark / rác)'
                                : 'Chọn lại mẫu này'
                          }
                        >
                          {isMergeMarked || reg.selected ? (
                            <Check className="w-3 h-3" />
                          ) : (
                            <X className="w-3 h-3" />
                          )}
                        </button>

                        {/* 4 Corner Resize Handles on active box */}
                        {!mergeSelectMode && isFocused && (
                          <>
                            {(
                              [
                                { h: 'nw', cls: '-top-1.5 -left-1.5 cursor-nwse-resize' },
                                { h: 'ne', cls: '-top-1.5 -right-1.5 cursor-nesw-resize' },
                                { h: 'sw', cls: '-bottom-1.5 -left-1.5 cursor-nesw-resize' },
                                { h: 'se', cls: '-bottom-1.5 -right-1.5 cursor-nwse-resize' },
                              ] as const
                            ).map(({ h, cls }) => (
                              <div
                                key={h}
                                onPointerDown={(e) => handleBoxPointerDown(e, reg, h)}
                                onPointerMove={handleBoxPointerMove}
                                onPointerUp={handleBoxPointerUp}
                                onPointerCancel={handleBoxPointerUp}
                                className={`absolute w-3.5 h-3.5 bg-white border-2 border-emerald-600 touch-none ${cls}`}
                              />
                            ))}
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Active Sheet Controls Bar */}
            {activeSheet && (
              <div className="bg-[#16161e] border-t border-[#2b2b36] p-2.5 md:p-3 space-y-2 shrink-0">
                {/* Action row */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  <button
                    onClick={() =>
                      setViewMode((v) => (v === 'cleaned' ? 'original' : 'cleaned'))
                    }
                    className={`inline-flex items-center gap-1 px-2.5 h-8 border text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                      viewMode === 'cleaned'
                        ? 'bg-white text-[#121214] border-white'
                        : 'bg-[#1c1c26] text-white/80 border-[#343442]'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    {viewMode === 'cleaned' ? 'Đã xóa nền' : 'Ảnh gốc'}
                  </button>
                  <button
                    onClick={() => {
                      setMergeSelectMode((v) => !v);
                      setMergeMarkedIds([]);
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 h-8 border text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                      mergeSelectMode
                        ? 'bg-sky-400 text-[#09131c] border-sky-300'
                        : 'bg-[#1c1c26] text-white/80 border-[#343442] hover:border-white'
                    }`}
                    title="Bấm chọn nhiều khung bị tách rời rồi nhấn Gộp"
                  >
                    <Combine className="w-3.5 h-3.5" />
                    Chọn gộp
                  </button>
                  {mergeMarkedIds.length >= 2 && (
                    <button
                      onClick={handleMergeMarked}
                      className="inline-flex items-center gap-1 px-2.5 h-8 bg-sky-500 text-[#09131c] border border-sky-300 font-mono text-[10px] font-bold uppercase whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Gộp {mergeMarkedIds.length} khung
                    </button>
                  )}
                  <button
                    onClick={handleAddManualBox}
                    className="inline-flex items-center gap-1 px-2.5 h-8 bg-[#1c1c26] border border-[#343442] hover:border-white text-[11px] font-semibold text-white/85 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Thêm khung
                  </button>
                  <button
                    onClick={handleKeepFullImage}
                    className={`inline-flex items-center gap-1 px-2.5 h-8 border text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                      activeSheet.fullImageMode
                        ? 'bg-white text-[#121214] border-white'
                        : 'bg-[#1c1c26] text-white/85 border-[#343442] hover:border-white'
                    }`}
                  >
                    <Maximize className="w-3.5 h-3.5" />
                    Giữ cả ảnh
                  </button>
                  <button
                    onClick={() => handleRedetectActive()}
                    className="inline-flex items-center gap-1 px-2.5 h-8 bg-[#1c1c26] border border-[#343442] hover:border-white text-[11px] font-semibold text-white/85 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Tách lại
                  </button>
                </div>

                {/* Threshold & cleanup sliders */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                  <label className="flex flex-col gap-1">
                    <div className="flex items-center justify-between text-white/65">
                      <span>Ngưỡng xóa nền</span>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono tabular-nums text-white/90">
                          {activeSheet.threshold}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleRedetectActive({
                              threshold: suggestThresholdFromPaper(
                                activeSheet.source.estimatedPaperLuma
                              ),
                            })
                          }
                          className="text-[10px] text-sky-400 hover:underline cursor-pointer"
                        >
                          Tự dò
                        </button>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={60}
                      max={250}
                      step={2}
                      value={activeSheet.threshold}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        updateActiveSheet((s) => ({ ...s, threshold: val }));
                      }}
                      className="accent-sky-400 h-4"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <div className="flex items-center justify-between text-white/65">
                      <span>Bỏ mảnh vụn</span>
                      <span className="font-mono tabular-nums text-white/90">
                        {activeSheet.minAreaPx}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={40}
                      max={1600}
                      step={20}
                      value={activeSheet.minAreaPx}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        updateActiveSheet((s) => ({ ...s, minAreaPx: val }));
                      }}
                      className="accent-white h-4"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <div className="flex items-center justify-between text-white/65">
                      <span>Khoảng gộp</span>
                      <span className="font-mono tabular-nums text-white/90">
                        {activeSheet.mergeGapPx}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={36}
                      step={1}
                      value={activeSheet.mergeGapPx}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        updateActiveSheet((s) => ({ ...s, mergeGapPx: val }));
                      }}
                      className="accent-white h-4"
                    />
                  </label>
                </div>

                {/* Hint + Mobile quick Vectorize CTA */}
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-white/70 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activeSheet.invert}
                      onChange={(e) =>
                        handleRedetectActive({ invert: e.target.checked })
                      }
                      className="accent-sky-400"
                    />
                    Nét sáng trên nền tối
                  </label>
                  <button
                    onClick={() => void handleVectorizeAll()}
                    disabled={isTracing || totalSelectedRegions === 0}
                    className="md:hidden inline-flex items-center gap-1.5 px-3 h-8 bg-white text-[#121214] font-mono text-[10px] font-bold uppercase whitespace-nowrap cursor-pointer disabled:opacity-40"
                  >
                    {isTracing ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    Vector hóa ({totalSelectedRegions})
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* ==================== RIGHT PANE: WASM VECTORIZE & SVG PREVIEW ==================== */}
          <section
            className={`w-full md:w-[400px] lg:w-[440px] shrink-0 min-h-0 flex-col bg-[#16161d] overflow-hidden ${
              mobilePane === 'svg' ? 'flex flex-1 md:flex-initial' : 'hidden md:flex'
            }`}
          >
            {/* Vectorize Controls */}
            <div className="p-3 border-b border-[#2b2b36] space-y-2.5 shrink-0 max-h-[58%] overflow-y-auto studio-scroll">
              {/* Trace Engine Mode Toggle: Auto-Trace thường vs Power Stroke */}
              <div className="p-2 bg-[#121218] border border-[#2a2a36] space-y-2">
                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <span className="text-[11px] font-semibold text-white/95 leading-tight">
                    Bật Power Stroke (nét thanh đậm mượt)
                  </span>
                  <input
                    type="checkbox"
                    checked={traceMode === 'power-stroke'}
                    onChange={(e) =>
                      setTraceMode(e.target.checked ? 'power-stroke' : 'auto-trace')
                    }
                    className="accent-sky-400 w-3.5 h-3.5 cursor-pointer shrink-0"
                  />
                </label>
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => setTraceMode('auto-trace')}
                    className={`h-7 border text-[10px] font-semibold whitespace-nowrap cursor-pointer ${
                      traceMode === 'auto-trace'
                        ? 'bg-white text-[#121214] border-white'
                        : 'bg-[#1c1c26] text-white/70 border-[#30303e] hover:border-white/60'
                    }`}
                  >
                    Auto-Trace thường
                  </button>
                  <button
                    type="button"
                    onClick={() => setTraceMode('power-stroke')}
                    className={`h-7 border text-[10px] font-semibold whitespace-nowrap cursor-pointer ${
                      traceMode === 'power-stroke'
                        ? 'bg-sky-400 text-[#09131c] border-sky-300'
                        : 'bg-[#1c1c26] text-white/70 border-[#30303e] hover:border-white/60'
                    }`}
                  >
                    Power Stroke
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="text-[11px] text-white/55">Lưu vào mục</span>
                  <select
                    value={targetCategory}
                    onChange={(e) => {
                      const nextCat = e.target.value;
                      setTargetCategory(nextCat);
                      if (nextCat === 'background') setAutoFillSilhouette(false);
                      else setAutoFillSilhouette(true);
                    }}
                    className="w-full h-8 px-2 bg-[#0e0e13] border border-[#343442] text-xs text-white outline-none focus:border-sky-400"
                  >
                    {categoryOptions.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="space-y-1">
                  <span className="text-[11px] text-white/55">Điểm neo mặc định</span>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: 'bottom', label: 'Đáy' },
                        { id: 'center', label: 'Giữa' },
                        { id: 'top', label: 'Đầu' },
                      ] as const
                    ).map((ap) => (
                      <button
                        key={ap.id}
                        onClick={() => setDefaultAnchorPreset(ap.id)}
                        className={`h-8 border text-[10px] font-semibold cursor-pointer ${
                          defaultAnchorPreset === ap.id
                            ? 'bg-white text-[#121214] border-white'
                            : 'bg-[#1c1c26] text-white/75 border-[#30303e] hover:border-white/60'
                        }`}
                      >
                        {ap.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {traceMode === 'auto-trace' ? (
                <>
                  <div className="space-y-1">
                    <span className="text-[11px] text-white/55">Đơn giản hóa số điểm neo SVG</span>
                    <div className="grid grid-cols-3 gap-1">
                      {(['detailed', 'balanced', 'light'] as VectorSimplificationPreset[]).map(
                        (key) => {
                          const p = SIMPLIFICATION_PRESETS[key];
                          const active = simplification === key;
                          return (
                            <button
                              key={key}
                              onClick={() => applySimplificationPreset(key)}
                              className={`py-1.5 px-1 border text-[10px] font-semibold whitespace-nowrap cursor-pointer ${
                                active
                                  ? 'bg-white text-[#121214] border-white'
                                  : 'bg-[#1c1c26] text-white/75 border-[#30303e] hover:border-white/60'
                              }`}
                              title={p.hint}
                            >
                              {p.label}
                            </button>
                          );
                        }
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <label className="space-y-0.5">
                      <div className="flex justify-between text-white/60">
                        <span>Làm mượt cong</span>
                        <span className="font-mono tabular-nums text-white/90">
                          {optTolerance.toFixed(2)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.1}
                        max={1.6}
                        step={0.05}
                        value={optTolerance}
                        onChange={(e) => setOptTolerance(Number(e.target.value))}
                        className="w-full accent-white h-4"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <div className="flex justify-between text-white/60">
                        <span>Khử đốm mực</span>
                        <span className="font-mono tabular-nums text-white/90">
                          {turdSize}px
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={18}
                        step={1}
                        value={turdSize}
                        onChange={(e) => setTurdSize(Number(e.target.value))}
                        className="w-full accent-white h-4"
                      />
                    </label>
                  </div>
                </>
              ) : (
                <div className="space-y-2 p-2 bg-[#121218] border border-sky-400/30 text-[11px]">
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-0.5">
                      <div className="flex justify-between text-white/65">
                        <span>Độ mượt nét</span>
                        <span className="font-mono tabular-nums text-sky-300">
                          {powerStrokeConfig.do_muot_net.toFixed(1)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.2}
                        max={5.5}
                        step={0.1}
                        value={powerStrokeConfig.do_muot_net}
                        onChange={(e) =>
                          setPowerStrokeConfig((prev) => ({
                            ...prev,
                            do_muot_net: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-sky-400 h-4"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <div className="flex justify-between text-white/65">
                        <span>Hệ số độ dày</span>
                        <span className="font-mono tabular-nums text-sky-300">
                          {powerStrokeConfig.he_so_do_day.toFixed(2)}x
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.4}
                        max={2.4}
                        step={0.05}
                        value={powerStrokeConfig.he_so_do_day}
                        onChange={(e) =>
                          setPowerStrokeConfig((prev) => ({
                            ...prev,
                            he_so_do_day: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-sky-400 h-4"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-0.5">
                      <div className="flex justify-between text-white/65">
                        <span>Vuốt đầu nét</span>
                        <span className="font-mono tabular-nums text-white/90">
                          {powerStrokeConfig.do_vuot_nhon_dau}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={45}
                        step={1}
                        value={powerStrokeConfig.do_vuot_nhon_dau}
                        onChange={(e) =>
                          setPowerStrokeConfig((prev) => ({
                            ...prev,
                            do_vuot_nhon_dau: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-white h-4"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <div className="flex justify-between text-white/65">
                        <span>Vuốt cuối nét</span>
                        <span className="font-mono tabular-nums text-white/90">
                          {powerStrokeConfig.do_vuot_nhon_cuoi}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={45}
                        step={1}
                        value={powerStrokeConfig.do_vuot_nhon_cuoi}
                        onChange={(e) =>
                          setPowerStrokeConfig((prev) => ({
                            ...prev,
                            do_vuot_nhon_cuoi: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-white h-4"
                      />
                    </label>
                  </div>

                  <label className="block space-y-0.5">
                    <div className="flex justify-between text-white/65">
                      <span>Bù nét tối thiểu (Thanh / Đậm)</span>
                      <span className="font-mono tabular-nums text-white/90">
                        {powerStrokeConfig.bu_net_toi_thieu.toFixed(2)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-0.4}
                      max={0.95}
                      step={0.05}
                      value={powerStrokeConfig.bu_net_toi_thieu}
                      onChange={(e) =>
                        setPowerStrokeConfig((prev) => ({
                          ...prev,
                          bu_net_toi_thieu: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-sky-400 h-4"
                    />
                  </label>
                </div>
              )}

              <div className="space-y-2 pt-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-white/55">Màu mực SVG</span>
                  <div className="flex items-center gap-1.5">
                    {INK_SWATCHES.map((sw) => (
                      <button
                        key={sw.value}
                        title={sw.label}
                        onClick={() => handleApplyGlobalInkColor(sw.value)}
                        className={`w-5 h-5 rounded-full border cursor-pointer ${
                          inkColor.toLowerCase() === sw.value.toLowerCase()
                            ? 'ring-2 ring-white ring-offset-1 ring-offset-[#16161d] border-white'
                            : 'border-white/30'
                        }`}
                        style={{ backgroundColor: sw.value }}
                      />
                    ))}
                  </div>
                </div>

                {/* Silhouette Auto-fill backing toggle + fill color */}
                <div className="p-2 bg-[#121218] border border-[#2a2a36] space-y-1.5">
                  <label className="flex items-center justify-between gap-2 cursor-pointer">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-white/90">
                      <Layers className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                      Tạo lớp nền tô kín (Auto-fill)
                    </span>
                    <input
                      type="checkbox"
                      checked={autoFillSilhouette}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setAutoFillSilhouette(checked);
                        if (drafts.length > 0) {
                          setDrafts((prev) =>
                            prev.map((d) => {
                              const nextFill = checked ? (d.fillColor && d.fillColor !== 'transparent' ? d.fillColor : fillColor) : 'transparent';
                              const res = recolorSvgDataUrl(d.svgDataUrl, {
                                fillColor: nextFill,
                                strokeColor: d.inkColor,
                              });
                              if (!res) return d;
                              return {
                                ...d,
                                hasSilhouetteFill: checked,
                                svg: res.svg,
                                svgDataUrl: res.svgDataUrl,
                              };
                            })
                          );
                        }
                      }}
                      className="accent-sky-400 w-3.5 h-3.5 cursor-pointer"
                    />
                  </label>
                  {autoFillSilhouette && (
                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <span className="text-[10px] text-white/50 whitespace-nowrap">Màu nền lót</span>
                      <div className="flex items-center gap-1 flex-wrap justify-end">
                        {SVG_FILL_SWATCHES.slice(0, 7).map((sw) => (
                          <button
                            key={sw.value}
                            type="button"
                            title={sw.label}
                            onClick={() => handleApplyGlobalFillColor(sw.value)}
                            className={`w-4 h-4 rounded-sm border cursor-pointer ${
                              fillColor.toUpperCase() === sw.value.toUpperCase()
                                ? 'ring-2 ring-sky-400 ring-offset-1 ring-offset-[#121218] border-white'
                                : 'border-white/30'
                            }`}
                            style={{ backgroundColor: sw.value }}
                          />
                        ))}
                        <label
                          className="w-4 h-4 rounded-sm border border-white/40 cursor-pointer relative overflow-hidden"
                          style={{ backgroundColor: fillColor }}
                          title="Chọn màu nền tùy ý"
                        >
                          <input
                            type="color"
                            value={fillColor}
                            onChange={(e) => handleApplyGlobalFillColor(e.target.value.toUpperCase())}
                            className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                          />
                        </label>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <button
                onClick={() => void handleVectorizeAll()}
                disabled={isTracing || totalSelectedRegions === 0}
                className="w-full h-9 inline-flex items-center justify-center gap-2 bg-white text-[#121214] hover:bg-white/90 font-mono text-[11px] font-bold uppercase cursor-pointer disabled:opacity-40"
              >
                {isTracing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {traceProgress
                      ? `Đang trace ${traceProgress.done}/${traceProgress.total}...`
                      : 'Đang khởi tạo WASM...'}
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Chuyển {totalSelectedRegions} khung sang SVG
                  </>
                )}
              </button>
            </div>

            {/* Vectorized SVG Drafts Grid */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 studio-scroll">
              {drafts.length === 0 ? (
                <div className="h-full min-h-[160px] flex flex-col items-center justify-center text-center text-white/45 text-xs gap-2 px-4">
                  <Sparkles className="w-6 h-6 text-white/25" />
                  <p className="leading-relaxed">
                    Chọn các khung mẫu ở bên trái rồi bấm{' '}
                    <span className="text-white/80 font-medium">Chuyển sang SVG</span>{' '}
                    để xem trước nét vector, số điểm neo và điểm đặt trước khi lưu vào kho.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {drafts.map((d) => (
                    <div
                      key={d.regionId}
                      className={`border bg-[#1c1c26] flex flex-col overflow-hidden transition-colors ${
                        d.keep ? 'border-[#383848]' : 'border-[#262632] opacity-55'
                      }`}
                    >
                      {/* Clickable SVG preview with live anchor indicator */}
                      <div
                        onClick={(e) => {
                          const rect = e.currentTarget.getBoundingClientRect();
                          const nx = Math.max(0.05, Math.min(0.95, (e.clientX - rect.left) / rect.width));
                          const ny = Math.max(0.05, Math.min(0.95, (e.clientY - rect.top) / rect.height));
                          setDrafts((prev) =>
                            prev.map((x) =>
                              x.regionId === d.regionId
                                ? {
                                    ...x,
                                    anchor: { x: Math.round(nx * 100) / 100, y: Math.round(ny * 100) / 100 },
                                    anchorPreset: 'custom',
                                  }
                                : x
                            )
                          );
                        }}
                        className="relative h-28 flex items-center justify-center p-2 cursor-crosshair overflow-hidden"
                        style={{
                          backgroundColor: '#d9dfe6',
                          backgroundImage:
                            'linear-gradient(45deg, #bcc5d0 25%, transparent 25%), linear-gradient(-45deg, #bcc5d0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #bcc5d0 75%), linear-gradient(-45deg, transparent 75%, #bcc5d0 75%)',
                          backgroundSize: '12px 12px',
                          backgroundPosition: '0 0, 0 6px, 6px -6px, -6px 0',
                        }}
                        title="Chạm lên ảnh để đặt lại điểm neo (anchor)"
                      >
                        <img
                          src={d.svgDataUrl}
                          alt={d.label}
                          className="max-w-full max-h-full object-contain pointer-events-none"
                        />
                        {/* Anchor crosshair dot */}
                        <span
                          className="absolute w-3 h-3 -ml-1.5 -mt-1.5 rounded-full bg-sky-500 border-2 border-white shadow pointer-events-none"
                          style={{
                            left: `${d.anchor.x * 100}%`,
                            top: `${d.anchor.y * 100}%`,
                          }}
                        />
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setDrafts((prev) =>
                              prev.map((x) =>
                                x.regionId === d.regionId ? { ...x, keep: !x.keep } : x
                              )
                            );
                          }}
                          className={`absolute top-1 left-1 w-5 h-5 flex items-center justify-center border cursor-pointer ${
                            d.keep
                              ? 'bg-emerald-600 border-emerald-400 text-white'
                              : 'bg-[#1a1a24] border-white/40 text-white/50'
                          }`}
                          title={d.keep ? 'Sẽ lưu mẫu này' : 'Bỏ qua mẫu này'}
                        >
                          {d.keep && <Check className="w-3 h-3" />}
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDownloadDraftSvg(d);
                          }}
                          className="absolute top-1 right-1 w-5 h-5 flex items-center justify-center bg-[#14141a]/85 border border-white/25 text-white hover:bg-white hover:text-[#121214] cursor-pointer"
                          title="Tải file SVG lẻ"
                        >
                          <Download className="w-3 h-3" />
                        </button>
                      </div>

                      {/* Name & clean unboxed vector metadata */}
                      <div className="p-1.5 space-y-1">
                        <input
                          type="text"
                          value={d.label}
                          onChange={(e) => {
                            const val = e.target.value;
                            setDrafts((prev) =>
                              prev.map((x) =>
                                x.regionId === d.regionId ? { ...x, label: val } : x
                              )
                            );
                          }}
                          className="w-full h-6 px-1.5 bg-[#0e0e13] border border-[#30303e] text-[11px] text-white outline-none focus:border-sky-400"
                        />
                        <div className="flex items-center justify-between gap-1 text-[10px] text-white/50 tabular-nums">
                          <button
                            type="button"
                            onClick={() => void handleToggleDraftFill(d.regionId)}
                            className={`inline-flex items-center gap-1 px-1.5 h-5 border text-[10px] font-medium whitespace-nowrap cursor-pointer ${
                              d.hasSilhouetteFill
                                ? 'bg-sky-400/20 border-sky-400/70 text-sky-200'
                                : 'bg-[#121218] border-[#30303e] text-white/55 hover:text-white'
                            }`}
                            title={
                              d.hasSilhouetteFill
                                ? 'Đang bật lớp nền kín — bấm để tắt (trong suốt)'
                                : 'Đang trong suốt — bấm để bật lớp nền kín'
                            }
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-[2px] border border-white/40 shrink-0"
                              style={{
                                backgroundColor: d.hasSilhouetteFill ? d.fillColor : 'transparent',
                              }}
                            />
                            {d.hasSilhouetteFill ? 'Nền kín' : 'Rỗng'}
                          </button>
                          <button
                            onClick={() => {
                              const nextPreset: AnchorPreset =
                                d.anchorPreset === 'bottom'
                                  ? 'center'
                                  : d.anchorPreset === 'center'
                                    ? 'top'
                                    : 'bottom';
                              setDrafts((prev) =>
                                prev.map((x) =>
                                  x.regionId === d.regionId
                                    ? {
                                        ...x,
                                        anchorPreset: nextPreset,
                                        anchor: anchorPresetToPoint(nextPreset),
                                      }
                                    : x
                                )
                              );
                            }}
                            className="inline-flex items-center gap-0.5 text-sky-400 hover:underline cursor-pointer"
                            title="Đổi nhanh điểm neo Đáy / Giữa / Đầu"
                          >
                            <Anchor className="w-2.5 h-2.5" />
                            {d.anchorPreset === 'bottom'
                              ? 'Đáy'
                              : d.anchorPreset === 'top'
                                ? 'Đầu'
                                : d.anchorPreset === 'center'
                                  ? 'Giữa'
                                  : 'Tùy'}
                          </button>
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-white/45 tabular-nums">
                          <span>{d.nodeCount} điểm · {formatBytesCompact(d.byteSize)}</span>
                          <span className={d.traceMode === 'power-stroke' ? 'text-sky-300/90' : 'text-white/35'}>
                            {d.traceMode === 'power-stroke' ? 'Power' : 'Trace'}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Sticky Save Footer */}
            <div className="p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-[#111116] border-t border-[#2b2b36] flex items-center justify-between gap-2 shrink-0">
              <div className="text-[11px] text-white/60 tabular-nums">
                {drafts.length > 0 ? (
                  <>Chọn lưu <span className="text-white font-semibold">{selectedDrafts.length}</span>/{drafts.length} SVG</>
                ) : (
                  'Chưa tạo bản xem trước SVG'
                )}
              </div>
              <div className="flex items-center gap-1.5">
                {drafts.length > 0 && (
                  <button
                    onClick={() => setDrafts([])}
                    disabled={isSaving}
                    className="w-9 h-9 flex items-center justify-center border border-[#343442] bg-[#1c1c26] text-white/65 hover:text-rose-400 hover:border-rose-400 cursor-pointer"
                    title="Xóa danh sách xem trước"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={() => void handleSaveToLibrary()}
                  disabled={isSaving || selectedDrafts.length === 0}
                  className="inline-flex items-center gap-1.5 px-4 h-9 bg-emerald-500 hover:bg-emerald-400 text-[#051a12] font-mono text-[11px] font-bold uppercase whitespace-nowrap cursor-pointer disabled:opacity-40"
                >
                  {isSaving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  Lưu {selectedDrafts.length} tài sản
                </button>
              </div>
            </div>
          </section>
        </div>

        <ProcessingOverlay
          variant="contained"
          open={isLoadingFiles || isTracing || isSaving}
          stage={
            isLoadingFiles
              ? 'ĐỌC ẢNH SHEET'
              : isSaving
                ? 'LƯU KHO TÀI SẢN'
                : 'TÁCH & VECTOR HÓA'
          }
          title={
            isLoadingFiles
              ? 'Đang phân tích ảnh sheet & phát hiện vùng...'
              : isSaving
                ? 'Đang lưu tài sản SVG vào bộ nhớ cục bộ...'
                : 'Đang tách nét & chuyển sang vector SVG...'
          }
          status={
            isTracing && traceProgress
              ? `Đã xử lý ${traceProgress.done}/${traceProgress.total} vùng được chọn`
              : isSaving
                ? `Đang ghi ${selectedDrafts.length} tài sản SVG vào IndexedDB...`
                : 'Vui lòng chờ giây lát...'
          }
          percent={
            isTracing && traceProgress && traceProgress.total > 0
              ? Math.round((traceProgress.done / traceProgress.total) * 100)
              : null
          }
          stepLabel={
            isTracing && traceProgress
              ? `${traceProgress.done}/${traceProgress.total}`
              : undefined
          }
          accent={isSaving ? 'emerald' : 'sky'}
          hint="Quá trình vector hóa chạy cục bộ hoàn toàn trên trình duyệt."
          zIndexClass="z-50"
        />
      </div>
    </div>
  );
};
