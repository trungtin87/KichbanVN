import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  BubbleElement,
  CanvasElement,
  CharacterElement,
  CharacterMouthConfig,
  MouthPack,
  Project,
  ShapeElement,
  Shot,
  StickMouthViseme,
  TextElement,
} from '../types/storyboard';
import { LOOK_STYLES } from '../data/presets';
import { resolveCharacterParts } from '../data/characterParts';
import { fitBubbleTextLines } from '../components/vector/bubbleLayout';
import { VectorCharacter } from '../components/vector/VectorCharacter';
import { VectorPropSvg, VectorTemplateSvg } from '../components/vector/VectorAssets';
import { MouthGraphic } from '../components/vector/MouthGraphic';
import {
  findMouthPack,
  getCharacterMouthAnchor,
  mapHeadTurnToMouthAngle,
  resolveMouthVariant,
} from './mouthPacks';
import {
  MEO_MAP_CHARACTER_ID,
  MEO_MAP_MOUTH_PACK_ID,
  findMeoMapMouthVariant,
  findMeoMapPose,
} from '../data/meoMapCharacter';
import { slugify } from './export';
import { buildElementSvgPerspectiveTransforms } from './perspective';

const XML_HEADER = '<?xml version="1.0" encoding="UTF-8" standalone="no"?>';

function esc(str: string): string {
  return String(str || '')
    // Strip illegal XML 1.0 control characters that break SVG blob parsing
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function sanitizeId(str: string, fallback = 'layer'): string {
  const s = slugify(str).replace(/-/g, '_');
  return s ? s : fallback;
}

/** Word-wraps text into lines approximating maxChars per line for editable SVG <text> */
function wrapText(text: string, maxChars: number): string[] {
  const out: string[] = [];
  const paragraphs = (text || '').split(/\r?\n/);
  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      out.push('');
      continue;
    }
    let line = words[0];
    for (let i = 1; i < words.length; i++) {
      const next = `${line} ${words[i]}`;
      if (next.length <= maxChars) {
        line = next;
      } else {
        out.push(line);
        line = words[i];
      }
    }
    out.push(line);
  }
  return out;
}

/** Converts relative/remote image URLs to base64 data URLs for standalone .svg files (with optional cache). */
async function toDataUrl(src: string, cache?: Map<string, string>): Promise<string> {
  if (!src || src.startsWith('data:')) return src;
  if (cache?.has(src)) return cache.get(src)!;
  try {
    const res = await fetch(src);
    if (!res.ok) return src;
    const blob = await res.blob();
    const encoded = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || src));
      reader.onerror = () => resolve(src);
      reader.readAsDataURL(blob);
    });
    cache?.set(src, encoded);
    return encoded;
  } catch {
    return src;
  }
}

/** Decodes a data:image/svg+xml URL (base64 or percent-encoded) back into raw UTF-8 SVG markup. */
function decodeSvgDataUrl(dataUrl: string): string | null {
  if (!dataUrl.startsWith('data:image/svg+xml')) return null;
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx < 0) return null;
  const meta = dataUrl.slice(0, commaIdx).toLowerCase();
  const payload = dataUrl.slice(commaIdx + 1);
  try {
    if (meta.includes(';base64')) {
      const bin = atob(payload.replace(/\s+/g, ''));
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new TextDecoder('utf-8').decode(bytes);
    }
    return decodeURIComponent(payload);
  } catch {
    return null;
  }
}

/** Encodes raw UTF-8 SVG markup into a safe base64 data URL (avoids Safari/Chrome nested quote/percent bugs). */
function encodeSvgToBase64DataUrl(svgText: string): string {
  const bytes = new TextEncoder().encode(svgText);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return `data:image/svg+xml;base64,${btoa(bin)}`;
}

/**
 * Inlines a decoded SVG directly as a nested <svg> node with scoped IDs so
 * SVG -> Image -> Canvas never suffers nested data-URI decode failures or canvas tainting.
 */
