import {
  CustomAssetCategory,
  CustomAssetItem,
  CustomLibraryCategory,
} from '../types/storyboard';

const DB_NAME = 'inkboard_assets_db';
const DB_VERSION = 1;
const STORE_NAME = 'custom_assets';
const LEGACY_STORAGE_KEY = 'inkboard_custom_assets_v1';
const CUSTOM_CATEGORIES_KEY = 'inkboard_library_categories_v1';
const HIDDEN_BUILTINS_KEY = 'inkboard_hidden_builtins_v1';

const SUPPORTED_EXT_RE = /\.(svg|png|webp|jpe?g)$/i;

/**
 * Normalizes Vietnamese/Unicode text for fast, diacritic-insensitive search matching.
 */
export function normalizeSearchText(text: string): string {
  return (text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const STOP_WORDS = new Set([
  'img',
  'image',
  'photo',
  'pic',
  'file',
  'copy',
  'final',
  'new',
  'the',
  'and',
  'for',
  'with',
  'cua',
  'cho',
  'mot',
  'nhung',
  'cac',
  'anh',
]);

/**
 * Extracts clean, deduplicated keywords from filenames, folder paths, SVG text, or notes.
 */
export function extractKeywordsFromText(raw: string): string[] {
  if (!raw) return [];
  const separated = raw
    .replace(/\.[^.]+$/, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[-_./\\,;|()[\]{}:]+/g, ' ');
  const tokens = separated
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);

  const seen = new Set<string>();
  const result: string[] = [];
  for (const token of tokens) {
    const norm = normalizeSearchText(token);
    if (!norm || norm.length < 2 || STOP_WORDS.has(norm) || /^\d+$/.test(norm)) continue;
    if (seen.has(norm)) continue;
    seen.add(norm);
    result.push(token.toLowerCase());
    if (result.length >= 24) break;
  }
  return result;
}

function orientationFromDimensions(
  w?: number,
  h?: number,
  aspect?: number
): 'landscape' | 'portrait' | 'square' {
  const ratio = w && h && h > 0 ? w / h : aspect || 1;
  if (ratio > 1.12) return 'landscape';
  if (ratio < 0.88) return 'portrait';
  return 'square';
}

function orientationSearchTerms(orientation?: 'landscape' | 'portrait' | 'square'): string {
  if (orientation === 'landscape') return 'ngang landscape wide';
  if (orientation === 'portrait') return 'doc portrait vertical';
  if (orientation === 'square') return 'vuong square';
  return '';
}

function parseSvgMetadata(svgText: string): { aspect: number | null; textTokens: string[] } {
  let aspect: number | null = null;
  const openTagMatch = svgText.match(/<svg\b[^>]*>/i);
  if (openTagMatch) {
    const tag = openTagMatch[0];
    const vbMatch = tag.match(
      /viewBox\s*=\s*["']\s*([-\d.+eE]+)[\s,]+([-\d.+eE]+)[\s,]+([\d.+eE]+)[\s,]+([\d.+eE]+)\s*["']/i
    );
    if (vbMatch) {
      const w = parseFloat(vbMatch[3]);
      const h = parseFloat(vbMatch[4]);
      if (w > 0 && h > 0) aspect = w / h;
    } else {
      const wMatch = tag.match(/\bwidth\s*=\s*["']\s*([\d.]+)(?:px)?\s*["']/i);
      const hMatch = tag.match(/\bheight\s*=\s*["']\s*([\d.]+)(?:px)?\s*["']/i);
      if (wMatch && hMatch) {
        const w = parseFloat(wMatch[1]);
        const h = parseFloat(hMatch[1]);
        if (w > 0 && h > 0) aspect = w / h;
      }
    }
  }

  const snippetParts: string[] = [];
  const collectTagText = (re: RegExp) => {
    let m: RegExpExecArray | null;
    let count = 0;
    while ((m = re.exec(svgText)) && count < 12) {
      const clean = m[1].replace(/<[^>]+>/g, ' ').trim();
      if (clean) snippetParts.push(clean);
      count++;
    }
  };
  collectTagText(/<title[^>]*>([\s\S]*?)<\/title>/gi);
  collectTagText(/<desc[^>]*>([\s\S]*?)<\/desc>/gi);
  collectTagText(/<text[^>]*>([\s\S]*?)<\/text>/gi);
  collectTagText(/\baria-label\s*=\s*["']([^"']+)["']/gi);

  return {
    aspect,
    textTokens: extractKeywordsFromText(snippetParts.join(' ')).slice(0, 12),
  };
}

export function buildAssetSearchIndex(
  item: Pick<
    CustomAssetItem,
    'name' | 'group' | 'format' | 'category' | 'tags' | 'width' | 'height' | 'orientation'
  >,
  categoryMeta?: Pick<CustomLibraryCategory, 'name' | 'description' | 'keywords'> | null
): { tags: string[]; searchIndex: string } {
  const mergedTagMap = new Map<string, string>();
  const addTag = (raw: string) => {
    const clean = raw.trim();
    if (!clean) return;
    const norm = normalizeSearchText(clean);
    if (!norm || norm.length < 2) return;
    if (!mergedTagMap.has(norm)) mergedTagMap.set(norm, clean);
  };

  for (const t of item.tags || []) addTag(t);
  for (const t of extractKeywordsFromText(item.name)) addTag(t);
  if (item.group) {
    for (const t of extractKeywordsFromText(item.group)) addTag(t);
  }
  if (categoryMeta?.keywords) {
    for (const t of categoryMeta.keywords) addTag(t);
  }

  const builtinCatTermsMap: Record<string, string> = {
    background: 'boi canh nen background',
    character: 'nhan vat character',
    prop: 'dao cu prop',
    office: 'van phong office ban ghe may tinh dao cu',
    devices: 'thiet bi so devices laptop dien thoai may anh micro dao cu',
    cafe: 'ca phe nha hang cafe quan ly banh dao cu',
    school: 'truong hoc school vo but balo dao cu',
    food: 'do an food pizza banh mi to mi dao cu',
    emoticon: 'hieu ung truyen emoticon cam xuc icon dao cu',
    emoji: 'bieu cam emoji mat cuoi khoc dao cu',
    outdoors: 'ngoai troi outdoors cay xanh o to may den duong dao cu',
  };
  const builtinCatTerms = item.category ? builtinCatTermsMap[item.category] || '' : '';

  const tags = Array.from(mergedTagMap.values()).slice(0, 32);
  const rawIndex = [
    item.name,
    item.group || '',
    item.format || '',
    item.width && item.height ? `${item.width}x${item.height}` : '',
    orientationSearchTerms(item.orientation),
    builtinCatTerms,
    categoryMeta?.name || '',
    categoryMeta?.description || '',
    (categoryMeta?.keywords || []).join(' '),
    tags.join(' '),
  ].join(' ');

  return {
    tags,
    searchIndex: normalizeSearchText(rawIndex),
  };
}

export function matchesAssetSearch(
  item: CustomAssetItem,
  query: string,
  categoryMeta?: Pick<CustomLibraryCategory, 'name' | 'description' | 'keywords'> | null
): boolean {
  const normQuery = normalizeSearchText(query);
  if (!normQuery) return true;
  const queryTerms = normQuery.split(' ').filter(Boolean);
  if (queryTerms.length === 0) return true;

  const haystack =
    item.searchIndex ||
    buildAssetSearchIndex(item, categoryMeta).searchIndex;

  return queryTerms.every((term) => haystack.includes(term));
}

export function loadCustomCategories(): CustomLibraryCategory[] {
  try {
    const raw = localStorage.getItem(CUSTOM_CATEGORIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((c) => c && typeof c.id === 'string' && typeof c.name === 'string')
      .map((c) => ({
        id: c.id,
        name: c.name,
        description: typeof c.description === 'string' ? c.description : '',
        keywords: Array.isArray(c.keywords)
          ? c.keywords.filter((k: unknown) => typeof k === 'string')
          : [],
        placement:
          c.placement === 'background' || c.placement === 'character' ? c.placement : 'overlay',
        createdAt: typeof c.createdAt === 'number' ? c.createdAt : Date.now(),
        updatedAt: typeof c.updatedAt === 'number' ? c.updatedAt : Date.now(),
      }));
  } catch {
    return [];
  }
}

export function saveCustomCategories(categories: CustomLibraryCategory[]): void {
  try {
    localStorage.setItem(CUSTOM_CATEGORIES_KEY, JSON.stringify(categories));
  } catch {
    // ignore storage errors
  }
}

export function loadHiddenBuiltInIds(): string[] {
  try {
    const raw = localStorage.getItem(HIDDEN_BUILTINS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveHiddenBuiltInIds(ids: string[]): void {
  try {
    localStorage.setItem(HIDDEN_BUILTINS_KEY, JSON.stringify(ids));
  } catch {
    // ignore storage errors
  }
}

function openAssetsDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB not available'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Cannot open IndexedDB'));
  });
}

function readLegacyLocalStorage(): CustomAssetItem[] {
  try {
    const raw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.map((item) => ({
        ...item,
        category: item.category || 'character',
        source: 'upload' as const,
      }));
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

export async function loadUploadedAssets(): Promise<CustomAssetItem[]> {
  try {
    const db = await openAssetsDb();
    const items = await new Promise<CustomAssetItem[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as CustomAssetItem[]) || []);
      req.onerror = () => reject(req.error || new Error('Failed to read assets'));
    });

    if (items.length === 0) {
      const legacy = readLegacyLocalStorage();
      if (legacy.length > 0) {
        await saveUploadedAssets(legacy);
        try {
          localStorage.removeItem(LEGACY_STORAGE_KEY);
        } catch {
          // ignore
        }
        return legacy.sort((a, b) => b.createdAt - a.createdAt);
      }
    }

    return items.sort((a, b) => b.createdAt - a.createdAt);
  } catch {
    return readLegacyLocalStorage();
  }
}

export async function saveUploadedAssets(items: CustomAssetItem[]): Promise<void> {
  try {
    const db = await openAssetsDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.clear();
      for (const item of items) {
        store.put(item);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Failed to write assets'));
    });
  } catch {
    try {
      localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore quota error
    }
  }
}

export async function addUploadedAssets(newItems: CustomAssetItem[]): Promise<void> {
  if (newItems.length === 0) return;
  try {
    const db = await openAssetsDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      for (const item of newItems) {
        store.put(item);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Failed to add assets'));
    });
  } catch {
    const current = readLegacyLocalStorage();
    try {
      localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify([...newItems, ...current]));
    } catch {
      // ignore quota error
    }
  }
}

export async function updateUploadedAsset(updated: CustomAssetItem): Promise<void> {
  await addUploadedAssets([updated]);
}

export async function removeUploadedAsset(id: string): Promise<void> {
  try {
    const db = await openAssetsDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Failed to delete asset'));
    });
  } catch {
    const current = readLegacyLocalStorage().filter((x) => x.id !== id);
    try {
      localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(current));
    } catch {
      // ignore
    }
  }
}

