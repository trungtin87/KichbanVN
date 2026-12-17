import * as tts from '@mintplex-labs/piper-tts-web';
import {
  CharacterElement,
  CueVoiceProfile,
  NarrationTone,
  PiperVietnameseVoiceId,
  Project,
  Shot,
} from '../types/storyboard';
import { resolveCharacterParts } from '../data/characterParts';

export interface PiperVoicePreset {
  id: PiperVietnameseVoiceId;
  label: string;
  shortLabel: string;
  gender: 'female' | 'male' | 'neutral';
  quality: string;
  sizeLabel: string;
  sampleRate: number;
  description: string;
}

export const VIETNAMESE_PIPER_VOICES: PiperVoicePreset[] = [
  {
    id: 'vi_VN-vais1000-medium',
    label: 'VAIS-1000 Chuẩn (Nữ · 22kHz)',
    shortLabel: 'VAIS-1000 (Nữ)',
    gender: 'female',
    quality: 'Medium',
    sizeLabel: '~63 MB',
    sampleRate: 22050,
    description: 'Giọng nữ tiếng Việt tự nhiên, rõ thanh điệu nhất — khuyên dùng cho thoại nữ.',
  },
  {
    id: 'vi_VN-25hours_single-low',
    label: 'InfoRe 25h Single (Nam · 16kHz)',
    shortLabel: '25h Single (Nam)',
    gender: 'male',
    quality: 'Low',
    sizeLabel: '~63 MB',
    sampleRate: 16000,
    description: 'Giọng trầm nam tính — phù hợp lời dẫn hoặc nhân vật nam.',
  },
  {
    id: 'vi_VN-vivos-x_low',
    label: 'VIVOS Corpus (Nhẹ · 16kHz)',
    shortLabel: 'VIVOS (Nhẹ)',
    gender: 'neutral',
    quality: 'X-Low',
    sizeLabel: '~60 MB',
    sampleRate: 16000,
    description: 'Phiên bản nhẹ từ tập dữ liệu VIVOS.',
  },
];

export const DEFAULT_VIETNAMESE_VOICE_ID: PiperVietnameseVoiceId = 'vi_VN-vais1000-medium';
export const DEFAULT_FEMALE_VOICE_ID: PiperVietnameseVoiceId = 'vi_VN-vais1000-medium';
export const DEFAULT_MALE_VOICE_ID: PiperVietnameseVoiceId = 'vi_VN-25hours_single-low';
export const DEFAULT_NARRATION_VOICE_ID: PiperVietnameseVoiceId = 'vi_VN-25hours_single-low';

export const VOICE_NUM_SYMBOLS: Record<PiperVietnameseVoiceId, number> = {
  'vi_VN-vais1000-medium': 256,
  'vi_VN-25hours_single-low': 130,
  'vi_VN-vivos-x_low': 130,
};

export interface TtsProgressInfo {
  phase: 'downloading' | 'initializing' | 'synthesizing';
  percent: number;
  detail: string;
}

export interface CachedTtsClip {
  key: string;
  voiceId: PiperVietnameseVoiceId;
  text: string;
  wavBuffer: ArrayBuffer;
  durationMs: number;
  createdAt: number;
}

const TTS_DB_NAME = 'inkboard_tts_cache_db';
const TTS_DB_VERSION = 1;
const TTS_STORE_NAME = 'tts_clips';

function openTtsDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB không khả dụng.'));
      return;
    }
    const req = indexedDB.open(TTS_DB_NAME, TTS_DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(TTS_STORE_NAME)) {
        db.createObjectStore(TTS_STORE_NAME, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Không thể mở bộ nhớ đệm TTS.'));
  });
}

export function normalizeSpeechText(text: string): string {
  return (text || '')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/\r?\n+/g, ' ')
    .replace(/…/g, '...')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[–—]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

export function makeTtsClipKey(voiceId: PiperVietnameseVoiceId, text: string): string {
  return `${voiceId}::${normalizeSpeechText(text)}`;
}

/**
 * Parses WAV header (RIFF/WAVE fmt + data chunk) to determine exact duration in ms.
 */
