import { CustomAssetCategory, CustomAssetItem } from '../types/storyboard';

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

function parseEntry(fullPath: string, src: string): CustomAssetItem {
  const marker = '../assets/library/';
  const idx = fullPath.indexOf(marker);
  const rel = idx >= 0 ? fullPath.slice(idx + marker.length) : fullPath;
  const parts = rel.split('/').filter(Boolean);
  const fileName = parts[parts.length - 1] || rel;
  const format = getExtension(fileName);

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

  return {
    id: `folder:${rel}`,
    name: prettifyName(fileName) || fileName,
    src,
    aspect: category === 'background' ? 16 / 9 : 0.65,
    createdAt: 0,
    category,
    group,
    source: 'folder',
    format,
  };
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
