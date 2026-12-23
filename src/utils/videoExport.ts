import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  CameraKeyframeRect,
  CharacterId,
  NarrationTone,
  NarratorAvatarConfig,
  PiperVietnameseVoiceId,
  Project,
  Shot,
  ShotCameraMotion,
  ShotTransition,
  VisemeKey,
} from '../types/storyboard';
import { ALL_VISEME_KEYS, NARRATOR_AVATAR_TARGET_ID } from '../types/mouthRig';
import { getShotPrimaryText, slugify } from './export';
import { buildShotSvgString, normalizeStandaloneSvg } from './vectorExport';
import {
  cameraRectToViewportBox,
  evaluateCameraAtRatio,
  resolveShotCameraMotion,
  resolveShotTransition,
} from './cameraMotion';
import {
  AudioRmsEnvelope,
  buildShotLipSyncPlan,
  collectPlanLipSyncStates,
  computeAudioRmsEnvelope,
  getActiveDialogueSubtitle,
  getMouthPackOverridesAtTime,
  getVisemesAtTime,
  LipSyncCue,
  NARRATION_TO_DIALOGUE_PAUSE_MS,
  serializeVisemeMapKey,
  ShotLipSyncPlan,
} from './lipSync';
import {
  getProjectVoiceSettings,
  makeTtsClipKey,
  resolveCueVoiceConfig,
  synthesizeVietnameseLine,
} from './piperTtsEngine';
import { findMouthPack, resolveMouthVariant } from './mouthPacks';
import { MouthGraphic } from '../components/vector/MouthGraphic';
import { VectorCharacter } from '../components/vector/VectorCharacter';
import {
  cleanupFfmpegWorkDir,
  deleteFfmpegFilesSafe,
  encodeAudioBufferToWav,
  getSharedFFmpeg,
  isFfmpegMemoryError,
  resetSharedFFmpeg,
} from './ffmpegLoader';

export type VideoExportStage = 'tts' | 'load' | 'render' | 'encode' | 'mux' | 'done';
export type VideoExportResolution = '720p' | '1080p';
export type VideoExportScope = 'all' | 'current';

export interface VideoRenderProgress {
  stage: VideoExportStage;
  currentShot: number;
  totalShots: number;
  percent: number;
  status: string;
  coreModeLabel?: string;
}

export interface VideoRenderOptions {
  scope?: VideoExportScope;
  currentShotIndex?: number;
  resolution?: VideoExportResolution;
  speed?: number;
  showSubtitles?: boolean;
  enableLipSync?: boolean;
  autoExtendDuration?: boolean;
  fps?: number;
  audioTrackBlob?: Blob | null;
  audioVolume?: number;
  audioMuted?: boolean;
  enableTtsVoice?: boolean;
  ttsVoiceId?: PiperVietnameseVoiceId;
  ttsFemaleVoiceId?: PiperVietnameseVoiceId;
  ttsMaleVoiceId?: PiperVietnameseVoiceId;
  ttsNarrationVoiceId?: PiperVietnameseVoiceId;
  ttsNarrationTone?: NarrationTone;
  ttsReadNarration?: boolean;
  ttsReadDialogue?: boolean;
  ttsVolume?: number;
  signal?: AbortSignal;
  onProgress?: (progress: VideoRenderProgress) => void;
}

const WORK_DIR = '/work';
const SAMPLE_RATE = 44100;

function loadSvgAsImage(svgMarkup: string, label = 'khung hình'): Promise<HTMLImageElement> {
  const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  return new Promise((resolve, reject) => {
    let settled = false;
    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      URL.revokeObjectURL(url);
      reject(new Error(`Quá thời gian kết xuất SVG (${label}).`));
    }, 12_000);

    const img = new Image();
    img.onload = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      URL.revokeObjectURL(url);
      reject(new Error(`Không thể giải mã hình ảnh SVG (${label}). Hãy kiểm tra tài sản SVG/PNG trong cảnh này.`));
    };
    img.src = url;
  });
}

function wrapSubtitleLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let line = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${line} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      line = candidate;
    } else {
      lines.push(line);
      line = words[i];
    }
  }
  lines.push(line);
  return lines.slice(0, 3);
}

interface CachedSubtitleLayout {
  text: string;
  width: number;
  height: number;
  lines: string[];
  boxX: number;
  boxY: number;
  boxW: number;
  boxH: number;
  padY: number;
  lineH: number;
  fontSize: number;
  radius: number;
}

