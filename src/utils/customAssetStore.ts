import { CustomAssetCategory, CustomAssetItem } from '../types/storyboard';

const DB_NAME = 'inkboard_assets_db';
const DB_VERSION = 1;
const STORE_NAME = 'custom_assets';
const LEGACY_STORAGE_KEY = 'inkboard_custom_assets_v1';

const SUPPORTED_EXT_RE = /\.(svg|png|webp|jpe?g)$/i;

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
    // Fallback to localStorage only for small sets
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

export function parseSvgAspectRatio(svgText: string): number | null {
  const openTagMatch = svgText.match(/<svg\b[^>]*>/i);
  if (!openTagMatch) return null;
  const tag = openTagMatch[0];

  const vbMatch = tag.match(/viewBox\s*=\s*["']\s*([-\d.+eE]+)[\s,]+([-\d.+eE]+)[\s,]+([\d.+eE]+)[\s,]+([\d.+eE]+)\s*["']/i);
  if (vbMatch) {
    const w = parseFloat(vbMatch[3]);
    const h = parseFloat(vbMatch[4]);
    if (w > 0 && h > 0) return w / h;
  }

  const wMatch = tag.match(/\bwidth\s*=\s*["']\s*([\d.]+)(?:px)?\s*["']/i);
  const hMatch = tag.match(/\bheight\s*=\s*["']\s*([\d.]+)(?:px)?\s*["']/i);
  if (wMatch && hMatch) {
    const w = parseFloat(wMatch[1]);
    const h = parseFloat(hMatch[1]);
    if (w > 0 && h > 0) return w / h;
  }

  return null;
}

export async function resolveAssetAspect(src: string, format?: string): Promise<number> {
  const isSvg = format === 'svg' || src.startsWith('data:image/svg+xml') || /\.svg($|\?)/i.test(src);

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
          const ratio = parseSvgAspectRatio(decoded);
          if (ratio) return ratio;
        }
      } else {
        const res = await fetch(src);
        if (res.ok) {
          const txt = await res.text();
          const ratio = parseSvgAspectRatio(txt);
          if (ratio) return ratio;
        }
      }
    } catch {
      // fall through to Image probe
    }
  }

  return new Promise<number>((resolve) => {
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        resolve(img.naturalWidth / img.naturalHeight);
      } else if (img.width > 0 && img.height > 0) {
        resolve(img.width / img.height);
      } else {
        resolve(0.65);
      }
    };
    img.onerror = () => resolve(0.65);
    img.src = src;
  });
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
  fallbackCategory: CustomAssetCategory
): { category: CustomAssetCategory; group?: string } {
  const rel = (file as File & { webkitRelativePath?: string }).webkitRelativePath || '';
  if (!rel) return { category: fallbackCategory };
  const parts = rel.split('/').filter(Boolean);
  if (parts.length < 2) return { category: fallbackCategory };

  // Check if path segments match known categories
  const lower = parts.map((p) => p.toLowerCase());
  const bgIdx = lower.findIndex((p) => p === 'backgrounds' || p === 'background' || p === 'bg');
  if (bgIdx >= 0 && bgIdx < parts.length - 1) {
    const group = bgIdx + 2 < parts.length ? prettifyFileName(parts[bgIdx + 1]) : undefined;
    return { category: 'background', group };
  }
  const propIdx = lower.findIndex((p) => p === 'props' || p === 'prop' || p === 'objects');
  if (propIdx >= 0 && propIdx < parts.length - 1) {
    const group = propIdx + 2 < parts.length ? prettifyFileName(parts[propIdx + 1]) : undefined;
    return { category: 'prop', group };
  }
  const charIdx = lower.findIndex((p) => p === 'characters' || p === 'character' || p === 'chars');
  if (charIdx >= 0 && charIdx < parts.length - 1) {
    const group = charIdx + 2 < parts.length ? prettifyFileName(parts[charIdx + 1]) : undefined;
    return { category: 'character', group };
  }

  // Otherwise use the immediate parent folder name as group
  const parent = parts[parts.length - 2];
  return {
    category: fallbackCategory,
    group: parent ? prettifyFileName(parent) : undefined,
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
  makeId: () => string
): Promise<{ items: CustomAssetItem[]; skipped: number }> {
  const valid = files.filter(isSupportedAssetFile);
  const skipped = files.length - valid.length;
  const items: CustomAssetItem[] = [];

  for (const file of valid) {
    try {
      const src = await readFileAsDataUrl(file);
      const extMatch = file.name.match(/\.([^.]+)$/);
      const format = extMatch ? extMatch[1].toLowerCase() : 'png';
      const aspect = await resolveAssetAspect(src, format);
      const { category, group } = inferFromRelativePath(file, defaultCategory);
      items.push({
        id: makeId(),
        name: prettifyFileName(file.name) || file.name,
        src,
        aspect,
        createdAt: Date.now() + items.length,
        category,
        group,
        source: 'upload',
        format,
      });
    } catch {
      // skip unreadable file
    }
  }

  return { items, skipped };
}
