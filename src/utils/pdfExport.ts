import { Project } from '../types/storyboard';
import { buildShotSvgString } from './vectorExport';
import { getShotPrimaryText } from './export';

const A4_W_PX = 1240; // ~150 DPI A4 portrait width
const A4_H_PX = 1754; // ~150 DPI A4 portrait height
const A4_W_PT = 595.28;
const A4_H_PT = 841.89;

const pad2 = (n: number) => String(n).padStart(2, '0');

function slugify(input: string): string {
  return (
    (input || 'phan-canh-vn')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'phan-canh-vn'
  );
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const cleaned = (text || '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  const words = cleaned.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      if (lines.length === maxLines) {
        const last = lines[maxLines - 1];
        lines[maxLines - 1] = last.length > 3 ? `${last.slice(0, -1).trimEnd()}…` : last;
        return lines;
      }
      current = word;
    }
  }
  if (current) lines.push(current);

  if (lines.length > maxLines) {
    const trimmed = lines.slice(0, maxLines);
    const last = trimmed[maxLines - 1];
    trimmed[maxLines - 1] = last.length > 3 ? `${last.slice(0, -1).trimEnd()}…` : last;
    return trimmed;
  }
  return lines;
}

async function svgMarkupToImage(svgMarkup: string): Promise<HTMLImageElement | null> {
  const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = (e) => reject(e);
      el.src = url;
    });
    return img;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function canvasToJpegBytes(canvas: HTMLCanvasElement, quality = 0.88): Promise<Uint8Array> {
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/jpeg', quality)
  );
  if (!blob) throw new Error('Không thể tạo ảnh trang PDF.');
  const buf = await blob.arrayBuffer();
  return new Uint8Array(buf);
}

/**
 * Builds a valid PDF 1.4 document from JPEG-encoded A4 page images.
 * Using browser-rendered pages guarantees crisp native Vietnamese typography
 * without external font files and works reliably inside sandboxed iframes.
 */
