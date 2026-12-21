import { init as initPotraceWasm, potrace } from 'esm-potrace-wasm';
import {
  CAU_HINH_POWER_STROKE_MAC_DINH,
  CauHinhPowerStroke,
  DuLieuXuongSongCache,
  tao_cac_path_tu_cache_xuong_song,
  trich_xuat_du_lieu_xuong_song,
} from './power_stroke_engine';

export type VectorSimplificationPreset = 'detailed' | 'balanced' | 'light';
export type AnchorPreset = 'bottom' | 'center' | 'top';
export type VectorTraceMode = 'auto-trace' | 'power-stroke';

export interface SheetPreprocessOptions {
  /** Luminance threshold (0..255). Pixels brighter than this are treated as white/paper background. */
  threshold: number;
  /** Invert foreground/background for light-ink-on-dark sketches. */
  invert: boolean;
  /** Minimum connected-component ink pixel area to keep (filters out dust/specks). */
  minAreaPx: number;
  /** Distance gap (px) within which adjacent bounding boxes are auto-merged into one sprite. */
  mergeGapPx: number;
  /** Extra margin padding around each detected box (px). */
  paddingPx: number;
}

export interface VectorizeOptions {
  threshold: number;
  invert: boolean;
  simplification: VectorSimplificationPreset;
  /** Override curve optimization tolerance (0.1..2.0). */
  opttolerance?: number;
  /** Suppress speckles of up to this pixel area inside Potrace. */
  turdsize?: number;
  /** Output ink fill color (hex). */
  inkColor: string;
  /** Include tight padding around traced content inside viewBox. */
  svgPadding?: number;
  /** Generate a closed outer silhouette fill layer underneath the ink strokes. */
  autoFillSilhouette?: boolean;
  /** Fill color for the silhouette layer ('transparent' or hex). */
  fillColor?: string;
  /** Trace algorithm mode: default Potrace contour fill vs Power Stroke skeleton ribbon. */
  traceMode?: VectorTraceMode;
  /** Optional Power Stroke tuning parameters (used when traceMode === 'power-stroke'). */
  powerStroke?: CauHinhPowerStroke;
}

export interface DetectedRegion {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  inkPixels: number;
  selected: boolean;
  label: string;
  isFullImage?: boolean;
}

export interface LoadedSheetSource {
  id: string;
  fileName: string;
  baseName: string;
  width: number;
  height: number;
  origWidth: number;
  origHeight: number;
  imageData: ImageData;
  previewDataUrl: string;
  estimatedPaperLuma: number;
}

export interface VectorizedAssetResult {
  regionId: string;
  label: string;
  svg: string;
  svgDataUrl: string;
  thumbnailUrl: string;
  viewBox: string;
  width: number;
  height: number;
  aspect: number;
  nodeCount: number;
  byteSize: number;
  anchor: { x: number; y: number };
  hasSilhouetteFill: boolean;
  fillColor: string;
  inkColor: string;
  traceMode?: VectorTraceMode;
  /** In-memory caches enabling instant slider live-preview without re-running thinning/WASM. */
  skeletonCache?: DuLieuXuongSongCache;
  fillPathsCache?: { d: string; evenOdd: boolean }[];
  fillTransformCache?: string | null;
}

export const SIMPLIFICATION_PRESETS: Record<
  VectorSimplificationPreset,
  {
    label: string;
    turdsize: number;
    alphamax: number;
    opttolerance: number;
    decimals: number;
    hint: string;
  }
> = {
  detailed: {
    label: 'Chi tiết',
    turdsize: 2,
    alphamax: 0.9,
    opttolerance: 0.18,
    decimals: 2,
    hint: 'Giữ sát nét vẽ gốc, nhiều điểm neo hơn',
  },
  balanced: {
    label: 'Cân bằng',
    turdsize: 4,
    alphamax: 1.0,
    opttolerance: 0.45,
    decimals: 1,
    hint: 'Nét mực mượt, gọn nhẹ cho bảng phân cảnh',
  },
  light: {
    label: 'Nhẹ (Ít điểm)',
    turdsize: 8,
    alphamax: 1.15,
    opttolerance: 0.9,
    decimals: 1,
    hint: 'Đơn giản hóa mạnh, giảm dung lượng tối đa',
  },
};

export function anchorPresetToPoint(preset: AnchorPreset): { x: number; y: number } {
  if (preset === 'bottom') return { x: 0.5, y: 0.94 };
  if (preset === 'top') return { x: 0.5, y: 0.08 };
  return { x: 0.5, y: 0.5 };
}

