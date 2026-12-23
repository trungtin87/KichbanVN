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

function pickMimeCandidates(hasAudio: boolean): Array<{ mimeType: string; ext: string }> {
  if (typeof MediaRecorder === 'undefined') return [];
  // Prefer VP8 first because software/mobile/iframe WebM encoders handle VP8 far more reliably than VP9.
  const candidates = hasAudio
    ? [
        { mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm' },
        { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
        { mimeType: 'video/webm', ext: 'webm' },
        { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
        { mimeType: 'video/mp4', ext: 'mp4' },
      ]
    : [
        { mimeType: 'video/webm;codecs=vp8', ext: 'webm' },
        { mimeType: 'video/webm;codecs=vp9', ext: 'webm' },
        { mimeType: 'video/webm', ext: 'webm' },
        { mimeType: 'video/mp4;codecs=avc1.42E01E', ext: 'mp4' },
        { mimeType: 'video/mp4', ext: 'mp4' },
      ];
  const supported = candidates.filter((c) => {
    try {
      return MediaRecorder.isTypeSupported(c.mimeType);
    } catch {
      return false;
    }
  });
  return [...supported, { mimeType: '', ext: 'webm' }];
}

function createMediaRecorderWithFallback(
  stream: MediaStream,
  hasAudio: boolean,
  targetBitrate: number
): { recorder: MediaRecorder; ext: string; mimeType: string } {
  const candidates = pickMimeCandidates(hasAudio);
  if (candidates.length === 0) {
    throw new Error('Trình duyệt này chưa hỗ trợ ghi hình MediaRecorder.');
  }
  let lastErr: unknown = null;
  for (const cand of candidates) {
    try {
      const options: MediaRecorderOptions = cand.mimeType
        ? { mimeType: cand.mimeType, videoBitsPerSecond: targetBitrate }
        : { videoBitsPerSecond: targetBitrate };
      const recorder = new MediaRecorder(stream, options);
      const inferredExt = (recorder.mimeType || cand.mimeType || '').includes('mp4') ? 'mp4' : cand.ext;
      return { recorder, ext: inferredExt, mimeType: recorder.mimeType || cand.mimeType };
    } catch (err) {
      lastErr = err;
    }
  }
  try {
    const recorder = new MediaRecorder(stream);
    const inferredExt = (recorder.mimeType || '').includes('mp4') ? 'mp4' : 'webm';
    return { recorder, ext: inferredExt, mimeType: recorder.mimeType || '' };
  } catch (err) {
    lastErr = err;
  }
  throw new Error(
    `Không thể khởi tạo bộ ghi video trên trình duyệt (${lastErr instanceof Error ? lastErr.message : 'không rõ lỗi'}).`
  );
}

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
      reject(new Error(`Không thể giải mã SVG khi xuất video (${label}). Hãy kiểm tra ảnh hoặc bộ miệng tùy chỉnh.`));
    };
    img.src = url;
  });
}

interface CachedSubtitleLayout {
  key: string;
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
  const trimmed = text.trim();
  if (!trimmed) return;
  const cacheKey = `${width}x${height}:${trimmed}`;
  let layout = cacheRef?.current?.key === cacheKey ? cacheRef.current : null;

