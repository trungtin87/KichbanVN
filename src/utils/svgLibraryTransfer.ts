import JSZip from 'jszip';
import {
  CustomAssetCategory,
  CustomAssetItem,
  CustomLibraryCategory,
} from '../types/storyboard';
import {
  buildAssetSearchIndex,
  extractKeywordsFromText,
  normalizeSearchText,
  parseSvgAspectRatio,
} from './customAssetStore';
import { countSvgPathNodes } from './sheetVectorizer';
import { decodeSvgDataUrl, inspectSvgColors } from './svgColorizer';

export const SVG_LIBRARY_BUNDLE_FORMAT = 'phancanhvn-svg-library' as const;
export const SVG_LIBRARY_BUNDLE_VERSION = 1 as const;
export const SVG_LIBRARY_FILE_EXT = '.phancanhvn-svg.json';

export type ImportConflictMode = 'duplicate' | 'skip' | 'overwrite';

export interface SvgLibraryBundle {
  format: typeof SVG_LIBRARY_BUNDLE_FORMAT;
  version: typeof SVG_LIBRARY_BUNDLE_VERSION;
  appName: 'PhanCanhVN';
  exportedAt: number;
  label?: string;
  categories: CustomLibraryCategory[];
  assets: CustomAssetItem[];
}

export interface ParsedSvgImportSource {
  kind: 'bundle' | 'zip' | 'raw-svg';
  label: string;
  exportedAt?: number;
  categories: CustomLibraryCategory[];
  assets: CustomAssetItem[];
  skippedCount: number;
}

export interface ImportPlanResult {
  categoriesToSave: CustomLibraryCategory[];
  assetsToSave: CustomAssetItem[];
  addedCount: number;
  overwrittenCount: number;
  skippedCount: number;
  createdCategoriesCount: number;
}

export function isSvgAsset(asset: Pick<CustomAssetItem, 'format' | 'src'>): boolean {
  if ((asset.format || '').toLowerCase() === 'svg') return true;
  if (/^data:image\/svg\+xml/i.test(asset.src || '')) return true;
  return /\.svg($|\?)/i.test(asset.src || '');
}

export function estimateStringBytes(text: string): number {
  return new TextEncoder().encode(text).length;
}

export function formatTransferBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10240 ? 1 : 0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function estimateAssetBytes(asset: CustomAssetItem): number {
  let total = asset.src ? asset.src.length : 0;
  if (asset.thumbnail && asset.thumbnail !== asset.src) {
    total += asset.thumbnail.length;
  }
  return total;
}

export function buildSvgLibraryBundle(
  selectedAssets: CustomAssetItem[],
  allCustomCategories: CustomLibraryCategory[],
  label?: string
): SvgLibraryBundle {
  const usedCatIds = new Set(
    selectedAssets
      .map((a) => a.category)
      .filter((id): id is string => Boolean(id))
  );
  const categories = allCustomCategories.filter((c) => usedCatIds.has(c.id));

  // Normalize portable asset entries (avoid carrying transient bloat while keeping all vector & color metadata)
  const assets: CustomAssetItem[] = selectedAssets.map((a) => ({
    ...a,
    source: 'upload',
  }));

  return {
    format: SVG_LIBRARY_BUNDLE_FORMAT,
    version: SVG_LIBRARY_BUNDLE_VERSION,
    appName: 'PhanCanhVN',
    exportedAt: Date.now(),
    label: label?.trim() || undefined,
    categories,
    assets,
  };
}

export function serializeSvgLibraryBundle(bundle: SvgLibraryBundle): string {
  return JSON.stringify(bundle);
}

function makeSafeFileSlug(raw: string): string {
  const clean = normalizeSearchText(raw)
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]+/g, '')
    .slice(0, 48);
  return clean || 'thu-vien-svg';
}

