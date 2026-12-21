import {
  computeSilhouetteMask,
  encodeSvgDataUrl,
  traceBinaryMaskToLayer,
} from './sheetVectorizer';

export interface SvgColorSwatch {
  label: string;
  value: string;
}

export const SVG_FILL_SWATCHES: SvgColorSwatch[] = [
  { label: 'Trắng tinh', value: '#FFFFFF' },
  { label: 'Kem giấy', value: '#FFFDF7' },
  { label: 'Vàng kem', value: '#FEF3C7' },
  { label: 'Be ấm', value: '#F3E8D2' },
  { label: 'Xám sáng', value: '#E2E8F0' },
  { label: 'Xanh trời', value: '#BAE6FD' },
  { label: 'Xanh lá nhạt', value: '#BBF7D0' },
  { label: 'Hồng phấn', value: '#FECDD3' },
  { label: 'Tím nhạt', value: '#E9D5FF' },
  { label: 'Xám đậm', value: '#334155' },
];

export const SVG_STROKE_SWATCHES: SvgColorSwatch[] = [
  { label: 'Mực đen', value: '#14171A' },
  { label: 'Xám than', value: '#334155' },
  { label: 'Nâu mực', value: '#7C2D12' },
  { label: 'Đỏ son', value: '#B91C1C' },
  { label: 'Xanh mực', value: '#1D4ED8' },
  { label: 'Xanh rêu', value: '#047857' },
  { label: 'Tím mực', value: '#6D28D9' },
  { label: 'Trắng', value: '#FFFFFF' },
];

export interface InspectedSvgColors {
  hasFillLayer: boolean;
  /** 'transparent' or normalized #RRGGBB hex string. */
  fillColor: string;
  /** Normalized #RRGGBB hex string. */
  strokeColor: string;
}

export function isSvgDataUrl(src: string | undefined | null): boolean {
  if (!src || typeof src !== 'string') return false;
  return /^data:image\/svg\+xml/i.test(src.trim());
}

export function isValidHexColor(val: string): boolean {
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(val.trim());
}