export function formatBytesCompact(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(bytes < 10240 ? 1 : 0)} KB`;
}

let potraceInitPromise: Promise<void> | null = null;

export function ensurePotraceInitialized(): Promise<void> {
  if (!potraceInitPromise) {
    potraceInitPromise = initPotraceWasm().catch((err) => {
      potraceInitPromise = null;
      throw err;
    });
  }
  return potraceInitPromise;
}

/**
 * Estimates paper/background luminance by sampling the image border pixels (median of top/bottom/left/right).
 */
export function estimatePaperLuminance(data: Uint8ClampedArray, w: number, h: number): number {
  const samples: number[] = [];
  const stepX = Math.max(1, Math.floor(w / 48));
  const stepY = Math.max(1, Math.floor(h / 48));

  const pushPx = (x: number, y: number) => {
    const idx = (y * w + x) * 4;
    const a = data[idx + 3];
    if (a < 24) {
      samples.push(255);
      return;
    }
    const luma = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
    samples.push(luma);
  };

  for (let x = 0; x < w; x += stepX) {
    pushPx(x, 0);
    if (h > 1) pushPx(x, h - 1);
  }
  for (let y = 0; y < h; y += stepY) {
    pushPx(0, y);
    if (w > 1) pushPx(w - 1, y);
  }

  if (samples.length === 0) return 245;
  samples.sort((a, b) => a - b);
  return Math.round(samples[Math.floor(samples.length * 0.72)]);
}

/**
 * Suggests a good ink separation threshold given the estimated paper luminance.
 */
export function suggestThresholdFromPaper(paperLuma: number): number {
  if (paperLuma >= 245) return 215;
  return Math.max(110, Math.min(235, Math.round(paperLuma - 28)));
}

/**
 * Computes a binary ink mask (1 = ink stroke / foreground, 0 = white/transparent background).
 */
export function computeInkMask(
  imageData: ImageData,
  threshold: number,
  invert: boolean
): Uint8Array {
  const { data, width, height } = imageData;
  const total = width * height;
  const mask = new Uint8Array(total);
  const thr = Math.max(0, Math.min(255, threshold));

  for (let i = 0; i < total; i++) {
    const p = i * 4;
    const a = data[p + 3];
    if (a < 32) {
      mask[i] = invert ? 1 : 0;
      continue;
    }
    // Composite against white so semi-transparent PNG edges behave consistently
    const alpha = a / 255;
    const r = data[p] * alpha + 255 * (1 - alpha);
    const g = data[p + 1] * alpha + 255 * (1 - alpha);
    const b = data[p + 2] * alpha + 255 * (1 - alpha);
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    const isDark = luma <= thr;
    mask[i] = invert ? (isDark ? 0 : 1) : isDark ? 1 : 0;
  }

  return mask;
}

/**
 * Renders a transparent-background PNG preview URL showing only the detected ink after threshold removal.
 */
export function buildCleanedPreviewDataUrl(
  imageData: ImageData,
  threshold: number,
  invert: boolean,
  inkColor = '#14171A'
): string {
  const mask = computeInkMask(imageData, threshold, invert);
  const { width, height } = imageData;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const out = ctx.createImageData(width, height);
  const outData = out.data;
  const [cr, cg, cb] = parseHexColor(inkColor);

  for (let i = 0; i < mask.length; i++) {
    if (mask[i] === 1) {
      const p = i * 4;
      outData[p] = cr;
      outData[p + 1] = cg;
      outData[p + 2] = cb;
      outData[p + 3] = 255;
    }
  }
  ctx.putImageData(out, 0, 0);
  return canvas.toDataURL('image/png');
}

function parseHexColor(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return [r || 20, g || 23, b || 26];
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return [Number.isFinite(r) ? r : 20, Number.isFinite(g) ? g : 23, Number.isFinite(b) ? b : 26];
  }
  return [20, 23, 26];
}

function boxesCloseOrOverlap(
  a: { x: number; y: number; w: number; h: number },
  b: { x: number; y: number; w: number; h: number },
  gap: number
): boolean {
  return !(
    a.x + a.w + gap < b.x ||
    b.x + b.w + gap < a.x ||
    a.y + a.h + gap < b.y ||
    b.y + b.h + gap < a.y
  );
}

/**
 * Pure iterative connected-component segmentation + gap-based box merging.
 * Safe for large sheets (no recursion stack overflow).
 */
export function detectSpriteRegions(
  mask: Uint8Array,
  width: number,
  height: number,
  options: Pick<SheetPreprocessOptions, 'minAreaPx' | 'mergeGapPx' | 'paddingPx'>,
  baseLabel = 'Mẫu'
): DetectedRegion[] {
  const total = width * height;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(Math.min(total, 65536));
  const rawBoxes: { x: number; y: number; w: number; h: number; inkPixels: number }[] = [];

  for (let y = 0; y < height; y++) {
    const rowOff = y * width;
    for (let x = 0; x < width; x++) {
      const start = rowOff + x;
      if (mask[start] !== 1 || visited[start] === 1) continue;

      let minX = x;
      let maxX = x;
      let minY = y;
      let maxY = y;
      let count = 0;

      // Use dynamic stack fallback if component exceeds typed ring buffer
      const overflow: number[] = [];
      let qHead = 0;
      let qTail = 0;
      visited[start] = 1;
      queue[qTail++] = start;

      while (qHead < qTail || overflow.length > 0) {
        const curr = overflow.length > 0 ? overflow.pop()! : queue[qHead++];
        const cy = Math.floor(curr / width);
        const cx = curr - cy * width;
        count++;
        if (cx < minX) minX = cx;
        if (cx > maxX) maxX = cx;
        if (cy < minY) minY = cy;
        if (cy > maxY) maxY = cy;

        // 8-connectivity keeps thin diagonal ink lines together
        for (let dy = -1; dy <= 1; dy++) {
          const ny = cy + dy;
          if (ny < 0 || ny >= height) continue;
          const nRow = ny * width;
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            const nx = cx + dx;
            if (nx < 0 || nx >= width) continue;
            const nIdx = nRow + nx;
            if (mask[nIdx] === 1 && visited[nIdx] === 0) {
              visited[nIdx] = 1;
              if (qTail < queue.length) {
                queue[qTail++] = nIdx;
              } else {
                overflow.push(nIdx);
              }
            }
          }
        }
      }

      if (count >= Math.max(8, Math.round(options.minAreaPx * 0.25))) {
        rawBoxes.push({
          x: minX,
          y: minY,
          w: maxX - minX + 1,
          h: maxY - minY + 1,
          inkPixels: count,
        });
      }
    }
  }

  // Merge boxes that lie within mergeGapPx of each other (keeps detached eyes, hair, dots together)
  const merged = rawBoxes.map((b) => ({ ...b }));
  const gap = Math.max(0, options.mergeGapPx);
  let didMerge = true;
  while (didMerge) {
    didMerge = false;
    for (let i = 0; i < merged.length; i++) {
      for (let j = i + 1; j < merged.length; j++) {
        if (boxesCloseOrOverlap(merged[i], merged[j], gap)) {
          const nx = Math.min(merged[i].x, merged[j].x);
          const ny = Math.min(merged[i].y, merged[j].y);
          const nRight = Math.max(merged[i].x + merged[i].w, merged[j].x + merged[j].w);
          const nBottom = Math.max(merged[i].y + merged[i].h, merged[j].y + merged[j].h);
          merged[i] = {
            x: nx,
            y: ny,
            w: nRight - nx,
            h: nBottom - ny,
            inkPixels: merged[i].inkPixels + merged[j].inkPixels,
          };
          merged.splice(j, 1);
          didMerge = true;
          j--;
        }
      }
    }
  }

  // Filter out tiny remaining debris below minAreaPx
  const kept = merged.filter((b) => b.inkPixels >= options.minAreaPx);
  const pad = Math.max(0, options.paddingPx);

  const padded = kept.map((b) => {
    const x = Math.max(0, b.x - pad);
    const y = Math.max(0, b.y - pad);
    const r = Math.min(width, b.x + b.w + pad);
    const bt = Math.min(height, b.y + b.h + pad);
    return { x, y, w: Math.max(1, r - x), h: Math.max(1, bt - y), inkPixels: b.inkPixels };
  });

  // Natural reading order sort (top-to-bottom row bands, left-to-right within band)
  const avgH = padded.length > 0 ? padded.reduce((s, b) => s + b.h, 0) / padded.length : 80;
  const bandH = Math.max(24, avgH * 0.55);
  padded.sort((a, b) => {
    const bandA = Math.round((a.y + a.h * 0.5) / bandH);
    const bandB = Math.round((b.y + b.h * 0.5) / bandH);
    if (bandA !== bandB) return bandA - bandB;
    return a.x - b.x;
  });

  return padded.map((b, idx) => ({
    id: `reg_${idx + 1}_${b.x}_${b.y}`,
    x: b.x,
    y: b.y,
    w: b.w,
    h: b.h,
    inkPixels: b.inkPixels,
    selected: true,
    label: `${baseLabel} ${idx + 1}`,
  }));
}

export function mergeRegionsById(
  regions: DetectedRegion[],
  targetIds: string[]
): { nextRegions: DetectedRegion[]; mergedId: string | null } {
  const idSet = new Set(targetIds);
  const toMerge = regions.filter((r) => idSet.has(r.id));
  if (toMerge.length < 2) return { nextRegions: regions, mergedId: null };

  const minX = Math.min(...toMerge.map((r) => r.x));
  const minY = Math.min(...toMerge.map((r) => r.y));
  const maxR = Math.max(...toMerge.map((r) => r.x + r.w));
  const maxB = Math.max(...toMerge.map((r) => r.y + r.h));
  const inkPixels = toMerge.reduce((sum, r) => sum + r.inkPixels, 0);
  const primary = toMerge[0];
  const mergedRegion: DetectedRegion = {
    id: `reg_merged_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    x: minX,
    y: minY,
    w: maxR - minX,
    h: maxB - minY,
    inkPixels,
    selected: true,
    label: primary.label,
    isFullImage: false,
  };

  let inserted = false;
  const nextRegions: DetectedRegion[] = [];
  for (const r of regions) {
    if (idSet.has(r.id)) {
      if (!inserted) {
        nextRegions.push(mergedRegion);
        inserted = true;
      }
      continue;
    }
    nextRegions.push(r);
  }
  return { nextRegions, mergedId: mergedRegion.id };
}

