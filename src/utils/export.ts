import { Project, Shot } from '../types/storyboard';

/**
 * Exports a DOM node containing SVG/HTML shot frame into a downloadable PNG using an offscreen SVG foreignObject -> Canvas.
 */
export async function exportArtboardElementToPng(
  node: HTMLElement,
  width: number,
  height: number,
  filename: string
): Promise<void> {
  const clone = node.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('[data-export-exclude="true"]').forEach((el) => el.remove());
  clone.style.transform = 'none';
  clone.style.width = `${width}px`;
  clone.style.height = `${height}px`;
  clone.style.margin = '0';

  const toInlineDataUrl = async (src: string): Promise<string> => {
    if (!src || src.startsWith('data:')) return src;
    try {
      const res = await fetch(src);
      const blob = await res.blob();
      return await new Promise<string>((resolve) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result || src));
        r.onerror = () => resolve(src);
        r.readAsDataURL(blob);
      });
    } catch {
      return src;
    }
  };

  // Inline both HTML <img> and SVG <image> sources so SVG foreignObject does not taint Canvas
  const imgs = Array.from(clone.querySelectorAll('img'));
  await Promise.all(
    imgs.map(async (img) => {
      const src = img.getAttribute('src');
      if (!src || src.startsWith('data:')) return;
      img.setAttribute('src', await toInlineDataUrl(src));
    })
  );

  const svgImages = Array.from(clone.querySelectorAll('image'));
  await Promise.all(
    svgImages.map(async (imgEl) => {
      const href = imgEl.getAttribute('href') || imgEl.getAttribute('xlink:href');
      if (!href || href.startsWith('data:')) return;
      const dataUrl = await toInlineDataUrl(href);
      imgEl.setAttribute('href', dataUrl);
      if (imgEl.hasAttribute('xlink:href')) {
        imgEl.setAttribute('xlink:href', dataUrl);
      }
    })
  );

  const serialized = new XMLSerializer().serializeToString(clone);
  const svgMarkup = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
      <foreignObject width="100%" height="100%">
        <div xmlns="http://www.w3.org/1999/xhtml" style="width:${width}px;height:${height}px;background:#ffffff;font-family:'Plus Jakarta Sans',sans-serif;">
          ${serialized}
        </div>
      </foreignObject>
    </svg>
  `.trim();

  const svgDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;
  const img = await loadImage(svgDataUrl);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Không thể khởi tạo canvas');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const pngUrl = canvas.toDataURL('image/png');
  triggerDownload(pngUrl, `${filename}.png`);
}

export function exportProjectJson(project: Project): void {
  const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  triggerDownload(url, `${slugify(project.title || 'phan-canh-vn')}.json`);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportSelectedSvg(node: HTMLElement, filename: string): void {
  const svg = node.querySelector('svg');
  if (!svg) return;
  const clone = svg.cloneNode(true) as SVGSVGElement;
  if (!clone.getAttribute('xmlns')) {
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  }
  const source = new XMLSerializer().serializeToString(clone);
  const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  triggerDownload(url, `${slugify(filename)}.svg`);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function getShotPrimaryText(shot: Shot): string {
  const line = shot.scriptLines.find((l) => l.text.trim().length > 0);
  if (!line) return '';
  if (line.type === 'dialogue' && line.speaker) {
    return `${line.speaker}: ${line.text}`;
  }
  return line.text;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'storyboard';
}

function triggerDownload(href: string, download: string): void {
  const a = document.createElement('a');
  a.href = href;
  a.download = download;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}
