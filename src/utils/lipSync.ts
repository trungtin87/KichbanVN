import {
  BubbleElement,
  CharacterElement,
  Project,
  Shot,
  ShotScriptLine,
  StickMouthViseme,
} from '../types/storyboard';
import { resolveCharacterParts } from '../data/characterParts';

export interface VisemeKeyframe {
  atMs: number;
  viseme: StickMouthViseme;
}

export interface LipSyncCue {
  id: string;
  lineId?: string;
  source: 'script' | 'bubble';
  speaker: string;
  text: string;
  targetElementId?: string;
  targetElementName?: string;
  startMs: number;
  endMs: number;
  speechRate?: number;
  keyframes: VisemeKeyframe[];
}

export interface ShotLipSyncPlan {
  shotId: string;
  cues: LipSyncCue[];
  totalSpeechMs: number;
  recommendedDurationSec: number;
  currentDurationSec: number;
  needsExtend: boolean;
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
 * Matches a script speaker name (or speech bubble) to a Stick CharacterElement on the shot canvas.
 */
export function matchSpeakerToCharacterId(
  speaker: string,
  lineText: string,
  shot: Shot,
  project: Project,
  speakerOrderIdx = 0
): CharacterElement | undefined {
  const chars = shot.elements.filter((el): el is CharacterElement => el.type === 'character' && !el.hidden);
  if (chars.length === 0) return undefined;
  if (chars.length === 1) return chars[0];

  const ns = normText(speaker);

  if (ns) {
    // 1. Direct name match on canvas element
    const direct = chars.find((c) => {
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
      let nearest = chars[0];
      let bestDist = Infinity;
      for (const ch of chars) {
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

  // 5. Fallback round-robin across characters on canvas
  return chars[speakerOrderIdx % chars.length];
}

function classifyWordVisemes(rawWord: string): {
  onsetClosed: boolean;
  peak: StickMouthViseme;
  coda: StickMouthViseme;
} {
  const w = normText(rawWord).replace(/[^a-z0-9]/g, '');
  if (!w) return { onsetClosed: false, peak: 'slight', coda: 'closed' };

  const onsetClosed = /^(m|b|p|ph)/.test(w);
  let peak: StickMouthViseme = 'open';
  if (/oo|oa|oe|uy|o|u/.test(w)) {
    peak = 'round';
  } else if (/ai|ao|au|ay|a/.test(w)) {
    peak = w.length >= 3 || /[a].*[ngcmtp]$/.test(w) ? 'wide' : 'open';
  } else if (/ie|ye|e|i|y/.test(w)) {
    peak = w.length <= 2 ? 'slight' : 'open';
  }

  const coda: StickMouthViseme = /(m|p)$/.test(w) ? 'closed' : 'slight';
  return { onsetClosed, peak, coda };
}

/**
 * Builds frame-accurate mouth viseme keyframes and natural timing for a line of dialogue.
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

  for (const tok of tokens) {
    if (/^[,.!?;:…]+$/.test(tok)) {
      const pause = Math.round((/[.!?…]/.test(tok) ? 240 : 140) / rate);
      keyframes.push({ atMs: cursor, viseme: 'closed' });
      cursor += pause;
      continue;
    }

    const cleanLen = normText(tok).replace(/[^a-z0-9]/g, '').length;
    if (cleanLen === 0) continue;

    // Vietnamese syllable timing: ~225–305ms per spoken syllable, scaled by speechRate
    const baseDur = Math.max(210, Math.min(340, 175 + cleanLen * 28));
    const wordDur = Math.max(120, Math.round(baseDur / rate));
    const { onsetClosed, peak, coda } = classifyWordVisemes(tok);

    if (onsetClosed) {
      keyframes.push({ atMs: cursor, viseme: 'closed' });
      keyframes.push({ atMs: cursor + Math.round(wordDur * 0.2), viseme: peak });
    } else {
      keyframes.push({ atMs: cursor, viseme: peak });
    }

    keyframes.push({ atMs: cursor + Math.round(wordDur * 0.72), viseme: coda });
    cursor += wordDur;
  }

  keyframes.push({ atMs: cursor, viseme: 'closed' });
  return { endMs: cursor, keyframes };
}

export function estimateVietnameseSpeechMs(text: string, speechRate = 1): number {
  if (!text.trim()) return 0;
  return buildLineVisemes(text, 0, speechRate).endMs;
}

/**
 * Analyzes a shot's script dialogue lines (and optional speech bubbles fallback),
 * assigns speakers to characters on canvas, generates lip-sync keyframes,
 * and calculates recommended shot duration so speech never gets cut off.
 */
export function buildShotLipSyncPlan(shot: Shot, project: Project): ShotLipSyncPlan {
  const chars = shot.elements.filter((el): el is CharacterElement => el.type === 'character' && !el.hidden);
  const currentDurationSec = shot.properties.duration || 2;

  const dialogueLines: ShotScriptLine[] = shot.scriptLines.filter(
    (l) => l.type === 'dialogue' && l.text.trim().length > 0
  );

  const speechBubbles: BubbleElement[] =
    dialogueLines.length === 0
      ? shot.elements.filter(
          (el): el is BubbleElement =>
            el.type === 'bubble' && !el.hidden && el.bubble !== 'thought' && el.text.trim().length > 0
        )
      : [];

  const cues: LipSyncCue[] = [];
  const speakerOrderMap = new Map<string, number>();
  let cursorMs = 180; // clean visual lead-in before lips start moving

  if (dialogueLines.length > 0) {
    for (let i = 0; i < dialogueLines.length; i++) {
      const line = dialogueLines[i];
      const spkKey = normText(line.speaker || `speaker_${i}`);
      if (!speakerOrderMap.has(spkKey)) {
        speakerOrderMap.set(spkKey, speakerOrderMap.size);
      }

      const explicit = line.characterElementId
        ? chars.find((c) => c.id === line.characterElementId)
        : undefined;
      const matched =
        explicit ||
        matchSpeakerToCharacterId(
          line.speaker || '',
          line.text,
          shot,
          project,
          speakerOrderMap.get(spkKey) || 0
        );

      const rate = line.speechRate ?? 1;
      const { endMs, keyframes } = buildLineVisemes(line.text, cursorMs, rate);
      cues.push({
        id: line.id,
        lineId: line.id,
        source: 'script',
        speaker: line.speaker?.trim() || matched?.name || 'Nhân vật',
        text: line.text.trim(),
        targetElementId: matched?.id,
        targetElementName: matched?.name,
        startMs: cursorMs,
        endMs,
        speechRate: rate,
        keyframes,
      });
      cursorMs = endMs + 240; // brief breath pause between lines
    }
  } else if (speechBubbles.length > 0 && chars.length > 0) {
    for (let i = 0; i < speechBubbles.length; i++) {
      const bub = speechBubbles[i];
      const matched = matchSpeakerToCharacterId('', bub.text, shot, project, i);
      const { endMs, keyframes } = buildLineVisemes(bub.text, cursorMs);
      cues.push({
        id: bub.id,
        source: 'bubble',
        speaker: matched?.name || 'Nhân vật',
        text: bub.text.trim(),
        targetElementId: matched?.id,
        targetElementName: matched?.name,
        startMs: cursorMs,
        endMs,
        keyframes,
      });
      cursorMs = endMs + 220;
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
 * Returns active mouth visemes keyed by CharacterElement.id at a given elapsed time in ms.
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
    if (!cue.targetElementId) continue;
    if (t < cue.startMs || t > cue.endMs) continue;

    let viseme: StickMouthViseme = 'closed';
    for (let i = 0; i < cue.keyframes.length; i++) {
      if (cue.keyframes[i].atMs <= t) {
        viseme = cue.keyframes[i].viseme;
      } else {
        break;
      }
    }
    out[cue.targetElementId] = viseme;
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

  const active =
    plan.cues.find((c) => t >= c.startMs - 80 && t <= c.endMs + 180) ||
    (t < plan.cues[0].startMs ? plan.cues[0] : plan.cues[plan.cues.length - 1]);

  if (!active) return fallbackText;
  return active.source === 'script' && active.speaker
    ? `${active.speaker}: ${active.text}`
    : active.text;
}

export function serializeVisemeMapKey(map: Record<string, StickMouthViseme>): string {
  const keys = Object.keys(map).sort();
  if (keys.length === 0) return 'idle';
  return keys.map((k) => `${k}:${map[k]}`).join('|');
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