export function createFullImageRegion(
  width: number,
  height: number,
  baseLabel: string
): DetectedRegion {
  return {
    id: `reg_full_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    x: 0,
    y: 0,
    w: width,
    h: height,
    inkPixels: width * height,
    selected: true,
    label: baseLabel,
    isFullImage: true,
  };
}

/**
 * Loads an uploaded image file onto a bounded working canvas for fast segmentation and tracing.
 */
export async function loadSheetFile(
  file: File,
  maxDimension = 1360
): Promise<LoadedSheetSource> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Không thể đọc tệp ảnh này.'));
      el.src = objectUrl;
    });

    const origWidth = img.naturalWidth || img.width;
    const origHeight = img.naturalHeight || img.height;
    if (origWidth <= 0 || origHeight <= 0) {
      throw new Error('Ảnh không có kích thước hợp lệ.');
    }

    const scale = Math.min(1, maxDimension / Math.max(origWidth, origHeight));
    const width = Math.max(1, Math.round(origWidth * scale));
    const height = Math.max(1, Math.round(origHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Trình duyệt không hỗ trợ xử lý Canvas.');

    // Paint white behind image so transparent PNGs share a clean uniform paper base
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const imageData = ctx.getImageData(0, 0, width, height);
    const estimatedPaperLuma = estimatePaperLuminance(imageData.data, width, height);
    const baseName =
      file.name
        .replace(/\.[^.]+$/, '')
        .replace(/[-_]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim() || 'Mẫu ảnh';

    return {
      id: `sheet_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
      fileName: file.name,
      baseName,
      width,
      height,
      origWidth,
      origHeight,
      imageData,
      previewDataUrl: canvas.toDataURL('image/png'),
      estimatedPaperLuma,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Counts approximate SVG anchor/segment commands (M/L/C/Q/Z) to show users how light their SVG is.
 */
export function countSvgPathNodes(svg: string): number {
  let total = 0;
  const dRe = /\bd\s*=\s*["']([^"']+)["']/gi;
  let m: RegExpExecArray | null;
  while ((m = dRe.exec(svg))) {
    const cmds = m[1].match(/[MmLlCcQqHhVvSsTt]/g);
    if (cmds) total += cmds.length;
  }
  return total;
}

/**
 * Binary mask dilation using a square kernel of radius r (px).
 * Used gently to seal tiny hairline gaps in hand-drawn outlines before silhouette flood-fill.
 */
export function dilateBinaryMask(
  mask: Uint8Array,
  width: number,
  height: number,
  radius: number
): Uint8Array {
  const r = Math.max(0, Math.floor(radius));
  if (r === 0) return new Uint8Array(mask);
  const out = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    const y0 = Math.max(0, y - r);
    const y1 = Math.min(height - 1, y + r);
    const rowOff = y * width;
    for (let x = 0; x < width; x++) {
      const idx = rowOff + x;
      if (mask[idx] === 1) {
        out[idx] = 1;
        continue;
      }
      const x0 = Math.max(0, x - r);
      const x1 = Math.min(width - 1, x + r);
      let hit = false;
      for (let ny = y0; ny <= y1 && !hit; ny++) {
        const nRow = ny * width;
        for (let nx = x0; nx <= x1; nx++) {
          if (mask[nRow + nx] === 1) {
            hit = true;
            break;
          }
        }
      }
      if (hit) out[idx] = 1;
    }
  }
  return out;
}

/**
 * Computes a closed solid outer silhouette mask from a binary ink mask (1 = ink, 0 = background).
 * Uses an iterative border flood-fill (4-connected) so enclosed interiors (body, head, wings, props)
 * become solid fill pixels underneath the ink strokes while keeping exterior pixels transparent.
 * Includes a leak guard so open rectangular frames do not turn into an opaque solid box.
 */
export function computeSilhouetteMask(
  inkMask: Uint8Array,
  width: number,
  height: number,
  sealGapPx = 2
): Uint8Array {
  const total = width * height;
  if (total === 0) return new Uint8Array(0);

  // Gently seal tiny hairline gaps so hand-drawn line art stays enclosed
  const barrier = sealGapPx > 0 ? dilateBinaryMask(inkMask, width, height, sealGapPx) : inkMask;

  // 0 = unvisited, 2 = exterior background reachable from image border
  const state = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const tryPush = (idx: number) => {
    if (barrier[idx] === 0 && state[idx] === 0) {
      state[idx] = 2;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < width; x++) {
    tryPush(x);
    if (height > 1) tryPush((height - 1) * width + x);
  }
  for (let y = 1; y < height - 1; y++) {
    tryPush(y * width);
    if (width > 1) tryPush(y * width + (width - 1));
  }

  while (head < tail) {
    const curr = queue[head++];
    const y = Math.floor(curr / width);
    const x = curr - y * width;
    if (x > 0) tryPush(curr - 1);
    if (x + 1 < width) tryPush(curr + 1);
    if (y > 0) tryPush(curr - width);
    if (y + 1 < height) tryPush(curr + width);
  }

  // Anything not marked exterior (2) is either ink or enclosed interior
  const silhouette = new Uint8Array(total);
  let filledCount = 0;
  for (let i = 0; i < total; i++) {
    if (inkMask[i] === 1 || state[i] !== 2) {
      silhouette[i] = 1;
      filledCount++;
    }
  }

  // Guard: if a border-to-border box swallowed almost the entire canvas, fall back to slightly dilated ink
  if (filledCount / total > 0.95) {
    return dilateBinaryMask(inkMask, width, height, Math.min(2, Math.max(1, sealGapPx)));
  }

  return silhouette;
}

export interface PotraceLayerData {
  viewBox: string;
  transform: string | null;
  paths: { d: string; evenOdd: boolean }[];
}

export function extractPotraceLayer(
  rawSvg: string,
  width: number,
  height: number,
  decimals = 1
): PotraceLayerData {
  const safeW = Math.max(1, Math.round(width));
  const safeH = Math.max(1, Math.round(height));

  const vbMatch = rawSvg.match(
    /viewBox\s*=\s*["']\s*([-\d.+eE]+)[\s,]+([-\d.+eE]+)[\s,]+([\d.+eE]+)[\s,]+([\d.+eE]+)\s*["']/i
  );
  const viewBox = vbMatch
    ? `${roundNum(parseFloat(vbMatch[1]), 1)} ${roundNum(parseFloat(vbMatch[2]), 1)} ${roundNum(
        parseFloat(vbMatch[3]),
        1
      )} ${roundNum(parseFloat(vbMatch[4]), 1)}`
    : `0 0 ${safeW} ${safeH}`;

  const paths: { d: string; evenOdd: boolean }[] = [];
  const pathRe = /<path\b[^>]*>/gi;
  let pm: RegExpExecArray | null;
  while ((pm = pathRe.exec(rawSvg))) {
    const tag = pm[0];
    const fillMatch = tag.match(/\bfill\s*=\s*["']([^"']+)["']/i);
    const fillVal = (fillMatch?.[1] || '').toLowerCase().trim();
    if (
      fillVal === '#fff' ||
      fillVal === '#ffffff' ||
      fillVal === 'white' ||
      fillVal === 'rgb(255,255,255)' ||
      fillVal === 'rgb(255, 255, 255)'
    ) {
      continue;
    }
    const dMatch = tag.match(/\bd\s*=\s*["']([^"']+)["']/i);
    if (!dMatch || !dMatch[1].trim()) continue;
    const compactD = compactSvgPathData(dMatch[1], decimals);
    const evenOdd = /\bfill-rule\s*=\s*["']evenodd["']/i.test(tag);
    paths.push({ d: compactD, evenOdd });
  }

  const gTransformMatch = rawSvg.match(/<g\b[^>]*transform\s*=\s*["']([^"']+)["']/i);
  return {
    viewBox,
    transform: gTransformMatch?.[1] || null,
    paths,
  };
}

function renderLayerPaths(paths: { d: string; evenOdd: boolean }[]): string {
  return paths
    .map((p) => `<path d="${p.d}"${p.evenOdd ? ' fill-rule="evenodd"' : ''}/>`)
    .join('');
}

/**
 * Builds a clean standalone dual-layer SVG:
 * - <g data-layer="fill"> beneath (solid silhouette backing to mask scene background)
 * - <g data-layer="ink"> on top (crisp vector ink strokes)
 * Keeping the fill layer with fill="none" when hidden allows instant zero-latency toggling later.
 */
export function buildLayeredSvg(params: {
  width: number;
  height: number;
  viewBox: string;
  transform: string | null;
  inkPaths: { d: string; evenOdd: boolean }[];
  inkColor: string;
  fillPaths?: { d: string; evenOdd: boolean }[];
  fillColor?: string;
  fillEnabled?: boolean;
}): string {
  const safeW = Math.max(1, Math.round(params.width));
  const safeH = Math.max(1, Math.round(params.height));
  const isTransparent =
    !params.fillEnabled ||
    !params.fillColor ||
    params.fillColor.toLowerCase() === 'transparent' ||
    params.fillColor.toLowerCase() === 'none';

  const fillMarkup =
    params.fillPaths && params.fillPaths.length > 0
      ? `<g data-layer="fill" fill="${isTransparent ? 'none' : params.fillColor}"${
          isTransparent ? ' fill-opacity="0"' : ''
        }>${renderLayerPaths(params.fillPaths)}</g>`
      : '';

  const inkMarkup =
    params.inkPaths.length > 0
      ? `<g data-layer="ink" fill="${params.inkColor}">${renderLayerPaths(params.inkPaths)}</g>`
      : '';

  const combined = `${fillMarkup}${inkMarkup}`;
  const inner =
    params.transform && combined
      ? `<g transform="${params.transform}">${combined}</g>`
      : combined;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${params.viewBox}" width="${safeW}" height="${safeH}" preserveAspectRatio="xMidYMid meet">${inner}</svg>`;
}

/**
 * Legacy single-layer normalizer kept for compatibility.
 */
export function normalizePotraceSvg(
  rawSvg: string,
  width: number,
  height: number,
  inkColor = '#14171A',
  decimals = 1
): string {
  const layer = extractPotraceLayer(rawSvg, width, height, decimals);
  return buildLayeredSvg({
    width,
    height,
    viewBox: layer.viewBox,
    transform: layer.transform,
    inkPaths: layer.paths,
    inkColor,
  });
}

function roundNum(n: number, decimals: number): string {
  if (!Number.isFinite(n)) return '0';
  const factor = Math.pow(10, decimals);
  const rounded = Math.round(n * factor) / factor;
  return String(rounded);
}

function compactSvgPathData(d: string, decimals: number): string {
  const re = new RegExp(`(-?\\d+\\.\\d{${decimals + 1},})`, 'g');
  return d
    .replace(re, (tok) => roundNum(parseFloat(tok), decimals))
    .replace(/\s+/g, ' ')
    .trim();
}

export function encodeSvgDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export async function renderSvgThumbnail(
  svgDataUrl: string,
  aspect: number,
  maxThumbSize = 180
): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const safeAspect = Math.max(0.2, Math.min(5, aspect || 1));
      const w = safeAspect >= 1 ? maxThumbSize : Math.max(36, Math.round(maxThumbSize * safeAspect));
      const h = safeAspect >= 1 ? Math.max(36, Math.round(maxThumbSize / safeAspect)) : maxThumbSize;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(svgDataUrl);
        return;
      }
      ctx.clearRect(0, 0, w, h);
      const pad = 6;
      ctx.drawImage(img, pad, pad, Math.max(1, w - pad * 2), Math.max(1, h - pad * 2));
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => resolve(svgDataUrl);
    img.src = svgDataUrl;
  });
}