export async function removeUploadedAssetsByIds(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const idSet = new Set(ids);
  try {
    const db = await openAssetsDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      for (const id of ids) {
        store.delete(id);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Failed to delete assets'));
    });
  } catch {
    const current = readLegacyLocalStorage().filter((x) => !idSet.has(x.id));
    try {
      localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(current));
    } catch {
      // ignore
    }
  }
}

export function parseSvgAspectRatio(svgText: string): number | null {
  return parseSvgMetadata(svgText).aspect;
}

async function probeImageDetails(
  src: string,
  format?: string
): Promise<{ aspect: number; width?: number; height?: number; svgTokens: string[] }> {
  const isSvg =
    format === 'svg' || src.startsWith('data:image/svg+xml') || /\.svg($|\?)/i.test(src);

  let svgAspect: number | null = null;
  let svgTokens: string[] = [];

  if (isSvg) {
    try {
      if (src.startsWith('data:image/svg+xml')) {
        const commaIdx = src.indexOf(',');
        if (commaIdx > -1) {
          const header = src.slice(0, commaIdx);
          const payload = src.slice(commaIdx + 1);
          const decoded = header.includes(';base64')
            ? atob(payload)
            : decodeURIComponent(payload);
          const meta = parseSvgMetadata(decoded);
          svgAspect = meta.aspect;
          svgTokens = meta.textTokens;
        }
      } else {
        const res = await fetch(src);
        if (res.ok) {
          const txt = await res.text();
          const meta = parseSvgMetadata(txt);
          svgAspect = meta.aspect;
          svgTokens = meta.textTokens;
        }
      }
    } catch {
      // fall through to Image probe
    }
  }

  const probed = await new Promise<{ aspect: number; width?: number; height?: number }>(
    (resolve) => {
      const img = new Image();
      img.onload = () => {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (w > 0 && h > 0) {
          resolve({ aspect: svgAspect || w / h, width: w, height: h });
        } else {
          resolve({ aspect: svgAspect || 0.65 });
        }
      };
      img.onerror = () => resolve({ aspect: svgAspect || 0.65 });
      img.src = src;
    }
  );

  return { ...probed, svgTokens };
}