export function downloadSvgLibraryBundle(bundle: SvgLibraryBundle): {
  fileName: string;
  byteSize: number;
} {
  const json = serializeSvgLibraryBundle(bundle);
  const byteSize = estimateStringBytes(json);
  const d = new Date(bundle.exportedAt);
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(
    d.getDate()
  ).padStart(2, '0')}`;
  const fileName = `${makeSafeFileSlug(bundle.label || 'phancanhvn-svg')}-${stamp}${SVG_LIBRARY_FILE_EXT}`;

  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);

  return { fileName, byteSize };
}

function sanitizeImportedCategory(raw: unknown): CustomLibraryCategory | null {
  if (!raw || typeof raw !== 'object') return null;
  const c = raw as Partial<CustomLibraryCategory>;
  if (typeof c.id !== 'string' || !c.id.trim() || typeof c.name !== 'string' || !c.name.trim()) {
    return null;
  }
  const now = Date.now();
  return {
    id: c.id.trim(),
    name: c.name.trim(),
    description: typeof c.description === 'string' ? c.description : '',
    keywords: Array.isArray(c.keywords)
      ? c.keywords.filter((k): k is string => typeof k === 'string' && Boolean(k.trim()))
      : [],
    placement:
      c.placement === 'background' || c.placement === 'character' ? c.placement : 'overlay',
    createdAt: typeof c.createdAt === 'number' ? c.createdAt : now,
    updatedAt: typeof c.updatedAt === 'number' ? c.updatedAt : now,
  };
}

function sanitizeImportedAsset(raw: unknown, fallbackIdx: number): CustomAssetItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const a = raw as Partial<CustomAssetItem>;
  if (typeof a.name !== 'string' || !a.name.trim() || typeof a.src !== 'string' || !a.src.trim()) {
    return null;
  }
  const now = Date.now();
  const isSvg = isSvgAsset({ format: a.format, src: a.src });
  const aspect =
    typeof a.aspect === 'number' && Number.isFinite(a.aspect) && a.aspect > 0.05 && a.aspect < 20
      ? a.aspect
      : 1;
  return {
    id: typeof a.id === 'string' && a.id.trim() ? a.id.trim() : `imp_${now}_${fallbackIdx}`,
    name: a.name.trim(),
    src: a.src,
    thumbnail: typeof a.thumbnail === 'string' && a.thumbnail.trim() ? a.thumbnail : undefined,
    aspect,
    createdAt: typeof a.createdAt === 'number' ? a.createdAt : now + fallbackIdx,
    category: typeof a.category === 'string' && a.category.trim() ? a.category.trim() : 'prop',
    group: typeof a.group === 'string' && a.group.trim() ? a.group.trim() : undefined,
    source: 'upload',
    format: typeof a.format === 'string' && a.format.trim() ? a.format.toLowerCase() : isSvg ? 'svg' : 'png',
    width: typeof a.width === 'number' && a.width > 0 ? a.width : undefined,
    height: typeof a.height === 'number' && a.height > 0 ? a.height : undefined,
    orientation:
      a.orientation === 'landscape' || a.orientation === 'portrait' || a.orientation === 'square'
        ? a.orientation
        : aspect > 1.12
          ? 'landscape'
          : aspect < 0.88
            ? 'portrait'
            : 'square',
    tags: Array.isArray(a.tags)
      ? a.tags.filter((t): t is string => typeof t === 'string' && Boolean(t.trim()))
      : undefined,
    searchIndex: typeof a.searchIndex === 'string' ? a.searchIndex : undefined,
    indexedAt: typeof a.indexedAt === 'number' ? a.indexedAt : now,
    viewBox: typeof a.viewBox === 'string' ? a.viewBox : undefined,
    anchor:
      a.anchor &&
      typeof a.anchor.x === 'number' &&
      typeof a.anchor.y === 'number'
        ? { x: Math.max(0, Math.min(1, a.anchor.x)), y: Math.max(0, Math.min(1, a.anchor.y)) }
        : undefined,
    origin: a.origin === 'sheet-split' || a.origin === 'single' ? a.origin : undefined,
    nodeCount: typeof a.nodeCount === 'number' && a.nodeCount >= 0 ? a.nodeCount : undefined,
    hasSilhouetteFill:
      typeof a.hasSilhouetteFill === 'boolean' ? a.hasSilhouetteFill : undefined,
    svgFillColor: typeof a.svgFillColor === 'string' ? a.svgFillColor : undefined,
    svgStrokeColor: typeof a.svgStrokeColor === 'string' ? a.svgStrokeColor : undefined,
  };
}

/**
 * Parses a JSON string representing a PhanCanhVN SVG library bundle.
 * Pure function suitable for unit testing in Node as well as browser import.
 */
export function parseSvgLibraryBundleJson(rawText: string): ParsedSvgImportSource {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('File JSON không hợp lệ hoặc bị lỗi định dạng.');
  }
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Cấu trúc gói thư viện SVG không hợp lệ.');
  }
  const obj = parsed as Record<string, unknown>;
  const rawAssets = Array.isArray(obj.assets) ? obj.assets : null;
  if (!rawAssets) {
    throw new Error('File này không chứa danh sách tài sản (assets).');
  }
  // Soft check on format if present
  if (
    obj.format !== undefined &&
    obj.format !== SVG_LIBRARY_BUNDLE_FORMAT &&
    obj.format !== 'inkboard-svg-library'
  ) {
    throw new Error('Định dạng gói thư viện không được hỗ trợ.');
  }

  const rawCategories = Array.isArray(obj.categories) ? obj.categories : [];
  const categories = rawCategories
    .map((c) => sanitizeImportedCategory(c))
    .filter((c): c is CustomLibraryCategory => c !== null);

  const assets: CustomAssetItem[] = [];
  let skippedCount = 0;
  rawAssets.forEach((raw, idx) => {
    const clean = sanitizeImportedAsset(raw, idx);
    if (clean) assets.push(clean);
    else skippedCount++;
  });

  if (assets.length === 0) {
    throw new Error('Không tìm thấy tài sản hợp lệ nào bên trong gói này.');
  }

  return {
    kind: 'bundle',
    label: typeof obj.label === 'string' && obj.label.trim() ? obj.label.trim() : 'Gói thư viện SVG',
    exportedAt: typeof obj.exportedAt === 'number' ? obj.exportedAt : undefined,
    categories,
    assets,
    skippedCount,
  };
}

function buildAssetFromSvgMarkup(
  svgText: string,
  fileName: string,
  index: number,
  options?: {
    idPrefix?: string;
    category?: CustomAssetCategory;
    group?: string;
    folderTokens?: string[];
  }
): CustomAssetItem | null {
  if (!/<svg\b/i.test(svgText)) return null;
  const now = Date.now();
  const aspect = parseSvgAspectRatio(svgText) || 1;
  const vbMatch = svgText.match(
    /\bviewBox\s*=\s*["']\s*([-\d.+eE]+)[\s,]+([-\d.+eE]+)[\s,]+([\d.+eE]+)[\s,]+([\d.+eE]+)\s*["']/i
  );
  const viewBox = vbMatch
    ? `${vbMatch[1]} ${vbMatch[2]} ${vbMatch[3]} ${vbMatch[4]}`
    : undefined;
  const wMatch = svgText.match(/\bwidth\s*=\s*["']\s*([\d.]+)/i);
  const hMatch = svgText.match(/\bheight\s*=\s*["']\s*([\d.]+)/i);
  const width = wMatch ? Math.round(parseFloat(wMatch[1])) : vbMatch ? Math.round(parseFloat(vbMatch[3])) : undefined;
  const height = hMatch ? Math.round(parseFloat(hMatch[1])) : vbMatch ? Math.round(parseFloat(vbMatch[4])) : undefined;

  const colors = inspectSvgColors(svgText);
  const nodeCount = countSvgPathNodes(svgText);
  const src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgText)}`;
  const name =
    fileName
      .replace(/\.svg$/i, '')
      .replace(/[-_]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim() || `Vector ${index + 1}`;
  const category = options?.category || 'prop';
  const tags = [
    ...extractKeywordsFromText(name),
    ...(options?.folderTokens || []),
    'svg',
    'import',
  ];
  const orientation: 'landscape' | 'portrait' | 'square' =
    aspect > 1.12 ? 'landscape' : aspect < 0.88 ? 'portrait' : 'square';
  const { tags: indexedTags, searchIndex } = buildAssetSearchIndex(
    {
      name,
      group: options?.group,
      format: 'svg',
      category,
      tags,
      width: width && width > 0 ? width : undefined,
      height: height && height > 0 ? height : undefined,
      orientation,
    },
    null
  );

  return {
    id: `${options?.idPrefix || 'rawsvg'}_${now}_${index}`,
    name,
    src,
    aspect,
    createdAt: now + index,
    category,
    group: options?.group || 'Nhập SVG',
    source: 'upload',
    format: 'svg',
    width: width && width > 0 ? width : undefined,
    height: height && height > 0 ? height : undefined,
    orientation,
    viewBox,
    nodeCount: nodeCount > 0 ? nodeCount : undefined,
    hasSilhouetteFill: colors.hasFillLayer && colors.fillColor !== 'transparent',
    svgFillColor: colors.hasFillLayer ? colors.fillColor : undefined,
    svgStrokeColor: colors.strokeColor,
    tags: indexedTags,
    searchIndex,
    indexedAt: now,
  };
}