function binaryMaskToImageData(mask: Uint8Array, width: number, height: number): ImageData {
  const out = new ImageData(width, height);
  const dst = out.data;
  for (let i = 0; i < mask.length; i++) {
    const v = mask[i] === 1 ? 0 : 255;
    const p = i * 4;
    dst[p] = v;
    dst[p + 1] = v;
    dst[p + 2] = v;
    dst[p + 3] = 255;
  }
  return out;
}

/**
 * Traces a binary mask (1 = foreground, 0 = white background) using Potrace WASM into normalized SVG paths.
 */
export async function traceBinaryMaskToLayer(
  mask: Uint8Array,
  width: number,
  height: number,
  options?: {
    turdsize?: number;
    alphamax?: number;
    opttolerance?: number;
    decimals?: number;
  }
): Promise<PotraceLayerData> {
  await ensurePotraceInitialized();
  const imgData = binaryMaskToImageData(mask, width, height);
  const rawSvg = (await potrace(imgData, {
    turdsize: options?.turdsize ?? 4,
    turnpolicy: 4,
    alphamax: options?.alphamax ?? 1.0,
    opticurve: 1,
    opttolerance: options?.opttolerance ?? 0.5,
    extractcolors: false,
    posterizelevel: 2,
    posterizationalgorithm: 0,
    pathonly: false,
  })) as string;
  return extractPotraceLayer(rawSvg, width, height, options?.decimals ?? 1);
}

