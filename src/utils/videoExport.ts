import { Project, Shot } from '../types/storyboard';
import { getShotPrimaryText, slugify } from './export';
import { buildShotSvgString } from './vectorExport';
import {
  buildShotLipSyncPlan,
  collectPlanVisemeStates,
  getActiveDialogueSubtitle,
  getVisemesAtTime,
  serializeVisemeMapKey,
  ShotLipSyncPlan,
} from './lipSync';

export interface VideoRenderProgress {
  currentShot: number;
  totalShots: number;
  percent: number;
  status: string;
}

export interface VideoRenderOptions {
  speed?: number;
  showSubtitles?: boolean;
  enableLipSync?: boolean;
  autoExtendDuration?: boolean;
  fps?: number;
  audioTrackBlob?: Blob | null;
  audioVolume?: number;
  audioMuted?: boolean;
  signal?: AbortSignal;
  onProgress?: (progress: VideoRenderProgress) => void;
}

function pickBestMimeType(hasAudio: boolean): { mimeType: string; ext: string } | null {
  if (typeof MediaRecorder === 'undefined') return null;
  const candidates = hasAudio
    ? [
        { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
        { mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm' },
        { mimeType: 'video/webm', ext: 'webm' },
        { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
        { mimeType: 'video/mp4', ext: 'mp4' },
      ]
    : [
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

interface PreparedShotFrames {
  shot: Shot;
  plan: ShotLipSyncPlan;
  effectiveSec: number;
  durationMs: number;
  fallbackSubtitle: string;
  bg: string;
  idleImg: HTMLImageElement;
  imagesByState: Map<string, HTMLImageElement>;
}

/**
 * Renders the full storyboard animatic directly in the browser using pure SVG -> Canvas -> MediaRecorder.
 * Includes script-driven lip-sync viseme animation and auto-aligned dialogue timing.
 */
export async function exportProjectToVideo(
  project: Project,
  options: VideoRenderOptions = {}
): Promise<{ ext: string; filename: string }> {
  const {
    speed = 1,
    showSubtitles = true,
    enableLipSync = true,
    autoExtendDuration = true,
    fps = 30,
    audioTrackBlob = null,
    audioVolume = 0.85,
    audioMuted = false,
    signal,
    onProgress,
  } = options;
  const shots = project.shots;
  if (shots.length === 0) {
    throw new Error('Chưa có cảnh quay nào để xuất video.');
  }

  // Decode optional project audio track into Web Audio buffer before picking MIME type
  let audioCtx: AudioContext | null = null;
  let audioBuffer: AudioBuffer | null = null;
  const wantsAudio = Boolean(audioTrackBlob && !audioMuted && audioVolume > 0);
  if (wantsAudio && audioTrackBlob) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      try {
        audioCtx = new AudioCtx();
        const rawBuf = await audioTrackBlob.arrayBuffer();
        audioBuffer = await audioCtx.decodeAudioData(rawBuf.slice(0));
      } catch {
        // Fallback to video-only cleanly if audio codec cannot be decoded
        if (audioCtx) {
          audioCtx.close().catch(() => {});
          audioCtx = null;
        }
        audioBuffer = null;
      }
    }
  }

  const hasMuxedAudio = Boolean(audioCtx && audioBuffer);
  const chosen = pickBestMimeType(hasMuxedAudio);
  if (!chosen) {
    if (audioCtx) audioCtx.close().catch(() => {});
    throw new Error('Trình duyệt này chưa hỗ trợ ghi hình MediaRecorder.');
  }

  // Keep crisp Full HD resolution while ensuring fast smooth encoding
  const maxEdge = 1920;
  const srcW = Math.max(1, project.canvasWidth);
  const srcH = Math.max(1, project.canvasHeight);
  const scale = Math.min(1, maxEdge / Math.max(srcW, srcH));
  const outW = Math.max(2, Math.round((srcW * scale) / 2) * 2);
  const outH = Math.max(2, Math.round((srcH * scale) / 2) * 2);

  // Step 1: Pre-render all shot viseme states into decoded HTMLImageElements
  const totalShots = shots.length;
  const frames: PreparedShotFrames[] = [];

  for (let i = 0; i < totalShots; i++) {
    if (signal?.aborted) throw new Error('Đã hủy xuất video.');
    const shot = shots[i];
    const plan = buildShotLipSyncPlan(shot, project);
    const effectiveSec = autoExtendDuration
      ? Math.max(shot.properties.duration || 2, plan.recommendedDurationSec)
      : shot.properties.duration || 2;
    const durationMs = Math.max(300, Math.round((effectiveSec * 1000) / speed));

    onProgress?.({
      currentShot: i + 1,
      totalShots,
      percent: Math.round((i / totalShots) * 30),
      status:
        enableLipSync && plan.cues.length > 0
          ? `Đang dựng khẩu hình lip-sync cảnh ${i + 1}/${totalShots}...`
          : `Đang chuẩn bị khung hình ${i + 1}/${totalShots}...`,
    });

    const imagesByState = new Map<string, HTMLImageElement>();
    if (enableLipSync && plan.cues.length > 0) {
      const visemeStates = collectPlanVisemeStates(plan, effectiveSec);
      for (const [stateKey, visemes] of visemeStates.entries()) {
        if (signal?.aborted) throw new Error('Đã hủy xuất video.');
        const svg = await buildShotSvgString(project, shot, i, visemes);
        const img = await loadSvgAsImage(svg);
        imagesByState.set(stateKey, img);
      }
    } else {
      const svg = await buildShotSvgString(project, shot, i);
      const img = await loadSvgAsImage(svg);
      imagesByState.set('idle', img);
    }

    const idleImg =
      imagesByState.get('idle') || imagesByState.values().next().value!;

    frames.push({
      shot,
      plan,
      effectiveSec,
      durationMs,
      fallbackSubtitle: getShotPrimaryText(shot),
      bg: shot.background || '#FFFFFF',
      idleImg,
      imagesByState,
    });
  }

  if (signal?.aborted) throw new Error('Đã hủy xuất video.');

  // Step 2: Set up offscreen canvas + MediaRecorder stream
  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Không thể khởi tạo canvas kết xuất video.');

  const videoStream = canvas.captureStream(fps);
  let audioSource: AudioBufferSourceNode | null = null;
  let stream: MediaStream = videoStream;

  if (audioCtx && audioBuffer) {
    if (audioCtx.state === 'suspended') {
      await audioCtx.resume().catch(() => {});
    }
    const dest = audioCtx.createMediaStreamDestination();
    const gainNode = audioCtx.createGain();
    gainNode.gain.value = Math.max(0, Math.min(1, audioVolume));
    audioSource = audioCtx.createBufferSource();
    audioSource.buffer = audioBuffer;
    audioSource.playbackRate.value = speed;
    audioSource.connect(gainNode);
    gainNode.connect(dest);
    stream = new MediaStream([
      ...videoStream.getVideoTracks(),
      ...dest.stream.getAudioTracks(),
    ]);
  }

  const cleanupMedia = () => {
    if (audioSource) {
      try {
        audioSource.stop();
      } catch {
        // ignore if already stopped
      }
      audioSource = null;
    }
    stream.getTracks().forEach((t) => t.stop());
    videoStream.getTracks().forEach((t) => t.stop());
    if (audioCtx) {
      audioCtx.close().catch(() => {});
      audioCtx = null;
    }
  };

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

  const drawFrameAt = (f: PreparedShotFrames, timelineElapsedMs: number) => {
    const visemes =
      enableLipSync && f.plan.cues.length > 0
        ? getVisemesAtTime(f.plan, timelineElapsedMs, f.effectiveSec)
        : {};
    const stateKey = serializeVisemeMapKey(visemes);
    const img = f.imagesByState.get(stateKey) || f.idleImg;

    ctx.fillStyle = f.bg;
    ctx.fillRect(0, 0, outW, outH);
    ctx.drawImage(img, 0, 0, outW, outH);

    if (showSubtitles) {
      const subText = getActiveDialogueSubtitle(
        f.plan,
        f.shot,
        timelineElapsedMs,
        f.effectiveSec,
        f.fallbackSubtitle
      );
      if (subText) {
        drawSubtitleOverlay(ctx, subText, outW, outH);
      }
    }
  };

  // Prime first frame before starting recorder so frame 0 is never black
  drawFrameAt(frames[0], 0);
  recorder.start(100);
  if (audioSource) {
    try {
      audioSource.start(0);
    } catch {
      // ignore start error
    }
  }

  const totalDurationMs = frames.reduce((sum, f) => sum + f.durationMs, 0);
  let elapsedBefore = 0;

  try {
    for (let i = 0; i < frames.length; i++) {
      const f = frames[i];
      const shotStart = performance.now();

      while (performance.now() - shotStart < f.durationMs) {
        if (signal?.aborted) {
          recorder.stop();
          cleanupMedia();
          throw new Error('Đã hủy xuất video.');
        }
        const rawElapsed = performance.now() - shotStart;
        drawFrameAt(f, rawElapsed * speed);
        const curElapsed = elapsedBefore + rawElapsed;
        const ratio = Math.min(1, curElapsed / Math.max(1, totalDurationMs));
        onProgress?.({
          currentShot: i + 1,
          totalShots,
          percent: Math.min(99, 30 + Math.round(ratio * 69)),
          status: `Đang kết xuất cảnh ${i + 1}/${totalShots}...`,
        });
        await new Promise((r) =>
          window.setTimeout(r, Math.round(1000 / Math.min(fps, 24)))
        );
      }
      elapsedBefore += f.durationMs;
    }

    // Hold final frame briefly so video tail closes cleanly
    const lastFrame = frames[frames.length - 1];
    drawFrameAt(lastFrame, lastFrame.effectiveSec * 1000);
    await new Promise((r) => window.setTimeout(r, 120));
    recorder.stop();
    cleanupMedia();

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
    cleanupMedia();
    throw err;
  }
}