export function normalizeHexColor(val: string, fallback = '#14171A'): string {
  const trimmed = val.trim();
  if (/^transparent|none$/i.test(trimmed)) return 'transparent';
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toUpperCase();
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const r = trimmed[1];
    const g = trimmed[2];
    const b = trimmed[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return fallback;
}

export function decodeSvgDataUrl(dataUrl: string): string | null {
  if (!isSvgDataUrl(dataUrl)) return null;
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return null;
  const header = dataUrl.slice(0, commaIdx);
  const payload = dataUrl.slice(commaIdx + 1);
  try {
    if (/;base64/i.test(header)) {
      const bin = atob(payload);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new TextDecoder().decode(bytes);
    }
    return decodeURIComponent(payload);
  } catch {
    return null;
  }
}

export function inspectSvgColors(svgOrDataUrl: string): InspectedSvgColors {
  const svg = isSvgDataUrl(svgOrDataUrl) ? decodeSvgDataUrl(svgOrDataUrl) : svgOrDataUrl;
  if (!svg) {
    return { hasFillLayer: false, fillColor: 'transparent', strokeColor: '#14171A' };
  }

  const fillGroupMatch = svg.match(/<g\b[^>]*data-layer\s*=\s*["']fill["'][^>]*>/i);
  const inkGroupMatch = svg.match(/<g\b[^>]*data-layer\s*=\s*["']ink["'][^>]*>/i);

  let hasFillLayer = false;
  let fillColor = 'transparent';
  if (fillGroupMatch) {
    hasFillLayer = true;
    const tag = fillGroupMatch[0];
    const fMatch = tag.match(/\bfill\s*=\s*["']([^"']+)["']/i);
    const opMatch = tag.match(/\bfill-opacity\s*=\s*["']([^"']+)["']/i);
    const rawFill = (fMatch?.[1] || '').trim().toLowerCase();
    const opacity = opMatch ? parseFloat(opMatch[1]) : 1;
    if (rawFill && rawFill !== 'none' && rawFill !== 'transparent' && opacity > 0.01) {
      fillColor = normalizeHexColor(rawFill, '#FFFDF7');
    } else {
      fillColor = 'transparent';
    }
  }

  let strokeColor = '#14171A';
  if (inkGroupMatch) {
    const fMatch = inkGroupMatch[0].match(/\bfill\s*=\s*["']([^"']+)["']/i);
    if (fMatch?.[1]) {
      strokeColor = normalizeHexColor(fMatch[1], '#14171A');
    }
  } else {
    // Legacy single-layer SVG: read first non-white path fill (or stroke)
    const pathFillMatch = svg.match(/<path\b[^>]*\bfill\s*=\s*["']([^"']+)["']/i);
    const raw = pathFillMatch?.[1]?.trim();
    if (raw && raw.toLowerCase() !== 'none' && raw.toLowerCase() !== 'transparent') {
      strokeColor = normalizeHexColor(raw, '#14171A');
    } else {
      const strokeMatch = svg.match(/\bstroke\s*=\s*["']([^"']+)["']/i);
      if (strokeMatch?.[1] && strokeMatch[1].toLowerCase() !== 'none') {
        strokeColor = normalizeHexColor(strokeMatch[1], '#14171A');
      }
    }
  }

  return { hasFillLayer, fillColor, strokeColor };
}

function updateGroupTagAttribute(tag: string, attr: string, value: string | null): string {
  const re = new RegExp(`\\s${attr}\\s*=\\s*["'][^"']*["']`, 'i');
  if (value === null) {
    return tag.replace(re, '');
  }
  if (re.test(tag)) {
    return tag.replace(re, ` ${attr}="${value}"`);
  }
  return tag.replace(/>$/, ` ${attr}="${value}">`);
}

/**
 * Synchronously recolors a dual-layer SVG (fill + ink) or ink color on a legacy single-layer SVG.
 * Returns the updated SVG markup and encoded data URL.
 */
export function recolorSvgString(
  svg: string,
  options: { fillColor?: string; strokeColor?: string }
): string {
  let out = svg;

  if (options.fillColor !== undefined) {
    const isTransparent =
      !options.fillColor ||
      options.fillColor.toLowerCase() === 'transparent' ||
      options.fillColor.toLowerCase() === 'none';

    out = out.replace(/<g\b[^>]*data-layer\s*=\s*["']fill["'][^>]*>/i, (tag) => {
      if (isTransparent) {
        let next = updateGroupTagAttribute(tag, 'fill', 'none');
        next = updateGroupTagAttribute(next, 'fill-opacity', '0');
        return next;
      }
      let next = updateGroupTagAttribute(tag, 'fill', normalizeHexColor(options.fillColor!, '#FFFDF7'));
      next = updateGroupTagAttribute(next, 'fill-opacity', null);
      return next;
    });
  }

  if (options.strokeColor !== undefined) {
    const cleanStroke = normalizeHexColor(options.strokeColor, '#14171A');
    const hasInkGroup = /<g\b[^>]*data-layer\s*=\s*["']ink["'][^>]*>/i.test(out);
    if (hasInkGroup) {
      out = out.replace(/<g\b[^>]*data-layer\s*=\s*["']ink["'][^>]*>/i, (tag) =>
        updateGroupTagAttribute(tag, 'fill', cleanStroke)
      );
    } else {
      // Legacy single-layer SVG: recolor every <path> fill (and explicit non-none stroke)
      out = out.replace(/<path\b[^>]*>/gi, (tag) => {
        let next = tag;
        if (/\bfill\s*=\s*["'](?!none["']|transparent["'])([^"']+)["']/i.test(next)) {
          next = next.replace(
            /\bfill\s*=\s*["']([^"']+)["']/i,
            `fill="${cleanStroke}"`
          );
        } else if (!/\bfill\s*=/i.test(next)) {
          next = next.replace(/(\s*\/?>)$/, ` fill="${cleanStroke}"$1`);
        }
        if (/\bstroke\s*=\s*["'](?!none["']|transparent["'])([^"']+)["']/i.test(next)) {
          next = next.replace(
            /\bstroke\s*=\s*["']([^"']+)["']/i,
            `stroke="${cleanStroke}"`
          );
        }
        return next;
      });
    }
  }

  return out;
}

export function recolorSvgDataUrl(
  srcDataUrl: string,
  options: { fillColor?: string; strokeColor?: string }
): { svg: string; svgDataUrl: string } | null {
  const raw = decodeSvgDataUrl(srcDataUrl);
  if (!raw) return null;
  const svg = recolorSvgString(raw, options);
  return { svg, svgDataUrl: encodeSvgDataUrl(svg) };
}

function parseSvgViewBox(svg: string): { x: number; y: number; w: number; h: number } {
  const m = svg.match(
    /viewBox\s*=\s*["']\s*([-\d.+eE]+)[\s,]+([-\d.+eE]+)[\s,]+([\d.+eE]+)[\s,]+([\d.+eE]+)\s*["']/i
  );
  if (m) {
    const x = parseFloat(m[1]);
    const y = parseFloat(m[2]);
    const w = parseFloat(m[3]);
    const h = parseFloat(m[4]);
    if (Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0) {
      return { x: x || 0, y: y || 0, w, h };
    }
  }
  const wm = svg.match(/\bwidth\s*=\s*["']\s*([\d.]+)/i);
  const hm = svg.match(/\bheight\s*=\s*["']\s*([\d.]+)/i);
  const w = wm ? parseFloat(wm[1]) : 300;
  const h = hm ? parseFloat(hm[1]) : 300;
  return { x: 0, y: 0, w: w > 0 ? w : 300, h: h > 0 ? h : 300 };
}

/**
 * Ensures an SVG data URL has a closed outer silhouette fill layer (<g data-layer="fill">).
 * - If it already has a fill layer, instantaneously recolors it without running WASM.
 * - If it is a legacy single-layer SVG (e.g., an already-saved bug asset), rasterizes it offscreen,
 *   computes its closed outer silhouette via border flood-fill, traces it with Potrace WASM,
 *   and injects <g data-layer="fill"> directly beneath the original artwork.
 */
export async function ensureSvgSilhouetteDataUrl(
  srcDataUrl: string,
  fillColor: string,
  strokeColor?: string
): Promise<{ svg: string; svgDataUrl: string; fillColor: string; strokeColor: string }> {
  const raw = decodeSvgDataUrl(srcDataUrl);
  if (!raw) {
    throw new Error('Dữ liệu tài sản không phải định dạng SVG hợp lệ.');
  }

  const info = inspectSvgColors(raw);
  const targetStroke = strokeColor ? normalizeHexColor(strokeColor, info.strokeColor) : info.strokeColor;
  const targetFill =
    !fillColor || fillColor.toLowerCase() === 'transparent' || fillColor.toLowerCase() === 'none'
      ? 'transparent'
      : normalizeHexColor(fillColor, '#FFFDF7');

  // Fast path: SVG already contains a silhouette fill layer
  if (info.hasFillLayer) {
    const updated = recolorSvgString(raw, { fillColor: targetFill, strokeColor: targetStroke });
    return {
      svg: updated,
      svgDataUrl: encodeSvgDataUrl(updated),
      fillColor: targetFill,
      strokeColor: targetStroke,
    };
  }

  // Legacy upgrade path: rasterize to offscreen canvas, flood-fill exterior, trace silhouette via WASM
  const vb = parseSvgViewBox(raw);
  const aspect = vb.w / Math.max(0.01, vb.h);
  const maxDim = 420;
  const cw = aspect >= 1 ? maxDim : Math.max(32, Math.round(maxDim * aspect));
  const ch = aspect >= 1 ? Math.max(32, Math.round(maxDim / aspect)) : maxDim;

  const cleanSourceUrl = encodeSvgDataUrl(raw);
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Không thể đọc hình SVG để tạo lớp nền kín.'));
    el.src = cleanSourceUrl;
  });

  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Không thể khởi tạo Canvas tạo lớp nền.');
  ctx.clearRect(0, 0, cw, ch);
  ctx.drawImage(img, 0, 0, cw, ch);

  const imgData = ctx.getImageData(0, 0, cw, ch);
  const px = imgData.data;
  const inkMask = new Uint8Array(cw * ch);
  for (let i = 0; i < inkMask.length; i++) {
    inkMask[i] = px[i * 4 + 3] > 28 ? 1 : 0;
  }

  const sealGapPx = Math.max(1, Math.min(3, Math.round(Math.min(cw, ch) / 140) || 1));
  const silMask = computeSilhouetteMask(inkMask, cw, ch, sealGapPx);
  const fillLayer = await traceBinaryMaskToLayer(silMask, cw, ch, {
    turdsize: 4,
    alphamax: 1.0,
    opttolerance: 0.6,
    decimals: 1,
  });

  const fvb = parseSvgViewBox(`<svg viewBox="${fillLayer.viewBox}"></svg>`);
  const sx = vb.w / Math.max(0.001, fvb.w);
  const sy = vb.h / Math.max(0.001, fvb.h);

  const pathsHtml = fillLayer.paths
    .map((p) => `<path d="${p.d}"${p.evenOdd ? ' fill-rule="evenodd"' : ''}/>`)
    .join('');

  const innerFill = fillLayer.transform
    ? `<g transform="${fillLayer.transform}">${pathsHtml}</g>`
    : pathsHtml;

  const isTransparent = targetFill === 'transparent';
  const fillGroupHtml = `<g data-layer="fill" fill="${isTransparent ? 'none' : targetFill}"${
    isTransparent ? ' fill-opacity="0"' : ''
  }><g transform="translate(${vb.x.toFixed(2)},${vb.y.toFixed(2)}) scale(${sx.toFixed(
    5
  )},${sy.toFixed(5)})">${innerFill}</g></g>`;

  // Recolor original ink first, then wrap original artwork inside <g data-layer="ink"> above fillGroupHtml
  const openTagMatch = raw.match(/<svg\b[^>]*>/i);
  const closeIdx = raw.lastIndexOf('</svg>');
  if (!openTagMatch || closeIdx === -1) {
    throw new Error('Cấu trúc file SVG không hợp lệ.');
  }

  const openTag = openTagMatch[0];
  const openEnd = raw.indexOf(openTag) + openTag.length;
  const origInner = raw.slice(openEnd, closeIdx);
  const recoloredOrig = recolorSvgString(`<svg>${origInner}</svg>`, {
    strokeColor: targetStroke,
  })
    .replace(/^<svg>/i, '')
    .replace(/<\/svg>$/i, '');

  const wrappedInk = `<g data-layer="ink" fill="${targetStroke}">${recoloredOrig}</g>`;
  const mergedSvg = `${openTag}${fillGroupHtml}${wrappedInk}</svg>`;

  return {
    svg: mergedSvg,
    svgDataUrl: encodeSvgDataUrl(mergedSvg),
    fillColor: targetFill,
    strokeColor: targetStroke,
  };
}
