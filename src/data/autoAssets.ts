import { CustomAssetCategory, CustomAssetItem } from '../types/storyboard';
import { buildAssetSearchIndex } from '../utils/customAssetStore';
import { STORYBOARD_SPRITE_META } from './storyboardSpriteMeta';
import { MEO_MAP_POSES } from './meoMapCharacter';

/**
 * Automatically scans every .svg, .png, .webp, .jpg, .jpeg placed inside:
 *   src/assets/library/characters/   (or subfolders like characters/trixcy/front.svg)
 *   src/assets/library/backgrounds/
 *   src/assets/library/props/
 *   src/assets/library/              (treated as characters by default)
 *
 * Works both locally and on GitHub Pages (Vite bundles them with relative base './').
 */
const LIBRARY_MODULES = import.meta.glob<string>(
  '../assets/library/**/*.{svg,png,webp,jpg,jpeg,SVG,PNG,WEBP,JPG,JPEG}',
  {
    eager: true,
    import: 'default',
  }
);

function prettifyName(filename: string): string {
  return filename
    .replace(/\.[^.]+$/, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getExtension(path: string): string {
  const m = path.match(/\.([^.]+)$/);
  return m ? m[1].toLowerCase() : 'png';
}

function getStem(filename: string): string {
  return filename.replace(/\.[^.]+$/, '');
}

function parseEntry(fullPath: string, src: string): CustomAssetItem {
  const marker = '../assets/library/';
  const idx = fullPath.indexOf(marker);
  const rel = idx >= 0 ? fullPath.slice(idx + marker.length) : fullPath;
  const parts = rel.split('/').filter(Boolean);
  const fileName = parts[parts.length - 1] || rel;
  const stem = getStem(fileName);
  const format = getExtension(fileName);
  const spriteMeta = STORYBOARD_SPRITE_META[stem];
  const meoPose = stem.startsWith('meo_map_')
    ? MEO_MAP_POSES.find((p) => `meo_map_${p.id}` === stem)
    : undefined;

  let category: CustomAssetCategory = 'character';
  let group: string | undefined;

  if (parts.length >= 2) {
    const top = parts[0].toLowerCase();
    if (top === 'backgrounds' || top === 'background' || top === 'bg') {
      category = 'background';
      if (parts.length >= 3) group = prettifyName(parts[1]);
    } else if (top === 'props' || top === 'prop' || top === 'objects') {
      category = 'prop';
      if (parts.length >= 3) group = prettifyName(parts[1]);
    } else if (top === 'characters' || top === 'character' || top === 'chars') {
      category = 'character';
      if (parts.length >= 3) group = prettifyName(parts[1]);
    } else {
      // Custom subfolder directly under library/ -> group as character pack
      category = 'character';
      group = prettifyName(parts[0]);
    }
  }

  const resolvedCategory = spriteMeta?.category || (meoPose ? 'character' : category);
  const resolvedGroup = spriteMeta?.group || (meoPose ? 'Mèo Mập (Hoodie đỏ)' : group);
  const resolvedName =
    spriteMeta?.name ||
    (meoPose ? `Mèo Mập - ${meoPose.label}` : prettifyName(fileName) || fileName);
  const resolvedAspect =
    spriteMeta?.aspect ||
    meoPose?.aspect ||
    (resolvedCategory === 'background' ? 16 / 9 : 0.65);

  let width: number | undefined;
  let height: number | undefined;
  if (spriteMeta?.viewBox) {
    const vb = spriteMeta.viewBox.trim().split(/[\s,]+/).map(Number);
    if (vb[2] > 0 && vb[3] > 0) {
      width = vb[2];
      height = vb[3];
    }
  }

  const orientation: 'landscape' | 'portrait' | 'square' =
    resolvedAspect > 1.12 ? 'landscape' : resolvedAspect < 0.88 ? 'portrait' : 'square';

  const baseItem: CustomAssetItem = {
    id: `folder:${rel}`,
    name: resolvedName,
    src,
    aspect: resolvedAspect,
    width,
    height,
    orientation,
    createdAt: 0,
    category: resolvedCategory,
    group: resolvedGroup,
    source: 'folder',
    format,
    tags: spriteMeta ? [stem, ...spriteMeta.tags] : undefined,
  };

  if (spriteMeta) {
    const indexed = buildAssetSearchIndex(baseItem);
    baseItem.tags = indexed.tags;
    baseItem.searchIndex = indexed.searchIndex;
  }

  return baseItem;
}

export const AUTO_LIBRARY_ASSETS: CustomAssetItem[] = Object.entries(LIBRARY_MODULES)
  .map(([path, src]) => parseEntry(path, src))
  .sort((a, b) => {
    const gA = (a.group || '').toLowerCase();
    const gB = (b.group || '').toLowerCase();
    if (gA !== gB) return gA.localeCompare(gB, 'vi');
    return a.name.localeCompare(b.name, 'vi');
  });

export const AUTO_CHARACTER_ASSETS = AUTO_LIBRARY_ASSETS.filter(
  (a) => (a.category || 'character') === 'character'
);

export const AUTO_BACKGROUND_ASSETS = AUTO_LIBRARY_ASSETS.filter(
  (a) => a.category === 'background'
);

export const AUTO_PROP_ASSETS = AUTO_LIBRARY_ASSETS.filter(
  (a) => a.category === 'prop'
);