/**
 * Builds a standalone dual-layer SVG specifically for Power Stroke mode:
 * - Optional Potrace silhouette <g data-layer="fill"> wrapped in its own Potrace transform
 * - Power Stroke <g data-layer="ink"> directly in viewBox pixel coordinates (no flipped transform)
 */
export function buildPowerStrokeLayeredSvg(params: {
  width: number;
  height: number;
  inkPaths: { d: string; evenOdd: boolean }[];
  inkColor: string;
  fillPaths?: { d: string; evenOdd: boolean }[];
  fillTransform?: string | null;
  fillColor?: string;
  fillEnabled?: boolean;
}): string {
  const safeW = Math.max(1, Math.round(params.width));
  const safeH = Math.max(1, Math.round(params.height));
  const isTransparent =
    !params.fillEnabled ||
    !params.fillColor ||
    params.fillColor.toLowerCase() === 'transparent' ||
    params.fillColor.toLowerCase() === 'none';

  const rawFillPaths =
    params.fillPaths && params.fillPaths.length > 0
      ? renderLayerPaths(params.fillPaths)
      : '';
  const innerFill =
    rawFillPaths && params.fillTransform
      ? `<g transform="${params.fillTransform}">${rawFillPaths}</g>`
      : rawFillPaths;

  const fillMarkup = rawFillPaths
    ? `<g data-layer="fill" fill="${isTransparent ? 'none' : params.fillColor}"${
        isTransparent ? ' fill-opacity="0"' : ''
      }>${innerFill}</g>`
    : '';

  const inkMarkup =
    params.inkPaths.length > 0
      ? `<g data-layer="ink" fill="${params.inkColor}">${renderLayerPaths(params.inkPaths)}</g>`
      : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${safeW} ${safeH}" width="${safeW}" height="${safeH}" preserveAspectRatio="xMidYMid meet">${fillMarkup}${inkMarkup}</svg>`;
}

