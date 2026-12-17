import { NarrationTone, PiperVietnameseVoiceId, Project, Shot } from '../types/storyboard';
import { getShotPrimaryText, slugify } from './export';
import { buildShotSvgString } from './vectorExport';
import {
  buildShotLipSyncPlan,
  collectPlanVisemeStates,
  getActiveDialogueSubtitle,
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
  startTimelineMs: number;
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

  // Step 0: Synthesize or read cached local Piper WASM voice clips for narration + dialogue
  const lineDurationOverrides: Record<string, number> = {};
  const ttsRawBuffers = new Map<string, ArrayBuffer>();

  const cueJobs: { cue: LipSyncCue; voiceId: PiperVietnameseVoiceId }[] = [];
  if (enableTtsVoice && ttsVolume > 0) {
    for (const s of shots) {
      const prePlan = buildShotLipSyncPlan(s, effectiveProject, {
        includeNarration: ttsReadNarration,
        includeDialogue: ttsReadDialogue,
      });
      for (const cue of prePlan.cues) {
        const resolved = resolveCueVoiceConfig(cue, s, effectiveProject);
        cueJobs.push({ cue, voiceId: resolved.voiceId });
      }
    }

    for (let idx = 0; idx < cueJobs.length; idx++) {
      if (signal?.aborted) throw new Error('Đã hủy xuất video.');
      const { cue, voiceId } = cueJobs[idx];
      onProgress?.({
        currentShot: 1,
        totalShots,
        percent: Math.round(((idx + 1) / Math.max(1, cueJobs.length)) * 18),
        status: `Đang tổng hợp giọng đọc WASM (${idx + 1}/${cueJobs.length})...`,
      });
      const clip = await synthesizeVietnameseLine(cue.text, voiceId);
      if (clip) {
        lineDurationOverrides[cue.id] = clip.durationMs;
        ttsRawBuffers.set(makeTtsClipKey(voiceId, cue.text), clip.wavBuffer);
      }
    }
  }

  // Decode optional background music and synthesized TTS clips via Web Audio API
  let audioCtx: AudioContext | null = null;
  let audioBuffer: AudioBuffer | null = null;
  const decodedTtsBuffers = new Map<string, AudioBuffer>();
  const wantsBgAudio = Boolean(audioTrackBlob && !audioMuted && audioVolume > 0);
  const wantsTtsAudio = Boolean(enableTtsVoice && ttsVolume > 0 && ttsRawBuffers.size > 0);

  if (wantsBgAudio || wantsTtsAudio) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      audioCtx = new AudioCtx();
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
        for (const { cue, voiceId } of cueJobs) {
          const decoded = decodedTtsBuffers.get(makeTtsClipKey(voiceId, cue.text));
          if (decoded) {
            lineDurationOverrides[cue.id] = Math.max(200, Math.round(decoded.duration * 1000));
          }
        }
      }
      if (!audioBuffer && decodedTtsBuffers.size === 0) {
        audioCtx.close().catch(() => {});
        audioCtx = null;
      }
    }
  }

  const hasMuxedAudio = Boolean(audioCtx && (audioBuffer || decodedTtsBuffers.size > 0));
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
    const plan = buildShotLipSyncPlan(shot, project, {
      includeNarration: enableTtsVoice && ttsReadNarration,
      includeDialogue: ttsReadDialogue,
      lineDurationOverrides,
    });
    const effectiveSec = autoExtendDuration
      ? Math.max(shot.properties.duration || 2, plan.recommendedDurationSec)
      : shot.properties.duration || 2;
    const durationMs = Math.max(300, Math.round((effectiveSec * 1000) / speed));

    onProgress?.({
      currentShot: i + 1,
      totalShots,
      percent: basePercent + Math.round((i / totalShots) * prepSpan),
      status:
        enableLipSync && plan.cues.some((c) => c.role === 'dialogue')
          ? `Đang dựng khẩu hình lip-sync cảnh ${i + 1}/${totalShots}...`
          : `Đang chuẩn bị khung hình ${i + 1}/${totalShots}...`,
    });

    const imagesByState = new Map<string, HTMLImageElement>();
    const hasDialogueVisemes = enableLipSync && plan.cues.some((c) => c.role === 'dialogue' && c.keyframes.length > 0);
    if (hasDialogueVisemes) {
      const visemeStates = collectPlanVisemeStates(plan, effectiveSec);
      for (const [stateKey, visemes] of visemeStates.entries()) {
        if (signal?.aborted) {
          if (audioCtx) audioCtx.close().catch(() => {});
          throw new Error('Đã hủy xuất video.');
        }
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
      startTimelineMs: runningTimelineMs,
      fallbackSubtitle: getShotPrimaryText(shot),
      bg: shot.background || '#FFFFFF',
      idleImg,
      imagesByState,
    });
    runningTimelineMs += durationMs;
  }

  if (signal?.aborted) {
    if (audioCtx) audioCtx.close().catch(() => {});
    throw new Error('Đã hủy xuất video.');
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

  const videoStream = canvas.captureStream(fps);
  let bgAudioSource: AudioBufferSourceNode | null = null;
  const scheduledTtsSources: AudioBufferSourceNode[] = [];
  let stream: MediaStream = videoStream;
  let audioStartOffsetSec = 0;

  if (audioCtx && (audioBuffer || decodedTtsBuffers.size > 0)) {
    if (audioCtx.state === 'suspended') {
      await audioCtx.resume().catch(() => {});
    }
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
          const clipKey = makeTtsClipKey(resolved.voiceId, cue.text);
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
      enableLipSync && f.plan.cues.some((c) => c.role === 'dialogue')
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

  try {
    for (let i = 0; i < frames.length; i++) {
      const f = frames[i];
      const shotEndWallMs = renderStartWallMs + f.startTimelineMs + f.durationMs;

      while (performance.now() < shotEndWallMs) {
        if (signal?.aborted) {
          recorder.stop();
          cleanupMedia();
          throw new Error('Đã hủy xuất video.');
        }
        const rawShotElapsed = Math.max(0, performance.now() - (renderStartWallMs + f.startTimelineMs));
        drawFrameAt(f, rawShotElapsed * speed);
        const curElapsed = performance.now() - renderStartWallMs;
        const ratio = Math.min(1, curElapsed / totalDurationMs);
        onProgress?.({
          currentShot: i + 1,
          totalShots,
          percent: Math.min(99, 40 + Math.round(ratio * 59)),
          status: `Đang kết xuất cảnh ${i + 1}/${totalShots}...`,
        });
        await new Promise((r) =>
          window.setTimeout(r, Math.round(1000 / Math.min(fps, 24)))
        );
      }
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