/**
 * Parses a `.zip` archive containing individual `.svg` files (such as archives exported from
 * PhanCanhVN, Adobe Illustrator, or organized vector asset packs).
 * Subfolder names are converted into importable categories automatically.
 */
export async function parseSvgZipBuffer(
  data: ArrayBuffer | Uint8Array,
  zipFileName = 'thu-vien-svg.zip'
): Promise<ParsedSvgImportSource> {
  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(data);
  } catch {
    throw new Error('Không thể giải nén tệp ZIP này. Vui lòng kiểm tra lại tệp.');
  }

  const now = Date.now();
  const folderCatMap = new Map<string, CustomLibraryCategory>();
  const assets: CustomAssetItem[] = [];
  let skippedCount = 0;

  const entries = Object.values(zip.files).filter((entry) => !entry.dir);
  let idx = 0;

  for (const entry of entries) {
    const rawPath = entry.name.replace(/\\/g, '/');
    // Skip macOS metadata & hidden files
    if (
      rawPath.startsWith('__MACOSX/') ||
      rawPath.split('/').some((seg) => seg.startsWith('.') || seg.startsWith('._'))
    ) {
      continue;
    }

    const parts = rawPath.split('/').filter(Boolean);
    const fileName = parts[parts.length - 1] || '';
    if (!/\.svg$/i.test(fileName)) {
      skippedCount++;
      continue;
    }

    try {
      const svgText = await entry.async('text');
      const folderName =
        parts.length >= 2
          ? parts[parts.length - 2]
              .replace(/[-_]+/g, ' ')
              .replace(/\s+/g, ' ')
              .trim()
          : '';

      let categoryId: CustomAssetCategory = 'prop';
      let folderTokens: string[] = [];
      if (folderName) {
        const folderSlug = makeSafeFileSlug(folderName);
        const catKey = `zipcat_${folderSlug}`;
        if (!folderCatMap.has(catKey)) {
          folderCatMap.set(catKey, {
            id: catKey,
            name: folderName,
            description: 'Nhập từ thư mục bên trong tệp ZIP',
            keywords: extractKeywordsFromText(folderName),
            placement: /boi canh|background|nen|scene/i.test(normalizeSearchText(folderName))
              ? 'background'
              : /nhan vat|character|char/i.test(normalizeSearchText(folderName))
                ? 'character'
                : 'overlay',
            createdAt: now,
            updatedAt: now,
          });
        }
        categoryId = catKey;
        folderTokens = extractKeywordsFromText(folderName);
      }

      const item = buildAssetFromSvgMarkup(svgText, fileName, idx, {
        idPrefix: 'zipsvg',
        category: categoryId,
        group: folderName || 'Nhập ZIP',
        folderTokens,
      });
      if (item) {
        assets.push(item);
        idx++;
      } else {
        skippedCount++;
      }
    } catch {
      skippedCount++;
    }
  }

  if (assets.length === 0) {
    throw new Error('Không tìm thấy file .svg hợp lệ nào bên trong tệp ZIP này.');
  }

  return {
    kind: 'zip',
    label: zipFileName.replace(/\.zip$/i, '') || `${assets.length} file SVG (ZIP)`,
    categories: Array.from(folderCatMap.values()),
    assets,
    skippedCount,
  };
}