/**
 * Rebuilds a Power Stroke SVG result instantaneously from its cached skeleton + fill layer.
 * Used for real-time slider updates with zero re-upload and zero thinning/WASM rerun.
 */
export function rebuildPowerStrokeSvgFromCache(params: {
  width: number;
  height: number;
  skeletonCache: DuLieuXuongSongCache;
  cauHinh: CauHinhPowerStroke;
  inkColor: string;
  fillColor: string;
  hasSilhouetteFill: boolean;
  fillPathsCache?: { d: string; evenOdd: boolean }[];
  fillTransformCache?: string | null;
}): {
  svg: string;
  svgDataUrl: string;
  nodeCount: number;
  byteSize: number;
} {
  const inkPaths = tao_cac_path_tu_cache_xuong_song(params.skeletonCache, params.cauHinh);
  const svg = buildPowerStrokeLayeredSvg({
    width: params.width,
    height: params.height,
    inkPaths,
    inkColor: params.inkColor,
    fillPaths: params.fillPathsCache,
    fillTransform: params.fillTransformCache,
    fillColor: params.fillColor,
    fillEnabled: params.hasSilhouetteFill,
  });
  const svgDataUrl = encodeSvgDataUrl(svg);
  const nodeCount = countSvgPathNodes(svg);
  const byteSize = new TextEncoder().encode(svg).length;
  return { svg, svgDataUrl, nodeCount, byteSize };
}

