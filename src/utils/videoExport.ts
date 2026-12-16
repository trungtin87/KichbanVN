import { Project } from '../types/storyboard';
import { getShotPrimaryText, slugify } from './export';
import { buildShotSvgString } from './vectorExport';

export interface VideoRenderProgress {
  currentShot: number;
  totalShots: number;
  percent: number;
  status: string;
}

export interface VideoRenderOptions {
  speed?: number;
  showSubtitles?: boolean;
  fps?: number;
  signal?: AbortSignal;
  onProgress?: (progress: VideoRenderProgress) => void;
}

function pickBestMimeType(): { mimeType: string; ext: string } | null {
  if (typeof MediaRecorder === 'undefined') return null;
  const candidates = [
    { mimeType: 'video/mp4;codecs=avc1.42E01E', ext: 'mp4' },
    { mimeType: 'video/mp4', ext: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9', ext: 'webm' },
    { mimeType: 'video/webm;codecs=vp8', ext: 'webm' },
    { mimeType: 'video/webm', ext: 'webm' },
  ];
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mimeType)) {
      return c;
    }
  }
  return { mimeType: '', ext: 'webm' };
}

function loadSvgAsImage(svgMarkup: string): Promise<HTMLImageElement> {
  const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

function drawSubtitleOverlay(
  ctx: CanvasRenderingContext2D,
  text: string,
  width: number,
  height: number
) {
  if (!text.trim()) return;
  const fontSize = Math.max(16, Math.round(Math.min(width, height) * 0.036));
  const maxBoxW = width * 0.86;
  ctx.font = `600 ${fontSize}px "Plus Jakarta Sans", Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Word-wrap subtitle lines to fit maxBoxW
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width <= maxBoxW - 36) {
      line = test;
    } else {
      if (line) lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);

  const lineH = fontSize * 1.32;
  const padX = Math.round(fontSize * 0.9);
  const padY = Math.round(fontSize * 0.5);
  const textW = Math.max(...lines.map((ln) => ctx.measureText(ln).width), 40);
  const boxW = Math.min(maxBoxW, textW + padX * 2);
  const boxH = lines.length * lineH + padY * 2;
  const boxX = (width - boxW) / 2;
  const boxY = height - boxH - Math.round(height * 0.045);

  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.74)';
  const r = Math.min(14, boxH / 3);
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, r);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  lines.forEach((ln, idx) => {
    const y = boxY + padY + idx * lineH + lineH / 2;
    ctx.fillText(ln, width / 2, y);
  });
  ctx.restore();
}

/**
 * Renders the full storyboard animatic directly in the browser using pure SVG -> Canvas -> MediaRecorder.
 * Works 100% client-side (ideal for GitHub Pages and offline usage).
 */
export async function exportProjectToVideo(
  project: Project,
  options: VideoRenderOptions = {}
): Promise<{ ext: string; filename: string }> {
  const { speed = 1, showSubtitles = true, fps = 30, signal, onProgress } = options;
  const shots = project.shots;
  if (shots.length === 0) {
    throw new Error('Chưa có cảnh quay nào để xuất video.');
  }

  const chosen = pickBestMimeType();
  if (!chosen) {
    throw new Error('Trình duyệt này chưa hỗ trợ ghi hình MediaRecorder.');
  }

  // Keep crisp Full HD resolution while ensuring fast smooth encoding
  const maxEdge = 1920;
  const srcW = Math.max(1, project.canvasWidth);
  const srcH = Math.max(1, project.canvasHeight);
  const scale = Math.min(1, maxEdge / Math.max(srcW, srcH));
  const outW = Math.max(2, Math.round((srcW * scale) / 2) * 2);
  const outH = Math.max(2, Math.round((srcH * scale) / 2) * 2);

  // Step 1: Pre-render all shot SVGs into decoded HTMLImageElements
  const totalShots = shots.length;
  const frames: { img: HTMLImageElement; durationMs: number; subtitle: string; bg: string }[] = [];

  for (let i = 0; i < totalShots; i++) {
    if (signal?.aborted) throw new Error('Đã hủy xuất video.');
    onProgress?.({
      currentShot: i + 1,
      totalShots,
      percent: Math.round((i / totalShots) * 30),
      status: `Đang chuẩn bị khung hình ${i + 1}/${totalShots}...`,
    });
    const shot = shots[i];
    const svg = await buildShotSvgString(project, shot, i);
    const img = await loadSvgAsImage(svg);
    const durationMs = Math.max(300, Math.round(((shot.properties.duration || 2) * 1000) / speed));
    frames.push({
      img,
      durationMs,
      subtitle: showSubtitles ? getShotPrimaryText(shot) : '',
      bg: shot.background || '#FFFFFF',
    });
  }

  if (signal?.aborted) throw new Error('Đã hủy xuất video.');

  // Step 2: Set up offscreen canvas + MediaRecorder stream
  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Không thể khởi tạo canvas kết xuất video.');

  const stream = canvas.captureStream(fps);
  const recorderOptions: MediaRecorderOptions = chosen.mimeType
    ? { mimeType: chosen.mimeType, videoBitsPerSecond: 4_500_000 }
    : { videoBitsPerSecond: 4_500_000 };
  const recorder = new MediaRecorder(stream, recorderOptions);
  const chunks: BlobPart[] = [];

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const stopPromise = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: chosen.mimeType || 'video/webm' }));
    };
    recorder.onerror = () => {
      reject(new Error('Lỗi khi ghi video trên trình duyệt.'));
    };
  });

  const drawFrame = (f: (typeof frames)[number]) => {
    ctx.fillStyle = f.bg;
    ctx.fillRect(0, 0, outW, outH);
    ctx.drawImage(f.img, 0, 0, outW, outH);
    if (f.subtitle) {
      drawSubtitleOverlay(ctx, f.subtitle, outW, outH);
    }
  };

  // Prime first frame before starting recorder so frame 0 is never black
  drawFrame(frames[0]);
  recorder.start(100);

  const totalDurationMs = frames.reduce((sum, f) => sum + f.durationMs, 0);
  let elapsedBefore = 0;

  try {
    for (let i = 0; i < frames.length; i++) {
      const f = frames[i];
      const shotStart = performance.now();

      while (performance.now() - shotStart < f.durationMs) {
        if (signal?.aborted) {
          recorder.stop();
          stream.getTracks().forEach((t) => t.stop());
          throw new Error('Đã hủy xuất video.');
        }
        drawFrame(f);
        const curElapsed = elapsedBefore + (performance.now() - shotStart);
        const ratio = Math.min(1, curElapsed / Math.max(1, totalDurationMs));
        onProgress?.({
          currentShot: i + 1,
          totalShots,
          percent: Math.min(99, 30 + Math.round(ratio * 69)),
          status: `Đang kết xuất cảnh ${i + 1}/${totalShots}...`,
        });
        await new Promise((r) => window.setTimeout(r, Math.round(1000 / Math.min(fps, 24))));
      }
      elapsedBefore += f.durationMs;
    }

    // Hold final frame briefly so video tail closes cleanly
    drawFrame(frames[frames.length - 1]);
    await new Promise((r) => window.setTimeout(r, 120));
    recorder.stop();
    stream.getTracks().forEach((t) => t.stop());

    const blob = await stopPromise;
    const ext = blob.type.includes('mp4') ? 'mp4' : chosen.ext;
    const filename = `${slugify(project.title || 'phan-canh-vn')}-animatic.${ext}`;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 2000);

    onProgress?.({
      currentShot: totalShots,
      totalShots,
      percent: 100,
      status: 'Hoàn tất xuất video!',
    });

    return { ext, filename };
  } catch (err) {
    if (recorder.state !== 'inactive') {
      try {
        recorder.stop();
      } catch {
        // ignore stop errors
      }
    }
    stream.getTracks().forEach((t) => t.stop());
    throw err;
  }
}