/**
 * Parses user-selected files for import: a `.json` library bundle, a `.zip` archive of `.svg` files,
 * or one/more raw `.svg` files carried over from another computer.
 */
export async function parseSvgLibraryInputFiles(files: File[]): Promise<ParsedSvgImportSource> {
  if (files.length === 0) {
    throw new Error('Chưa chọn tệp nào để nhập.');
  }

  const zipFile = files.find(
    (f) =>
      f.type === 'application/zip' ||
      f.type === 'application/x-zip-compressed' ||
      /\.zip$/i.test(f.name)
  );
  if (zipFile) {
    const buffer = await zipFile.arrayBuffer();
    return parseSvgZipBuffer(buffer, zipFile.name);
  }

  const jsonFile = files.find(
    (f) => f.type === 'application/json' || /\.json$/i.test(f.name)
  );
  if (jsonFile) {
    const text = await jsonFile.text();
    const parsed = parseSvgLibraryBundleJson(text);
    if (!parsed.label || parsed.label === 'Gói thư viện SVG') {
      parsed.label = jsonFile.name.replace(/\.(phancanhvn-svg\.)?json$/i, '') || parsed.label;
    }
    return parsed;
  }

  const svgFiles = files.filter(
    (f) => f.type === 'image/svg+xml' || /\.svg$/i.test(f.name)
  );
  if (svgFiles.length === 0) {
    throw new Error(
      'Vui lòng chọn file gói (.json), tệp nén (.zip) chứa SVG hoặc các file hình vector (.svg).'
    );
  }

  const assets: CustomAssetItem[] = [];
  let skippedCount = files.length - svgFiles.length;

  for (let i = 0; i < svgFiles.length; i++) {
    const file = svgFiles[i];
    try {
      const svgText = await file.text();
      const item = buildAssetFromSvgMarkup(svgText, file.name, i, {
        idPrefix: 'rawsvg',
        category: 'prop',
        group: 'Nhập SVG',
      });
      if (item) assets.push(item);
      else skippedCount++;
    } catch {
      skippedCount++;
    }
  }

  if (assets.length === 0) {
    throw new Error('Không đọc được file .svg hợp lệ nào.');
  }

  return {
    kind: 'raw-svg',
    label: `${assets.length} file SVG rời`,
    categories: [],
    assets,
    skippedCount,
  };
}