/**
 * Crops a single region from the sheet ImageData, cleans the background to pure black-on-white,
 * traces it to crisp dual-layer vector SVG (Potrace Auto-Trace OR Power Stroke skeleton ribbon),
 * normalizes viewBox/nodes/anchor, and builds a thumbnail.
 */
export async function traceRegionToVector(
  source: LoadedSheetSource,
  region: DetectedRegion,
  options: VectorizeOptions,
  anchorPreset: AnchorPreset = 'bottom'
): Promise<VectorizedAssetResult> {
  await ensurePotraceInitialized();

  const traceMode: VectorTraceMode = options.traceMode || 'auto-trace';
  const preset = SIMPLIFICATION_PRESETS[options.simplification];
  const pad = Math.max(2, options.svgPadding ?? 6);
  const rx = Math.max(0, Math.round(region.x));
  const ry = Math.max(0, Math.round(region.y));
  const rw = Math.max(1, Math.min(source.width - rx, Math.round(region.w)));
  const rh = Math.max(1, Math.min(source.height - ry, Math.round(region.h)));

  // Scale tiny sprites up slightly before tracing so curves stay smooth, cap huge crops
  const maxDim = Math.max(rw, rh);
  let traceScale = 1;
  if (maxDim < 220) traceScale = Math.min(3, 320 / Math.max(1, maxDim));
  else if (maxDim > 900) traceScale = 900 / maxDim;

  const outW = Math.max(8, Math.round(rw * traceScale) + pad * 2);
  const outH = Math.max(8, Math.round(rh * traceScale) + pad * 2);

  // Extract region pixels onto temporary canvas as crisp pure-black ink on pure-white paper
  const cropCanvas = document.createElement('canvas');
  cropCanvas.width = rw;
  cropCanvas.height = rh;
  const cropCtx = cropCanvas.getContext('2d', { willReadFrequently: true });
  if (!cropCtx) throw new Error('Không thể khởi tạo canvas cắt mẫu.');

  const cropImg = cropCtx.createImageData(rw, rh);
  const srcData = source.imageData.data;
  const dstData = cropImg.data;
  const thr = Math.max(0, Math.min(255, options.threshold));

  for (let y = 0; y < rh; y++) {
    const srcRow = (ry + y) * source.width;
    const dstRow = y * rw;
    for (let x = 0; x < rw; x++) {
      const s = (srcRow + rx + x) * 4;
      const d = (dstRow + x) * 4;
      const a = srcData[s + 3];
      const alpha = a / 255;
      const r = srcData[s] * alpha + 255 * (1 - alpha);
      const g = srcData[s + 1] * alpha + 255 * (1 - alpha);
      const b = srcData[s + 2] * alpha + 255 * (1 - alpha);
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      const isInk = options.invert ? luma > thr : luma <= thr;
      const v = isInk ? 0 : 255;
      dstData[d] = v;
      dstData[d + 1] = v;
      dstData[d + 2] = v;
      dstData[d + 3] = 255;
    }
  }
  cropCtx.putImageData(cropImg, 0, 0);

  const traceCanvas = document.createElement('canvas');
  traceCanvas.width = outW;
  traceCanvas.height = outH;
  const traceCtx = traceCanvas.getContext('2d', { willReadFrequently: true });
  if (!traceCtx) throw new Error('Không thể khởi tạo canvas vector hóa.');
  traceCtx.fillStyle = '#FFFFFF';
  traceCtx.fillRect(0, 0, outW, outH);
  traceCtx.imageSmoothingEnabled = true;
  traceCtx.drawImage(cropCanvas, pad, pad, outW - pad * 2, outH - pad * 2);

  const traceImageData = traceCtx.getImageData(0, 0, outW, outH);

  // Build binary scaled ink mask (shared by silhouette flood-fill & Power Stroke skeletonizer)
  const scaledMask = new Uint8Array(outW * outH);
  const tData = traceImageData.data;
  for (let i = 0; i < scaledMask.length; i++) {
    scaledMask[i] = tData[i * 4] < 160 ? 1 : 0;
  }

  // Always compute closed silhouette backing layer so fill toggling stays instant in both modes
  const sealGapPx = Math.max(1, Math.min(3, Math.round(Math.min(outW, outH) / 140) || 1));
  const silMask = computeSilhouetteMask(scaledMask, outW, outH, sealGapPx);
  const fillLayer = await traceBinaryMaskToLayer(silMask, outW, outH, {
    turdsize: Math.max(4, options.turdsize ?? preset.turdsize),
    alphamax: Math.max(1.0, preset.alphamax),
    opttolerance: Math.max(0.55, (options.opttolerance ?? preset.opttolerance) * 1.2),
    decimals: preset.decimals,
  });

  const hasSilhouetteFill = Boolean(options.autoFillSilhouette);
  const fillColor = options.fillColor || '#FFFDF7';
  const aspect = rw / Math.max(1, rh);

  if (traceMode === 'power-stroke') {
    const psCfg: CauHinhPowerStroke = options.powerStroke || CAU_HINH_POWER_STROKE_MAC_DINH;
    const skeletonCache = trich_xuat_du_lieu_xuong_song(
      scaledMask,
      outW,
      outH,
      psCfg.khu_nhieu_nhanh_px,
      psCfg.do_phan_giai_toi_da
    );
    const built = rebuildPowerStrokeSvgFromCache({
      width: outW,
      height: outH,
      skeletonCache,
      cauHinh: psCfg,
      inkColor: options.inkColor,
      fillColor,
      hasSilhouetteFill,
      fillPathsCache: fillLayer.paths,
      fillTransformCache: fillLayer.transform,
    });
    const thumbnailUrl = await renderSvgThumbnail(built.svgDataUrl, aspect);
    return {
      regionId: region.id,
      label: region.label,
      svg: built.svg,
      svgDataUrl: built.svgDataUrl,
      thumbnailUrl,
      viewBox: `0 0 ${outW} ${outH}`,
      width: outW,
      height: outH,
      aspect,
      nodeCount: built.nodeCount,
      byteSize: built.byteSize,
      anchor: anchorPresetToPoint(anchorPreset),
      hasSilhouetteFill,
      fillColor,
      inkColor: options.inkColor,
      traceMode: 'power-stroke',
      skeletonCache,
      fillPathsCache: fillLayer.paths,
      fillTransformCache: fillLayer.transform,
    };
  }

  // Default Potrace WASM contour Auto-Trace mode
  const rawInkSvg = (await potrace(traceImageData, {
    turdsize: options.turdsize ?? preset.turdsize,
    turnpolicy: 4,
    alphamax: preset.alphamax,
    opticurve: 1,
    opttolerance: options.opttolerance ?? preset.opttolerance,
    extractcolors: false,
    posterizelevel: 2,
    posterizationalgorithm: 0,
    pathonly: false,
  })) as string;

  const inkLayer = extractPotraceLayer(rawInkSvg, outW, outH, preset.decimals);
  const svg = buildLayeredSvg({
    width: outW,
    height: outH,
    viewBox: inkLayer.viewBox,
    transform: inkLayer.transform,
    inkPaths: inkLayer.paths,
    inkColor: options.inkColor,
    fillPaths: fillLayer.paths,
    fillColor,
    fillEnabled: hasSilhouetteFill,
  });

  const svgDataUrl = encodeSvgDataUrl(svg);
  const thumbnailUrl = await renderSvgThumbnail(svgDataUrl, aspect);
  const nodeCount = countSvgPathNodes(svg);
  const byteSize = new TextEncoder().encode(svg).length;

  return {
    regionId: region.id,
    label: region.label,
    svg,
    svgDataUrl,
    thumbnailUrl,
    viewBox: inkLayer.viewBox,
    width: outW,
    height: outH,
    aspect,
    nodeCount,
    byteSize,
    anchor: anchorPresetToPoint(anchorPreset),
    hasSilhouetteFill,
    fillColor,
    inkColor: options.inkColor,
    traceMode: 'auto-trace',
  };
}