export async function resolveAssetAspect(src: string, format?: string): Promise<number> {
  const details = await probeImageDetails(src, format);
  return details.aspect;
}

function prettifyFileName(name: string): string {
  return name
    .replace(/\.[^.]+$/, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function inferFromRelativePath(
  file: File,
  fallbackCategory: CustomAssetCategory,
  respectExactCategory: boolean
): { category: CustomAssetCategory; group?: string; pathTokens: string[] } {
  const rel = (file as File & { webkitRelativePath?: string }).webkitRelativePath || '';
  if (!rel) return { category: fallbackCategory, pathTokens: [] };
  const parts = rel.split('/').filter(Boolean);
  if (parts.length < 2) return { category: fallbackCategory, pathTokens: [] };

  const folderParts = parts.slice(0, -1);
  const pathTokens = folderParts.flatMap((p) => extractKeywordsFromText(p));

  if (respectExactCategory) {
    const parent = parts[parts.length - 2];
    return {
      category: fallbackCategory,
      group: parent ? prettifyFileName(parent) : undefined,
      pathTokens,
    };
  }

  const lower = parts.map((p) => p.toLowerCase());
  const bgIdx = lower.findIndex((p) => p === 'backgrounds' || p === 'background' || p === 'bg');
  if (bgIdx >= 0 && bgIdx < parts.length - 1) {
    const group = bgIdx + 2 < parts.length ? prettifyFileName(parts[bgIdx + 1]) : undefined;
    return { category: 'background', group, pathTokens };
  }
  const propIdx = lower.findIndex((p) => p === 'props' || p === 'prop' || p === 'objects');
  if (propIdx >= 0 && propIdx < parts.length - 1) {
    const group = propIdx + 2 < parts.length ? prettifyFileName(parts[propIdx + 1]) : undefined;
    return { category: 'prop', group, pathTokens };
  }
  const charIdx = lower.findIndex((p) => p === 'characters' || p === 'character' || p === 'chars');
  if (charIdx >= 0 && charIdx < parts.length - 1) {
    const group = charIdx + 2 < parts.length ? prettifyFileName(parts[charIdx + 1]) : undefined;
    return { category: 'character', group, pathTokens };
  }

  const parent = parts[parts.length - 2];
  return {
    category: fallbackCategory,
    group: parent ? prettifyFileName(parent) : undefined,
    pathTokens,
  };
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error || new Error('File read failed'));
    reader.readAsDataURL(file);
  });
}