function drawSubtitleOverlay(
  ctx: CanvasRenderingContext2D,
  text: string,
  width: number,
  height: number,
  cacheRef?: { current: CachedSubtitleLayout | null }
) {
  const clean = text.trim();
  if (!clean) return;
  const fontSize = Math.max(16, Math.round(height * 0.036));
  const lineH = Math.round(fontSize * 1.32);
  ctx.font = `600 ${fontSize}px "Plus Jakarta Sans", "Inter", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  let layout = cacheRef?.current;
  if (!layout || layout.text !== clean || layout.width !== width || layout.height !== height) {
    const lines = wrapSubtitleLines(ctx, clean, width * 0.8);
    if (lines.length === 0) return;
    const padX = Math.round(fontSize * 1.15);
    const padY = Math.round(fontSize * 0.48);
    const maxLineW = Math.max(...lines.map((l) => ctx.measureText(l).width));
    const boxW = Math.min(width * 0.92, maxLineW + padX * 2);
    const boxH = lines.length * lineH + padY * 2;
    const boxX = (width - boxW) / 2;
    const boxY = height - boxH - Math.round(height * 0.055);
    layout = {
      text: clean,
      width,
      height,
      lines,
      boxX,
      boxY,
      boxW,
      boxH,
      padY,
      lineH,
      fontSize,
      radius: Math.min(14, boxH / 3),
    };
    if (cacheRef) cacheRef.current = layout;
  }

  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.74)';
  const { boxX, boxY, boxW, boxH, radius: r, lines, padY } = layout;
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(boxX, boxY, boxW, boxH, r);
  } else {
    ctx.moveTo(boxX + r, boxY);
    ctx.arcTo(boxX + boxW, boxY, boxX + boxW, boxY + boxH, r);
    ctx.arcTo(boxX + boxW, boxY + boxH, boxX, boxY + boxH, r);
    ctx.arcTo(boxX, boxY + boxH, boxX, boxY, r);
    ctx.arcTo(boxX, boxY, boxX + boxW, boxY, r);
    ctx.closePath();
  }
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  lines.forEach((ln, idx) => {
    const y = boxY + padY + idx * lineH + lineH / 2;
    ctx.fillText(ln, width / 2, y);
  });
  ctx.restore();
}

async function runWithConcurrency<T>(
  items: T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<void>
): Promise<void> {
  if (items.length === 0) return;
  let nextIdx = 0;
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (nextIdx < items.length) {
      const idx = nextIdx++;
      await worker(items[idx], idx);
    }
  });
  await Promise.all(workers);
}

function drawShotImageWithCamera(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  bg: string,
  cameraRect: CameraKeyframeRect,
  srcW: number,
  srcH: number,
  outW: number,
  outH: number
) {
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, outW, outH);

  const camBox = cameraRectToViewportBox(cameraRect, srcW, srcH);
  const offsetX = -(camBox.left / srcW) * outW;
  const offsetY = -(camBox.top / srcH) * outH;

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, outW, outH);
  ctx.clip();
  ctx.scale(cameraRect.zoom, cameraRect.zoom);
  ctx.translate(offsetX, offsetY);
  ctx.drawImage(img, 0, 0, outW, outH);
  ctx.restore();
}

function canvasToJpegBytes(canvas: HTMLCanvasElement, quality = 0.9): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      async (blob) => {
        if (!blob) {
          reject(new Error('Không thể chụp khung hình JPEG từ canvas.'));
          return;
        }
        try {
          resolve(new Uint8Array(await blob.arrayBuffer()));
        } catch (err) {
          reject(err);
        }
      },
      'image/jpeg',
      quality
    );
  });
}

function quantizeCameraKey(rect: CameraKeyframeRect): string {
  return `${rect.x.toFixed(4)}:${rect.y.toFixed(4)}:${rect.zoom.toFixed(4)}`;
}

interface ShotPlanMeta {
  shot: Shot;
  originalIndex: number;
  plan: ShotLipSyncPlan;
  hasVisemes: boolean;
  hasPackOverrides: boolean;
  effectiveSec: number;
  durationMs: number;
  frameCount: number;
  startTimelineMs: number;
  fallbackSubtitle: string;
  bg: string;
  cameraMotion: ShotCameraMotion;
  transitionOut: ShotTransition;
}

const BUILTIN_NARRATOR_CHARS = new Set([
  'adult-male',
  'adult-female',
  'kid-male',
  'kid-female',
  'trixcy',
  'jim',
  'niko',
  'luna',
  'alex',
  'maya',
  'mina',
]);

/**
 * Kết xuất video storyboard trực tiếp thành file .mp4 bằng FFmpeg.wasm.
 * - Lazy-load FFmpeg.wasm chỉ khi bấm xuất (không làm phình bundle khởi động hay PWA precache).
 * - Trộn giọng đọc Piper WASM + nhạc nền bằng OfflineAudioContext thành WAV 16-bit PCM.
 * - Render và mã hóa H.264 từng cảnh một, xóa frame JPEG tạm ngay sau mỗi cảnh để tiết kiệm RAM.
 */
export async function exportProjectToVideo(
  project: Project,
  options: VideoRenderOptions = {}
): Promise<{
  ext: 'mp4';
  filename: string;
  warning?: string;
  modeLabel: string;
  resolution: VideoExportResolution;
  fps: number;
  shotCount: number;
}> {
  const defaultVoices = getProjectVoiceSettings(project);
  const {
    scope = 'all',
    currentShotIndex = 0,
    resolution = '720p',
    speed = 1,
    showSubtitles = true,
    enableLipSync = true,
    autoExtendDuration = true,
    fps: requestedFps,
    audioTrackBlob = null,
    audioVolume = 0.85,
    audioMuted = false,
    enableTtsVoice = Boolean(project.ttsEnabled),
    ttsVoiceId = defaultVoices.femaleVoiceId,
    ttsFemaleVoiceId = defaultVoices.femaleVoiceId,
    ttsMaleVoiceId = defaultVoices.maleVoiceId,
    ttsNarrationVoiceId = defaultVoices.narrationVoiceId,
    ttsNarrationTone = defaultVoices.narrationTone,
    ttsReadNarration = project.ttsReadNarration ?? true,
    ttsReadDialogue = project.ttsReadDialogue ?? true,
    ttsVolume = project.ttsVolume ?? 1,
    signal,
    onProgress,
  } = options;

  if (project.shots.length === 0) {
    throw new Error('Chưa có cảnh quay nào để xuất video.');
  }

  const targetEntries: Array<{ shot: Shot; originalIndex: number }> =
    scope === 'current'
      ? [
          {
            shot: project.shots[Math.max(0, Math.min(project.shots.length - 1, currentShotIndex))],
            originalIndex: Math.max(0, Math.min(project.shots.length - 1, currentShotIndex)),
          },
        ]
      : project.shots.map((shot, idx) => ({ shot, originalIndex: idx }));

  const totalShots = targetEntries.length;
  const fps = requestedFps ?? (resolution === '1080p' ? 30 : 24);
  const srcW = Math.max(1, project.canvasWidth);
  const srcH = Math.max(1, project.canvasHeight);
  const targetLongEdge = resolution === '1080p' ? 1920 : 1280;
  const scale = targetLongEdge / Math.max(srcW, srcH);
  const outW = Math.max(2, Math.round((srcW * scale) / 2) * 2);
  const outH = Math.max(2, Math.round((srcH * scale) / 2) * 2);

  const effectiveProject: Project = {
    ...project,
    ttsVoiceId,
    ttsFemaleVoiceId,
    ttsMaleVoiceId,
    ttsNarrationVoiceId,
    ttsNarrationTone,
  };

  const warnings: string[] = [];

  // Bước 0: Tổng hợp giọng đọc Piper WASM & trộn âm thanh ngoại tuyến thành WAV 16-bit PCM
  const lineDurationOverrides: Record<string, number> = {};
  const rmsEnvelopes: Record<string, AudioRmsEnvelope> = {};
  const ttsRawBuffers = new Map<string, ArrayBuffer>();

  const cueJobs: {
    cue: LipSyncCue;
    voiceId: PiperVietnameseVoiceId;
    clipKey: string;
    synthOptions: {
      speakerId: number;
      inference: typeof defaultVoices.dialogueInference;
      normalizeNumbers: boolean;
    };
  }[] = [];

  if (enableTtsVoice && ttsVolume > 0) {
    for (const { shot } of targetEntries) {
      const prePlan = buildShotLipSyncPlan(shot, effectiveProject, {
        includeNarration: ttsReadNarration,
        includeDialogue: ttsReadDialogue,
      });
      for (const cue of prePlan.cues) {
        const resolved = resolveCueVoiceConfig(cue, shot, effectiveProject);
        const synthOptions = {
          speakerId: resolved.speakerId,
          inference: resolved.inference,
          normalizeNumbers: resolved.normalizeNumbers,
        };
        cueJobs.push({
          cue,
          voiceId: resolved.voiceId,
          clipKey: makeTtsClipKey(resolved.voiceId, cue.text, synthOptions),
          synthOptions,
        });
      }
    }

    const uniqueSynthJobs: typeof cueJobs = [];
    const seenClipKeys = new Set<string>();
    for (const job of cueJobs) {
      if (seenClipKeys.has(job.clipKey)) continue;
      seenClipKeys.add(job.clipKey);
      uniqueSynthJobs.push(job);
    }

    let failedTtsCount = 0;
    for (let idx = 0; idx < uniqueSynthJobs.length; idx++) {
      if (signal?.aborted) throw new Error('Đã hủy xuất video.');
      const { cue, voiceId, clipKey, synthOptions } = uniqueSynthJobs[idx];
      const basePct = Math.round((idx / Math.max(1, uniqueSynthJobs.length)) * 14);
      const stepPct = Math.round(14 / Math.max(1, uniqueSynthJobs.length));
      onProgress?.({
        stage: 'tts',
        currentShot: 1,
        totalShots,
        percent: basePct,
        status: `Đang tổng hợp giọng đọc WASM (${idx + 1}/${uniqueSynthJobs.length})...`,
      });
      try {
        const clip = await synthesizeVietnameseLine(
          cue.text,
          voiceId,
          (info) => {
            onProgress?.({
              stage: 'tts',
              currentShot: 1,
              totalShots,
              percent: Math.min(14, basePct + Math.round(((info.percent || 0) / 100) * stepPct)),
              status: `TTS (${idx + 1}/${uniqueSynthJobs.length}): ${info.detail || 'Đang xử lý...'}`,
            });
          },
          synthOptions
        );
        if (clip) {
          ttsRawBuffers.set(clipKey, clip.wavBuffer);
        }
      } catch (err) {
        failedTtsCount += 1;
        console.warn('Lỗi TTS trong lúc xuất MP4:', cue.id, err);
      }
    }

    if (failedTtsCount > 0) {
      warnings.push(
        `Không tạo được ${failedTtsCount}/${uniqueSynthJobs.length} câu giọng đọc TTS (kiểm tra mạng/model); video vẫn được xuất bình thường.`
      );
    }
  }

  // Giải mã WAV / nhạc nền và tính thời lượng thật của từng cảnh (kể cả tự nới theo giọng đọc)
  const wantsBgAudio = Boolean(audioTrackBlob && !audioMuted && audioVolume > 0);
  const wantsTtsAudio = Boolean(enableTtsVoice && ttsVolume > 0 && ttsRawBuffers.size > 0);

  let mixedWavBytes: Uint8Array | null = null;
  let shotMetas: ShotPlanMeta[] = [];
  let totalFramesAll = 0;
  let totalDurationSec = 0;

  const buildShotMetas = () => {
    const metas: ShotPlanMeta[] = [];
    let runningMs = 0;
    let frameSum = 0;
    for (let i = 0; i < targetEntries.length; i++) {
      const { shot, originalIndex } = targetEntries[i];
      const plan = buildShotLipSyncPlan(shot, effectiveProject, {
        includeNarration: enableTtsVoice && ttsReadNarration,
        includeDialogue: ttsReadDialogue,
        lineDurationOverrides,
        rmsEnvelopes,
      });
      const effectiveSec = autoExtendDuration
        ? Math.max(shot.properties.duration || 2, plan.recommendedDurationSec)
        : shot.properties.duration || 2;
      const durationMs = Math.max(300, Math.round((effectiveSec * 1000) / speed));
      const frameCount = Math.max(1, Math.round((durationMs / 1000) * fps));
      const exactSegmentMs = (frameCount / fps) * 1000;

      metas.push({
        shot,
        originalIndex,
        plan,
        hasVisemes: enableLipSync && plan.cues.some((c) => c.targetElementId && c.keyframes.length > 0),
        hasPackOverrides: enableLipSync && plan.cues.some((c) => Boolean(c.mouthPackOverrideId)),
        effectiveSec,
        durationMs: exactSegmentMs,
        frameCount,
        startTimelineMs: runningMs,
        fallbackSubtitle: getShotPrimaryText(shot),
        bg: shot.background || '#FFFFFF',
        cameraMotion: resolveShotCameraMotion(shot),
        transitionOut: resolveShotTransition(shot),
      });
      runningMs += exactSegmentMs;
      frameSum += frameCount;
    }
    shotMetas = metas;
    totalFramesAll = frameSum;
    totalDurationSec = runningMs / 1000;
  };

  if (wantsBgAudio || wantsTtsAudio) {
    onProgress?.({
      stage: 'tts',
      currentShot: 1,
      totalShots,
      percent: 15,
      status: 'Đang giải mã & trộn âm thanh WAV...',
    });

    const OfflineCtx =
      window.OfflineAudioContext ||
      (window as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext })
        .webkitOfflineAudioContext;

    if (!OfflineCtx) {
      warnings.push('Trình duyệt không hỗ trợ OfflineAudioContext; video sẽ xuất không kèm âm thanh.');
      buildShotMetas();
    } else {
      // Dùng ngữ cảnh phụ 1 giây để giải mã AudioBuffer mà không cần mở khóa autoplay như AudioContext trực tiếp
      let decoderCtx: OfflineAudioContext | AudioContext | null = null;
      let bgAudioBuffer: AudioBuffer | null = null;
      const decodedTtsBuffers = new Map<string, AudioBuffer>();

      try {
        decoderCtx = new OfflineCtx(2, SAMPLE_RATE, SAMPLE_RATE);

        if (wantsBgAudio && audioTrackBlob) {
          try {
            const rawBuf = await audioTrackBlob.arrayBuffer();
            bgAudioBuffer = await decoderCtx.decodeAudioData(rawBuf.slice(0));
          } catch {
            bgAudioBuffer = null;
            warnings.push('Không giải mã được tệp nhạc nền; đã bỏ qua nhạc nền.');
          }
        }

        if (wantsTtsAudio) {
          for (const [k, wavBuf] of ttsRawBuffers.entries()) {
            if (signal?.aborted) throw new Error('Đã hủy xuất video.');
            try {
              const decoded = await decoderCtx.decodeAudioData(wavBuf.slice(0));
              decodedTtsBuffers.set(k, decoded);
            } catch {
              // bỏ qua buffer lỗi
            }
          }

          const envByClipKey = new Map<string, AudioRmsEnvelope>();
          for (const { cue, clipKey } of cueJobs) {
            const decoded = decodedTtsBuffers.get(clipKey);
            if (decoded) {
              lineDurationOverrides[cue.id] = Math.max(200, Math.round(decoded.duration * 1000));
              let env = envByClipKey.get(clipKey);
              if (!env) {
                env = computeAudioRmsEnvelope(decoded, 33);
                envByClipKey.set(clipKey, env);
              }
              rmsEnvelopes[cue.id] = env;
            }
          }
        }
      } catch (err) {
        if (signal?.aborted) throw err;
        warnings.push('Không thể giải mã âm thanh; video sẽ xuất không kèm âm thanh.');
      } finally {
        decoderCtx = null;
      }

      // Giải phóng bản raw ngay khi đã decode
      ttsRawBuffers.clear();

      // Tính chính xác thời lượng từng cảnh sau khi biết thời lượng WAV thật
      buildShotMetas();

      const hasAnyAudioToMix = Boolean(bgAudioBuffer || decodedTtsBuffers.size > 0);
      if (hasAnyAudioToMix && totalDurationSec > 0) {
        try {
          const totalSamples = Math.max(1, Math.ceil(totalDurationSec * SAMPLE_RATE));
          const offlineCtx = new OfflineCtx(2, totalSamples, SAMPLE_RATE);

          if (bgAudioBuffer) {
            const bgGain = offlineCtx.createGain();
            bgGain.gain.value = Math.max(0, Math.min(1, audioVolume));
            const bgSrc = offlineCtx.createBufferSource();
            bgSrc.buffer = bgAudioBuffer;
            bgSrc.playbackRate.value = speed;
            bgSrc.connect(bgGain);
            bgGain.connect(offlineCtx.destination);
            bgSrc.start(0);
          }

          if (decodedTtsBuffers.size > 0) {
            const ttsGain = offlineCtx.createGain();
            ttsGain.gain.value = Math.max(0, Math.min(1.5, ttsVolume));
            ttsGain.connect(offlineCtx.destination);

            for (const m of shotMetas) {
              const shotStartSec = m.startTimelineMs / 1000;
              const shotEndSec = (m.startTimelineMs + m.durationMs) / 1000;
              let lastAudioEndSec = shotStartSec;
              let prevRole: 'narration' | 'dialogue' | null = null;

              for (const cue of m.plan.cues) {
                const resolved = resolveCueVoiceConfig(cue, m.shot, effectiveProject);
                const clipKey = makeTtsClipKey(resolved.voiceId, cue.text, {
                  speakerId: resolved.speakerId,
                  inference: resolved.inference,
                  normalizeNumbers: resolved.normalizeNumbers,
                });
                const buf = decodedTtsBuffers.get(clipKey);
                if (!buf) continue;

                const rate = Math.max(0.6, Math.min(1.8, cue.speechRate ?? 1));
                const playbackRate = Math.max(0.35, Math.min(4.0, rate * speed));
                const nominalStartSec = (m.startTimelineMs + cue.startMs / speed) / 1000;
                const minGapSec =
                  prevRole === null
                    ? 0
                    : (prevRole === 'narration' && cue.role === 'dialogue'
                        ? NARRATION_TO_DIALOGUE_PAUSE_MS
                        : 180) /
                      1000 /
                      speed;
                const scheduledStartSec =
                  prevRole === null
                    ? nominalStartSec
                    : Math.max(nominalStartSec, lastAudioEndSec + minGapSec);

                if (!autoExtendDuration && scheduledStartSec >= shotEndSec - 0.05) {
                  continue;
                }

                const src = offlineCtx.createBufferSource();
                src.buffer = buf;
                src.playbackRate.value = playbackRate;
                src.detune.value = resolved.detuneCents;
                src.connect(ttsGain);
                src.start(scheduledStartSec);

                const clipDurationSec = buf.duration / playbackRate;
                if (!autoExtendDuration && scheduledStartSec + clipDurationSec > shotEndSec) {
                  src.stop(Math.max(scheduledStartSec + 0.02, shotEndSec));
                }

                lastAudioEndSec = scheduledStartSec + clipDurationSec;
                prevRole = cue.role;
              }
            }
          }

          onProgress?.({
            stage: 'tts',
            currentShot: 1,
            totalShots,
            percent: 17,
            status: 'Đang kết xuất bản trộn âm thanh WAV 16-bit...',
          });

          const renderedAudio = await offlineCtx.startRendering();
          mixedWavBytes = encodeAudioBufferToWav(renderedAudio);
        } catch (err) {
          console.warn('Không trộn được WAV bằng OfflineAudioContext:', err);
          warnings.push('Không trộn được âm thanh (có thể thiếu RAM trên thiết bị); video xuất không kèm âm thanh.');
          mixedWavBytes = null;
        }
      }

      decodedTtsBuffers.clear();
      bgAudioBuffer = null;
    }
  } else {
    buildShotMetas();
  }

  if (signal?.aborted) {
    throw new Error('Đã hủy xuất video.');
  }

  // Bước 1: Lazy-load FFmpeg.wasm (tự chọn đa luồng hoặc đơn luồng)
  onProgress?.({
    stage: 'load',
    currentShot: 1,
    totalShots,
    percent: 18,
    status: 'Đang chuẩn bị nhân FFmpeg.wasm...',
  });

  const ffHandle = await getSharedFFmpeg({
    signal,
    onProgress: (p) => {
      onProgress?.({
        stage: 'load',
        currentShot: 1,
        totalShots,
        percent: 18 + Math.round((p.percent / 100) * 12),
        status: p.detail,
      });
    },
  });

  const { ffmpeg, coreLabel } = ffHandle;
  const recentLogs: string[] = [];
  const onLog = ({ message }: { message: string }) => {
    if (!message) return;
    recentLogs.push(message);
    if (recentLogs.length > 18) recentLogs.shift();
  };
  ffmpeg.on('log', onLog);

  // Chuẩn bị thư mục làm việc ảo trong MEMFS
  try {
    await cleanupFfmpegWorkDir(ffmpeg, WORK_DIR);
    try {
      await ffmpeg.createDir(WORK_DIR);
    } catch {
      // thư mục đã tồn tại
    }

    // Chuẩn bị ảnh nhân vật dẫn truyện (nếu bật)
    const narratorCfg: NarratorAvatarConfig | undefined = project.narratorAvatar?.enabled
      ? project.narratorAvatar
      : undefined;
    const narratorBaseImg: HTMLImageElement | null = await (async () => {
      if (!narratorCfg || narratorCfg.characterOrPackId !== 'custom-image' || !narratorCfg.customImageDataUrl) {
        return null;
      }
      try {
        return await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = (err) => reject(err);
          el.src = narratorCfg.customImageDataUrl!;
        });
      } catch {
        return null;
      }
    })();

    const narratorMouthImgs = new Map<string, HTMLImageElement>();
    const narratorCharImgs = new Map<string, HTMLImageElement>();
    if (narratorCfg) {
      const packIds = new Set<string>([narratorCfg.mouthPackId]);
      for (const m of shotMetas) {
        for (const c of m.plan.cues) {
          if (c.targetElementId === NARRATOR_AVATAR_TARGET_ID && c.mouthPackOverrideId) {
            packIds.add(c.mouthPackOverrideId);
          }
        }
      }
      const isCharNarrator = BUILTIN_NARRATOR_CHARS.has(narratorCfg.characterOrPackId);
      const narratorJobs: Array<{ pid: string; v: VisemeKey }> = [];
      for (const pid of packIds) {
        for (const v of ALL_VISEME_KEYS) {
          narratorJobs.push({ pid, v });
        }
      }
      await runWithConcurrency(narratorJobs, 4, async ({ pid, v }) => {
        const pack = findMouthPack(pid, project.customMouthPacks);
        const key = `${pid}:${v}`;
        try {
          if (isCharNarrator) {
            const rawChar = renderToStaticMarkup(
              React.createElement(VectorCharacter, {
                characterId: narratorCfg.characterOrPackId as CharacterId,
                pose: 'stand',
                expression: 'happy',
                headTurn: 0,
                crop: 'closeup',
                mouthViseme: v,
                mouthPack: pack,
                mouthAnchor: {
                  x: 0,
                  y: 0,
                  scale: 1,
                  rotation: narratorCfg.anchor.rotation || 0,
                  zOrder: 'above_overlay',
                  patchShape: 'none',
                },
              })
            );
            narratorCharImgs.set(key, await loadSvgAsImage(normalizeStandaloneSvg(rawChar, 200, 200, false), `người dẫn ${v}`));
          } else {
            const variant = resolveMouthVariant(pack, 'front', v);
            if (variant) {
              const rawMouth = renderToStaticMarkup(
                React.createElement(MouthGraphic, {
                  variant,
                  anchor:
                    narratorCfg.characterOrPackId === 'custom-image'
                      ? {
                          patchShape: narratorCfg.anchor.patchShape,
                          patchColor: narratorCfg.anchor.patchColor,
                          patchScaleX: narratorCfg.anchor.patchScaleX,
                          patchScaleY: narratorCfg.anchor.patchScaleY,
                          rotation: 0,
                          scale: 1,
                        }
                      : undefined,
                })
              );
              narratorMouthImgs.set(key, await loadSvgAsImage(normalizeStandaloneSvg(rawMouth, 160, 106, true), `miệng dẫn ${v}`));
            }
          }
        } catch {
          // bỏ qua 1 viseme phụ lỗi
        }
      });
    }

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) {
      throw new Error('Không thể khởi tạo canvas kết xuất video.');
    }

    const dataUrlCache = new Map<string, string>();
    const subtitleCacheRef: { current: CachedSubtitleLayout | null } = { current: null };
    const segmentPaths: string[] = [];

    // Giữ lại ảnh idle của cảnh kế tiếp nếu cảnh trước có transition cần pha trộn
    let cachedNextIdle: { shotIndex: number; img: HTMLImageElement } | null = null;
    const renderBasePct = 30;
    const renderSpanPct = 60;
    let renderedFramesDone = 0;

    // Bước 2: Dựng khung hình & mã hóa H.264 từng cảnh một để tránh tràn RAM
    for (let i = 0; i < shotMetas.length; i++) {
      if (signal?.aborted) throw new Error('Đã hủy xuất video.');

      const m = shotMetas[i];
      const nextMeta = i < shotMetas.length - 1 ? shotMetas[i + 1] : null;
      const imagesByState = new Map<string, HTMLImageElement>();

      const shotStartPct = renderBasePct + Math.round((renderedFramesDone / Math.max(1, totalFramesAll)) * renderSpanPct);
      onProgress?.({
        stage: 'render',
        currentShot: i + 1,
        totalShots,
        percent: Math.min(89, shotStartPct),
        status: `Đang chuẩn bị hình ảnh cảnh ${i + 1}/${totalShots}...`,
        coreModeLabel: coreLabel,
      });

      const hasShotVisemes =
        enableLipSync &&
        m.plan.cues.some(
          (c) =>
            c.targetElementId &&
            c.targetElementId !== NARRATOR_AVATAR_TARGET_ID &&
            c.keyframes.length > 0
        );

      if (hasShotVisemes) {
        const stateEntries = collectPlanLipSyncStates(m.plan, m.effectiveSec);
        const uniqueJobs: Array<{
          cleanKey: string;
          sceneVis: Record<string, VisemeKey>;
          sceneOv: Record<string, string>;
        }> = [];
        const seenKeys = new Set<string>();
        for (const [, st] of stateEntries.entries()) {
          const sceneVis: Record<string, VisemeKey> = {};
          for (const [k, v] of Object.entries(st.visemes)) {
            if (k !== NARRATOR_AVATAR_TARGET_ID) sceneVis[k] = v;
          }
          const sceneOv: Record<string, string> = {};
          for (const [k, v] of Object.entries(st.packOverrides)) {
            if (k !== NARRATOR_AVATAR_TARGET_ID) sceneOv[k] = v;
          }
          const cleanKey = serializeVisemeMapKey(sceneVis, sceneOv);
          if (seenKeys.has(cleanKey)) continue;
          seenKeys.add(cleanKey);
          uniqueJobs.push({ cleanKey, sceneVis, sceneOv });
        }

        await runWithConcurrency(uniqueJobs, 4, async ({ cleanKey, sceneVis, sceneOv }) => {
          if (signal?.aborted) throw new Error('Đã hủy xuất video.');
          if (cleanKey === 'idle' && cachedNextIdle && cachedNextIdle.shotIndex === i) {
            imagesByState.set(cleanKey, cachedNextIdle.img);
            return;
          }
          const svg = await buildShotSvgString(
            effectiveProject,
            m.shot,
            m.originalIndex,
            sceneVis,
            sceneOv,
            dataUrlCache
          );
          const img = await loadSvgAsImage(svg, `cảnh ${m.originalIndex + 1}`);
          imagesByState.set(cleanKey, img);
        });
      } else if (cachedNextIdle && cachedNextIdle.shotIndex === i) {
        imagesByState.set('idle', cachedNextIdle.img);
      } else {
        const svg = await buildShotSvgString(
          effectiveProject,
          m.shot,
          m.originalIndex,
          undefined,
          undefined,
          dataUrlCache
        );
        const img = await loadSvgAsImage(svg, `cảnh ${m.originalIndex + 1}`);
        imagesByState.set('idle', img);
      }

      if (cachedNextIdle && cachedNextIdle.shotIndex === i) {
        cachedNextIdle = null;
      }

      const idleImg = imagesByState.get('idle') || imagesByState.values().next().value!;

      // Nếu cảnh này có chuyển cảnh sang cảnh sau, dựng sẵn ảnh idle của cảnh kế tiếp
      let nextIdleImg: HTMLImageElement | null = null;
      const shotTotalMs = Math.max(300, m.effectiveSec * 1000);
      const nextTotalMs = nextMeta ? Math.max(300, nextMeta.effectiveSec * 1000) : 0;
      const transitionMs =
        nextMeta && m.transitionOut.type !== 'cut'
          ? Math.min(m.transitionOut.durationSec * 1000, shotTotalMs * 0.45, nextTotalMs * 0.45)
          : 0;
      if (nextMeta && transitionMs > 0) {
        const nextSvg = await buildShotSvgString(
          effectiveProject,
          nextMeta.shot,
          nextMeta.originalIndex,
          undefined,
          undefined,
          dataUrlCache
        );
        nextIdleImg = await loadSvgAsImage(nextSvg, `cảnh ${nextMeta.originalIndex + 1}`);
        cachedNextIdle = { shotIndex: i + 1, img: nextIdleImg };
      }

      const frameFiles: string[] = [];
      let lastSignature = '';
      let lastJpegBytes: Uint8Array | null = null;
      const frameQuality = resolution === '1080p' ? 0.92 : 0.88;
      let lastEmitMs = 0;

      for (let fIdx = 0; fIdx < m.frameCount; fIdx++) {
        if (signal?.aborted) throw new Error('Đã hủy xuất video.');

        const wallShotElapsedMs = (fIdx / fps) * 1000;
        const timelineElapsedMs = wallShotElapsedMs * speed;

        const visemes = m.hasVisemes
          ? getVisemesAtTime(m.plan, timelineElapsedMs, m.effectiveSec)
          : {};
        const packOverrides = m.hasPackOverrides
          ? getMouthPackOverridesAtTime(m.plan, timelineElapsedMs, m.effectiveSec)
          : {};
        const sceneVisemes: Record<string, VisemeKey> = {};
        for (const [k, v] of Object.entries(visemes)) {
          if (k !== NARRATOR_AVATAR_TARGET_ID) sceneVisemes[k] = v;
        }
        const scenePackOverrides: Record<string, string> = {};
        for (const [k, v] of Object.entries(packOverrides)) {
          if (k !== NARRATOR_AVATAR_TARGET_ID) scenePackOverrides[k] = v;
        }
        const stateKey = serializeVisemeMapKey(sceneVisemes, scenePackOverrides);
        const activeImg = imagesByState.get(stateKey) || idleImg;

        const ratio = Math.max(0, Math.min(1, timelineElapsedMs / shotTotalMs));
        const activeCameraRect = evaluateCameraAtRatio(m.cameraMotion, ratio);
        const inTransition = Boolean(
          nextMeta && nextIdleImg && transitionMs > 0 && timelineElapsedMs >= shotTotalMs - transitionMs
        );
        const transProgress = inTransition
          ? Math.max(0, Math.min(1, (timelineElapsedMs - (shotTotalMs - transitionMs)) / transitionMs))
          : 0;
        const trType = inTransition ? m.transitionOut.type : 'cut';
        const subText = showSubtitles
          ? getActiveDialogueSubtitle(
              m.plan,
              m.shot,
              timelineElapsedMs,
              m.effectiveSec,
              m.fallbackSubtitle
            )
          : '';
        const nViseme: VisemeKey = visemes[NARRATOR_AVATAR_TARGET_ID] || 'closed';
        const nPackId = packOverrides[NARRATOR_AVATAR_TARGET_ID] || narratorCfg?.mouthPackId || '';
        const nSpeaking = Boolean(visemes[NARRATOR_AVATAR_TARGET_ID] && nViseme !== 'closed');

        // Tạo khóa nhận diện khung hình: giống hệt khung trước thì tái sử dụng JPEG bytes
        const frameSignature = [
          stateKey,
          quantizeCameraKey(activeCameraRect),
          inTransition ? `${trType}:${transProgress.toFixed(3)}` : 'cut',
          subText,
          narratorCfg ? `${nPackId}:${nViseme}:${nSpeaking ? 1 : 0}` : '',
        ].join('|');

        let jpegBytes: Uint8Array;
        if (frameSignature === lastSignature && lastJpegBytes) {
          jpegBytes = lastJpegBytes;
        } else {
          if (!inTransition || !nextMeta || !nextIdleImg || trType === 'cut') {
            drawShotImageWithCamera(ctx, activeImg, m.bg, activeCameraRect, srcW, srcH, outW, outH);
          } else {
            const nextCameraRect = evaluateCameraAtRatio(nextMeta.cameraMotion, 0);
            if (trType === 'dissolve') {
              drawShotImageWithCamera(ctx, activeImg, m.bg, activeCameraRect, srcW, srcH, outW, outH);
              ctx.save();
              ctx.globalAlpha = transProgress;
              drawShotImageWithCamera(ctx, nextIdleImg, nextMeta.bg, nextCameraRect, srcW, srcH, outW, outH);
              ctx.restore();
            } else if (trType === 'fade-black' || trType === 'fade-white') {
              const showNext = transProgress >= 0.5;
              const overlayAlpha = transProgress < 0.5 ? transProgress * 2 : (1 - transProgress) * 2;
              if (showNext) {
                drawShotImageWithCamera(ctx, nextIdleImg, nextMeta.bg, nextCameraRect, srcW, srcH, outW, outH);
              } else {
                drawShotImageWithCamera(ctx, activeImg, m.bg, activeCameraRect, srcW, srcH, outW, outH);
              }
              ctx.save();
              ctx.globalAlpha = Math.max(0, Math.min(1, overlayAlpha));
              ctx.fillStyle = trType === 'fade-white' ? '#FFFFFF' : '#000000';
              ctx.fillRect(0, 0, outW, outH);
              ctx.restore();
            } else if (trType === 'slide-left' || trType === 'slide-right') {
              const dir = trType === 'slide-left' ? -1 : 1;
              ctx.fillStyle = '#09090B';
              ctx.fillRect(0, 0, outW, outH);
              ctx.save();
              ctx.translate(dir * transProgress * outW, 0);
              drawShotImageWithCamera(ctx, activeImg, m.bg, activeCameraRect, srcW, srcH, outW, outH);
              ctx.restore();
              ctx.save();
              ctx.translate(-dir * (1 - transProgress) * outW, 0);
              drawShotImageWithCamera(ctx, nextIdleImg, nextMeta.bg, nextCameraRect, srcW, srcH, outW, outH);
              ctx.restore();
            } else if (trType === 'wipe-left') {
              drawShotImageWithCamera(ctx, activeImg, m.bg, activeCameraRect, srcW, srcH, outW, outH);
              ctx.save();
              ctx.beginPath();
              ctx.rect((1 - transProgress) * outW, 0, transProgress * outW, outH);
              ctx.clip();
              drawShotImageWithCamera(ctx, nextIdleImg, nextMeta.bg, nextCameraRect, srcW, srcH, outW, outH);
              ctx.restore();
            } else {
              drawShotImageWithCamera(ctx, activeImg, m.bg, activeCameraRect, srcW, srcH, outW, outH);
            }
          }

          if (narratorCfg) {
            const unitScale = Math.min(outW, outH) / 720;
            const radius = Math.round(48 * Math.max(0.6, Math.min(1.8, narratorCfg.scale || 1)) * unitScale);
            const pad = Math.round(22 * unitScale);
            const cx = narratorCfg.position.endsWith('right') ? outW - pad - radius : pad + radius;
            const cy = narratorCfg.position.startsWith('top') ? pad + radius : outH - pad - radius;

            ctx.save();
            ctx.beginPath();
            ctx.arc(cx, cy, radius, 0, Math.PI * 2);
            ctx.fillStyle = '#FAF8F4';
            ctx.fill();
            ctx.clip();

            const nKey = `${nPackId}:${nViseme}`;
            const charImg = narratorCharImgs.get(nKey);
            const mouthImg = narratorMouthImgs.get(nKey);
            try {
              if (narratorCfg.characterOrPackId === 'custom-image' && narratorBaseImg) {
                const size = radius * 2;
                ctx.drawImage(narratorBaseImg, cx - radius, cy - radius, size, size);
                if (mouthImg) {
                  const mw = size * 0.32 * Math.max(0.3, Math.min(3, narratorCfg.anchor.scale || 1));
                  const mh = mw * (16 / 24);
                  const mx = cx - radius + (narratorCfg.anchor.x / 100) * size;
                  const my = cy - radius + (narratorCfg.anchor.y / 100) * size;
                  ctx.save();
                  ctx.translate(mx, my);
                  ctx.rotate(((narratorCfg.anchor.rotation || 0) * Math.PI) / 180);
                  ctx.drawImage(mouthImg, -mw / 2, -mh / 2, mw, mh);
                  ctx.restore();
                }
              } else if (charImg) {
                const size = radius * 2;
                ctx.drawImage(charImg, cx - radius, cy - radius + size * 0.04, size, size);
              } else if (mouthImg) {
                const mw = radius * 1.45;
                const mh = mw * (16 / 24);
                ctx.drawImage(mouthImg, cx - mw / 2, cy - mh / 2, mw, mh);
              }
            } catch {
              // bỏ qua lỗi nhỏ của huy hiệu người dẫn
            }
            ctx.restore();

            ctx.save();
            ctx.beginPath();
            ctx.arc(cx, cy, radius, 0, Math.PI * 2);
            ctx.lineWidth = Math.max(2, (nSpeaking ? 4 : 2) * unitScale);
            ctx.strokeStyle = nSpeaking ? '#34D399' : 'rgba(255,255,255,0.75)';
            ctx.stroke();
            ctx.restore();
          }

          if (showSubtitles && subText) {
            drawSubtitleOverlay(ctx, subText, outW, outH, subtitleCacheRef);
          }

          jpegBytes = await canvasToJpegBytes(canvas, frameQuality);
          lastSignature = frameSignature;
          lastJpegBytes = jpegBytes;
        }

        const frameName = `${WORK_DIR}/f_${String(fIdx).padStart(5, '0')}.jpg`;
        // transfer: false để không làm rỗng mảng jpegBytes khi tái sử dụng cho các khung hình tĩnh kế tiếp
        await ffmpeg.writeFile(frameName, jpegBytes, { transfer: false });
        frameFiles.push(frameName);

        renderedFramesDone += 1;
        const now = performance.now();
        if (now - lastEmitMs > 120 || fIdx === m.frameCount - 1) {
          lastEmitMs = now;
          const pct = renderBasePct + Math.round((renderedFramesDone / Math.max(1, totalFramesAll)) * renderSpanPct * 0.72);
          onProgress?.({
            stage: 'render',
            currentShot: i + 1,
            totalShots,
            percent: Math.min(82, pct),
            status: `Đang dựng khung hình cảnh ${i + 1}/${totalShots} (${fIdx + 1}/${m.frameCount})...`,
            coreModeLabel: coreLabel,
          });
        }
      }

      // Giải phóng bộ nhớ ảnh HTMLImageElement & bytes của cảnh ngay sau khi ghi xong frame
      imagesByState.clear();
      lastJpegBytes = null;

      // Mã hóa H.264 riêng cho cảnh này
      const segPath = `${WORK_DIR}/seg_${String(i).padStart(3, '0')}.mp4`;
      const encodePct =
        renderBasePct +
        Math.round(
          ((i + 0.85) / Math.max(1, totalShots)) * renderSpanPct
        );
      onProgress?.({
        stage: 'encode',
        currentShot: i + 1,
        totalShots,
        percent: Math.min(89, Math.max(shotStartPct, encodePct)),
        status: `Đang mã hóa H.264 cảnh ${i + 1}/${totalShots} (${resolution}@${fps}fps)...`,
        coreModeLabel: coreLabel,
      });

      const encodeExit = await ffmpeg.exec(
        [
          '-framerate',
          String(fps),
          '-start_number',
          '0',
          '-i',
          `${WORK_DIR}/f_%05d.jpg`,
          '-c:v',
          'libx264',
          '-preset',
          'ultrafast',
          '-crf',
          resolution === '1080p' ? '21' : '23',
          '-pix_fmt',
          'yuv420p',
          '-g',
          String(fps * 2),
          '-movflags',
          '+faststart',
          '-an',
          segPath,
        ],
        -1,
        { signal }
      );

      // Xóa ngay toàn bộ ảnh JPEG tạm của cảnh khỏi MEMFS để giữ RAM thấp
      await deleteFfmpegFilesSafe(ffmpeg, frameFiles);
      frameFiles.length = 0;

      if (signal?.aborted) throw new Error('Đã hủy xuất video.');
      if (encodeExit !== 0) {
        const tail = recentLogs.slice(-3).join(' | ');
        throw new Error(
          `FFmpeg lỗi khi mã hóa cảnh ${i + 1}/${totalShots} (mã ${encodeExit})${tail ? `: ${tail}` : ''}`
        );
      }

      segmentPaths.push(segPath);
    }

    // Dọn cache narrator sau khi kết thúc tất cả cảnh
    narratorCharImgs.clear();
    narratorMouthImgs.clear();
    dataUrlCache.clear();
    cachedNextIdle = null;

    // Bước 3: Nối các segment H.264 + ghép âm thanh WAV (AAC) -> MP4 cuối cùng
    onProgress?.({
      stage: 'mux',
      currentShot: totalShots,
      totalShots,
      percent: 92,
      status: mixedWavBytes
        ? 'Đang nối cảnh & ghép âm thanh AAC vào tệp .mp4...'
        : 'Đang nối các cảnh thành tệp .mp4...',
      coreModeLabel: coreLabel,
    });

    const concatTxt = segmentPaths.map((p) => `file '${p}'`).join('\n');
    const concatPath = `${WORK_DIR}/concat.txt`;
    await ffmpeg.writeFile(concatPath, new TextEncoder().encode(concatTxt));

    const outputPath = `${WORK_DIR}/output.mp4`;
    const audioPath = `${WORK_DIR}/audio.wav`;

    let muxArgs: string[];
    if (mixedWavBytes && mixedWavBytes.byteLength > 44) {
      await ffmpeg.writeFile(audioPath, mixedWavBytes);
      mixedWavBytes = null;
      muxArgs = [
        '-f',
        'concat',
        '-safe',
        '0',
        '-i',
        concatPath,
        '-i',
        audioPath,
        '-map',
        '0:v:0',
        '-map',
        '1:a:0',
        '-c:v',
        'copy',
        '-c:a',
        'aac',
        '-b:a',
        '128k',
        '-ar',
        String(SAMPLE_RATE),
        '-ac',
        '2',
        '-t',
        totalDurationSec.toFixed(3),
        '-movflags',
        '+faststart',
        outputPath,
      ];
    } else {
      muxArgs = [
        '-f',
        'concat',
        '-safe',
        '0',
        '-i',
        concatPath,
        '-c:v',
        'copy',
        '-movflags',
        '+faststart',
        outputPath,
      ];
    }

    const muxExit = await ffmpeg.exec(muxArgs, -1, { signal });
    if (signal?.aborted) throw new Error('Đã hủy xuất video.');
    if (muxExit !== 0) {
      const tail = recentLogs.slice(-3).join(' | ');
      throw new Error(
        `FFmpeg lỗi khi đóng gói MP4 (mã ${muxExit})${tail ? `: ${tail}` : ''}`
      );
    }

    onProgress?.({
      stage: 'mux',
      currentShot: totalShots,
      totalShots,
      percent: 98,
      status: 'Đang đọc tệp MP4 và chuẩn bị tải về...',
      coreModeLabel: coreLabel,
    });

    const outData = await ffmpeg.readFile(outputPath);
    const mp4Bytes =
      outData instanceof Uint8Array
        ? new Uint8Array(outData)
        : new TextEncoder().encode(String(outData));

    if (mp4Bytes.byteLength === 0) {
      throw new Error('Tệp MP4 kết xuất bị rỗng (0 byte). Hãy thử chuyển sang 720p@24fps hoặc xuất riêng 1 cảnh để kiểm tra.');
    }

    const mp4Blob = new Blob([mp4Bytes], { type: 'video/mp4' });
    const suffix =
      scope === 'current'
        ? `canh-${String(targetEntries[0].originalIndex + 1).padStart(2, '0')}-${resolution}`
        : `animatic-${resolution}`;
    const filename = `${slugify(project.title || 'phan-canh-vn')}-${suffix}.mp4`;

    const url = URL.createObjectURL(mp4Blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);

    onProgress?.({
      stage: 'done',
      currentShot: totalShots,
      totalShots,
      percent: 100,
      status: 'Hoàn tất xuất tệp .mp4!',
      coreModeLabel: coreLabel,
    });

    return {
      ext: 'mp4',
      filename,
      warning: warnings.length > 0 ? warnings.join(' ') : undefined,
      modeLabel: coreLabel,
      resolution,
      fps,
      shotCount: totalShots,
    };
  } catch (err) {
    if (signal?.aborted || (err instanceof Error && err.name === 'AbortError')) {
      resetSharedFFmpeg();
      throw new Error('Đã hủy xuất video.');
    }
    if (isFfmpegMemoryError(err)) {
      resetSharedFFmpeg();
      throw new Error(
        'Trình duyệt hết bộ nhớ RAM khi mã hóa video WASM. Hãy chọn chất lượng 720p@24fps, đóng bớt tab nặng hoặc xuất theo "Cảnh đang chọn".'
      );
    }
    throw err;
  } finally {
    ffmpeg.off('log', onLog);
    if (ffmpeg.loaded) {
      await cleanupFfmpegWorkDir(ffmpeg, WORK_DIR);
    }
  }
}