/**
 * Checks whether an incoming asset conflicts with an existing item in the local library
 * (by identical ID or matching normalized name within the same category).
 */
export function findConflictingAsset(
  incoming: CustomAssetItem,
  targetCategory: CustomAssetCategory,
  existingAssets: CustomAssetItem[]
): CustomAssetItem | null {
  const byId = existingAssets.find((e) => e.id === incoming.id);
  if (byId) return byId;

  const normName = normalizeSearchText(incoming.name);
  if (!normName) return null;
  const byNameAndCat = existingAssets.find(
    (e) =>
      (e.category || 'prop') === targetCategory &&
      normalizeSearchText(e.name) === normName
  );
  return byNameAndCat || null;
}

/**
 * Pure planner that computes exactly which categories & assets will be saved into IndexedDB/localStorage.
 */
export function planSvgLibraryImport(params: {
  selectedAssets: CustomAssetItem[];
  sourceCategories: CustomLibraryCategory[];
  existingAssets: CustomAssetItem[];
  existingCategories: CustomLibraryCategory[];
  conflictMode: ImportConflictMode;
  targetCategoryOverride: 'keep' | CustomAssetCategory;
  makeId: () => string;
}): ImportPlanResult {
  const {
    selectedAssets,
    sourceCategories,
    existingAssets,
    existingCategories,
    conflictMode,
    targetCategoryOverride,
    makeId,
  } = params;

  const categoryMap = new Map<string, CustomLibraryCategory>();
  for (const cat of existingCategories) categoryMap.set(cat.id, cat);

  let createdCategoriesCount = 0;
  const categoriesToSave: CustomLibraryCategory[] = [...existingCategories];

  // If keeping original categories, create any missing custom categories referenced by selected assets
  if (targetCategoryOverride === 'keep') {
    const neededCatIds = new Set(
      selectedAssets
        .map((a) => a.category)
        .filter((id): id is string => Boolean(id))
    );
    for (const srcCat of sourceCategories) {
      if (neededCatIds.has(srcCat.id) && !categoryMap.has(srcCat.id)) {
        categoriesToSave.push(srcCat);
        categoryMap.set(srcCat.id, srcCat);
        createdCategoriesCount++;
      }
    }
  }

  const assetsToSave: CustomAssetItem[] = [];
  const usedIds = new Set(existingAssets.map((e) => e.id));
  let addedCount = 0;
  let overwrittenCount = 0;
  let skippedCount = 0;
  const now = Date.now();

  selectedAssets.forEach((incoming, idx) => {
    const finalCategory: CustomAssetCategory =
      targetCategoryOverride === 'keep'
        ? incoming.category || 'prop'
        : targetCategoryOverride;

    const conflict = findConflictingAsset(incoming, finalCategory, existingAssets);
    if (conflict && conflictMode === 'skip') {
      skippedCount++;
      return;
    }

    let finalId = incoming.id;
    let finalName = incoming.name;

    if (conflict && conflictMode === 'overwrite') {
      finalId = conflict.id;
      overwrittenCount++;
    } else {
      if (conflict && conflictMode === 'duplicate') {
        finalId = makeId();
        if (normalizeSearchText(conflict.name) === normalizeSearchText(incoming.name)) {
          finalName = `${incoming.name} (bản sao)`;
        }
      } else if (usedIds.has(finalId)) {
        finalId = makeId();
      }
      addedCount++;
    }
    usedIds.add(finalId);

    const catMeta = categoryMap.get(finalCategory) || null;
    const { tags, searchIndex } = buildAssetSearchIndex(
      {
        name: finalName,
        group: incoming.group,
        format: incoming.format,
        category: finalCategory,
        tags: incoming.tags,
        width: incoming.width,
        height: incoming.height,
        orientation: incoming.orientation,
      },
      catMeta
    );

    assetsToSave.push({
      ...incoming,
      id: finalId,
      name: finalName,
      category: finalCategory,
      source: 'upload',
      tags,
      searchIndex,
      indexedAt: now + idx,
      createdAt: conflict && conflictMode === 'overwrite' ? conflict.createdAt : now + idx,
    });
  });

  return {
    categoriesToSave,
    assetsToSave,
    addedCount,
    overwrittenCount,
    skippedCount,
    createdCategoriesCount,
  };
}