function buildPdfFromJpegPages(pages: Uint8Array[], imgW: number, imgH: number): Blob {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  let offset = 0;

  const pushBytes = (bytes: Uint8Array) => {
    chunks.push(bytes);
    offset += bytes.length;
  };
  const pushStr = (str: string) => pushBytes(encoder.encode(str));

  const offsets: number[] = [0]; // index 0 is unused free object
  let nextObjId = 1;

  const catalogId = nextObjId++;
  const pagesId = nextObjId++;

  const pageIds: number[] = [];
  const imgIds: number[] = [];
  const contentIds: number[] = [];

  for (let i = 0; i < pages.length; i++) {
    pageIds.push(nextObjId++);
    imgIds.push(nextObjId++);
    contentIds.push(nextObjId++);
  }

  pushStr('%PDF-1.4\n');
  pushBytes(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  // 1: Catalog
  offsets[catalogId] = offset;
  pushStr(`${catalogId} 0 obj\n<< /Type /Catalog /Pages ${pagesId} 0 R >>\nendobj\n`);

  // 2: Pages
  offsets[pagesId] = offset;
  const kids = pageIds.map((id) => `${id} 0 R`).join(' ');
  pushStr(`${pagesId} 0 obj\n<< /Type /Pages /Kids [ ${kids} ] /Count ${pages.length} >>\nendobj\n`);

  // Each page + image XObject + content stream
  for (let i = 0; i < pages.length; i++) {
    const pageId = pageIds[i];
    const imgId = imgIds[i];
    const contentId = contentIds[i];
    const jpeg = pages[i];

    offsets[pageId] = offset;
    pushStr(
      `${pageId} 0 obj\n` +
        `<< /Type /Page /Parent ${pagesId} 0 R ` +
        `/MediaBox [0 0 ${A4_W_PT.toFixed(2)} ${A4_H_PT.toFixed(2)}] ` +
        `/Resources << /XObject << /Im${i} ${imgId} 0 R >> >> ` +
        `/Contents ${contentId} 0 R >>\nendobj\n`
    );

    offsets[imgId] = offset;
    pushStr(
      `${imgId} 0 obj\n` +
        `<< /Type /XObject /Subtype /Image /Width ${imgW} /Height ${imgH} ` +
        `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode ` +
        `/Length ${jpeg.length} >>\nstream\n`
    );
    pushBytes(jpeg);
    pushStr('\nendstream\nendobj\n');

    const streamStr = `q ${A4_W_PT.toFixed(2)} 0 0 ${A4_H_PT.toFixed(2)} 0 0 cm /Im${i} Do Q\n`;
    const streamBytes = encoder.encode(streamStr);
    offsets[contentId] = offset;
    pushStr(
      `${contentId} 0 obj\n<< /Length ${streamBytes.length} >>\nstream\n${streamStr}endstream\nendobj\n`
    );
  }

  const totalObjs = nextObjId;
  const xrefStart = offset;
  pushStr(`xref\n0 ${totalObjs}\n`);
  pushStr('0000000000 65535 f \n');
  for (let id = 1; id < totalObjs; id++) {
    const offStr = String(offsets[id]).padStart(10, '0');
    pushStr(`${offStr} 00000 n \n`);
  }

  pushStr(
    `trailer\n<< /Size ${totalObjs} /Root ${catalogId} 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`
  );

  return new Blob(chunks as BlobPart[], { type: 'application/pdf' });
}

export type PrintColumns = 1 | 2 | 3;

export const PRINT_LAYOUT_META: Record<PrintColumns, { label: string; rows: number; perPage: number }> = {
  1: { label: '1 khung', rows: 2, perPage: 2 },
  2: { label: '2 khung', rows: 3, perPage: 6 },
  3: { label: '3 khung', rows: 4, perPage: 12 },
};

export async function exportStoryboardPdf(
  project: Project,
  options?: {
    columns?: PrintColumns;
    onProgress?: (current: number, total: number) => void;
  }
): Promise<string> {
  const shots = project.shots;
  if (shots.length === 0) {
    throw new Error('Chưa có cảnh quay nào để xuất bản in.');
  }

  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const cols: PrintColumns = options?.columns ?? 2;
  const rows = PRINT_LAYOUT_META[cols].rows;
  const perPage = cols * rows;
  const totalPages = Math.ceil(shots.length / perPage);
  const onProgress = options?.onProgress;

  const marginX = 64;
  const marginTop = 64;
  const marginBottom = 64;
  const headerH = 128;
  const colGap = cols === 3 ? 20 : 28;
  const rowGap = cols === 3 ? 20 : 28;
  const metaH = cols === 1 ? 156 : cols === 2 ? 134 : 114;
  const padX = cols === 3 ? 10 : cols === 2 ? 14 : 20;
  const labelFont = cols === 3 ? 12 : cols === 2 ? 15 : 17;
  const specFont = cols === 3 ? 11 : cols === 2 ? 13 : 15;
  const bodyFont = cols === 3 ? 13 : cols === 2 ? 16 : 20;
  const bodyLineH = cols === 3 ? 17 : cols === 2 ? 21 : 27;
  const maxBodyLines = cols === 1 ? 4 : 3;

  const contentW = A4_W_PX - marginX * 2;
  const contentH = A4_H_PX - marginTop - marginBottom - headerH;
  const cardW = (contentW - colGap * (cols - 1)) / cols;
  const cardH = (contentH - rowGap * (rows - 1)) / rows;

  const artRatio = Math.max(0.5, Math.min(2.4, project.canvasWidth / project.canvasHeight));
  const maxArtH = cardH - metaH;
  let artW = cardW;
  let artH = artW / artRatio;
  if (artH > maxArtH) {
    artH = maxArtH;
    artW = artH * artRatio;
  }

  const sceneMap = new Map(project.scenes.map((sc, idx) => [sc.id, { sc, num: idx + 1 }]));
  const totalDuration = shots.reduce((sum, s) => sum + (s.properties.duration || 2), 0);
  const pageJpegs: Uint8Array[] = [];
  const dataUrlCache = new Map<string, string>();

  for (let p = 0; p < totalPages; p++) {
    const canvas = document.createElement('canvas');
    canvas.width = A4_W_PX;
    canvas.height = A4_H_PX;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Không thể khởi tạo trang bản in.');

    // Page background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, A4_W_PX, A4_H_PX);

    // Header
    ctx.fillStyle = '#1B1814';
    ctx.font = '700 34px "Newsreader", Georgia, serif';
    const titleText = project.title || 'Bảng phân cảnh chưa đặt tên';
    ctx.fillText(titleText.slice(0, 60), marginX, marginTop + 34);

    ctx.fillStyle = '#57534E';
    ctx.font = '500 17px "Inter", -apple-system, sans-serif';
    const subParts = [
      `${project.scenes.length} phân cảnh`,
      `${shots.length} cảnh quay`,
      `Tổng ${totalDuration.toFixed(1)} giây`,
      `${project.canvasWidth}×${project.canvasHeight}`,
    ];
    ctx.fillText(subParts.join('  ·  '), marginX, marginTop + 68);

    const headerDesc = (project.synopsis || project.info || '').trim();
    if (headerDesc) {
      ctx.fillStyle = '#44403C';
      ctx.font = '400 16px "Inter", -apple-system, sans-serif';
      const infoLine = wrapCanvasText(ctx, headerDesc, contentW, 1)[0];
      if (infoLine) ctx.fillText(infoLine, marginX, marginTop + 94);
    }

    // Accent bar & rule
    ctx.fillStyle = '#1B1814';
    ctx.fillRect(marginX, marginTop + 108, contentW, 3);
    ctx.fillStyle = '#B23A22';
    ctx.fillRect(marginX, marginTop + 108, 120, 3);

    // Page label (top right)
    ctx.fillStyle = '#57534E';
    ctx.font = '700 15px "Space Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`TRANG ${p + 1}/${totalPages}`, A4_W_PX - marginX, marginTop + 34);
    ctx.textAlign = 'left';

    const sliceStart = p * perPage;
    const sliceEnd = Math.min(shots.length, sliceStart + perPage);

    for (let i = sliceStart; i < sliceEnd; i++) {
      onProgress?.(i + 1, shots.length);
      const localIdx = i - sliceStart;
      const col = localIdx % cols;
      const row = Math.floor(localIdx / cols);
      const x = marginX + col * (cardW + colGap);
      const y = marginTop + headerH + row * (cardH + rowGap);
      const shot = shots[i];
      const sceneInfo = sceneMap.get(shot.sceneId);

      // Card border + white background
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(x, y, cardW, cardH);

      // Artwork container background
      const artBoxH = maxArtH;
      ctx.fillStyle = '#F7F5F0';
      ctx.fillRect(x, y, cardW, artBoxH);

      // Rasterize vector shot artwork (reusing shared image dataUrlCache across shots)
      const svgMarkup = await buildShotSvgString(
        project,
        shot,
        i,
        undefined,
        undefined,
        dataUrlCache
      );
      const img = await svgMarkupToImage(svgMarkup);
      if (img) {
        const drawX = x + (cardW - artW) / 2;
        const drawY = y + (artBoxH - artH) / 2;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(drawX, drawY, artW, artH);
        ctx.drawImage(img, drawX, drawY, artW, artH);
      }

      // Meta strip background
      const metaY = y + artBoxH;
      const metaBoxH = cardH - artBoxH;
      ctx.fillStyle = '#F2EFE9';
      ctx.fillRect(x, metaY, cardW, metaBoxH);

      // Divider line between artwork and metadata
      ctx.strokeStyle = '#1B1814';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, metaY);
      ctx.lineTo(x + cardW, metaY);
      ctx.stroke();

      // Header text (scene & shot number + duration)
      ctx.fillStyle = '#B23A22';
      ctx.font = `700 ${labelFont}px "Space Mono", monospace`;
      const labelLeft = sceneInfo
        ? cols === 3
          ? `PHÂN CẢNH ${sceneInfo.num} · #${pad2(i + 1)}`
          : `PHÂN CẢNH ${pad2(sceneInfo.num)} · #${pad2(i + 1)}`
        : `CẢNH #${pad2(i + 1)}`;
      ctx.fillText(labelLeft, x + padX, metaY + (cols === 3 ? 20 : 26));

      ctx.fillStyle = '#1B1814';
      ctx.textAlign = 'right';
      ctx.fillText(`${(shot.properties.duration || 2).toFixed(1)} GIÂY`, x + cardW - padX, metaY + (cols === 3 ? 20 : 26));
      ctx.textAlign = 'left';

      // Shot size & angle metadata
      const specParts = [shot.properties.shotSize, shot.properties.cameraAngle]
        .filter(Boolean)
        .map((s) => String(s).split('(')[0].trim());
      let textStartY = metaY + (cols === 3 ? 39 : cols === 2 ? 48 : 54);
      if (specParts.length > 0) {
        ctx.fillStyle = '#57534E';
        ctx.font = `600 ${specFont}px "Inter", -apple-system, sans-serif`;
        const specLine = wrapCanvasText(ctx, specParts.join(' · '), cardW - padX * 2, 1)[0];
        if (specLine) ctx.fillText(specLine, x + padX, textStartY);
        textStartY += cols === 3 ? 18 : cols === 2 ? 22 : 27;
      }

      // Primary action / dialogue description
      const primaryText = getShotPrimaryText(shot) || 'Chưa có mô tả cảnh quay.';
      ctx.fillStyle = '#1B1814';
      ctx.font = `400 ${bodyFont}px "Newsreader", Georgia, serif`;
      const descLines = wrapCanvasText(ctx, primaryText, cardW - padX * 2, maxBodyLines);
      descLines.forEach((line, li) => {
        ctx.fillText(line, x + padX, textStartY + li * bodyLineH);
      });

      // Card outer border
      ctx.strokeStyle = '#1B1814';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, cardW, cardH);

      // Yield to browser so loading overlay/progress bar animates smoothly
      await new Promise<void>((r) => window.setTimeout(r, 0));
    }

    // Footer
    ctx.fillStyle = '#78716C';
    ctx.font = '500 13px "Space Mono", monospace';
    ctx.fillText('PHÂN CẢNH VN — BẢNG PHÂN CẢNH IN ẤN', marginX, A4_H_PX - 28);
    ctx.textAlign = 'right';
    ctx.fillText(new Date().toLocaleDateString('vi-VN'), A4_W_PX - marginX, A4_H_PX - 28);
    ctx.textAlign = 'left';

    pageJpegs.push(await canvasToJpegBytes(canvas, 0.88));
  }

  const pdfBlob = buildPdfFromJpegPages(pageJpegs, A4_W_PX, A4_H_PX);
  const filename = `${slugify(project.title || 'phan-canh-vn')}-bang-phan-canh.pdf`;
  const url = URL.createObjectURL(pdfBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 2500);
  return filename;
}