function isSupportedAssetFile(file: File): boolean {
  if (SUPPORTED_EXT_RE.test(file.name)) return true;
  return (
    file.type === 'image/svg+xml' ||
    file.type === 'image/png' ||
    file.type === 'image/webp' ||
    file.type === 'image/jpeg'
  );
}

export async function readAssetFiles(
  files: File[],
  defaultCategory: CustomAssetCategory,
  makeId: () => string,
  options?: {
    categoryMeta?: CustomLibraryCategory | null;
    lockCategory?: boolean;
  }
): Promise<{ items: CustomAssetItem[]; skipped: number; totalKeywords: number }> {
  const valid = files.filter(isSupportedAssetFile);
  const skipped = files.length - valid.length;
  const items: CustomAssetItem[] = [];
  let totalKeywords = 0;

  for (const file of valid) {
    try {
      const src = await readFileAsDataUrl(file);
      const extMatch = file.name.match(/\.([^.]+)$/);
      const format = extMatch ? extMatch[1].toLowerCase() : 'png';
      const { aspect, width, height, svgTokens } = await probeImageDetails(src, format);
      const { category, group, pathTokens } = inferFromRelativePath(
        file,
        defaultCategory,
        Boolean(options?.lockCategory)
      );
      const name = prettifyFileName(file.name) || file.name;
      const orientation = orientationFromDimensions(width, height, aspect);
      const initialTags = [
        ...extractKeywordsFromText(name),
        ...pathTokens,
        ...svgTokens,
      ];
      const { tags, searchIndex } = buildAssetSearchIndex(
        {
          name,
          group,
          format,
          category,
          tags: initialTags,
          width,
          height,
          orientation,
        },
        options?.categoryMeta
      );
      totalKeywords += tags.length;

      items.push({
        id: makeId(),
        name,
        src,
        aspect,
        createdAt: Date.now() + items.length,
        category,
        group,
        source: 'upload',
        format,
        width,
        height,
        orientation,
        tags,
        searchIndex,
        indexedAt: Date.now(),
      });
    } catch {
      // skip unreadable file
    }
  }

  return { items, skipped, totalKeywords };
}

/**
 * Re-scans an existing asset (dimensions, SVG tokens, category metadata) and rebuilds its search index.
 */
export async function rescanAssetIndex(
  item: CustomAssetItem,
  categoryMeta?: CustomLibraryCategory | null
): Promise<CustomAssetItem> {
  const { aspect, width, height, svgTokens } = await probeImageDetails(item.src, item.format);
  const orientation = orientationFromDimensions(
    width || item.width,
    height || item.height,
    aspect || item.aspect
  );
  const mergedTags = [
    ...(item.tags || []),
    ...extractKeywordsFromText(item.name),
    ...(item.group ? extractKeywordsFromText(item.group) : []),
    ...svgTokens,
  ];
  const { tags, searchIndex } = buildAssetSearchIndex(
    {
      name: item.name,
      group: item.group,
      format: item.format,
      category: item.category,
      tags: mergedTags,
      width: width || item.width,
      height: height || item.height,
      orientation,
    },
    categoryMeta
  );
  return {
    ...item,
    aspect: aspect || item.aspect,
    width: width || item.width,
    height: height || item.height,
    orientation,
    tags,
    searchIndex,
    indexedAt: Date.now(),
  };
}