export function parseWavDurationMs(buffer: ArrayBuffer): number {
  if (!buffer || buffer.byteLength < 44) return 0;
  try {
    const view = new DataView(buffer);
    const byteRate = view.getUint32(28, true);
    const dataSize = view.getUint32(40, true);
    if (byteRate > 0 && dataSize > 0) {
      return Math.max(150, Math.round((dataSize / byteRate) * 1000));
    }
    const sampleRate = view.getUint32(24, true);
    const channels = view.getUint16(22, true) || 1;
    const bits = view.getUint16(34, true) || 16;
    const calcByteRate = sampleRate * channels * (bits / 8);
    const payload = Math.max(0, buffer.byteLength - 44);
    return calcByteRate > 0 ? Math.max(150, Math.round((payload / calcByteRate) * 1000)) : 0;
  } catch {
    return 0;
  }
}

export async function getCachedTtsClip(
  voiceId: PiperVietnameseVoiceId,
  text: string
): Promise<CachedTtsClip | null> {
  const norm = normalizeSpeechText(text);
  if (!norm) return null;
  const key = makeTtsClipKey(voiceId, norm);
  try {
    const db = await openTtsDb();
    return await new Promise<CachedTtsClip | null>((resolve) => {
      const tx = db.transaction(TTS_STORE_NAME, 'readonly');
      const req = tx.objectStore(TTS_STORE_NAME).get(key);
      req.onsuccess = () => resolve((req.result as CachedTtsClip) || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function putCachedTtsClip(clip: CachedTtsClip): Promise<void> {
  try {
    const db = await openTtsDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(TTS_STORE_NAME, 'readwrite');
      tx.objectStore(TTS_STORE_NAME).put(clip);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore cache write errors
  }
}

export async function listAllCachedTtsClips(): Promise<CachedTtsClip[]> {
  try {
    const db = await openTtsDb();
    return await new Promise<CachedTtsClip[]>((resolve) => {
      const tx = db.transaction(TTS_STORE_NAME, 'readonly');
      const req = tx.objectStore(TTS_STORE_NAME).getAll();
      req.onsuccess = () => resolve((req.result as CachedTtsClip[]) || []);
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export async function clearCachedTtsClips(): Promise<void> {
  try {
    const db = await openTtsDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(TTS_STORE_NAME, 'readwrite');
      tx.objectStore(TTS_STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore
  }
}

export function getPiperWasmPaths(): {
  onnxWasm: string;
  piperData: string;
  piperWasm: string;
} {
  const onnxUrl =
    typeof window !== 'undefined'
      ? new URL('wasm/ort/', window.location.href).href
      : './wasm/ort/';
  return {
    onnxWasm: onnxUrl,
    piperData: `${tts.WASM_BASE}.data`,
    piperWasm: `${tts.WASM_BASE}.wasm`,
  };
}

let ttsQueue: Promise<unknown> = Promise.resolve();

function enqueueTtsTask<T>(fn: () => Promise<T>): Promise<T> {
  const run = ttsQueue.then(fn, fn);
  ttsQueue = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

/**
 * Older Piper Vietnamese ONNX checkpoints (25hours_single-low, vivos-x_low) only have
 * 130 embedding symbols [0..129], while @mintplex-labs/piper-tts-web's universal
 * piper_phonemize WASM emits IDs 130..153 (tone markers '1'..'6' and IPA diacritics like 142).
 * Filtering out-of-range IDs and collapsing consecutive 0-pad tokens prevents ONNX Gather
 * out-of-bounds crashes and matches native Piper behavior for unsupported phoneme symbols.
 */
export function sanitizePhonemeIdSequence(
  rawIds: ArrayLike<number | bigint>,
  maxSymbols: number
): { ids: number[]; modified: boolean } {
  const limit = Math.max(3, Math.floor(maxSymbols));
  let hasInvalid = false;
  for (let i = 0; i < rawIds.length; i++) {
    const val = Number(rawIds[i]);
    if (!Number.isFinite(val) || val < 0 || val >= limit) {
      hasInvalid = true;
      break;
    }
  }
  if (!hasInvalid) {
    return { ids: [], modified: false };
  }

  const filtered: number[] = [];
  for (let i = 0; i < rawIds.length; i++) {
    const val = Number(rawIds[i]);
    if (!Number.isFinite(val) || val < 0 || val >= limit) {
      continue;
    }
    if (val === 0 && filtered.length > 0 && filtered[filtered.length - 1] === 0) {
      continue;
    }
    filtered.push(val);
  }

  if (filtered.length === 0) {
    filtered.push(1, 0, 2);
  } else if (filtered.length === 1) {
    filtered.push(0, 2);
  }
  return { ids: filtered, modified: true };
}

let activeExpectedNumSymbols = 256;
const sessionNumSymbolsMap = new WeakMap<object, number>();

async function resolveVoiceNumSymbols(voiceId: PiperVietnameseVoiceId): Promise<number> {
  const fallback = VOICE_NUM_SYMBOLS[voiceId] ?? 130;
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.getDirectory) {
      const root = await navigator.storage.getDirectory();
      const dir = await root.getDirectoryHandle('piper');
      const file = await dir.getFileHandle(`${voiceId}.onnx.json`);
      const blob = await file.getFile();
      const cfg = JSON.parse(await blob.text()) as { num_symbols?: number };
      if (typeof cfg?.num_symbols === 'number' && cfg.num_symbols > 0) {
        return cfg.num_symbols;
      }
    }
  } catch {
    // Model config may not be in OPFS yet before first download; fallback is exact.
  }
  return fallback;
}

interface OrtTensorLike {
  type?: string;
  data?: ArrayLike<number | bigint>;
  dims?: readonly number[];
  constructor: new (
    type: string,
    data: BigInt64Array | ArrayLike<number>,
    dims?: readonly number[]
  ) => OrtTensorLike;
}

type OrtFeedsLike = Record<string, OrtTensorLike | unknown>;

function buildSanitizedPiperFeeds(
  feeds: OrtFeedsLike,
  maxSymbols: number,
  FallbackTensorCtor?: OrtTensorLike['constructor']
): { feeds: OrtFeedsLike; modified: boolean } {
  const inputTensor = feeds?.input as OrtTensorLike | undefined;
  if (!inputTensor || inputTensor.type !== 'int64' || !inputTensor.data) {
    return { feeds, modified: false };
  }

  const { ids, modified } = sanitizePhonemeIdSequence(inputTensor.data, maxSymbols);
  if (!modified) {
    return { feeds, modified: false };
  }

  const TensorCtor = inputTensor.constructor || FallbackTensorCtor;
  if (!TensorCtor) {
    return { feeds, modified: false };
  }

  const nextInputData = BigInt64Array.from(ids, (n) => BigInt(n));
  const nextInputTensor = new TensorCtor('int64', nextInputData, [1, ids.length]);

  const nextFeeds: OrtFeedsLike = {
    ...feeds,
    input: nextInputTensor,
  };

  const lengthsTensor = feeds.input_lengths as OrtTensorLike | undefined;
  if (lengthsTensor && lengthsTensor.type === 'int64') {
    const LengthsCtor = lengthsTensor.constructor || TensorCtor;
    const dims = Array.isArray(lengthsTensor.dims) && lengthsTensor.dims.length > 0 ? lengthsTensor.dims : [1];
    nextFeeds.input_lengths = new LengthsCtor('int64', BigInt64Array.from([BigInt(ids.length)]), dims);
  }

  return { feeds: nextFeeds, modified: true };
}

interface OrtInferenceSessionCtor {
  create: (...args: unknown[]) => Promise<object>;
  prototype?: {
    run: (feeds: OrtFeedsLike, ...rest: unknown[]) => Promise<unknown>;
    __piperPhonemeGuarded?: boolean;
  };
}

interface OrtModuleShape {
  default?: OrtModuleShape;
  InferenceSession?: OrtInferenceSessionCtor;
  Tensor?: OrtTensorLike['constructor'];
}

async function ensureOrtPhonemeGuard(): Promise<void> {
  const ortModule = (await import('onnxruntime-web/wasm')) as unknown as OrtModuleShape;
  const ort = ortModule.default || ortModule;
  const InferenceSession = ort?.InferenceSession;
  if (!InferenceSession?.prototype || InferenceSession.prototype.__piperPhonemeGuarded) {
    return;
  }

  InferenceSession.prototype.__piperPhonemeGuarded = true;

  const origCreate = InferenceSession.create;
  InferenceSession.create = async function (...args: unknown[]) {
    const expectedSymbols = activeExpectedNumSymbols;
    const session = await origCreate.apply(this, args);
    if (session && typeof session === 'object') {
      sessionNumSymbolsMap.set(session, expectedSymbols);
    }
    return session;
  };

  const origRun = InferenceSession.prototype.run;
  InferenceSession.prototype.run = async function (feeds: OrtFeedsLike, ...rest: unknown[]) {
    const maxSymbols = sessionNumSymbolsMap.get(this) ?? activeExpectedNumSymbols;
    const sanitized = buildSanitizedPiperFeeds(feeds, maxSymbols, ort.Tensor);
    try {
      return await origRun.call(this, sanitized.feeds, ...rest);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const match = msg.match(/within the inclusive range \[-\d+,(\d+)\]/);
      if (match) {
        const inferredMax = Number(match[1]) + 1;
        if (Number.isFinite(inferredMax) && inferredMax >= 3 && inferredMax < maxSymbols) {
          sessionNumSymbolsMap.set(this, inferredMax);
          const retried = buildSanitizedPiperFeeds(feeds, inferredMax, ort.Tensor);
          if (retried.modified) {
            return await origRun.call(this, retried.feeds, ...rest);
          }
        }
      }
      throw err;
    }
  };
}

export async function getStoredPiperVoices(): Promise<PiperVietnameseVoiceId[]> {
  try {
    const keys = await tts.stored();
    const valid = new Set<string>(VIETNAMESE_PIPER_VOICES.map((v) => v.id));
    return keys.filter((k): k is PiperVietnameseVoiceId => valid.has(k));
  } catch {
    return [];
  }
}

export async function downloadPiperVoice(
  voiceId: PiperVietnameseVoiceId,
  onProgress?: (info: TtsProgressInfo) => void
): Promise<void> {
  await enqueueTtsTask(async () => {
    onProgress?.({
      phase: 'downloading',
      percent: 0,
      detail: `Đang tải mô hình giọng đọc ${voiceId}...`,
    });
    await tts.download(voiceId, (p) => {
      const pct = p.total > 0 ? Math.min(99, Math.round((p.loaded / p.total) * 100)) : 50;
      onProgress?.({
        phase: 'downloading',
        percent: pct,
        detail: `Đang tải dữ liệu giọng đọc (${pct}%)...`,
      });
    });
    onProgress?.({
      phase: 'downloading',
      percent: 100,
      detail: `Đã lưu mô hình ${voiceId} vào bộ nhớ trình duyệt.`,
    });
  });
}

export async function removePiperVoice(voiceId: PiperVietnameseVoiceId): Promise<void> {
  await enqueueTtsTask(async () => {
    if (tts.TtsSession._instance?.voiceId === voiceId) {
      tts.TtsSession._instance = null;
    }
    await tts.remove(voiceId);
  });
}

async function getOrCreateSession(
  voiceId: PiperVietnameseVoiceId,
  onProgress?: (info: TtsProgressInfo) => void
): Promise<tts.TtsSession> {
  await ensureOrtPhonemeGuard();
  activeExpectedNumSymbols = await resolveVoiceNumSymbols(voiceId);

  const wasmPaths = getPiperWasmPaths();
  tts.TtsSession.WASM_LOCATIONS = wasmPaths;

  // Fix piper-tts-web singleton quirk: reset instance whenever switching voiceId
  if (tts.TtsSession._instance && tts.TtsSession._instance.voiceId !== voiceId) {
    tts.TtsSession._instance = null;
  }

  try {
    const session = await tts.TtsSession.create({
      voiceId,
      wasmPaths,
      progress: (p) => {
        if (p.url === tts.INFERENCE_PROGRESS_URL) {
          const pct = p.total > 0 ? Math.round((p.loaded / p.total) * 100) : 50;
          onProgress?.({
            phase: 'synthesizing',
            percent: pct,
            detail: `Đang tổng hợp giọng đọc WASM (${p.loaded}/${p.total})...`,
          });
        } else if (p.total > 0) {
          const pct = Math.min(99, Math.round((p.loaded / p.total) * 100));
          onProgress?.({
            phase: 'downloading',
            percent: pct,
            detail: `Đang tải mô hình giọng đọc (${pct}%)...`,
          });
        }
      },
    });
    // Refresh expected num_symbols after TtsSession.create finishes downloading/caching config
    activeExpectedNumSymbols = await resolveVoiceNumSymbols(voiceId);
    return session;
  } catch (err) {
    tts.TtsSession._instance = null;
    throw err;
  }
}

/**
 * Synthesizes a single line of Vietnamese text (narration or dialogue) with local Piper WASM
 * and caches the resulting WAV buffer inside IndexedDB for instant offline replay & video export.
 */
export async function synthesizeVietnameseLine(
  text: string,
  voiceId: PiperVietnameseVoiceId = DEFAULT_VIETNAMESE_VOICE_ID,
  onProgress?: (info: TtsProgressInfo) => void
): Promise<CachedTtsClip | null> {
  const norm = normalizeSpeechText(text);
  // Skip strings that contain no speakable alphanumeric/Vietnamese letters
  if (!norm || !/[0-9A-Za-zÀ-ỹ]/i.test(norm)) return null;

  const existing = await getCachedTtsClip(voiceId, norm);
  if (existing && existing.wavBuffer.byteLength > 44) {
    return existing;
  }

  return enqueueTtsTask(async () => {
    const recheck = await getCachedTtsClip(voiceId, norm);
    if (recheck && recheck.wavBuffer.byteLength > 44) {
      return recheck;
    }

    onProgress?.({
      phase: 'initializing',
      percent: 10,
      detail: 'Đang nạp bộ phát âm & mô hình Piper WASM...',
    });
    const session = await getOrCreateSession(voiceId, onProgress);

    onProgress?.({
      phase: 'synthesizing',
      percent: 60,
      detail: `Đang đọc: "${norm.slice(0, 36)}${norm.length > 36 ? '...' : ''}"`,
    });
    const wavBlob = await session.predict(norm);
    const wavBuffer = await wavBlob.arrayBuffer();
    const durationMs = parseWavDurationMs(wavBuffer);

    const clip: CachedTtsClip = {
      key: makeTtsClipKey(voiceId, norm),
      voiceId,
      text: norm,
      wavBuffer,
      durationMs: Math.max(250, durationMs),
      createdAt: Date.now(),
    };
    await putCachedTtsClip(clip);
    return clip;
  });
}

const SPEAKER_FEMALE_HINTS = [
  'nu', 'co', 'chi', 'me', 'ba', 'em gai', 'be gai', 'nang',
  'lan', 'mai', 'linh', 'hoa', 'huong', 'thao', 'trang', 'vy', 'nhi', 'ngoc', 'trixcy', 'luna', 'maya', 'mina',
];
const SPEAKER_MALE_HINTS = [
  'nam', 'anh', 'ong', 'chu', 'bo', 'cha', 'cau', 'thay', 'trai', 'be trai', 'minh', 'huy', 'tuan', 'hung', 'duc', 'khang', 'long',
];
const SPEAKER_KID_HINTS = ['be', 'con', 'nhoc', 'em be', 'thieu nhi', 'tre con', 'hoc sinh', 'ty', 'teo', 'niko'];

function normSpeaker(s: string): string {
  return (s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

export interface CueVoiceInput {
  role: 'dialogue' | 'narration';
  source: 'script' | 'bubble';
  speaker?: string;
  targetElementId?: string;
  voiceProfile?: CueVoiceProfile;
  voiceId?: PiperVietnameseVoiceId;
}

export interface ResolvedCueVoice {
  profile: 'narration' | 'female' | 'male' | 'kid';
  voiceId: PiperVietnameseVoiceId;
  detuneCents: number;
  profileLabel: string;
  voiceShortLabel: string;
}

export function resolveCueProfile(
  cue: CueVoiceInput,
  shot: Shot
): 'narration' | 'female' | 'male' | 'kid' {
  if (cue.voiceProfile && cue.voiceProfile !== 'auto') {
    return cue.voiceProfile;
  }
  if (cue.role === 'narration') {
    return 'narration';
  }

  if (cue.targetElementId) {
    const ch = shot.elements.find(
      (el): el is CharacterElement => el.type === 'character' && el.id === cue.targetElementId
    );
    if (ch) {
      const parts = resolveCharacterParts(ch.characterId, ch.pose, ch.expression, ch.parts);
      if (parts.isKid) return 'kid';
      return parts.hasBow ? 'female' : 'male';
    }
  }

  const ns = normSpeaker(cue.speaker || '');
  if (ns) {
    const tokens = ns.split(/\s+/);
    if (SPEAKER_KID_HINTS.some((h) => tokens.includes(h) || ns.includes(h))) return 'kid';
    if (SPEAKER_FEMALE_HINTS.some((h) => tokens.includes(h) || ns.includes(h))) return 'female';
    if (SPEAKER_MALE_HINTS.some((h) => tokens.includes(h) || ns.includes(h))) return 'male';
  }

  return 'female';
}

export function getProjectVoiceSettings(project: Project): {
  narrationVoiceId: PiperVietnameseVoiceId;
  femaleVoiceId: PiperVietnameseVoiceId;
  maleVoiceId: PiperVietnameseVoiceId;
  narrationTone: NarrationTone;
} {
  return {
    narrationVoiceId: project.ttsNarrationVoiceId || DEFAULT_NARRATION_VOICE_ID,
    femaleVoiceId: project.ttsFemaleVoiceId || project.ttsVoiceId || DEFAULT_FEMALE_VOICE_ID,
    maleVoiceId: project.ttsMaleVoiceId || DEFAULT_MALE_VOICE_ID,
    narrationTone: project.ttsNarrationTone || 'warm',
  };
}

/**
 * Resolves the exact Piper ONNX model and pitch/tone detune for a cue,
 * cleanly separating Narration vs Male Dialogue vs Female Dialogue vs Kid.
 */
export function resolveCueVoiceConfig(
  cue: CueVoiceInput,
  shot: Shot,
  project: Project
): ResolvedCueVoice {
  const profile = resolveCueProfile(cue, shot);
  const settings = getProjectVoiceSettings(project);

  const voiceId: PiperVietnameseVoiceId =
    cue.voiceId ||
    (profile === 'narration'
      ? settings.narrationVoiceId
      : profile === 'male'
        ? settings.maleVoiceId
        : settings.femaleVoiceId);

  const preset = VIETNAMESE_PIPER_VOICES.find((v) => v.id === voiceId);
  const isMaleBaseModel = preset?.gender === 'male';

  let detuneCents = 0;
  if (profile === 'narration') {
    if (settings.narrationTone === 'deep') {
      detuneCents = isMaleBaseModel ? -75 : -130;
    } else if (settings.narrationTone === 'steady') {
      detuneCents = 0;
    } else {
      detuneCents = isMaleBaseModel ? -20 : -55;
    }
  } else if (profile === 'male') {
    detuneCents = isMaleBaseModel ? 0 : -175;
  } else if (profile === 'female') {
    detuneCents = isMaleBaseModel ? 210 : 0;
  } else if (profile === 'kid') {
    detuneCents = isMaleBaseModel ? 310 : 210;
  }

  const profileLabel =
    profile === 'narration'
      ? 'Lời dẫn'
      : profile === 'male'
        ? 'Giọng Nam'
        : profile === 'kid'
          ? 'Trẻ em'
          : 'Giọng Nữ';

  return {
    profile,
    voiceId,
    detuneCents,
    profileLabel,
    voiceShortLabel: preset?.shortLabel || voiceId,
  };
}

/**
 * Returns subtle Web Audio detune (in cents) so dialogue speakers (male / female / kid)
 * and narration sound distinct even when sharing one downloaded Piper ONNX model.
 */
export function computeCueDetuneCents(
  source: 'script' | 'bubble',
  lineType: 'narration' | 'dialogue',
  shot: Shot,
  targetElementId?: string
): number {
  if (lineType === 'narration') return -40; // slightly steadier/warmer narrator tone
  if (!targetElementId) return 0;
  const ch = shot.elements.find(
    (el): el is CharacterElement => el.type === 'character' && el.id === targetElementId
  );
  if (!ch) return 0;
  const parts = resolveCharacterParts(ch.characterId, ch.pose, ch.expression, ch.parts);
  if (parts.isKid) return parts.hasBow ? 230 : 170;
  if (parts.hasBow) return 75;
  return -140;
}
