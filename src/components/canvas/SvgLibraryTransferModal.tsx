import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  FileArchive,
  FileJson,
  FolderOpen,
  Loader2,
  Package,
  Search,
  Upload,
  X,
} from 'lucide-react';
import {
  CustomAssetCategory,
  CustomAssetItem,
  CustomLibraryCategory,
} from '../../types/storyboard';
import { matchesAssetSearch } from '../../utils/customAssetStore';
import { ProcessingOverlay } from '../ui/ProcessingOverlay';
import {
  buildSvgLibraryBundle,
  downloadSvgLibraryBundle,
  estimateAssetBytes,
  exportSelectedSvgsAsZip,
  findConflictingAsset,
  formatTransferBytes,
  ImportConflictMode,
  isSvgAsset,
  ParsedSvgImportSource,
  parseSvgLibraryInputFiles,
  planSvgLibraryImport,
} from '../../utils/svgLibraryTransfer';

interface CategoryOption {
  id: CustomAssetCategory;
  label: string;
}

interface SvgLibraryTransferModalProps {
  open: boolean;
  initialMode: 'export' | 'import';
  uploadedAssets: CustomAssetItem[];
  customCategories: CustomLibraryCategory[];
  categoryOptions: CategoryOption[];
  makeId: () => string;
  onClose: () => void;
  onCommitImport: (params: {
    assetsToSave: CustomAssetItem[];
    categoriesToSave: CustomLibraryCategory[];
    addedCount: number;
    overwrittenCount: number;
    skippedCount: number;
    createdCategoriesCount: number;
  }) => Promise<void>;
  onExportSuccess: (summary: {
    count: number;
    fileName: string;
    byteSize: number;
    format?: 'json' | 'zip';
    skippedCount?: number;
  }) => void;
}

const CHECKER_STYLE: React.CSSProperties = {
  backgroundColor: '#d9dfe6',
  backgroundImage:
    'linear-gradient(45deg, #bcc5d0 25%, transparent 25%), linear-gradient(-45deg, #bcc5d0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #bcc5d0 75%), linear-gradient(-45deg, transparent 75%, #bcc5d0 75%)',
  backgroundSize: '10px 10px',
  backgroundPosition: '0 0, 0 5px, 5px -5px, -5px 0',
};

