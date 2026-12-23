import {
  BubbleElement,
  CanvasElement,
  CharacterElement,
  CueVoiceProfile,
  ImageElement,
  LineType,
  PiperVietnameseVoiceId,
  Project,
  Shot,
  ShotScriptLine,
  StickMouthViseme,
} from '../types/storyboard';
import { NARRATOR_AVATAR_TARGET_ID } from '../types/mouthRig';
import { resolveCharacterParts } from '../data/characterParts';

export interface VisemeKeyframe {
  atMs: number;
  viseme: StickMouthViseme;
}

export interface AudioRmsEnvelope {
  /** Sampling frame step in ms (default ~33ms = 30fps). */
  frameMs: number;
  /** RMS values per frame (linear 0..1). */
  values: number[];
  /** Peak RMS across the buffer (used for adaptive silence threshold). */
  peak: number;
}

export interface LipSyncCue {
  id: string;
  lineId?: string;
  source: 'script' | 'bubble';
  role: 'dialogue' | 'narration';
  lineType?: LineType;
  speaker: string;
  text: string;
  targetElementId?: string;
  targetElementName?: string;
  mouthPackOverrideId?: string;
  lipSyncEnabled?: boolean;
  startMs: number;
  endMs: number;
  speechRate?: number;
  voiceProfile?: CueVoiceProfile;
  voiceId?: PiperVietnameseVoiceId;
  speakerId?: number;
  keyframes: VisemeKeyframe[];
}

export const NARRATION_TO_DIALOGUE_PAUSE_MS = 650;
export const NARRATION_TO_NARRATION_PAUSE_MS = 280;
export const DIALOGUE_TO_DIALOGUE_PAUSE_MS = 280;

export interface ShotSpeechPlanOptions {
  includeNarration?: boolean;
  includeDialogue?: boolean;
  /** Optional real WAV duration overrides in ms keyed by cue.id (before speechRate scaling) */
  lineDurationOverrides?: Record<string, number>;
  /** Optional precomputed RMS audio envelopes keyed by cue.id for silence/breath-accurate mouth closure */
  rmsEnvelopes?: Record<string, AudioRmsEnvelope>;
}

export interface ShotLipSyncPlan {
  shotId: string;
  cues: LipSyncCue[];
  totalSpeechMs: number;
  recommendedDurationSec: number;
  currentDurationSec: number;
  needsExtend: boolean;
}

export interface LipSyncFrameState {
  visemes: Record<string, StickMouthViseme>;
  packOverrides: Record<string, string>;
}