function buildInlinedNestedSvg(
  rawSvg: string,
  width: number,
  height: number,
  preserve: string,
  idScope: string
): string | null {
  const stripped = rawSvg
    .replace(/^\uFEFF/, '')
    .replace(/<\?xml[\s\S]*?\?>/gi, '')
    .replace(/<!DOCTYPE[\s\S]*?>/gi, '')
    .trim();
  const openMatch = stripped.match(/^<svg\b([^>]*)>([\s\S]*)<\/svg>$/i);
  if (!openMatch) return null;

  const rawAttrs = openMatch[1];
  let innerBody = openMatch[2];

  // Scope internal IDs so multiple inlined props inside one shot never collide
  const foundIds = new Set<string>();
  const idRegex = /\bid="([^"]+)"/g;
  let m: RegExpExecArray | null;
  while ((m = idRegex.exec(innerBody)) !== null) {
    foundIds.add(m[1]);
  }
  if (foundIds.size > 0) {
    for (const oldId of foundIds) {
      const safeOld = oldId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const newId = `${idScope}_${oldId}`;
      innerBody = innerBody
        .replace(new RegExp(`\\bid="${safeOld}"`, 'g'), `id="${newId}"`)
        .replace(new RegExp(`url\\(#${safeOld}\\)`, 'g'), `url(#${newId})`)
        .replace(new RegExp(`href="#${safeOld}"`, 'g'), `href="#${newId}"`);
    }
  }

  // Ensure a viewBox exists if the source SVG only declared width/height
  const hasViewBox = /\bviewBox=/i.test(rawAttrs);
  let extraViewBox = '';
  if (!hasViewBox) {
    const wMatch = rawAttrs.match(/\bwidth=["']?([\d.]+)/i);
    const hMatch = rawAttrs.match(/\bheight=["']?([\d.]+)/i);
    if (wMatch && hMatch) {
      extraViewBox = ` viewBox="0 0 ${wMatch[1]} ${hMatch[1]}"`;
    }
  }

  const cleanedAttrs = cleanRootSvgAttrs(rawAttrs).replace(/\spreserveAspectRatio=(?:"[^"]*"|'[^']*')/gi, '');
  return `<svg x="0" y="0" width="${width}" height="${height}" preserveAspectRatio="${preserve}"${extraViewBox}${cleanedAttrs ? (cleanedAttrs.startsWith(' ') ? cleanedAttrs : ` ${cleanedAttrs}`) : ''}>${innerBody}</svg>`;
}

/** Strips attributes we control on a root <svg> tag so duplicate XML attributes can never occur. */
function cleanRootSvgAttrs(rawAttrs: string): string {
  return rawAttrs
    .replace(/\s(?:width|height|x|y|class|xmlns|xmlns:xlink|overflow|style)=(?:"[^"]*"|'[^']*')/gi, '')
    .replace(/\s+/g, ' ')
    .trimEnd();
}

/** Injects explicit x/y/width/height/overflow onto a rendered root <svg> markup */
function sizeRootSvg(markup: string, width: number, height: number, keepOverflowVisible = false): string {
  return markup.replace(/^<svg\b([^>]*)>/, (_match, rawAttrs: string) => {
    const cleaned = cleanRootSvgAttrs(rawAttrs);
    const overflowAttr = keepOverflowVisible ? ' overflow="visible"' : '';
    return `<svg x="0" y="0" width="${width}" height="${height}"${overflowAttr}${cleaned ? (cleaned.startsWith(' ') ? cleaned : ` ${cleaned}`) : ''}>`;
  });
}

/** Ensures a standalone SVG markup has xmlns, xmlns:xlink, explicit width/height, and zero duplicate attributes. */
export function normalizeStandaloneSvg(
  markup: string,
  width: number,
  height: number,
  keepOverflowVisible = false
): string {
  return markup.replace(/^<svg\b([^>]*)>/, (_match, rawAttrs: string) => {
    const cleaned = cleanRootSvgAttrs(rawAttrs);
    const overflowAttr = keepOverflowVisible ? ' overflow="visible"' : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}"${overflowAttr}${cleaned ? (cleaned.startsWith(' ') ? cleaned : ` ${cleaned}`) : ''}>`;
  });
}

function renderBubbleMarkup(el: BubbleElement): string {
  const s = el.strokeColor || '#14171A';
  const f = el.fillColor || '#FFFFFF';
  const tailX = el.tailSide === 'left' ? 52 : el.tailSide === 'right' ? 148 : 100;
  let shape = '';
  let vbW = 200;
  let vbH = 120;

  if (el.bubble === 'speech-rect') {
    shape = `<path d="M16 12 H184 A10 10 0 0 1 194 22 V80 A10 10 0 0 1 184 90 H${tailX + 12} L${tailX - 6} 112 L${tailX - 10} 90 H16 A10 10 0 0 1 6 80 V22 A10 10 0 0 1 16 12 Z" fill="${esc(f)}" stroke="${esc(s)}" stroke-width="3.2" stroke-linejoin="round" />`;
  } else if (el.bubble === 'speech-oval') {
    shape = `<path d="M100 10 C154 10 192 29 192 53 C192 75 160 92 118 95 L${tailX - 6} 113 L${tailX - 12} 95 C44 93 8 76 8 53 C8 29 46 10 100 10 Z" fill="${esc(f)}" stroke="${esc(s)}" stroke-width="3.2" stroke-linejoin="round" />`;
  } else if (el.bubble === 'thought') {
    vbH = 126;
    shape = `<path d="M36 42 C18 40 16 16 40 16 C48 4 82 2 94 14 C112 2 146 6 150 22 C176 20 186 44 170 58 C184 74 168 96 142 92 C130 104 94 106 82 94 C54 104 24 92 26 72 C10 66 12 46 36 42 Z" fill="${esc(f)}" stroke="${esc(s)}" stroke-width="3" stroke-linejoin="round" /><circle cx="${tailX}" cy="106" r="7" fill="${esc(f)}" stroke="${esc(s)}" stroke-width="2.8" /><circle cx="${tailX - 10}" cy="118" r="4" fill="${esc(f)}" stroke="${esc(s)}" stroke-width="2.4" />`;
  } else {
    shape = `<polygon points="100,4 118,22 148,10 152,32 188,26 174,50 196,66 170,76 184,102 148,94 134,114 106,96 76,114 66,92 26,102 38,76 8,66 32,48 16,24 54,32 64,8 88,22" fill="${esc(f)}" stroke="${esc(s)}" stroke-width="3" stroke-linejoin="round" />`;
  }

  const fitted = fitBubbleTextLines(
    el.text,
    el.bubble,
    el.width,
    el.height,
    Math.max(10, el.fontSize || 24)
  );
  const blockH = fitted.lines.length * fitted.lineHeight;
  const startY = fitted.cy - blockH / 2 + fitted.fontSize * 0.88;

  const tspans = fitted.lines
    .map(
      (ln, idx) =>
        `<tspan x="${fitted.cx.toFixed(1)}" y="${(startY + idx * fitted.lineHeight).toFixed(1)}">${esc(ln)}</tspan>`
    )
    .join('');

  return [
    `<svg x="0" y="0" width="${el.width}" height="${el.height}" viewBox="0 0 ${vbW} ${vbH}" preserveAspectRatio="none">${shape}</svg>`,
    `<text font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="${fitted.fontSize}" font-weight="600" fill="#14171A" text-anchor="middle">${tspans}</text>`,
  ].join('');
}

function renderShapeMarkup(el: ShapeElement): string {
  const s = el.strokeColor || '#14171A';
  const f = el.fillColor || 'none';
  const sw = el.strokeWidth || 3;

  switch (el.shape) {
    case 'rect':
      return `<rect x="${sw / 2}" y="${sw / 2}" width="${Math.max(1, el.width - sw)}" height="${Math.max(1, el.height - sw)}" rx="4" fill="${esc(f)}" stroke="${esc(s)}" stroke-width="${sw}" />`;
    case 'circle':
      return `<ellipse cx="${el.width / 2}" cy="${el.height / 2}" rx="${Math.max(1, el.width / 2 - sw / 2)}" ry="${Math.max(1, el.height / 2 - sw / 2)}" fill="${esc(f)}" stroke="${esc(s)}" stroke-width="${sw}" />`;
    case 'line':
      return `<line x1="4" y1="${el.height / 2}" x2="${Math.max(4, el.width - 4)}" y2="${el.height / 2}" stroke="${esc(s)}" stroke-width="${sw}" stroke-linecap="round" />`;
    case 'arrow':
      return `<g fill="none" stroke="${esc(s)}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"><line x1="6" y1="${el.height / 2}" x2="${Math.max(12, el.width - 10)}" y2="${el.height / 2}" /><polyline points="${el.width - 24},${el.height * 0.2} ${el.width - 6},${el.height / 2} ${el.width - 24},${el.height * 0.8}" /></g>`;
    case 'double-arrow':
      return `<g fill="none" stroke="${esc(s)}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="${el.height / 2}" x2="${Math.max(16, el.width - 12)}" y2="${el.height / 2}" /><polyline points="24,${el.height * 0.2} 6,${el.height / 2} 24,${el.height * 0.8}" /><polyline points="${el.width - 24},${el.height * 0.2} ${el.width - 6},${el.height / 2} ${el.width - 24},${el.height * 0.8}" /></g>`;
  }
}

function renderTextMarkup(el: TextElement): string {
  const fontSize = Math.max(10, el.fontSize || 28);
  const maxChars = Math.max(6, Math.floor((el.width - 16) / (fontSize * 0.56)));
  const lines = wrapText(el.text, maxChars);
  const lineH = fontSize * 1.24;
  const totalH = lines.length * lineH;
  const startY = el.height / 2 - totalH / 2 + fontSize * 0.82;
  const anchor = el.align === 'center' ? 'middle' : el.align === 'right' ? 'end' : 'start';
  const anchorX = el.align === 'center' ? el.width / 2 : el.align === 'right' ? el.width - 8 : 8;
  const weight = el.bold ? '700' : '500';
  const styleAttr = el.italic ? ' font-style="italic"' : '';

  const tspans = lines
    .map((ln, idx) => `<tspan x="${anchorX.toFixed(1)}" y="${(startY + idx * lineH).toFixed(1)}">${esc(ln)}</tspan>`)
    .join('');

  return `<text font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="${fontSize}" font-weight="${weight}"${styleAttr} fill="${esc(el.color || '#14171A')}" text-anchor="${anchor}">${tspans}</text>`;
}

async function serializeElement(
  el: CanvasElement,
  lookStroke: string,
  clipPrefix: string,
  lipSyncVisemes?: Record<string, StickMouthViseme>,
  mouthPacks?: MouthPack[],
  characterMouthConfigs?: Record<string, CharacterMouthConfig>,
  packOverrides?: Record<string, string>,
  dataUrlCache?: Map<string, string>
): Promise<string> {
  if (el.hidden) return '';

  const transforms: string[] = [`translate(${el.x} ${el.y})`];
  if (el.rotation) {
    transforms.push(`rotate(${el.rotation} ${el.width / 2} ${el.height / 2})`);
  }
  const perspOps = buildElementSvgPerspectiveTransforms(el);
  if (perspOps.length > 0) {
    transforms.push(...perspOps);
  }
  if (el.flipX || el.flipY) {
    const sx = el.flipX ? -1 : 1;
    const sy = el.flipY ? -1 : 1;
    transforms.push(`translate(${el.flipX ? el.width : 0} ${el.flipY ? el.height : 0}) scale(${sx} ${sy})`);
  }

  let inner = '';
  switch (el.type) {
    case 'character': {
      const cfg =
        characterMouthConfigs?.[el.id] || characterMouthConfigs?.[el.characterId];
      const activePackId = packOverrides?.[el.id] || cfg?.mouthPackId;
      const mouthPack = activePackId ? findMouthPack(activePackId, mouthPacks) : undefined;
      const angle = mapHeadTurnToMouthAngle(
        el.headTurn,
        Math.abs(el.headTurn) >= 3 || Math.abs(el.bodyTurn) >= 90
      );
      const mouthAnchor = cfg ? getCharacterMouthAnchor(cfg, angle, false) : undefined;

      const markup = renderToStaticMarkup(
        React.createElement(VectorCharacter, {
          characterId: el.characterId,
          pose: el.pose,
          bodyTurn: el.bodyTurn,
          headTurn: el.headTurn,
          expression: el.expression,
          mouthViseme: lipSyncVisemes?.[el.id],
          mouthPack,
          mouthAnchor,
          mouthAngleOverride: angle,
          crop: el.crop,
          cropBox: el.cropBox,
          shirtColor: el.shirtColor,
          parts: el.parts,
          strokeColor: lookStroke,
        })
      );
      inner = sizeRootSvg(markup, el.width, el.height, !el.cropBox && el.crop === 'full');
      break;
    }
    case 'prop': {
      const markup = renderToStaticMarkup(
        React.createElement(VectorPropSvg, {
          propId: el.propId,
          strokeColor: el.strokeColor || lookStroke,
          fillColor: el.fillColor || '#FFFFFF',
        })
      );
      inner = sizeRootSvg(markup, el.width, el.height);
      break;
    }
    case 'template': {
      const markup = renderToStaticMarkup(
        React.createElement(VectorTemplateSvg, {
          templateId: el.templateId,
          strokeColor: lookStroke,
        })
      );
      inner = sizeRootSvg(markup, el.width, el.height);
      break;
    }
    case 'bubble':
      inner = renderBubbleMarkup(el);
      break;
    case 'shape':
      inner = renderShapeMarkup(el);
      break;
    case 'text':
      inner = renderTextMarkup(el);
      break;
    case 'path': {
      if (el.points.length < 2) return '';
      const d = el.points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
      inner = `<path d="${d}" fill="none" stroke="${esc(el.strokeColor || '#14171A')}" stroke-width="${el.strokeWidth || 4}" stroke-linecap="round" stroke-linejoin="round" />`;
      break;
    }
    case 'image': {
      const rawDataUrl = await toDataUrl(el.src, dataUrlCache);
      const preserve = el.objectFit === 'cover' ? 'xMidYMid slice' : 'xMidYMid meet';
      const insets = el.cropInsets;
      const cid = `${clipPrefix}_img_${sanitizeId(el.id)}`;

      const decodedSvg = decodeSvgDataUrl(rawDataUrl);
      const renderImageContent = (
        x: number | string,
        y: number | string,
        w: number | string,
        h: number | string,
        idTag: string
      ): string => {
        if (decodedSvg) {
          const inlined = buildInlinedNestedSvg(decodedSvg, Number(w), Number(h), preserve, idTag);
          if (inlined) {
            return x === 0 && y === 0 ? inlined : `<g transform="translate(${x} ${y})">${inlined}</g>`;
          }
          const safeB64 = encodeSvgToBase64DataUrl(decodedSvg);
          return `<image x="${x}" y="${y}" width="${w}" height="${h}" href="${safeB64}" xlink:href="${safeB64}" preserveAspectRatio="${preserve}" />`;
        }
        return `<image x="${x}" y="${y}" width="${w}" height="${h}" href="${esc(rawDataUrl)}" xlink:href="${esc(rawDataUrl)}" preserveAspectRatio="${preserve}" />`;
      };

      if (
        insets &&
        (insets.top > 0.001 ||
          insets.right > 0.001 ||
          insets.bottom > 0.001 ||
          insets.left > 0.001)
      ) {
        const visW = Math.max(0.05, 1 - insets.left - insets.right);
        const visH = Math.max(0.05, 1 - insets.top - insets.bottom);
        const imgW = el.width / visW;
        const imgH = el.height / visH;
        const ox = -insets.left * imgW;
        const oy = -insets.top * imgH;
        inner = `<defs><clipPath id="${cid}"><rect x="0" y="0" width="${el.width}" height="${el.height}" /></clipPath></defs><g clip-path="url(#${cid})">${renderImageContent(ox.toFixed(1), oy.toFixed(1), imgW.toFixed(1), imgH.toFixed(1), cid)}</g>`;
        break;
      }
      const crop = el.cropMode || 'full';
      if (crop === 'full') {
        inner = renderImageContent(0, 0, el.width, el.height, cid);
      } else {
        const s = crop === 'closeup' ? 2.8 : 1.75;
        const imgW = el.width * s;
        const imgH = el.height * s;
        const ox = -(imgW - el.width) * 0.5;
        const oy = -(imgH - el.height) * 0.04;
        inner = `<defs><clipPath id="${cid}"><rect x="0" y="0" width="${el.width}" height="${el.height}" /></clipPath></defs><g clip-path="url(#${cid})">${renderImageContent(ox.toFixed(1), oy.toFixed(1), imgW.toFixed(1), imgH.toFixed(1), cid)}</g>`;
      }

      const isMeoMap = el.characterPackId === MEO_MAP_CHARACTER_ID;
      const meoPose = isMeoMap ? findMeoMapPose(el.characterPoseId) : null;
      const meoLipEnabled = isMeoMap
        ? el.lipSyncEnabled ?? meoPose?.lipSyncDefault ?? true
        : true;
      const imgCfg = characterMouthConfigs?.[el.id];
      const staticMeoVariant =
        isMeoMap && el.staticMouthId ? findMeoMapMouthVariant(el.staticMouthId) : null;
      const viseme = lipSyncVisemes?.[el.id] || 'closed';
      const isActivelySpeaking = viseme !== 'closed';
      const shouldExportMouth =
        Boolean(imgCfg) ||
        Boolean(staticMeoVariant) ||
        (isMeoMap && meoLipEnabled && isActivelySpeaking);

      if (shouldExportMouth) {
        const activePackId =
          packOverrides?.[el.id] ||
          imgCfg?.mouthPackId ||
          (isMeoMap ? MEO_MAP_MOUTH_PACK_ID : undefined);
        const mouthPack = findMouthPack(activePackId, mouthPacks);
        const anchor = imgCfg
          ? getCharacterMouthAnchor(imgCfg, 'front', true)
          : meoPose?.anchor;
        const variant =
          isActivelySpeaking && activePackId
            ? resolveMouthVariant(mouthPack, 'front', viseme)
            : staticMeoVariant ||
              (imgCfg ? resolveMouthVariant(mouthPack, 'front', viseme) : null);
        if (variant && anchor) {
          const mw = el.width * Math.max(0.04, Math.min(0.8, 0.18 * Math.max(0.2, Math.min(4, anchor.scale || 1))));
          const mh = variant.fullFrame ? mw : mw * (16 / 24);
          const cx = (anchor.x / 100) * el.width;
          const cy = (anchor.y / 100) * el.height;
          let resolvedVariant = variant;
          if (variant.svgOrDataUrl && !variant.svgOrDataUrl.startsWith('data:')) {
            const embeddedUrl = await toDataUrl(variant.svgOrDataUrl, dataUrlCache);
            resolvedVariant = { ...variant, svgOrDataUrl: embeddedUrl };
          }
          const rawMouth = renderToStaticMarkup(
            React.createElement(MouthGraphic, {
              variant: resolvedVariant,
              anchor: {
                patchShape: anchor.patchShape,
                patchColor: anchor.patchColor,
                patchScaleX: anchor.patchScaleX,
                patchScaleY: anchor.patchScaleY,
                rotation: 0,
                scale: 1,
              },
              inkColor: lookStroke,
            })
          );
          const mouthSvg = sizeRootSvg(rawMouth, mw, mh, true);
          const mouthGroup = `<g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${(anchor.rotation || 0).toFixed(1)}) translate(${(-mw / 2).toFixed(1)} ${(-mh / 2).toFixed(1)})">${mouthSvg}</g>`;
          inner = anchor.zOrder === 'behind_overlay' ? `${mouthGroup}${inner}` : `${inner}${mouthGroup}`;
        }
      }
      break;
    }
  }

  const opacityAttr = el.opacity !== undefined && el.opacity < 1 ? ` opacity="${el.opacity}"` : '';
  return `<g id="${sanitizeId(`${el.type}_${el.id}`)}" inkscape:label="${esc(el.name)}" transform="${transforms.join(' ')}"${opacityAttr}>${inner}</g>`;
}

async function serializeShotContent(
  shot: Shot,
  width: number,
  height: number,
  lookStroke: string,
  clipPrefix: string,
  lipSyncVisemes?: Record<string, StickMouthViseme>,
  mouthPacks?: MouthPack[],
  characterMouthConfigs?: Record<string, CharacterMouthConfig>,
  packOverrides?: Record<string, string>,
  dataUrlCache?: Map<string, string>
): Promise<string> {
  const parts: string[] = [];
  parts.push(`<rect x="0" y="0" width="${width}" height="${height}" fill="${esc(shot.background || '#FFFFFF')}" />`);

  // Keep background templates/images at the bottom, preserving element order
  const bgEls = shot.elements.filter((el) => el.type === 'template' || (el.type === 'image' && el.isBackground));
  const fgEls = shot.elements.filter((el) => !(el.type === 'template' || (el.type === 'image' && el.isBackground)));

  for (const el of [...bgEls, ...fgEls]) {
    const g = await serializeElement(
      el,
      lookStroke,
      clipPrefix,
      lipSyncVisemes,
      mouthPacks,
      characterMouthConfigs,
      packOverrides,
      dataUrlCache
    );
    if (g) parts.push(g);
  }
  return parts.join('\n');
}

function downloadSvg(svgMarkup: string, filename: string): void {
  const blob = new Blob([XML_HEADER, '\n', svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${slugify(filename)}.svg`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/**
 * Builds standalone SVG markup for a single shot (shared by SVG export and Video animatic renderer).
 */
export async function buildShotSvgString(
  project: Project,
  shot: Shot,
  shotIndex: number,
  lipSyncVisemes?: Record<string, StickMouthViseme>,
  packOverrides?: Record<string, string>,
  dataUrlCache?: Map<string, string>
): Promise<string> {
  const w = project.canvasWidth;
  const h = project.canvasHeight;
  const lookStroke = LOOK_STYLES.find((s) => s.id === project.style)?.stroke || '#14171A';
  const shotClip = `shot_${shotIndex + 1}_clip`;
  const inner = await serializeShotContent(
    shot,
    w,
    h,
    lookStroke,
    `s${shotIndex + 1}`,
    lipSyncVisemes,
    project.customMouthPacks,
    project.characterMouthConfigs,
    packOverrides,
    dataUrlCache
  );

  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" xmlns:sodipodi="http://sodipodi.sourceforge.net/DTD/sodipodi-0.dtd" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <title>${esc(`${project.title} - Cảnh ${shotIndex + 1}`)}</title>
  <defs>
    <clipPath id="${shotClip}">
      <rect x="0" y="0" width="${w}" height="${h}" />
    </clipPath>
  </defs>
  <g inkscape:groupmode="layer" id="layer_shot_${shotIndex + 1}" inkscape:label="Canh ${shotIndex + 1}" clip-path="url(#${shotClip})">
    ${inner}
  </g>
</svg>`;
}

/**
 * Exports a single shot artboard as an editable layered SVG for Adobe Illustrator & Inkscape.
 */
export async function exportShotToVectorSvg(
  project: Project,
  shot: Shot,
  shotIndex: number
): Promise<void> {
  const svg = await buildShotSvgString(project, shot, shotIndex);
  downloadSvg(svg, `${project.title}-canh-${shotIndex + 1}-vector`);
}

/**
 * Renders a shot via clean pure SVG -> Canvas -> PNG download (avoids SVG foreignObject taint errors).
 */
export async function exportShotToPng(
  project: Project,
  shot: Shot,
  shotIndex: number,
  filename?: string
): Promise<void> {
  const width = Math.max(1, project.canvasWidth);
  const height = Math.max(1, project.canvasHeight);
  const svg = await buildShotSvgString(project, shot, shotIndex);
  const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Không thể kết xuất SVG của cảnh ${shotIndex + 1} thành ảnh PNG.`));
      el.src = url;
    });

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Không thể khởi tạo canvas');
    ctx.fillStyle = shot.background || '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const outName = `${slugify(filename || `${project.title}-shot-${shotIndex + 1}`)}.png`;
    const pngBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/png')
    );

    if (pngBlob) {
      const pngUrl = URL.createObjectURL(pngBlob);
      const a = document.createElement('a');
      a.href = pngUrl;
      a.download = outName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(pngUrl), 1500);
    } else {
      const pngUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = pngUrl;
      a.download = outName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Exports the entire storyboard project (all shots + editable Vietnamese script/dialogue captions)
 * into a multi-layer SVG sheet natively editable in both Adobe Illustrator and Inkscape.
 */
export async function exportProjectToVectorSvg(
  project: Project,
  onProgress?: (current: number, total: number, label: string) => void
): Promise<void> {
  const shots = project.shots;
  if (shots.length === 0) return;

  const lookStroke = LOOK_STYLES.find((s) => s.id === project.style)?.stroke || '#14171A';
  const cw = project.canvasWidth;
  const ch = project.canvasHeight;

  const cols = shots.length === 1 ? 1 : 2;
  const rows = Math.ceil(shots.length / cols);
  const padX = 72;
  const padTop = 140;
  const padBottom = 80;
  const colGap = 64;
  const rowGap = 72;
  const cardHeaderH = 44;
  const cardScriptH = 136;
  const cardW = cw;
  const cardH = cardHeaderH + ch + cardScriptH;

  const sheetW = padX * 2 + cols * cardW + (cols - 1) * colGap;
  const sheetH = padTop + padBottom + rows * cardH + (rows - 1) * rowGap;

  const defsParts: string[] = [];
  const layerParts: string[] = [];
  const dataUrlCache = new Map<string, string>();

  for (let i = 0; i < shots.length; i++) {
    const shot = shots[i];
    const scene = project.scenes.find((s) => s.id === shot.sceneId);
    onProgress?.(i + 1, shots.length, `Đang xuất vector cảnh ${i + 1}/${shots.length}...`);
    const col = i % cols;
    const row = Math.floor(i / cols);
    const ox = padX + col * (cardW + colGap);
    const oy = padTop + row * (cardH + rowGap);

    const clipId = `clip_shot_${i + 1}`;
    defsParts.push(`<clipPath id="${clipId}"><rect x="0" y="0" width="${cw}" height="${ch}" /></clipPath>`);

    const content = await serializeShotContent(
      shot,
      cw,
      ch,
      lookStroke,
      `p_s${i + 1}`,
      undefined,
      undefined,
      undefined,
      undefined,
      dataUrlCache
    );
    const labelMeta = [
      `Cảnh ${i + 1}`,
      scene?.title ? scene.title : '',
      shot.properties.shotSize || '',
      shot.properties.duration ? `${shot.properties.duration}s` : '',
    ]
      .filter(Boolean)
      .join(' · ');

    const scriptSummary = shot.scriptLines
      .map((ln) => {
        if (!ln.text.trim()) return '';
        if (ln.type === 'dialogue' && ln.speaker) return `${ln.speaker.toUpperCase()}: ${ln.text}`;
        if (ln.type === 'caption') return `[Phụ đề] ${ln.text}`;
        if (ln.type === 'note') return `[Ghi chú] ${ln.text}`;
        if (ln.type === 'lyric') return `♪ ${ln.text}`;
        return ln.text;
      })
      .filter(Boolean)
      .join('\n');

    const wrappedScript = wrapText(scriptSummary || '(Chưa có mô tả / lời thoại)', Math.floor((cw - 48) / 13.2)).slice(0, 4);
    const scriptTspans = wrappedScript
      .map(
        (line, idx) =>
          `<tspan x="24" y="${cardHeaderH + ch + 40 + idx * 28}">${esc(line)}</tspan>`
      )
      .join('');

    layerParts.push(`
  <g inkscape:groupmode="layer" id="layer_shot_${i + 1}" inkscape:label="${esc(`Canh ${i + 1} - ${scene?.title || 'Storyboard'}`)}" transform="translate(${ox} ${oy})">
    <rect x="0" y="0" width="${cardW}" height="${cardH}" rx="16" fill="#FFFFFF" stroke="#D1D5DB" stroke-width="2" />
    <text x="24" y="29" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="20" font-weight="700" fill="#111827">${esc(labelMeta)}</text>
    <g id="frame_shot_${i + 1}" inkscape:label="Khung hinh ${i + 1}" transform="translate(0 ${cardHeaderH})" clip-path="url(#${clipId})">
      ${content}
    </g>
    <rect x="0" y="${cardHeaderH}" width="${cw}" height="${ch}" fill="none" stroke="#14171A" stroke-width="2.5" />
    <text font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="21" font-weight="500" fill="#374151">${scriptTspans}</text>
  </g>`);
    if (i % 2 === 1) await new Promise<void>((r) => window.setTimeout(r, 0));
  }

  const totalDur = shots.reduce((sum, s) => sum + (s.properties.duration || 0), 0);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" xmlns:sodipodi="http://sodipodi.sourceforge.net/DTD/sodipodi-0.dtd" width="${sheetW}" height="${sheetH}" viewBox="0 0 ${sheetW} ${sheetH}">
  <title>${esc(project.title)} - Bảng phân cảnh (.svg)</title>
  <defs>
    ${defsParts.join('\n    ')}
  </defs>
  <g inkscape:groupmode="layer" id="layer_background" inkscape:label="Nen &amp; Tieu de">
    <rect x="0" y="0" width="${sheetW}" height="${sheetH}" fill="#F3F4F6" />
    <text x="${padX}" y="68" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="42" font-weight="800" fill="#14171A">${esc(project.title || 'Kịch bản phân cảnh')}</text>
    <text x="${padX}" y="106" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="22" font-weight="500" fill="#4B5563">${esc(`${shots.length} cảnh · Tổng thời lượng ${totalDur} giây · Tệp hình vẽ nét có thể mở chỉnh sửa trực tiếp`)}</text>
  </g>
  ${layerParts.join('\n')}
</svg>`;

  downloadSvg(svg, `${project.title || 'storyboard'}-toan-bo-ai-inkscape`);
}

/**
 * Exports a 4-angle (Front, 3/4, Profile, Back) modular character rig template SVG
 * separated into named Inkscape / Adobe Illustrator layers with exact pivot crosshairs
 * so artists can trace/design their own multi-angle 8-part character packs accurately.
 */
export function exportCharacterRigTemplateSvg(character: CharacterElement): void {
  const parts = resolveCharacterParts(
    character.characterId,
    character.pose,
    character.expression,
    character.parts
  );

  const angles = [
    { key: 'front', label: '1. Nhìn thẳng', bodyTurn: 0, headTurn: 0 as const },
    { key: 'three_quarter', label: '2. Nghiêng 3/4 phải', bodyTurn: 35, headTurn: 1 as const },
    { key: 'profile', label: '3. Nhìn ngang', bodyTurn: 45, headTurn: 2 as const },
    { key: 'back', label: '4. Nhìn từ sau', bodyTurn: -100, headTurn: 3 as const },
  ];

  const colW = 240;
  const colH = 340;
  const gap = 24;
  const padX = 32;
  const padTop = 96;
  const footerH = 72;
  const sheetW = padX * 2 + angles.length * colW + (angles.length - 1) * gap;
  const sheetH = padTop + colH + footerH;

  const columns = angles
    .map((ang, idx) => {
      const ox = padX + idx * (colW + gap);
      const markup = renderToStaticMarkup(
        React.createElement(VectorCharacter, {
          characterId: character.characterId,
          pose: character.pose,
          bodyTurn: ang.bodyTurn,
          headTurn: ang.headTurn,
          expression: character.expression,
          crop: 'full',
          shirtColor: character.shirtColor,
          parts,
        })
      );
      const inner = sizeRootSvg(markup, 200, 260, true);
      return `
  <g inkscape:groupmode="layer" id="angle_${ang.key}" inkscape:label="${esc(ang.label)}" transform="translate(${ox} ${padTop})">
    <rect x="0" y="0" width="${colW}" height="${colH}" rx="10" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5" />
    <text x="${colW / 2}" y="24" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="13" font-weight="700" fill="#1E293B" text-anchor="middle">${esc(ang.label)}</text>
    <g transform="translate(20 44)">${inner}</g>
  </g>`;
    })
    .join('\n');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" xmlns:sodipodi="http://sodipodi.sourceforge.net/DTD/sodipodi-0.dtd" width="${sheetW}" height="${sheetH}" viewBox="0 0 ${sheetW} ${sheetH}">
  <title>Nhân vật Stick 4 góc - ${esc(character.name)}</title>
  <g inkscape:groupmode="layer" id="layer_sheet_bg" inkscape:label="Nen &amp; Huong dan">
    <rect x="0" y="0" width="${sheetW}" height="${sheetH}" fill="#F1F5F9" />
    <text x="${padX}" y="42" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="24" font-weight="800" fill="#0F172A">${esc(`Nhân vật Stick 4 góc — ${character.name}`)}</text>
    <text x="${padX}" y="68" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="13" font-weight="500" fill="#475569">${parts.isKid ? 'Phom Trẻ con' : 'Phom Người lớn'} · ${parts.hasBow ? 'Có nơ (Nữ)' : 'Không nơ (Nam)'} · Tư thế: ${esc(character.pose)}</text>
  </g>
  ${columns}
</svg>`;

  downloadSvg(svg, `nhan-vat-stick-${character.name}-4goc`);
}