/**
 * Normalizes raw SVG markup so Adobe Illustrator, Affinity Designer, Inkscape, and Figma
 * open every asset with proper artboard dimensions and separate named layers (`fill`, `ink`).
 */
export function normalizeSvgForIllustrator(
  rawSvg: string,
  meta?: Pick<CustomAssetItem, 'width' | 'height' | 'aspect' | 'name'>
): string {
  let svg = rawSvg.trim();
  // Strip any existing XML prolog so we don't duplicate it
  svg = svg.replace(/^\s*<\?xml[\s\S]*?\?>\s*/i, '');

  const openMatch = svg.match(/<svg\b[^>]*>/i);
  if (!openMatch) return rawSvg;

  let openTag = openMatch[0];
  if (!/\bxmlns\s*=/i.test(openTag)) {
    openTag = openTag.replace(/^<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  }

  // Ensure explicit viewBox, width, and height for reliable Illustrator artboard import
  const vbMatch = openTag.match(
    /\bviewBox\s*=\s*["']\s*([-\d.+eE]+)[\s,]+([-\d.+eE]+)[\s,]+([\d.+eE]+)[\s,]+([\d.+eE]+)\s*["']/i
  );
  const wMatch = openTag.match(/\bwidth\s*=\s*["']\s*([\d.]+)/i);
  const hMatch = openTag.match(/\bheight\s*=\s*["']\s*([\d.]+)/i);

  let vbW = vbMatch ? parseFloat(vbMatch[3]) : wMatch ? parseFloat(wMatch[1]) : meta?.width || 300;
  let vbH = vbMatch ? parseFloat(vbMatch[4]) : hMatch ? parseFloat(hMatch[1]) : meta?.height || Math.round(vbW / Math.max(0.1, meta?.aspect || 1));
  if (!Number.isFinite(vbW) || vbW <= 0) vbW = 300;
  if (!Number.isFinite(vbH) || vbH <= 0) vbH = 300;

  if (!vbMatch) {
    openTag = openTag.replace(/>$/, ` viewBox="0 0 ${vbW} ${vbH}">`);
  }
  if (!wMatch) {
    openTag = openTag.replace(/>$/, ` width="${Math.round(meta?.width || vbW)}">`);
  }
  if (!hMatch) {
    openTag = openTag.replace(/>$/, ` height="${Math.round(meta?.height || vbH)}">`);
  }

  svg = svg.replace(openMatch[0], openTag);

  // Give dual-layer groups Illustrator-friendly layer IDs if absent
  svg = svg.replace(/<g\b[^>]*data-layer\s*=\s*["'](fill|ink)["'][^>]*>/gi, (tag, layerName: string) => {
    if (/\bid\s*=/i.test(tag)) return tag;
    return tag.replace(/^<g\b/i, `<g id="${layerName.toLowerCase()}"`);
  });

  // Hide invisible fill layers cleanly using display="none" as well so Illustrator doesn't show empty ghost shapes
  svg = svg.replace(/<g\b[^>]*data-layer\s*=\s*["']fill["'][^>]*>/gi, (tag) => {
    const isNone = /\bfill\s*=\s*["']none["']/i.test(tag);
    if (isNone && !/\bdisplay\s*=/i.test(tag)) {
      return tag.replace(/>$/, ' display="none">');
    }
    return tag;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>\n${svg}\n`;
}

async function resolveRawSvgMarkup(asset: CustomAssetItem): Promise<string | null> {
  if (!isSvgAsset(asset)) return null;
  if (/^data:image\/svg\+xml/i.test(asset.src || '')) {
    return decodeSvgDataUrl(asset.src);
  }
  if (/^https?:|^\.\.?\/|^\//i.test(asset.src || '')) {
    try {
      const res = await fetch(asset.src);
      if (!res.ok) return null;
      const text = await res.text();
      return /<svg\b/i.test(text) ? text : null;
    } catch {
      return null;
    }
  }
  return null;
}

/**
 * Packages selected SVG assets as individual, Illustrator-ready `.svg` files inside a `.zip` archive.
 * Organizes files into category subfolders (with deduplicated slugs) and triggers browser download.
 */
export async function buildSelectedSvgsZip(params: {
  selectedAssets: CustomAssetItem[];
  categoryLabelMap: Map<string, string>;
  label?: string;
  groupByCategory?: boolean;
  onProgress?: (info: { percent: number; status: string }) => void;
}): Promise<{
  zip: JSZip;
  fileName: string;
  exportedCount: number;
  skippedCount: number;
}> {
  const { selectedAssets, categoryLabelMap, label, groupByCategory = true, onProgress } = params;
  const zip = new JSZip();
  const usedPaths = new Set<string>();
  let exportedCount = 0;
  let skippedCount = 0;

  for (let i = 0; i < selectedAssets.length; i++) {
    const asset = selectedAssets[i];
    onProgress?.({
      percent: Math.round(((i + 1) / Math.max(1, selectedAssets.length)) * 65),
      status: `Đang chuẩn hóa SVG (${i + 1}/${selectedAssets.length}): ${asset.name || 'vector'}...`,
    });
    const rawSvg = await resolveRawSvgMarkup(asset);
    if (!rawSvg) {
      skippedCount++;
      continue;
    }
    const cleanSvg = normalizeSvgForIllustrator(rawSvg, asset);
    const baseSlug = makeSafeFileSlug(asset.name || 'vector');
    const folderSlug = groupByCategory
      ? makeSafeFileSlug(categoryLabelMap.get(asset.category || 'prop') || asset.category || 'dao-cu')
      : '';
    const prefix = folderSlug ? `${folderSlug}/` : '';

    let entryPath = `${prefix}${baseSlug}.svg`;
    let dupIdx = 2;
    while (usedPaths.has(entryPath)) {
      entryPath = `${prefix}${baseSlug}-${dupIdx}.svg`;
      dupIdx++;
    }
    usedPaths.add(entryPath);
    zip.file(entryPath, cleanSvg);
    exportedCount++;
    if (i % 5 === 4) await new Promise<void>((r) => window.setTimeout(r, 0));
  }

  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(
    d.getDate()
  ).padStart(2, '0')}`;
  const fileName = `${makeSafeFileSlug(label || 'phancanhvn-svg')}-${stamp}.zip`;

  return { zip, fileName, exportedCount, skippedCount };
}

export async function exportSelectedSvgsAsZip(params: {
  selectedAssets: CustomAssetItem[];
  categoryLabelMap: Map<string, string>;
  label?: string;
  groupByCategory?: boolean;
  onProgress?: (info: { percent: number; status: string }) => void;
}): Promise<{
  fileName: string;
  byteSize: number;
  exportedCount: number;
  skippedCount: number;
}> {
  const { zip, fileName, exportedCount, skippedCount } = await buildSelectedSvgsZip(params);
  if (exportedCount === 0) {
    throw new Error('Không có file SVG hợp lệ nào trong danh sách đã chọn để nén ZIP.');
  }
  const blob = await zip.generateAsync(
    { type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 5 } },
    (meta) => {
      params.onProgress?.({
        percent: 65 + Math.round((meta.percent / 100) * 34),
        status: `Đang nén tệp ZIP (${Math.round(meta.percent)}%)...`,
      });
    }
  );
  params.onProgress?.({ percent: 100, status: 'Hoàn tất nén ZIP!' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);

  return { fileName, byteSize: blob.size, exportedCount, skippedCount };
}