function normText(s: string): string {
  return (s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

const FEMALE_HINTS = [
  'nu',
  'co',
  'chi',
  'me',
  'ba',
  'em gai',
  'be gai',
  'nang',
  'lan',
  'mai',
  'linh',
  'hoa',
  'huong',
  'thao',
  'trang',
  'vy',
  'nhi',
  'ngoc',
  'trixcy',
  'luna',
  'maya',
  'mina',
];

const KID_HINTS = ['be', 'con', 'nhoc', 'em be', 'thieu nhi', 'tre con', 'hoc sinh', 'ty', 'teo', 'niko'];

/**
 * Returns elements eligible for lip-sync on a shot:
 * all visible CharacterElements + any visible ImageElement that has a configured mouth anchor.
 */
export function getLipSyncEligibleElements(
  shot: Shot,
  project: Project
): Array<CharacterElement | ImageElement> {
  const configs = project.characterMouthConfigs;
  return shot.elements.filter((el): el is CharacterElement | ImageElement => {
    if (el.hidden) return false;
    if (el.type === 'character') return true;
    if (el.type === 'image') {
      if (configs && Boolean(configs[el.id])) return true;
      if (el.characterPackId === 'meo-map' && el.lipSyncEnabled !== false) return true;
    }
    return false;
  });
}

function findElementByIdOrName(
  shot: Shot,
  project: Project,
  id: string | undefined
): CanvasElement | undefined {
  if (!id) return undefined;
  return shot.elements.find((el) => el.id === id && !el.hidden) || undefined;
}

/**
 * Matches a script speaker name (or speech bubble) to a CharacterElement (or rigged ImageElement) on the shot canvas.
 */
export function matchSpeakerToCharacterId(
  speaker: string,
  lineText: string,
  shot: Shot,
  project: Project,
  speakerOrderIdx = 0
): CharacterElement | ImageElement | undefined {
  const eligible = getLipSyncEligibleElements(shot, project);
  if (eligible.length === 0) return undefined;
  if (eligible.length === 1) return eligible[0];

  const chars = eligible.filter((el): el is CharacterElement => el.type === 'character');
  const ns = normText(speaker);

  if (ns) {
    // 1. Direct name match across characters & rigged images
    const direct = eligible.find((c) => {
      const nc = normText(c.name);
      return nc === ns || nc.includes(ns) || ns.includes(nc);
    });
    if (direct) return direct;

    // 2. Match via Story Bible character entry
    const bibleMatch = project.bibleEntries.find(
      (b) => b.kind === 'character' && (normText(b.name) === ns || normText(b.name).includes(ns))
    );
    if (bibleMatch?.characterId) {
      const byCharId = chars.find((c) => c.characterId === bibleMatch.characterId);
      if (byCharId) return byCharId;
    }

    // 3. Match Vietnamese gender / kid hints (bow vs no-bow, kid vs adult)
    const hintsFemale = FEMALE_HINTS.some((h) => ns.split(/\s+/).includes(h) || ns.includes(h));
    const hintsKid = KID_HINTS.some((h) => ns.split(/\s+/).includes(h) || ns.includes(h));
    const hintMatch = chars.find((c) => {
      const p = resolveCharacterParts(c.characterId, c.pose, c.expression, c.parts);
      if (hintsKid && Boolean(p.isKid) !== true) return false;
      if (hintsFemale) return Boolean(p.hasBow);
      return false;
    });
    if (hintMatch) return hintMatch;
  }

  // 4. Match speech bubble proximity if text matches a bubble in the shot
  const nt = normText(lineText);
  if (nt) {
    const matchingBubble = shot.elements.find(
      (el): el is BubbleElement =>
        el.type === 'bubble' &&
        !el.hidden &&
        el.bubble !== 'thought' &&
        normText(el.text).length > 0 &&
        (normText(el.text).includes(nt.slice(0, 14)) || nt.includes(normText(el.text).slice(0, 14)))
    );
    if (matchingBubble) {
      const tailX =
        matchingBubble.tailSide === 'left'
          ? matchingBubble.x + matchingBubble.width * 0.25
          : matchingBubble.tailSide === 'right'
            ? matchingBubble.x + matchingBubble.width * 0.75
            : matchingBubble.x + matchingBubble.width * 0.5;
      let nearest = eligible[0];
      let bestDist = Infinity;
      for (const ch of eligible) {
        const cx = ch.x + ch.width / 2;
        const dist = Math.abs(cx - tailX);
        if (dist < bestDist) {
          bestDist = dist;
          nearest = ch;
        }
      }
      return nearest;
    }
  }

  // 5. Fallback round-robin across eligible speakers on canvas
  return eligible[speakerOrderIdx % eligible.length];
}

/**
 * Classifies a Vietnamese word into onset / peak / coda visemes across all 8 VisemeKey shapes:
 * closed | slight | open | wide | round | bite_fv | dental | surprised
 */
function classifyWordVisemes(
  rawWord: string,
  hasExclaim = false
): {
  onset: StickMouthViseme | null;
  peak: StickMouthViseme;
  coda: StickMouthViseme;
} {
  const w = normText(rawWord).replace(/[^a-z0-9]/g, '');
  if (!w) return { onset: null, peak: 'slight', coda: 'closed' };

  // Onset consonant shape
  let onset: StickMouthViseme | null = null;
  if (/^(ph|f|v)/.test(w)) {
    onset = 'bite_fv';
  } else if (/^(m|b|p)/.test(w)) {
    onset = 'closed';
  } else if (/^(th|tr|ch|gi|s|x|t|d|z)/.test(w)) {
    onset = 'dental';
  }

  // Vowel peak shape
  let peak: StickMouthViseme = 'open';
  const rawLower = rawWord.toLowerCase();
  if (hasExclaim && /^(o|a|u|oa|oi|ui|ai|troi|wow|ha|oh|ah|oi)/.test(w)) {
    peak = 'surprised';
  } else if (/oo|oa|oe|uy|uo|uoi|oi|o|u/.test(w) || /[ôơóòỏõọúùủũụưứừửữự]/.test(rawLower)) {
    peak = w.length <= 2 && /[ôo]$/.test(rawLower) && hasExclaim ? 'surprised' : 'round';
  } else if (/ai|ao|au|ay|a/.test(w)) {
    peak = w.length >= 3 || /a.*[ngcmtp]$/.test(w) ? 'wide' : 'open';
  } else if (/ie|ye|e|i|y/.test(w)) {
    peak = /[sxztnch]$/.test(w) && w.length >= 3 ? 'dental' : w.length <= 2 ? 'slight' : 'open';
  }

  // Coda consonant shape
  let coda: StickMouthViseme = 'slight';
  if (/(m|p)$/.test(w)) {
    coda = 'closed';
  } else if (/(v|f)$/.test(w)) {
    coda = 'bite_fv';
  } else if (/(t|d|n|s|z|c|ch)$/.test(w)) {
    coda = 'dental';
  }

  return { onset, peak, coda };
}

/**
 * Builds frame-accurate mouth viseme keyframes and natural timing for a line of speech.
 */
function buildLineVisemes(
  text: string,
  startMs: number,
  speechRate = 1
): { endMs: number; keyframes: VisemeKeyframe[] } {
  const rate = Math.max(0.6, Math.min(1.8, Number.isFinite(speechRate) && speechRate > 0 ? speechRate : 1));
  const tokens = text.trim().split(/(\s+|[,.!?;:…]+)/).filter((t) => t.trim().length > 0);
  const keyframes: VisemeKeyframe[] = [{ atMs: startMs, viseme: 'closed' }];
  let cursor = startMs;

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (/^[,.!?;:…]+$/.test(tok)) {
      const pause = Math.round((/[.!?…]/.test(tok) ? 240 : 140) / rate);
      keyframes.push({ atMs: cursor, viseme: 'closed' });
      cursor += pause;
      continue;
    }

    const cleanLen = normText(tok).replace(/[^a-z0-9]/g, '').length;
    if (cleanLen === 0) continue;

    const nextTok = tokens[i + 1] || '';
    const hasExclaim = /[!]/.test(nextTok);

    // Vietnamese syllable timing: ~210–340ms per spoken syllable, scaled by speechRate
    const baseDur = Math.max(210, Math.min(340, 175 + cleanLen * 28));
    const wordDur = Math.max(120, Math.round(baseDur / rate));
    const { onset, peak, coda } = classifyWordVisemes(tok, hasExclaim);

    if (onset) {
      keyframes.push({ atMs: cursor, viseme: onset });
      keyframes.push({ atMs: cursor + Math.round(wordDur * 0.22), viseme: peak });
    } else {
      keyframes.push({ atMs: cursor, viseme: peak });
    }

    keyframes.push({ atMs: cursor + Math.round(wordDur * 0.74), viseme: coda });
    cursor += wordDur;
  }

  keyframes.push({ atMs: cursor, viseme: 'closed' });
  return { endMs: cursor, keyframes };
}

export function estimateVietnameseSpeechMs(text: string, speechRate = 1): number {
  if (!text.trim()) return 0;
  return buildLineVisemes(text, 0, speechRate).endMs;
}

function rescaleVisemesToDuration(
  keyframes: VisemeKeyframe[],
  startMs: number,
  estimatedEndMs: number,
  targetDurationMs: number
): VisemeKeyframe[] {
  const estSpan = Math.max(120, estimatedEndMs - startMs);
  const scale = Math.max(0.25, targetDurationMs / estSpan);
  return keyframes.map((kf) => ({
    viseme: kf.viseme,
    atMs: Math.round(startMs + (kf.atMs - startMs) * scale),
  }));
}

/**
 * Computes an RMS audio energy envelope from a decoded Web Audio API AudioBuffer.
 * Default frameMs = 33ms (~30fps).
 */
export function computeAudioRmsEnvelope(buffer: AudioBuffer, frameMs = 33): AudioRmsEnvelope {
  const stepMs = Math.max(16, Math.min(100, Math.round(frameMs)));
  const sr = buffer.sampleRate;
  const totalSamples = buffer.length;
  const winSize = Math.max(1, Math.round((sr * stepMs) / 1000));
  const numChannels = Math.max(1, buffer.numberOfChannels);

  const channels: Float32Array[] = [];
  for (let c = 0; c < numChannels; c++) {
    channels.push(buffer.getChannelData(c));
  }

  const values: number[] = [];
  let peak = 0;

  for (let offset = 0; offset < totalSamples; offset += winSize) {
    const end = Math.min(totalSamples, offset + winSize);
    const count = end - offset;
    if (count <= 0) break;

    let sumSq = 0;
    for (let i = offset; i < end; i++) {
      let s = 0;
      for (let c = 0; c < numChannels; c++) {
        s += channels[c][i];
      }
      s /= numChannels;
      sumSq += s * s;
    }
    const rms = Math.sqrt(sumSq / count);
    if (rms > peak) peak = rms;
    values.push(rms);
  }

  return { frameMs: stepMs, values, peak };
}

function sampleVisemeAtMs(keyframes: VisemeKeyframe[], ms: number): StickMouthViseme {
  let viseme: StickMouthViseme = 'closed';
  for (let i = 0; i < keyframes.length; i++) {
    if (keyframes[i].atMs <= ms) {
      viseme = keyframes[i].viseme;
    } else {
      break;
    }
  }
  return viseme;
}

/**
 * Modulates phonetic viseme keyframes using a real RMS audio envelope:
 * - Forces 'closed' during true silence / breath pauses
 * - Opens slightly on loud energy spikes where text alone said 'closed'
 * - Filters jittery sub-2-frame flickers (< minHoldMs, default 66ms)
 */
export function applyRmsEnvelopeToKeyframes(
  keyframes: VisemeKeyframe[],
  envelope: AudioRmsEnvelope | undefined,
  startMs: number,
  endMs: number,
  options?: {
    silenceThresholdRatio?: number;
    absFloor?: number;
    minHoldMs?: number;
  }
): VisemeKeyframe[] {
  if (!envelope || envelope.values.length === 0 || envelope.peak <= 0.001) {
    return keyframes;
  }

  const ratio = options?.silenceThresholdRatio ?? 0.14;
  const floor = options?.absFloor ?? 0.015;
  const minHoldMs = options?.minHoldMs ?? 66;
  const threshold = Math.max(floor, envelope.peak * ratio);
  const loudThreshold = Math.max(floor * 2.5, envelope.peak * 0.42);
  const spanMs = Math.max(1, endMs - startMs);
  const frameMs = envelope.frameMs;
  const totalEnvMs = envelope.values.length * frameMs;

  // Step 1: sample combined viseme at each envelope tick mapped into [startMs, endMs]
  const rawFrames: VisemeKeyframe[] = [];
  for (let rel = 0; rel <= spanMs; rel += frameMs) {
    const absMs = startMs + rel;
    const envRatio = rel / spanMs;
    const envIdx = Math.min(
      envelope.values.length - 1,
      Math.max(0, Math.floor((envRatio * totalEnvMs) / frameMs))
    );
    const rms = envelope.values[envIdx] ?? 0;

    if (rms < threshold) {
      rawFrames.push({ atMs: Math.round(absMs), viseme: 'closed' });
    } else {
      let v = sampleVisemeAtMs(keyframes, absMs);
      if (v === 'closed' && rms >= loudThreshold) {
        v = 'slight';
      }
      rawFrames.push({ atMs: Math.round(absMs), viseme: v });
    }
  }

  if (rawFrames.length === 0) return keyframes;

  // Step 2: collapse consecutive duplicate frames into runs
  const runs: Array<{ atMs: number; viseme: StickMouthViseme; durMs: number }> = [];
  for (let i = 0; i < rawFrames.length; i++) {
    const cur = rawFrames[i];
    const nextAt = i < rawFrames.length - 1 ? rawFrames[i + 1].atMs : endMs;
    const dur = Math.max(1, nextAt - cur.atMs);
    const prev = runs[runs.length - 1];
    if (prev && prev.viseme === cur.viseme) {
      prev.durMs += dur;
    } else {
      runs.push({ atMs: cur.atMs, viseme: cur.viseme, durMs: dur });
    }
  }

  // Step 3: debounce sub-2-frame (< minHoldMs) flickers into neighbor state
  const smoothed: VisemeKeyframe[] = [{ atMs: startMs, viseme: 'closed' }];
  for (let i = 0; i < runs.length; i++) {
    const run = runs[i];
    const last = smoothed[smoothed.length - 1];
    if (run.durMs < minHoldMs && i > 0 && i < runs.length - 1) {
      // Absorb ultra-short blip into previous stable shape
      continue;
    }
    if (run.viseme !== last.viseme) {
      smoothed.push({ atMs: run.atMs, viseme: run.viseme });
    }
  }

  const finalFrame = smoothed[smoothed.length - 1];
  if (finalFrame.viseme !== 'closed') {
    smoothed.push({ atMs: endMs, viseme: 'closed' });
  }
  return smoothed;
}

/**
 * Analyzes a shot's script lines (dialogue + optional narration/action/caption) and
 * speech bubbles fallback, assigns speakers to characters/rigged images (or narrator avatar),
 * generates 8-viseme lip-sync keyframes (with optional RMS envelope modulation),
 * and calculates recommended shot duration so speech never gets cut off.
 */
export function buildShotLipSyncPlan(
  shot: Shot,
  project: Project,
  options: ShotSpeechPlanOptions = {}
): ShotLipSyncPlan {
  const eligible = getLipSyncEligibleElements(shot, project);
  const currentDurationSec = shot.properties.duration || 2;
  const includeDialogue = options.includeDialogue ?? (project.ttsReadDialogue ?? true);
  const includeNarration =
    options.includeNarration ??
    Boolean(project.ttsEnabled && (project.ttsReadNarration ?? true));
  const overrides = options.lineDurationOverrides;
  const envelopes = options.rmsEnvelopes;
  const narrator = project.narratorAvatar;

  const isSpokenScriptLine = (ln: ShotScriptLine): boolean => {
    if (!ln.text.trim()) return false;
    if (ln.type === 'dialogue') return includeDialogue;
    if (ln.type === 'action' || ln.type === 'caption' || ln.type === 'lyric') {
      return includeNarration;
    }
    return false;
  };

  const rawScriptLines: ShotScriptLine[] = shot.scriptLines.filter(isSpokenScriptLine);
  // Narration (action / caption / lyric) finishes before character dialogue begins
  const narrationLines = rawScriptLines.filter((ln) => ln.type !== 'dialogue');
  const dialogueLines = rawScriptLines.filter((ln) => ln.type === 'dialogue');
  const scriptLines: ShotScriptLine[] = [...narrationLines, ...dialogueLines];
  const hasDialogueLine = dialogueLines.length > 0;

  const speechBubbles: BubbleElement[] =
    includeDialogue && !hasDialogueLine
      ? shot.elements.filter(
          (el): el is BubbleElement =>
            el.type === 'bubble' && !el.hidden && el.bubble !== 'thought' && el.text.trim().length > 0
        )
      : [];

  const cues: LipSyncCue[] = [];
  const speakerOrderMap = new Map<string, number>();
  let cursorMs = 180; // clean visual lead-in before speech starts

  for (let i = 0; i < scriptLines.length; i++) {
    const line = scriptLines[i];
    const rate = Math.max(0.6, Math.min(1.8, line.speechRate ?? 1));
    const overrideRawMs = overrides?.[line.id];
    const overrideScaledMs =
      overrideRawMs && overrideRawMs > 0 ? Math.max(220, Math.round(overrideRawMs / rate)) : 0;
    const lipEnabled = line.lipSyncEnabled !== false;
    const env = envelopes?.[line.id];

    if (line.type === 'dialogue') {
      const spkKey = normText(line.speaker || `speaker_${i}`);
      if (!speakerOrderMap.has(spkKey)) {
        speakerOrderMap.set(spkKey, speakerOrderMap.size);
      }

      const explicitId = line.targetCharacterId || line.characterElementId;
      const explicitEl = findElementByIdOrName(shot, project, explicitId);
      const matched =
        explicitEl ||
        (explicitId === NARRATOR_AVATAR_TARGET_ID
          ? undefined
          : matchSpeakerToCharacterId(
              line.speaker || '',
              line.text,
              shot,
              project,
              speakerOrderMap.get(spkKey) || 0
            ));

      const isTargetNarrator = explicitId === NARRATOR_AVATAR_TARGET_ID && Boolean(narrator?.enabled);
      const targetId = lipEnabled
        ? isTargetNarrator
          ? NARRATOR_AVATAR_TARGET_ID
          : matched?.id
        : undefined;
      const targetName = lipEnabled
        ? isTargetNarrator
          ? narrator?.label || 'Người dẫn chuyện'
          : matched?.name
        : undefined;

      const { endMs: estEndMs, keyframes: estKeyframes } = buildLineVisemes(line.text, cursorMs, rate);
      const endMs = overrideScaledMs > 0 ? cursorMs + overrideScaledMs : estEndMs;
      let keyframes: VisemeKeyframe[] = [];
      if (lipEnabled && targetId) {
        const baseKfs =
          overrideScaledMs > 0
            ? rescaleVisemesToDuration(estKeyframes, cursorMs, estEndMs, overrideScaledMs)
            : estKeyframes;
        keyframes = env ? applyRmsEnvelopeToKeyframes(baseKfs, env, cursorMs, endMs) : baseKfs;
      }

      cues.push({
        id: line.id,
        lineId: line.id,
        source: 'script',
        role: 'dialogue',
        lineType: line.type,
        speaker: line.speaker?.trim() || targetName || 'Nhân vật',
        text: line.text.trim(),
        targetElementId: targetId,
        targetElementName: targetName,
        mouthPackOverrideId: line.mouthPackOverrideId,
        lipSyncEnabled: lipEnabled,
        startMs: cursorMs,
        endMs,
        speechRate: rate,
        voiceProfile: line.voiceProfile,
        voiceId: line.voiceId,
        speakerId: line.speakerId,
        keyframes,
      });
      cursorMs = endMs + DIALOGUE_TO_DIALOGUE_PAUSE_MS;
    } else {
      // Narration line ('action' | 'caption' | 'lyric'):
      // Only animates a mouth if user manually assigned a character OR enabled narratorAvatar.animateOnNarration.
      const { endMs: estEndMs, keyframes: estKeyframes } = buildLineVisemes(line.text, cursorMs, rate);
      const durMs = overrideScaledMs > 0 ? overrideScaledMs : Math.max(400, estEndMs - cursorMs);
      const endMs = cursorMs + durMs;

      const explicitId = line.targetCharacterId || line.characterElementId;
      const explicitEl = findElementByIdOrName(shot, project, explicitId);

      let targetId: string | undefined;
      let targetName: string | undefined;
      if (lipEnabled) {
        if (explicitEl) {
          targetId = explicitEl.id;
          targetName = explicitEl.name;
        } else if (
          explicitId === NARRATOR_AVATAR_TARGET_ID ||
          (narrator?.enabled && narrator.animateOnNarration)
        ) {
          targetId = NARRATOR_AVATAR_TARGET_ID;
          targetName = narrator?.label || 'Người dẫn chuyện';
        }
      }

      let keyframes: VisemeKeyframe[] = [];
      if (lipEnabled && targetId) {
        const baseKfs =
          overrideScaledMs > 0
            ? rescaleVisemesToDuration(estKeyframes, cursorMs, estEndMs, durMs)
            : estKeyframes;
        keyframes = env ? applyRmsEnvelopeToKeyframes(baseKfs, env, cursorMs, endMs) : baseKfs;
      }

      cues.push({
        id: line.id,
        lineId: line.id,
        source: 'script',
        role: 'narration',
        lineType: line.type,
        speaker: line.type === 'lyric' ? 'Lời ca' : 'Lời dẫn',
        text: line.text.trim(),
        targetElementId: targetId,
        targetElementName: targetName,
        mouthPackOverrideId: line.mouthPackOverrideId,
        lipSyncEnabled: lipEnabled,
        startMs: cursorMs,
        endMs,
        speechRate: rate,
        voiceProfile: line.voiceProfile,
        voiceId: line.voiceId,
        speakerId: line.speakerId,
        keyframes,
      });

      const nextLine = scriptLines[i + 1];
      const hasUpcomingDialogue =
        (nextLine && nextLine.type === 'dialogue') ||
        (!nextLine && speechBubbles.length > 0 && eligible.length > 0);
      cursorMs =
        endMs + (hasUpcomingDialogue ? NARRATION_TO_DIALOGUE_PAUSE_MS : NARRATION_TO_NARRATION_PAUSE_MS);
    }
  }

  if (speechBubbles.length > 0 && eligible.length > 0) {
    for (let i = 0; i < speechBubbles.length; i++) {
      const bub = speechBubbles[i];
      const matched = matchSpeakerToCharacterId('', bub.text, shot, project, i);
      const overrideRawMs = overrides?.[bub.id];
      const env = envelopes?.[bub.id];
      const { endMs: estEndMs, keyframes: estKeyframes } = buildLineVisemes(bub.text, cursorMs);
      const endMs = overrideRawMs && overrideRawMs > 0 ? cursorMs + overrideRawMs : estEndMs;
      const baseKfs =
        overrideRawMs && overrideRawMs > 0
          ? rescaleVisemesToDuration(estKeyframes, cursorMs, estEndMs, overrideRawMs)
          : estKeyframes;
      const keyframes = env ? applyRmsEnvelopeToKeyframes(baseKfs, env, cursorMs, endMs) : baseKfs;

      cues.push({
        id: bub.id,
        source: 'bubble',
        role: 'dialogue',
        speaker: matched?.name || 'Nhân vật',
        text: bub.text.trim(),
        targetElementId: matched?.id,
        targetElementName: matched?.name,
        lipSyncEnabled: true,
        startMs: cursorMs,
        endMs,
        speechRate: 1,
        keyframes,
      });
      cursorMs = endMs + DIALOGUE_TO_DIALOGUE_PAUSE_MS;
    }
  }

  const totalSpeechMs = cues.length > 0 ? cues[cues.length - 1].endMs + 260 : 0;
  // Round up neatly in 0.5s increments (matching VideoView's duration stepper)
  const recommendedDurationSec =
    cues.length > 0
      ? Math.max(1.5, Math.ceil(totalSpeechMs / 500) * 0.5)
      : currentDurationSec;

  return {
    shotId: shot.id,
    cues,
    totalSpeechMs,
    recommendedDurationSec,
    currentDurationSec,
    needsExtend: cues.length > 0 && recommendedDurationSec > currentDurationSec + 0.05,
  };
}

/**
 * Maps real playback elapsed time within a shot to timeline time,
 * compressing gently if user turned off auto-extend on a short shot.
 */
function mapElapsedToPlanTime(
  plan: ShotLipSyncPlan,
  elapsedMs: number,
  effectiveDurationSec: number
): number {
  const durMs = Math.max(300, effectiveDurationSec * 1000);
  if (plan.totalSpeechMs <= 0) return elapsedMs;
  if (durMs >= plan.totalSpeechMs) return elapsedMs;
  return (elapsedMs / durMs) * plan.totalSpeechMs;
}

/**
 * Returns active mouth visemes keyed by targetElementId (element.id or NARRATOR_AVATAR_TARGET_ID)
 * at a given elapsed time in ms.
 */
export function getVisemesAtTime(
  plan: ShotLipSyncPlan,
  elapsedMs: number,
  effectiveDurationSec: number
): Record<string, StickMouthViseme> {
  const out: Record<string, StickMouthViseme> = {};
  if (plan.cues.length === 0) return out;

  const t = mapElapsedToPlanTime(plan, elapsedMs, effectiveDurationSec);

  for (const cue of plan.cues) {
    if (!cue.targetElementId || cue.keyframes.length === 0) continue;
    if (t < cue.startMs || t > cue.endMs) continue;
    out[cue.targetElementId] = sampleVisemeAtMs(cue.keyframes, t);
  }

  return out;
}

/**
 * Returns per-element active MouthPack overrides from the currently speaking cue.
 */
export function getMouthPackOverridesAtTime(
  plan: ShotLipSyncPlan,
  elapsedMs: number,
  effectiveDurationSec: number
): Record<string, string> {
  const out: Record<string, string> = {};
  if (plan.cues.length === 0) return out;

  const t = mapElapsedToPlanTime(plan, elapsedMs, effectiveDurationSec);

  for (const cue of plan.cues) {
    if (!cue.targetElementId || !cue.mouthPackOverrideId) continue;
    if (t < cue.startMs || t > cue.endMs) continue;
    out[cue.targetElementId] = cue.mouthPackOverrideId;
  }

  return out;
}

/**
 * Returns the formatted subtitle string active at the current timestamp in a shot,
 * syncing multi-line dialogue subtitles with the speaking character.
 */
export function getActiveDialogueSubtitle(
  plan: ShotLipSyncPlan,
  shot: Shot,
  elapsedMs: number,
  effectiveDurationSec: number,
  fallbackText: string
): string {
  if (plan.cues.length === 0) return fallbackText;
  const t = mapElapsedToPlanTime(plan, elapsedMs, effectiveDurationSec);

  const active = plan.cues.find((c) => t >= c.startMs - 80 && t <= c.endMs + 180);
  if (!active) {
    if (t < plan.cues[0].startMs) {
      const first = plan.cues[0];
      return first.role === 'dialogue' && first.source === 'script' && first.speaker
        ? `${first.speaker}: ${first.text}`
        : first.text;
    }
    return '';
  }

  return active.role === 'dialogue' && active.source === 'script' && active.speaker
    ? `${active.speaker}: ${active.text}`
    : active.text;
}

export function serializeVisemeMapKey(
  map: Record<string, StickMouthViseme>,
  packOverrides?: Record<string, string>
): string {
  const keys = Object.keys(map).sort();
  if (keys.length === 0) return 'idle';
  return keys
    .map((k) => {
      const ov = packOverrides?.[k];
      return ov ? `${k}:${map[k]}@${ov}` : `${k}:${map[k]}`;
    })
    .join('|');
}

/**
 * Collects every distinct viseme-map state that occurs across a shot's duration
 * so the video exporter can pre-render them once and animate at full 24–30fps.
 */
export function collectPlanVisemeStates(
  plan: ShotLipSyncPlan,
  effectiveDurationSec: number
): Map<string, Record<string, StickMouthViseme>> {
  const states = new Map<string, Record<string, StickMouthViseme>>();
  states.set('idle', {});

  if (plan.cues.length === 0) return states;

  const stepMs = 40;
  const totalMs = Math.max(300, Math.round(effectiveDurationSec * 1000));
  for (let ms = 0; ms <= totalMs; ms += stepMs) {
    const map = getVisemesAtTime(plan, ms, effectiveDurationSec);
    const key = serializeVisemeMapKey(map);
    if (!states.has(key)) {
      states.set(key, map);
    }
  }
  return states;
}

/**
 * Collects every distinct (visemes + packOverrides) frame state across a shot's duration.
 * Used by video exporter so per-line mouthPackOverrideId swaps cleanly mid-shot.
 */
export function collectPlanLipSyncStates(
  plan: ShotLipSyncPlan,
  effectiveDurationSec: number
): Map<string, LipSyncFrameState> {
  const states = new Map<string, LipSyncFrameState>();
  states.set('idle', { visemes: {}, packOverrides: {} });

  if (plan.cues.length === 0) return states;

  const stepMs = 40;
  const totalMs = Math.max(300, Math.round(effectiveDurationSec * 1000));
  for (let ms = 0; ms <= totalMs; ms += stepMs) {
    const visemes = getVisemesAtTime(plan, ms, effectiveDurationSec);
    const packOverrides = getMouthPackOverridesAtTime(plan, ms, effectiveDurationSec);
    const key = serializeVisemeMapKey(visemes, packOverrides);
    if (!states.has(key)) {
      states.set(key, { visemes, packOverrides });
    }
  }
  return states;
}