export const SvgLibraryTransferModal: React.FC<SvgLibraryTransferModalProps> = ({
  open,
  initialMode,
  uploadedAssets,
  customCategories,
  categoryOptions,
  makeId,
  onClose,
  onCommitImport,
  onExportSuccess,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [mode, setMode] = useState<'export' | 'import'>(initialMode);

  // Export state
  const [svgOnly, setSvgOnly] = useState<boolean>(true);
  const [exportFilterCat, setExportFilterCat] = useState<'all' | string>('all');
  const [exportQuery, setExportQuery] = useState<string>('');
  const [exportSelectedIds, setExportSelectedIds] = useState<Set<string>>(() => new Set());
  const [bundleLabel, setBundleLabel] = useState<string>('Thư viện SVG PhanCanhVN');

  // Import state
  const [importSource, setImportSource] = useState<ParsedSvgImportSource | null>(null);
  const [importSelectedIds, setImportSelectedIds] = useState<Set<string>>(() => new Set());
  const [conflictMode, setConflictMode] = useState<ImportConflictMode>('duplicate');
  const [targetCatOverride, setTargetCatOverride] = useState<'keep' | CustomAssetCategory>('keep');
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isReadingFile, setIsReadingFile] = useState<boolean>(false);
  const [isCommitting, setIsCommitting] = useState<boolean>(false);
  const [isZipping, setIsZipping] = useState<boolean>(false);
  const [zipProgress, setZipProgress] = useState<{ percent: number; status: string } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const categoryLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const opt of categoryOptions) map.set(opt.id, opt.label);
    for (const c of customCategories) map.set(c.id, c.name);
    if (importSource) {
      for (const c of importSource.categories) {
        if (!map.has(c.id)) map.set(c.id, c.name);
      }
    }
    return map;
  }, [categoryOptions, customCategories, importSource]);

  const customCatMap = useMemo(() => {
    const map = new Map<string, CustomLibraryCategory>();
    for (const c of customCategories) map.set(c.id, c);
    return map;
  }, [customCategories]);

  // Initialize export selection cleanly whenever modal opens
  useEffect(() => {
    if (!open) return;
    setMode(initialMode);
    setErrorMsg(null);
    setExportQuery('');
    setExportFilterCat('all');
    setSvgOnly(true);
    const svgItems = uploadedAssets.filter((a) => isSvgAsset(a));
    // If user has SVG items, pre-select all SVGs; otherwise fall back to showing all uploaded items
    if (svgItems.length > 0) {
      setExportSelectedIds(new Set(svgItems.map((a) => a.id)));
    } else {
      setSvgOnly(false);
      setExportSelectedIds(new Set(uploadedAssets.map((a) => a.id)));
    }
  }, [open, initialMode]);

  const exportCandidates = useMemo(() => {
    return uploadedAssets.filter((a) => {
      if (svgOnly && !isSvgAsset(a)) return false;
      if (exportFilterCat !== 'all' && (a.category || 'prop') !== exportFilterCat) return false;
      if (exportQuery.trim()) {
        const catMeta = a.category ? customCatMap.get(a.category) || null : null;
        if (!matchesAssetSearch(a, exportQuery, catMeta)) return false;
      }
      return true;
    });
  }, [uploadedAssets, svgOnly, exportFilterCat, exportQuery, customCatMap]);

  const exportCategoryTabs = useMemo(() => {
    const base = svgOnly ? uploadedAssets.filter((a) => isSvgAsset(a)) : uploadedAssets;
    const counts = new Map<string, number>();
    for (const a of base) {
      const cat = a.category || 'prop';
      counts.set(cat, (counts.get(cat) || 0) + 1);
    }
    return Array.from(counts.entries()).map(([id, count]) => ({
      id,
      label: categoryLabelMap.get(id) || id,
      count,
    }));
  }, [uploadedAssets, svgOnly, categoryLabelMap]);

  const selectedExportAssets = useMemo(
    () => uploadedAssets.filter((a) => exportSelectedIds.has(a.id)),
    [uploadedAssets, exportSelectedIds]
  );

  const exportStats = useMemo(() => {
    const catIds = new Set(
      selectedExportAssets
        .map((a) => a.category)
        .filter((id): id is string => Boolean(id) && customCatMap.has(id!))
    );
    const svgCount = selectedExportAssets.filter((a) => isSvgAsset(a)).length;
    const approxBytes = selectedExportAssets.reduce((sum, a) => sum + estimateAssetBytes(a), 0);
    return { count: selectedExportAssets.length, svgCount, customCatCount: catIds.size, approxBytes };
  }, [selectedExportAssets, customCatMap]);

  const importPreviewItems = useMemo(() => {
    if (!importSource) return [];
    return importSource.assets.map((asset) => {
      const effectiveCat =
        targetCatOverride === 'keep' ? asset.category || 'prop' : targetCatOverride;
      const conflict = findConflictingAsset(asset, effectiveCat, uploadedAssets);
      return {
        asset,
        effectiveCat,
        hasConflict: Boolean(conflict),
        conflictName: conflict?.name,
      };
    });
  }, [importSource, targetCatOverride, uploadedAssets]);

  const importPlanPreview = useMemo(() => {
    if (!importSource) return null;
    const chosen = importSource.assets.filter((a) => importSelectedIds.has(a.id));
    if (chosen.length === 0) {
      return { added: 0, overwritten: 0, skipped: 0, newCats: 0, totalSelected: 0 };
    }
    const plan = planSvgLibraryImport({
      selectedAssets: chosen,
      sourceCategories: importSource.categories,
      existingAssets: uploadedAssets,
      existingCategories: customCategories,
      conflictMode,
      targetCategoryOverride: targetCatOverride,
      makeId: () => 'preview_id',
    });
    return {
      added: plan.addedCount,
      overwritten: plan.overwrittenCount,
      skipped: plan.skippedCount,
      newCats: plan.createdCategoriesCount,
      totalSelected: chosen.length,
    };
  }, [importSource, importSelectedIds, uploadedAssets, customCategories, conflictMode, targetCatOverride]);

  if (!open) return null;

  const toggleExportId = (id: string) => {
    setExportSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleImportId = (id: string) => {
    setImportSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleExportConfirm = () => {
    if (selectedExportAssets.length === 0) return;
    setErrorMsg(null);
    try {
      const bundle = buildSvgLibraryBundle(
        selectedExportAssets,
        customCategories,
        bundleLabel.trim() || 'Thư viện SVG PhanCanhVN'
      );
      const { fileName, byteSize } = downloadSvgLibraryBundle(bundle);
      onExportSuccess({
        count: selectedExportAssets.length,
        fileName,
        byteSize,
        format: 'json',
      });
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể xuất gói thư viện SVG.');
    }
  };

  const handleExportZipConfirm = async () => {
    if (exportStats.svgCount === 0 || isZipping) return;
    setErrorMsg(null);
    setIsZipping(true);
    setZipProgress({ percent: 0, status: 'Đang chuẩn bị danh sách file SVG...' });
    try {
      const { fileName, byteSize, exportedCount, skippedCount } = await exportSelectedSvgsAsZip({
        selectedAssets: selectedExportAssets,
        categoryLabelMap,
        label: bundleLabel.trim() || 'Thư viện SVG PhanCanhVN',
        groupByCategory: true,
        onProgress: (info) => setZipProgress(info),
      });
      onExportSuccess({
        count: exportedCount,
        fileName,
        byteSize,
        format: 'zip',
        skippedCount,
      });
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể nén file SVG thành ZIP.');
    } finally {
      setIsZipping(false);
      setZipProgress(null);
    }
  };

  const handleFilesChosen = async (files: File[]) => {
    if (files.length === 0) return;
    setErrorMsg(null);
    setIsReadingFile(true);
    try {
      const parsed = await parseSvgLibraryInputFiles(files);
      setImportSource(parsed);
      setImportSelectedIds(new Set(parsed.assets.map((a) => a.id)));
      setTargetCatOverride(
        parsed.kind === 'bundle' || (parsed.kind === 'zip' && parsed.categories.length > 0)
          ? 'keep'
          : 'prop'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể đọc tệp đã chọn.');
    } finally {
      setIsReadingFile(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!importSource || isCommitting) return;
    const chosen = importSource.assets.filter((a) => importSelectedIds.has(a.id));
    if (chosen.length === 0) return;
    setErrorMsg(null);
    setIsCommitting(true);
    try {
      const plan = planSvgLibraryImport({
        selectedAssets: chosen,
        sourceCategories: importSource.categories,
        existingAssets: uploadedAssets,
        existingCategories: customCategories,
        conflictMode,
        targetCategoryOverride: targetCatOverride,
        makeId,
      });
      await onCommitImport(plan);
      setImportSource(null);
      setImportSelectedIds(new Set());
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể lưu tài sản vào kho.');
    } finally {
      setIsCommitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-black/75 md:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isCommitting) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Xuất và nhập thư viện SVG"
    >
      <div className="relative w-full h-[100dvh] md:w-[min(980px,94vw)] md:h-[min(780px,90vh)] bg-[#14141a] md:border border-[#2e2e3a] shadow-[0_18px_48px_rgba(0,0,0,0.68)] flex flex-col overflow-hidden text-white">
        {/* Hidden import input */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".zip,application/zip,application/x-zip-compressed,.json,application/json,.svg,image/svg+xml"
          multiple
          className="hidden"
          onChange={(e) => {
            const list = Array.from(e.target.files || []);
            e.target.value = '';
            if (list.length > 0) void handleFilesChosen(list);
          }}
        />

        {/* Header */}
        <header className="h-12 px-3 md:px-4 bg-[#101015] border-b border-[#2b2b36] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Package className="w-4 h-4 text-sky-400 shrink-0" />
            <h2 className="text-[13px] md:text-sm font-semibold truncate">
              Xuất / Nhập thư viện SVG
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isCommitting}
            className="inline-flex items-center gap-1 px-2.5 h-8 bg-[#1c1c26] border border-[#343442] hover:bg-white hover:text-[#121214] text-[11px] font-mono font-bold uppercase whitespace-nowrap cursor-pointer disabled:opacity-45"
          >
            <X className="w-3.5 h-3.5" />
            Đóng
          </button>
        </header>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 bg-[#121218] border-b border-[#2b2b36] shrink-0">
          <button
            type="button"
            onClick={() => {
              setMode('export');
              setErrorMsg(null);
            }}
            className={`h-10 inline-flex items-center justify-center gap-1.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
              mode === 'export'
                ? 'border-sky-400 text-white bg-[#1a1a24]'
                : 'border-transparent text-white/55 hover:text-white'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            Xuất thư viện ({uploadedAssets.filter((a) => isSvgAsset(a)).length} SVG)
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('import');
              setErrorMsg(null);
            }}
            className={`h-10 inline-flex items-center justify-center gap-1.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
              mode === 'import'
                ? 'border-sky-400 text-white bg-[#1a1a24]'
                : 'border-transparent text-white/55 hover:text-white'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            Nhập thư viện
          </button>
        </div>

        {/* Inline Error */}
        {errorMsg && (
          <div className="px-3 py-2 bg-rose-950/70 border-b border-rose-500/40 text-rose-200 text-xs flex items-center justify-between gap-2 shrink-0">
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="text-rose-200/80 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* ==================== EXPORT MODE ==================== */}
        {mode === 'export' ? (
          <>
            {/* Filter & Selection Toolbar */}
            <div className="p-3 bg-[#15151d] border-b border-[#2b2b36] space-y-2 shrink-0">
              <div className="flex items-center gap-2 flex-wrap">
                <label className="relative flex-1 min-w-[180px]">
                  <Search className="w-3.5 h-3.5 text-white/40 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={exportQuery}
                    onChange={(e) => setExportQuery(e.target.value)}
                    placeholder="Lọc tên mẫu, nhóm hoặc từ khóa..."
                    className="w-full h-8 pl-8 pr-2.5 bg-[#0e0e13] border border-[#343442] text-xs text-white placeholder:text-white/35 outline-none focus:border-sky-400"
                  />
                </label>

                <label className="inline-flex items-center gap-1.5 text-[11px] text-white/80 cursor-pointer whitespace-nowrap px-2 h-8 border border-[#30303e] bg-[#1c1c26]">
                  <input
                    type="checkbox"
                    checked={svgOnly}
                    onChange={(e) => setSvgOnly(e.target.checked)}
                    className="accent-sky-400 w-3.5 h-3.5 cursor-pointer"
                  />
                  Chỉ hiện SVG
                </label>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setExportSelectedIds((prev) => {
                        const next = new Set(prev);
                        for (const item of exportCandidates) next.add(item.id);
                        return next;
                      })
                    }
                    className="h-8 px-2.5 border border-[#343442] bg-[#1c1c26] hover:border-white text-[11px] font-medium whitespace-nowrap cursor-pointer"
                  >
                    Chọn tất cả
                  </button>
                  <button
                    type="button"
                    onClick={() => setExportSelectedIds(new Set())}
                    className="h-8 px-2.5 border border-[#343442] bg-[#1c1c26] hover:border-white text-[11px] font-medium text-white/75 whitespace-nowrap cursor-pointer"
                  >
                    Bỏ chọn
                  </button>
                </div>
              </div>

              {exportCategoryTabs.length > 0 && (
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  <button
                    type="button"
                    onClick={() => setExportFilterCat('all')}
                    className={`h-7 px-2.5 border text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                      exportFilterCat === 'all'
                        ? 'bg-white text-[#121214] border-white font-semibold'
                        : 'bg-[#1c1c26] text-white/70 border-[#30303e] hover:border-white/60'
                    }`}
                  >
                    Tất cả
                  </button>
                  {exportCategoryTabs.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setExportFilterCat(tab.id)}
                      className={`h-7 px-2.5 border text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                        exportFilterCat === tab.id
                          ? 'bg-white text-[#121214] border-white font-semibold'
                          : 'bg-[#1c1c26] text-white/70 border-[#30303e] hover:border-white/60'
                      }`}
                    >
                      {tab.label} · <span className="tabular-nums">{tab.count}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Export Asset Grid */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 studio-scroll">
              {exportCandidates.length === 0 ? (
                <div className="h-full min-h-[180px] flex flex-col items-center justify-center text-center text-white/50 text-xs gap-2 px-4">
                  <Package className="w-7 h-7 text-white/25" />
                  <p className="max-w-sm leading-relaxed">
                    {uploadedAssets.length === 0
                      ? 'Thư viện cá nhân đang trống. Hãy dùng "Tách sheet → SVG" hoặc tải ảnh lên trước khi xuất.'
                      : 'Không có tài sản nào khớp bộ lọc hiện tại. Bạn có thể bỏ chọn "Chỉ hiện SVG" hoặc xóa từ khóa tìm.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
                  {exportCandidates.map((item) => {
                    const checked = exportSelectedIds.has(item.id);
                    const catLabel = categoryLabelMap.get(item.category || 'prop') || 'Đạo cụ';
                    const isSvg = isSvgAsset(item);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleExportId(item.id)}
                        className={`text-left border flex flex-col overflow-hidden transition-colors cursor-pointer ${
                          checked
                            ? 'bg-[#1e2430] border-sky-400'
                            : 'bg-[#191922] border-[#2e2e3c] opacity-70 hover:opacity-100 hover:border-white/50'
                        }`}
                      >
                        <div
                          className="relative h-24 w-full flex items-center justify-center p-2 overflow-hidden"
                          style={CHECKER_STYLE}
                        >
                          <img
                            src={item.thumbnail || item.src}
                            alt={item.name}
                            className="max-w-full max-h-full object-contain pointer-events-none"
                          />
                          <span
                            className={`absolute top-1.5 left-1.5 w-5 h-5 flex items-center justify-center border ${
                              checked
                                ? 'bg-sky-400 border-sky-200 text-[#09131c]'
                                : 'bg-[#14141a]/80 border-white/40 text-transparent'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" />
                          </span>
                          <span className="absolute bottom-1 right-1 px-1 py-0.5 bg-[#121218]/85 text-white/90 font-mono text-[9px] font-bold uppercase leading-none">
                            {isSvg ? 'SVG' : (item.format || 'IMG').toUpperCase()}
                          </span>
                        </div>
                        <div className="p-1.5 min-w-0">
                          <div className="text-[11px] font-semibold text-white truncate">
                            {item.name}
                          </div>
                          <div className="text-[10px] text-white/45 truncate tabular-nums">
                            {catLabel} · {formatTransferBytes(estimateAssetBytes(item))}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Export Sticky Footer */}
            <div className="p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-[#111116] border-t border-[#2b2b36] flex flex-col sm:flex-row sm:items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <input
                  type="text"
                  value={bundleLabel}
                  onChange={(e) => setBundleLabel(e.target.value)}
                  placeholder="Tên gói thư viện..."
                  className="flex-1 min-w-0 max-w-[260px] h-9 px-2.5 bg-[#0e0e13] border border-[#343442] text-xs text-white outline-none focus:border-sky-400"
                />
                <span className="text-[11px] text-white/55 tabular-nums whitespace-nowrap">
                  {exportStats.count} mẫu · {formatTransferBytes(exportStats.approxBytes)}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleExportZipConfirm()}
                  disabled={exportStats.svgCount === 0 || isZipping}
                  title="Đóng gói thẳng từng file .svg chuẩn Adobe Illustrator / Figma / Inkscape vào file ZIP (chia sẵn theo thư mục danh mục)"
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 h-9 bg-white hover:bg-white/90 text-[#121214] font-mono text-[11px] font-bold uppercase whitespace-nowrap cursor-pointer disabled:opacity-40"
                >
                  {isZipping ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <FileArchive className="w-4 h-4" />
                  )}
                  Xuất {exportStats.svgCount} SVG (.zip)
                </button>
                <button
                  type="button"
                  onClick={handleExportConfirm}
                  disabled={exportStats.count === 0 || isZipping}
                  title="Xuất gói thư viện JSON để nhập lại sang PhanCanhVN trên máy khác (giữ nguyên điểm neo, tag và danh mục)"
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 h-9 bg-emerald-500 hover:bg-emerald-400 text-[#051a12] font-mono text-[11px] font-bold uppercase whitespace-nowrap cursor-pointer disabled:opacity-40"
                >
                  <Download className="w-4 h-4" />
                  Xuất gói (.json)
                </button>
              </div>
            </div>
          </>
        ) : (
          /* ==================== IMPORT MODE ==================== */
          <>
            {!importSource ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  const dropped = Array.from(e.dataTransfer.files || []);
                  if (dropped.length > 0) void handleFilesChosen(dropped);
                }}
                className={`flex-1 min-h-0 flex items-center justify-center p-4 ${
                  isDragging ? 'bg-sky-950/35 ring-2 ring-inset ring-sky-400' : 'bg-[#0f0f15]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isReadingFile}
                  className="max-w-lg w-full py-12 px-6 border-2 border-dashed border-[#3a3a4c] hover:border-white bg-[#15151e] flex flex-col items-center gap-3 text-center cursor-pointer transition-colors"
                >
                  {isReadingFile ? (
                    <Loader2 className="w-8 h-8 animate-spin text-sky-400" />
                  ) : (
                    <FileJson className="w-8 h-8 text-sky-400" />
                  )}
                  <div className="space-y-1">
                    <div className="text-sm font-semibold text-white">
                      Chọn file nén .zip chứa SVG, gói .json hoặc nhiều file .svg
                    </div>
                    <p className="text-xs text-white/55 leading-relaxed">
                      Hỗ trợ nhập thẳng tệp .zip gồm từng file .svg (từ PhanCanhVN, Adobe Illustrator, Figma...). Sau khi đọc tệp, bạn sẽ xem trước, tick chọn mẫu muốn lấy và giữ nguyên thư mục con làm danh mục hoặc gộp vào mục tùy ý.
                    </p>
                  </div>
                  <span className="mt-1 inline-flex items-center gap-1.5 px-4 h-9 bg-white text-[#121214] font-mono text-[11px] font-bold uppercase">
                    <FolderOpen className="w-4 h-4" />
                    Chọn tệp từ máy
                  </span>
                </button>
              </div>
            ) : (
              <>
                {/* Import Step 2 Controls */}
                <div className="p-3 bg-[#15151d] border-b border-[#2b2b36] space-y-2 shrink-0">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">
                        {importSource.label}
                      </div>
                      <div className="text-[11px] text-white/50 tabular-nums">
                        {importSource.assets.length} tài sản
                        {importSource.categories.length > 0 &&
                          ` · ${importSource.categories.length} danh mục kèm theo`}
                        {importSource.exportedAt &&
                          ` · Xuất ${new Date(importSource.exportedAt).toLocaleDateString('vi-VN')}`}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setImportSelectedIds(new Set(importSource.assets.map((a) => a.id)))
                        }
                        className="h-8 px-2.5 border border-[#343442] bg-[#1c1c26] hover:border-white text-[11px] font-medium whitespace-nowrap cursor-pointer"
                      >
                        Chọn hết
                      </button>
                      <button
                        type="button"
                        onClick={() => setImportSelectedIds(new Set())}
                        className="h-8 px-2.5 border border-[#343442] bg-[#1c1c26] hover:border-white text-[11px] font-medium text-white/75 whitespace-nowrap cursor-pointer"
                      >
                        Bỏ chọn
                      </button>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="h-8 px-2.5 border border-[#343442] bg-[#1c1c26] hover:border-white text-[11px] font-medium whitespace-nowrap cursor-pointer"
                      >
                        Đổi file
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <label className="flex items-center gap-2 text-[11px]">
                      <span className="text-white/55 whitespace-nowrap">Đưa vào mục</span>
                      <select
                        value={targetCatOverride}
                        onChange={(e) => setTargetCatOverride(e.target.value)}
                        className="flex-1 min-w-0 h-8 px-2 bg-[#0e0e13] border border-[#343442] text-xs text-white outline-none focus:border-sky-400"
                      >
                        {(importSource.kind === 'bundle' ||
                          (importSource.kind === 'zip' && importSource.categories.length > 0)) && (
                          <option value="keep">
                            {importSource.kind === 'zip'
                              ? 'Giữ theo thư mục con trong ZIP'
                              : 'Giữ nguyên danh mục gốc'}
                          </option>
                        )}
                        {categoryOptions.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <div className="flex items-center gap-1.5 text-[11px]">
                      <span className="text-white/55 whitespace-nowrap">Nếu trùng tên</span>
                      <div className="grid grid-cols-3 gap-1 flex-1">
                        {(
                          [
                            { id: 'duplicate', label: 'Bản sao' },
                            { id: 'skip', label: 'Bỏ qua' },
                            { id: 'overwrite', label: 'Ghi đè' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setConflictMode(opt.id)}
                            className={`h-8 border text-[10px] font-semibold whitespace-nowrap cursor-pointer ${
                              conflictMode === opt.id
                                ? 'bg-white text-[#121214] border-white'
                                : 'bg-[#1c1c26] text-white/75 border-[#30303e] hover:border-white/60'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Import Asset Selection Grid */}
                <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 studio-scroll">
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
                    {importPreviewItems.map(({ asset, effectiveCat, hasConflict }) => {
                      const checked = importSelectedIds.has(asset.id);
                      const catLabel = categoryLabelMap.get(effectiveCat) || effectiveCat;
                      return (
                        <button
                          key={asset.id}
                          type="button"
                          onClick={() => toggleImportId(asset.id)}
                          className={`text-left border flex flex-col overflow-hidden transition-colors cursor-pointer ${
                            checked
                              ? hasConflict
                                ? 'bg-[#262119] border-amber-400'
                                : 'bg-[#1e2430] border-sky-400'
                              : 'bg-[#191922] border-[#2e2e3c] opacity-65 hover:opacity-100'
                          }`}
                        >
                          <div
                            className="relative h-24 w-full flex items-center justify-center p-2 overflow-hidden"
                            style={CHECKER_STYLE}
                          >
                            <img
                              src={asset.thumbnail || asset.src}
                              alt={asset.name}
                              className="max-w-full max-h-full object-contain pointer-events-none"
                            />
                            <span
                              className={`absolute top-1.5 left-1.5 w-5 h-5 flex items-center justify-center border ${
                                checked
                                  ? 'bg-sky-400 border-sky-200 text-[#09131c]'
                                  : 'bg-[#14141a]/80 border-white/40 text-transparent'
                              }`}
                            >
                              <Check className="w-3.5 h-3.5" />
                            </span>
                            {hasConflict && (
                              <span className="absolute top-1.5 right-1.5 px-1 py-0.5 bg-amber-400 text-[#1c1404] font-mono text-[9px] font-bold uppercase leading-none">
                                Trùng
                              </span>
                            )}
                          </div>
                          <div className="p-1.5 min-w-0">
                            <div className="text-[11px] font-semibold text-white truncate">
                              {asset.name}
                            </div>
                            <div className="text-[10px] text-white/45 truncate">
                              {catLabel}
                              {asset.nodeCount ? ` · ${asset.nodeCount} điểm` : ''}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Import Sticky Footer */}
                <div className="p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-[#111116] border-t border-[#2b2b36] flex flex-col sm:flex-row sm:items-center justify-between gap-2 shrink-0">
                  <div className="text-[11px] text-white/60 tabular-nums">
                    {importPlanPreview && importPlanPreview.totalSelected > 0 ? (
                      <>
                        Thêm <span className="text-white font-semibold">{importPlanPreview.added}</span>
                        {importPlanPreview.overwritten > 0 && (
                          <> · Ghi đè <span className="text-amber-300 font-semibold">{importPlanPreview.overwritten}</span></>
                        )}
                        {importPlanPreview.skipped > 0 && (
                          <> · Bỏ qua <span className="text-white/80 font-semibold">{importPlanPreview.skipped}</span></>
                        )}
                        {importPlanPreview.newCats > 0 && (
                          <> · +{importPlanPreview.newCats} danh mục</>
                        )}
                      </>
                    ) : (
                      'Chọn ít nhất 1 tài sản để nhập'
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleConfirmImport()}
                    disabled={
                      isCommitting ||
                      !importPlanPreview ||
                      (importPlanPreview.added === 0 && importPlanPreview.overwritten === 0)
                    }
                    className="inline-flex items-center justify-center gap-1.5 px-4 h-9 bg-emerald-500 hover:bg-emerald-400 text-[#051a12] font-mono text-[11px] font-bold uppercase whitespace-nowrap cursor-pointer disabled:opacity-40"
                  >
                    {isCommitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Upload className="w-4 h-4" />
                    )}
                    Nhập {importPlanPreview ? importPlanPreview.added + importPlanPreview.overwritten : 0} tài sản
                  </button>
                </div>
              </>
            )}
          </>
        )}
        <ProcessingOverlay
          variant="contained"
          open={isZipping || isReadingFile || isCommitting}
          stage={
            isZipping
              ? 'NÉN THƯ VIỆN ZIP'
              : isReadingFile
                ? 'ĐỌC TỆP NHẬP'
                : 'LƯU TÀI SẢN'
          }
          title={
            isZipping
              ? 'Đang đóng gói các file SVG chuẩn Illustrator...'
              : isReadingFile
                ? 'Đang đọc và kiểm tra tệp SVG/ZIP/JSON...'
                : 'Đang nhập tài sản vào thư viện cục bộ...'
          }
          status={
            isZipping
              ? zipProgress?.status || 'Đang xử lý...'
              : isCommitting
                ? 'Đang lưu vào IndexedDB...'
                : 'Đang phân tích cấu trúc tệp...'
          }
          percent={isZipping ? zipProgress?.percent ?? 0 : null}
          accent={isCommitting ? 'emerald' : 'sky'}
          hint="Tất cả tệp được xử lý cục bộ trên thiết bị."
          zIndexClass="z-50"
        />
      </div>
    </div>
  );
};