  const fontSize = layout
    ? layout.fontSize
    : Math.max(16, Math.round(Math.min(width, height) * 0.036));
  ctx.font = `600 ${fontSize}px "Plus Jakarta Sans", Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (!layout) {
    const maxBoxW = width * 0.86;
    const words = trimmed.split(/\s+/).filter(Boolean);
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
    layout = {
      key: cacheKey,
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
  const { boxX, boxY, boxW, boxH, radius: r, lines, padY, lineH } = layout;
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

interface PreparedShotFrames {
  shot: Shot;
  plan: ShotLipSyncPlan;
  hasVisemes: boolean;
  hasPackOverrides: boolean;
  effectiveSec: number;
  durationMs: number;
  startTimelineMs: number;
  fallbackSubtitle: string;
  bg: string;
  idleImg: HTMLImageElement;
  imagesByState: Map<string, HTMLImageElement>;
  cameraMotion: ShotCameraMotion;
  transitionOut: ShotTransition;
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

/**
 * Renders the full storyboard animatic directly in the browser using pure SVG -> Canvas -> MediaRecorder.
 * Includes script-driven lip-sync viseme animation and auto-aligned dialogue timing.
 */
export async function exportProjectToVideo(
  project: Project,
  options: VideoRenderOptions = {}
): Promise<{ ext: string; filename: string; warning?: string }> {
  const defaultVoices = getProjectVoiceSettings(project);
  const {
    speed = 1,
    showSubtitles = true,
    enableLipSync = true,
    autoExtendDuration = true,
    fps = 30,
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
    ttsVolume = project.ttsVolume ?? 0.95,
    signal,
    onProgress,
  } = options;
  const shots = project.shots;
  if (shots.length === 0) {
    throw new Error('Chưa có cảnh quay nào để xuất video.');
  }

  const effectiveProject: Project = {
    ...project,
    ttsVoiceId,
    ttsFemaleVoiceId,
    ttsMaleVoiceId,
    ttsNarrationVoiceId,
    ttsNarrationTone,
  };

  const totalShots = shots.length;

  // Unlock AudioContext immediately inside the user-click gesture stack (before async TTS awaits)
  // so Chrome/Safari/iOS never freeze audio tracks in 'suspended' state.
  let audioCtx: AudioContext | null = null;
  const wantsBgAudio = Boolean(audioTrackBlob && !audioMuted && audioVolume > 0);
  if (wantsBgAudio || (enableTtsVoice && ttsVolume > 0)) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      try {
        audioCtx = new AudioCtx();
        if (audioCtx.state === 'suspended') {
          audioCtx.resume().catch(() => {});
        }
      } catch {
        audioCtx = null;
      }
    }
  }

  // Step 0: Synthesize or read cached local Piper WASM voice clips for narration + dialogue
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
  const warnings: string[] = [];
  let failedTtsCount = 0;

  if (enableTtsVoice && ttsVolume > 0) {
    for (const s of shots) {
      const prePlan = buildShotLipSyncPlan(s, effectiveProject, {
        includeNarration: ttsReadNarration,
        includeDialogue: ttsReadDialogue,
      });
      for (const cue of prePlan.cues) {
        const resolved = resolveCueVoiceConfig(cue, s, effectiveProject);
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

    // Deduplicate synthesis calls by clipKey so identical lines aren't synthesized twice
    const uniqueSynthJobs: typeof cueJobs = [];
    const seenClipKeys = new Set<string>();
    for (const job of cueJobs) {
      if (seenClipKeys.has(job.clipKey)) continue;
      seenClipKeys.add(job.clipKey);
      uniqueSynthJobs.push(job);
    }

    for (let idx = 0; idx < uniqueSynthJobs.length; idx++) {
      if (signal?.aborted) throw new Error('Đã hủy xuất video.');
      const { cue, voiceId, clipKey, synthOptions } = uniqueSynthJobs[idx];
      const basePct = Math.round((idx / Math.max(1, uniqueSynthJobs.length)) * 18);
      const stepPct = Math.round(18 / Math.max(1, uniqueSynthJobs.length));
      onProgress?.({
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
              currentShot: 1,
              totalShots,
              percent: Math.min(18, basePct + Math.round(((info.percent || 0) / 100) * stepPct)),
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
        console.warn('TTS cue failed during video export:', cue.id, err);
      }
    }

    if (failedTtsCount > 0) {
      warnings.push(
        `Không tạo được ${failedTtsCount}/${uniqueSynthJobs.length} đoạn giọng đọc TTS (có thể đang ngoại tuyến hoặc chưa tải model); video vẫn được xuất bình thường.`
      );
    }
  }

  // Decode optional background music and synthesized TTS clips via Web Audio API
  let audioBuffer: AudioBuffer | null = null;
  const decodedTtsBuffers = new Map<string, AudioBuffer>();
  const wantsTtsAudio = Boolean(enableTtsVoice && ttsVolume > 0 && ttsRawBuffers.size > 0);

  if (wantsBgAudio || wantsTtsAudio) {
    onProgress?.({
      currentShot: 1,
      totalShots,
      percent: 19,
      status: 'Đang giải mã âm thanh & đồng bộ khẩu hình...',
    });
    if (!audioCtx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        try {
          audioCtx = new AudioCtx();
        } catch {
          audioCtx = null;
        }
      }
    }
    if (audioCtx) {
      if (wantsBgAudio && audioTrackBlob) {
        try {
          const rawBuf = await audioTrackBlob.arrayBuffer();
          audioBuffer = await audioCtx.decodeAudioData(rawBuf.slice(0));
        } catch {
          audioBuffer = null;
        }
      }
      if (wantsTtsAudio) {
        for (const [k, wavBuf] of ttsRawBuffers.entries()) {
          if (signal?.aborted) {
            audioCtx.close().catch(() => {});
            throw new Error('Đã hủy xuất video.');
          }
          try {
            const decoded = await audioCtx.decodeAudioData(wavBuf.slice(0));
            decodedTtsBuffers.set(k, decoded);
          } catch {
            // skip malformed audio buffer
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
      if (!audioBuffer && decodedTtsBuffers.size === 0) {
        audioCtx.close().catch(() => {});
        audioCtx = null;
      }
    }
  }

  if (typeof MediaRecorder === 'undefined') {
    if (audioCtx) audioCtx.close().catch(() => {});
    throw new Error('Trình duyệt này chưa hỗ trợ ghi hình MediaRecorder.');
  }

  // Use crisp 720p HD on mobile/smaller screens for reliability & memory safety, 1080p on desktop.
  const isCompactDevice =
    typeof navigator !== 'undefined' &&
    /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
  const maxEdge = isCompactDevice ? 1280 : 1920;
  const targetBitrate = isCompactDevice ? 2_200_000 : 2_800_000;
  const srcW = Math.max(1, project.canvasWidth);
  const srcH = Math.max(1, project.canvasHeight);
  const scale = Math.min(1, maxEdge / Math.max(srcW, srcH));
  const outW = Math.max(2, Math.round((srcW * scale) / 2) * 2);
  const outH = Math.max(2, Math.round((srcH * scale) / 2) * 2);

  // Step 1: Pre-render all shot viseme states into decoded HTMLImageElements
  const dataUrlCache = new Map<string, string>();
  const frames: PreparedShotFrames[] = [];
  let runningTimelineMs = 0;
  const basePercent = enableTtsVoice ? 18 : 0;
  const prepSpan = enableTtsVoice ? 22 : 30;

  for (let i = 0; i < totalShots; i++) {
    if (signal?.aborted) {
      if (audioCtx) audioCtx.close().catch(() => {});
      throw new Error('Đã hủy xuất video.');
    }
    const shot = shots[i];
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

    const shotBasePct = basePercent + Math.round((i / totalShots) * prepSpan);
    const shotSpanPct = prepSpan / totalShots;

    onProgress?.({
      currentShot: i + 1,
      totalShots,
      percent: shotBasePct,
      status:
        enableLipSync && plan.cues.some((c) => c.targetElementId && c.keyframes.length > 0)
          ? `Đang dựng khẩu hình lip-sync cảnh ${i + 1}/${totalShots}...`
          : `Đang chuẩn bị khung hình ${i + 1}/${totalShots}...`,
    });

    const imagesByState = new Map<string, HTMLImageElement>();
    const hasShotVisemes =
      enableLipSync &&
      plan.cues.some(
        (c) =>
          c.targetElementId &&
          c.targetElementId !== NARRATOR_AVATAR_TARGET_ID &&
          c.keyframes.length > 0
      );
    if (hasShotVisemes) {
      const stateEntries = collectPlanLipSyncStates(plan, effectiveSec);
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

      let completedJobs = 0;
      await runWithConcurrency(uniqueJobs, 4, async ({ cleanKey, sceneVis, sceneOv }) => {
        if (signal?.aborted) {
          if (audioCtx) audioCtx.close().catch(() => {});
          throw new Error('Đã hủy xuất video.');
        }
        const svg = await buildShotSvgString(
          effectiveProject,
          shot,
          i,
          sceneVis,
          sceneOv,
          dataUrlCache
        );
        const img = await loadSvgAsImage(svg, `cảnh ${i + 1}`);
        imagesByState.set(cleanKey, img);
        completedJobs += 1;
        onProgress?.({
          currentShot: i + 1,
          totalShots,
          percent: Math.min(38, shotBasePct + Math.round((completedJobs / Math.max(1, uniqueJobs.length)) * shotSpanPct)),
          status: `Đang dựng khẩu hình cảnh ${i + 1}/${totalShots} (${completedJobs}/${uniqueJobs.length})...`,
        });
      });
    } else {
      const svg = await buildShotSvgString(
        effectiveProject,
        shot,
        i,
        undefined,
        undefined,
        dataUrlCache
      );
      const img = await loadSvgAsImage(svg, `cảnh ${i + 1}`);
      imagesByState.set('idle', img);
    }

    const idleImg =
      imagesByState.get('idle') || imagesByState.values().next().value!;

    frames.push({
      shot,
      plan,
      hasVisemes: enableLipSync && plan.cues.some((c) => c.targetElementId && c.keyframes.length > 0),
      hasPackOverrides: enableLipSync && plan.cues.some((c) => Boolean(c.mouthPackOverrideId)),
      effectiveSec,
      durationMs,
      startTimelineMs: runningTimelineMs,
      fallbackSubtitle: getShotPrimaryText(shot),
      bg: shot.background || '#FFFFFF',
      idleImg,
      imagesByState,
      cameraMotion: resolveShotCameraMotion(shot),
      transitionOut: resolveShotTransition(shot),
    });
    runningTimelineMs += durationMs;
  }

  if (signal?.aborted) {
    if (audioCtx) audioCtx.close().catch(() => {});
    throw new Error('Đã hủy xuất video.');
  }

  // Step 1b: Pre-render narrator avatar badge assets if enabled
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
  if (narratorCfg) {
    const packIds = new Set<string>([narratorCfg.mouthPackId]);
    for (const f of frames) {
      for (const c of f.plan.cues) {
        if (c.targetElementId === NARRATOR_AVATAR_TARGET_ID && c.mouthPackOverrideId) {
          packIds.add(c.mouthPackOverrideId);
        }
      }
    }
    onProgress?.({
      currentShot: totalShots,
      totalShots,
      percent: 39,
      status: 'Đang chuẩn bị nhân vật dẫn truyện...',
    });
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
          const normalizedChar = normalizeStandaloneSvg(rawChar, 200, 200, false);
          narratorCharImgs.set(key, await loadSvgAsImage(normalizedChar, `nhân vật dẫn ${v}`));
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
            const wrapped = normalizeStandaloneSvg(rawMouth, 160, 106, true);
            narratorMouthImgs.set(key, await loadSvgAsImage(wrapped, `miệng dẫn ${v}`));
          }
        }
      } catch {
        // ignore single viseme error
      }
    });
  }

  // Step 2: Set up offscreen canvas + Web Audio mixing + MediaRecorder stream
  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    if (audioCtx) audioCtx.close().catch(() => {});
    throw new Error('Không thể khởi tạo canvas kết xuất video.');
  }

  if (typeof canvas.captureStream !== 'function') {
    if (audioCtx) audioCtx.close().catch(() => {});
    throw new Error('Trình duyệt này chưa hỗ trợ canvas.captureStream để ghi video.');
  }
  const videoStream = canvas.captureStream(fps);
  if (videoStream.getVideoTracks().length === 0) {
    if (audioCtx) audioCtx.close().catch(() => {});
    throw new Error('Không thể tạo luồng hình ảnh từ khung vẽ canvas.');
  }
  let bgAudioSource: AudioBufferSourceNode | null = null;
  const scheduledTtsSources: AudioBufferSourceNode[] = [];
  let stream: MediaStream = videoStream;
  let audioStartOffsetSec = 0;

  let audioMuxActive = false;
  if (audioCtx && (audioBuffer || decodedTtsBuffers.size > 0)) {
    if (audioCtx.state === 'suspended') {
      await Promise.race([
        audioCtx.resume().catch(() => {}),
        new Promise<void>((r) => window.setTimeout(r, 800)),
      ]);
    }
    if (audioCtx.state === 'running') {
      audioMuxActive = true;
    } else {
      warnings.push(
        'Trình duyệt đang tạm khóa âm thanh tự động (AudioContext suspended) nên video được xuất không kèm track âm thanh để tránh lỗi 0 byte.'
      );
      audioCtx.close().catch(() => {});
      audioCtx = null;
    }
  }

  if (audioCtx && audioMuxActive && (audioBuffer || decodedTtsBuffers.size > 0)) {
    const dest = audioCtx.createMediaStreamDestination();

    if (audioBuffer) {
      const bgGain = audioCtx.createGain();
      bgGain.gain.value = Math.max(0, Math.min(1, audioVolume));
      bgAudioSource = audioCtx.createBufferSource();
      bgAudioSource.buffer = audioBuffer;
      bgAudioSource.playbackRate.value = speed;
      bgAudioSource.connect(bgGain);
      bgGain.connect(dest);
    }

    if (decodedTtsBuffers.size > 0) {
      const ttsGain = audioCtx.createGain();
      ttsGain.gain.value = Math.max(0, Math.min(1.5, ttsVolume));
      ttsGain.connect(dest);

      audioStartOffsetSec = audioCtx.currentTime + 0.04;
      for (const f of frames) {
        const shotStartSec = audioStartOffsetSec + f.startTimelineMs / 1000;
        const shotEndSec = audioStartOffsetSec + (f.startTimelineMs + f.durationMs) / 1000;
        let lastAudioEndSec = shotStartSec;
        let prevRole: 'narration' | 'dialogue' | null = null;

        for (const cue of f.plan.cues) {
          const resolved = resolveCueVoiceConfig(cue, f.shot, effectiveProject);
          const clipKey = makeTtsClipKey(resolved.voiceId, cue.text, {
            speakerId: resolved.speakerId,
            inference: resolved.inference,
            normalizeNumbers: resolved.normalizeNumbers,
          });
          const buf = decodedTtsBuffers.get(clipKey);
          if (!buf) continue;

          const rate = Math.max(0.6, Math.min(1.8, cue.speechRate ?? 1));
          const playbackRate = Math.max(0.35, Math.min(4.0, rate * speed));
          const nominalStartSec =
            audioStartOffsetSec + (f.startTimelineMs + cue.startMs / speed) / 1000;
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

          const src = audioCtx.createBufferSource();
          src.buffer = buf;
          src.playbackRate.value = playbackRate;
          src.detune.value = resolved.detuneCents;
          src.connect(ttsGain);
          scheduledTtsSources.push(src);

          const clipDurationSec = buf.duration / playbackRate;
          const tagged = src as AudioBufferSourceNode & {
            __startAt?: number;
            __stopAt?: number;
          };
          tagged.__startAt = scheduledStartSec;
          if (!autoExtendDuration && scheduledStartSec + clipDurationSec > shotEndSec) {
            tagged.__stopAt = shotEndSec;
          }
          lastAudioEndSec = scheduledStartSec + clipDurationSec;
          prevRole = cue.role;
        }
      }
    } else {
      audioStartOffsetSec = audioCtx.currentTime + 0.02;
    }

    stream = new MediaStream([
      ...videoStream.getVideoTracks(),
      ...dest.stream.getAudioTracks(),
    ]);
  }

  const cleanupMedia = () => {
    if (bgAudioSource) {
      try {
        bgAudioSource.stop();
      } catch {
        // ignore if already stopped
      }
      bgAudioSource = null;
    }
    for (const s of scheduledTtsSources) {
      try {
        s.stop();
      } catch {
        // ignore
      }
    }
    scheduledTtsSources.length = 0;
    stream.getTracks().forEach((t) => t.stop());
    videoStream.getTracks().forEach((t) => t.stop());
    if (audioCtx) {
      audioCtx.close().catch(() => {});
      audioCtx = null;
    }
  };

  let recorder: MediaRecorder;
  let chosenExt = 'webm';
  let chosenMimeType = '';
  try {
    const created = createMediaRecorderWithFallback(stream, audioMuxActive, targetBitrate);
    recorder = created.recorder;
    chosenExt = created.ext;
    chosenMimeType = created.mimeType;
  } catch (err) {
    cleanupMedia();
    throw err;
  }
  const chunks: BlobPart[] = [];
  let recorderErr: Error | null = null;

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const stopPromise = new Promise<Blob>((resolve, reject) => {
    let settled = false;
    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      fn();
    };
    const timeoutId = window.setTimeout(() => {
      finish(() => {
        if (chunks.length > 0) {
          resolve(new Blob(chunks, { type: chosenMimeType || recorder.mimeType || 'video/webm' }));
        } else {
          reject(new Error('Quá thời gian đóng gói tệp video trên trình duyệt. Hãy thử xuất lại bằng Chrome hoặc tắt bớt tab nặng.'));
        }
      });
    }, 10_000);

    recorder.onstop = () => {
      finish(() => {
        if (chunks.length > 0) {
          resolve(new Blob(chunks, { type: chosenMimeType || recorder.mimeType || 'video/webm' }));
        } else if (recorderErr) {
          reject(recorderErr);
        } else {
          resolve(new Blob(chunks, { type: chosenMimeType || recorder.mimeType || 'video/webm' }));
        }
      });
    };
    recorder.onerror = (ev) => {
      const detail = (ev as ErrorEvent & { error?: DOMException })?.error?.message;
      recorderErr = new Error(
        detail ? `Lỗi khi ghi video: ${detail}` : 'Lỗi khi ghi video trên trình duyệt.'
      );
      finish(() => reject(recorderErr!));
    };
  });
  // Ngăn unhandled rejection nếu recorder.onerror phát sinh trước khi await stopPromise
  stopPromise.catch(() => {});

  const subtitleCacheRef: { current: CachedSubtitleLayout | null } = { current: null };

  const drawFrameAt = (shotIndex: number, timelineElapsedMs: number) => {
    const f = frames[shotIndex];
    const visemes = f.hasVisemes
      ? getVisemesAtTime(f.plan, timelineElapsedMs, f.effectiveSec)
      : {};
    const packOverrides = f.hasPackOverrides
      ? getMouthPackOverridesAtTime(f.plan, timelineElapsedMs, f.effectiveSec)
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
    const img = f.imagesByState.get(stateKey) || f.idleImg;

    const shotTotalMs = Math.max(300, f.effectiveSec * 1000);
    const ratio = Math.max(0, Math.min(1, timelineElapsedMs / shotTotalMs));
    const activeCameraRect = evaluateCameraAtRatio(f.cameraMotion, ratio);

    const nextFrame = shotIndex < frames.length - 1 ? frames[shotIndex + 1] : null;
    const nextTotalMs = nextFrame ? Math.max(300, nextFrame.effectiveSec * 1000) : 0;
    const transitionMs =
      nextFrame && f.transitionOut.type !== 'cut'
        ? Math.min(
            f.transitionOut.durationSec * 1000,
            shotTotalMs * 0.45,
            nextTotalMs * 0.45
          )
        : 0;
    const inTransition = Boolean(
      nextFrame && transitionMs > 0 && timelineElapsedMs >= shotTotalMs - transitionMs
    );
    const transProgress = inTransition
      ? Math.max(0, Math.min(1, (timelineElapsedMs - (shotTotalMs - transitionMs)) / transitionMs))
      : 0;
    const trType = inTransition ? f.transitionOut.type : 'cut';

    if (!inTransition || !nextFrame || trType === 'cut') {
      drawShotImageWithCamera(ctx, img, f.bg, activeCameraRect, srcW, srcH, outW, outH);
    } else {
      const nextCameraRect = evaluateCameraAtRatio(nextFrame.cameraMotion, 0);
      if (trType === 'dissolve') {
        drawShotImageWithCamera(ctx, img, f.bg, activeCameraRect, srcW, srcH, outW, outH);
        ctx.save();
        ctx.globalAlpha = transProgress;
        drawShotImageWithCamera(
          ctx,
          nextFrame.idleImg,
          nextFrame.bg,
          nextCameraRect,
          srcW,
          srcH,
          outW,
          outH
        );
        ctx.restore();
      } else if (trType === 'fade-black' || trType === 'fade-white') {
        const showNext = transProgress >= 0.5;
        const overlayAlpha = transProgress < 0.5 ? transProgress * 2 : (1 - transProgress) * 2;
        if (showNext) {
          drawShotImageWithCamera(
            ctx,
            nextFrame.idleImg,
            nextFrame.bg,
            nextCameraRect,
            srcW,
            srcH,
            outW,
            outH
          );
        } else {
          drawShotImageWithCamera(ctx, img, f.bg, activeCameraRect, srcW, srcH, outW, outH);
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
        drawShotImageWithCamera(ctx, img, f.bg, activeCameraRect, srcW, srcH, outW, outH);
        ctx.restore();

        ctx.save();
        ctx.translate(-dir * (1 - transProgress) * outW, 0);
        drawShotImageWithCamera(
          ctx,
          nextFrame.idleImg,
          nextFrame.bg,
          nextCameraRect,
          srcW,
          srcH,
          outW,
          outH
        );
        ctx.restore();
      } else if (trType === 'wipe-left') {
        drawShotImageWithCamera(ctx, img, f.bg, activeCameraRect, srcW, srcH, outW, outH);
        ctx.save();
        ctx.beginPath();
        ctx.rect((1 - transProgress) * outW, 0, transProgress * outW, outH);
        ctx.clip();
        drawShotImageWithCamera(
          ctx,
          nextFrame.idleImg,
          nextFrame.bg,
          nextCameraRect,
          srcW,
          srcH,
          outW,
          outH
        );
        ctx.restore();
      } else {
        drawShotImageWithCamera(ctx, img, f.bg, activeCameraRect, srcW, srcH, outW, outH);
      }
    }

    if (narratorCfg) {
      const nViseme: VisemeKey = visemes[NARRATOR_AVATAR_TARGET_ID] || 'closed';
      const nPackId = packOverrides[NARRATOR_AVATAR_TARGET_ID] || narratorCfg.mouthPackId;
      const nSpeaking = Boolean(visemes[NARRATOR_AVATAR_TARGET_ID] && nViseme !== 'closed');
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

      const key = `${nPackId}:${nViseme}`;
      const charImg = narratorCharImgs.get(key);
      const mouthImg = narratorMouthImgs.get(key);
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
        // skip frame draw error for optional narrator badge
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

    if (showSubtitles) {
      const subText = getActiveDialogueSubtitle(
        f.plan,
        f.shot,
        timelineElapsedMs,
        f.effectiveSec,
        f.fallbackSubtitle
      );
      if (subText) {
        drawSubtitleOverlay(ctx, subText, outW, outH, subtitleCacheRef);
      }
    }
  };

  const videoTrack = videoStream.getVideoTracks()[0] as MediaStreamTrack & {
    requestFrame?: () => void;
  };
  const flushVideoFrame = () => {
    if (typeof videoTrack?.requestFrame === 'function') {
      try {
        videoTrack.requestFrame();
      } catch {
        // ignore
      }
    }
  };

  // Prime first frame before starting recorder so frame 0 is never black
  try {
    drawFrameAt(0, 0);
    flushVideoFrame();
  } catch (err) {
    cleanupMedia();
    throw new Error(
      `Không thể vẽ khung hình đầu tiên lên canvas (${err instanceof Error ? err.message : 'lỗi hình ảnh'}). Hãy kiểm tra ảnh SVG/PNG trong cảnh 1.`
    );
  }
  try {
    recorder.start(250);
  } catch (err) {
    cleanupMedia();
    throw new Error(
      `Không thể bắt đầu ghi video (${err instanceof Error ? err.message : 'không rõ lỗi'}).`
    );
  }

  if (audioCtx) {
    const syncStart = audioCtx.currentTime + 0.03;
    const shift = syncStart - audioStartOffsetSec;
    if (bgAudioSource) {
      try {
        bgAudioSource.start(syncStart);
      } catch {
        // ignore start error
      }
    }
    for (const s of scheduledTtsSources) {
      const tagged = s as AudioBufferSourceNode & { __startAt?: number; __stopAt?: number };
      const startAt = Math.max(syncStart, (tagged.__startAt ?? syncStart) + shift);
      try {
        s.start(startAt);
        if (typeof tagged.__stopAt === 'number') {
          s.stop(Math.max(startAt + 0.02, tagged.__stopAt + shift));
        }
      } catch {
        // ignore start error
      }
    }
  }

  const totalDurationMs = Math.max(1, runningTimelineMs);
  const renderStartWallMs = performance.now();
  const frameIntervalMs = Math.max(16, 1000 / Math.min(Math.max(12, fps), 30));
  let lastProgressEmitMs = 0;
  let lastProgressShot = -1;
  let lastProgressPct = -1;

  try {
    for (let i = 0; i < frames.length; i++) {
      const f = frames[i];
      const shotEndWallMs = renderStartWallMs + f.startTimelineMs + f.durationMs;
      let nextFrameAtMs = performance.now();

      while (performance.now() < shotEndWallMs) {
        if (signal?.aborted) {
          if (recorder.state !== 'inactive') {
            try {
              recorder.stop();
            } catch {
              // ignore
            }
          }
          cleanupMedia();
          throw new Error('Đã hủy xuất video.');
        }
        if (recorderErr) {
          throw recorderErr;
        }
        const nowMs = performance.now();
        const rawShotElapsed = Math.max(0, nowMs - (renderStartWallMs + f.startTimelineMs));
        drawFrameAt(i, rawShotElapsed * speed);
        flushVideoFrame();
        const curElapsed = nowMs - renderStartWallMs;
        const ratio = Math.min(1, curElapsed / totalDurationMs);
        const pct = Math.min(99, 40 + Math.round(ratio * 59));
        // Throttle UI progress updates to avoid re-rendering VideoView every single frame
        if (
          nowMs - lastProgressEmitMs >= 100 ||
          i !== lastProgressShot ||
          pct >= lastProgressPct + 2
        ) {
          lastProgressEmitMs = nowMs;
          lastProgressShot = i;
          lastProgressPct = pct;
          onProgress?.({
            currentShot: i + 1,
            totalShots,
            percent: pct,
            status: `Đang kết xuất cảnh ${i + 1}/${totalShots}...`,
          });
        }
        nextFrameAtMs += frameIntervalMs;
        const sleepMs = Math.max(8, Math.round(nextFrameAtMs - performance.now()));
        if (nextFrameAtMs < performance.now() - frameIntervalMs * 2) {
          nextFrameAtMs = performance.now();
        }
        await new Promise((r) => window.setTimeout(r, sleepMs));
      }
    }

    // Hold final frame briefly so video tail closes cleanly
    onProgress?.({
      currentShot: totalShots,
      totalShots,
      percent: 99,
      status: 'Đang hoàn tất đóng gói tệp video...',
    });
    const lastFrame = frames[frames.length - 1];
    drawFrameAt(frames.length - 1, lastFrame.effectiveSec * 1000);
    flushVideoFrame();
    await new Promise((r) => window.setTimeout(r, 220));

    // Flush final chunk & wait for onstop BEFORE tearing down tracks / AudioContext
    if (recorder.state === 'recording') {
      try {
        recorder.requestData();
      } catch {
        // ignore if unsupported
      }
      recorder.stop();
    }

    const blob = await stopPromise;
    cleanupMedia();

    if (!blob || blob.size === 0) {
      throw new Error('Tệp video kết xuất bị rỗng (0 byte). Hãy thử tắt tăng tốc phần cứng trong trình duyệt, giảm bớt tab hoặc mở trực tiếp bằng Chrome/Edge.');
    }

    const ext = blob.type.includes('mp4') ? 'mp4' : chosenExt;
    const filename = `${slugify(project.title || 'phan-canh-vn')}-animatic.${ext}`;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);

    onProgress?.({
      currentShot: totalShots,
      totalShots,
      percent: 100,
      status: 'Hoàn tất xuất video!',
    });

    return {
      ext,
      filename,
      warning: warnings.length > 0 ? warnings.join(' ') : undefined,
    };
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
