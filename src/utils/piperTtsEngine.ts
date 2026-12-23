import * as tts from '@mintplex-labs/piper-tts-web';
import {
  CharacterElement,
  CueVoiceProfile,
  NarrationTone,
  PiperVietnameseVoiceId,
  Project,
  Shot,
  TtsInferenceParams,
} from '../types/storyboard';
import { resolveCharacterParts } from '../data/characterParts';
import {
  BASELINE_FALLBACK_VOICE_ID,
  DEFAULT_DIALOGUE_INFERENCE,
  DEFAULT_NARRATION_INFERENCE,
  PiperVoiceManifestEntry,
  VIETNAMESE_VOICE_MANIFEST,
  VOICE_MANIFEST_MAP,
  clampInferenceParams,
  clampSpeakerId,
  getVoiceManifestById,
  normalizeVietnameseNumbersForSpeech,
  validatePiperModelConfig,
} from './ttsVoiceManifest';

export type {
  PiperVoiceManifestEntry,
  PiperConfigValidationResult,
  TtsModelKind,
  TtsSpeakerInfo,
  ValidatedPiperConfig,
} from './ttsVoiceManifest';

export {
  BASELINE_FALLBACK_VOICE_ID,
  DEFAULT_DIALOGUE_INFERENCE,
  DEFAULT_NARRATION_INFERENCE,
  VIETNAMESE_VOICE_MANIFEST,
  VOICE_MANIFEST_MAP,
  clampInferenceParams,
  clampSpeakerId,
  formatBytesCompact,
  getVoiceManifestById,
  getVoiceSpeakers,
  normalizeVietnameseNumbersForSpeech,
  validatePiperModelConfig,
} from './ttsVoiceManifest';

/**
 * Legacy-compatible preset shape derived from the standardized manifest.
 */
export interface PiperVoicePreset {
  id: PiperVietnameseVoiceId;
  label: string;
  shortLabel: string;
  gender: 'female' | 'male' | 'neutral';
  quality: string;
  sizeLabel: string;
  sampleRate: number;
  description: string;
  modelType: PiperVoiceManifestEntry['modelType'];
  isMultiSpeaker: boolean;
  isBaseline: boolean;
  trainingHours?: number;
}

export const VIETNAMESE_PIPER_VOICES: PiperVoicePreset[] = VIETNAMESE_VOICE_MANIFEST.map((v) => ({
  id: v.id,
  label: v.label,
  shortLabel: v.shortLabel,
  gender: v.gender,
  quality: v.quality,
  sizeLabel: v.sizeLabel,
  sampleRate: v.sampleRate,
  description: v.description,
  modelType: v.modelType,
  isMultiSpeaker: v.isMultiSpeaker,
  isBaseline: v.isBaseline,
  trainingHours: v.trainingHours,
}));

// Default to VITS v3 (257h, 5 speakers: female=0 Ngọc Lan, male/narration=2 Quang Huy).
// BASELINE_FALLBACK_VOICE_ID (VAIS-1000) stays intact for automatic runtime fallback on errors.
export const RECOMMENDED_V3_VOICE_ID: PiperVietnameseVoiceId = 'vi_VN-csa-voice-piper-v3-medium';
export const DEFAULT_VIETNAMESE_VOICE_ID: PiperVietnameseVoiceId = RECOMMENDED_V3_VOICE_ID;
export const DEFAULT_FEMALE_VOICE_ID: PiperVietnameseVoiceId = RECOMMENDED_V3_VOICE_ID;
export const DEFAULT_MALE_VOICE_ID: PiperVietnameseVoiceId = RECOMMENDED_V3_VOICE_ID;
export const DEFAULT_NARRATION_VOICE_ID: PiperVietnameseVoiceId = RECOMMENDED_V3_VOICE_ID;

export const TTS_GLOBAL_DEFAULTS_KEY = 'phancanhvn_tts_defaults_v1';

export interface GlobalTtsDefaults {
  narrationVoiceId: PiperVietnameseVoiceId;
  femaleVoiceId: PiperVietnameseVoiceId;
  maleVoiceId: PiperVietnameseVoiceId;
  narrationSpeakerId: number;
  femaleSpeakerId: number;
  maleSpeakerId: number;
  narrationTone: NarrationTone;
  normalizeNumbers: boolean;
  narrationInference: TtsInferenceParams;
  dialogueInference: TtsInferenceParams;
}

export function getBuiltInTtsDefaults(): GlobalTtsDefaults {
  const narrManifest = getVoiceManifestById(DEFAULT_NARRATION_VOICE_ID);
  const femaleManifest = getVoiceManifestById(DEFAULT_FEMALE_VOICE_ID);
  const maleManifest = getVoiceManifestById(DEFAULT_MALE_VOICE_ID);

  return {
    narrationVoiceId: DEFAULT_NARRATION_VOICE_ID,
    femaleVoiceId: DEFAULT_FEMALE_VOICE_ID,
    maleVoiceId: DEFAULT_MALE_VOICE_ID,
    narrationSpeakerId:
      narrManifest.speakers.find((s) => s.gender === 'male')?.id ?? narrManifest.defaultSpeakerId,
    femaleSpeakerId:
      femaleManifest.speakers.find((s) => s.gender === 'female')?.id ??
      femaleManifest.defaultSpeakerId,
    maleSpeakerId:
      maleManifest.speakers.find((s) => s.gender === 'male')?.id ?? maleManifest.defaultSpeakerId,
    narrationTone: 'warm',
    normalizeNumbers: true,
    narrationInference: { ...DEFAULT_NARRATION_INFERENCE },
    dialogueInference: { ...DEFAULT_DIALOGUE_INFERENCE },
  };
}

function sanitizeVoiceId(raw: unknown, fallback: PiperVietnameseVoiceId): PiperVietnameseVoiceId {
  if (typeof raw === 'string' && VIETNAMESE_VOICE_MANIFEST.some((v) => v.id === raw)) {
    return raw as PiperVietnameseVoiceId;
  }
  return fallback;
}

export function loadGlobalTtsDefaults(): GlobalTtsDefaults {
  const base = getBuiltInTtsDefaults();
  if (typeof window === 'undefined') return base;
  try {
    const raw = window.localStorage.getItem(TTS_GLOBAL_DEFAULTS_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<GlobalTtsDefaults>;
    if (!parsed || typeof parsed !== 'object') return base;

    const narrationVoiceId = sanitizeVoiceId(parsed.narrationVoiceId, base.narrationVoiceId);
    const femaleVoiceId = sanitizeVoiceId(parsed.femaleVoiceId, base.femaleVoiceId);
    const maleVoiceId = sanitizeVoiceId(parsed.maleVoiceId, base.maleVoiceId);

    const narrManifest = getVoiceManifestById(narrationVoiceId);
    const femaleManifest = getVoiceManifestById(femaleVoiceId);
    const maleManifest = getVoiceManifestById(maleVoiceId);

    const validTone: NarrationTone =
      parsed.narrationTone === 'warm' ||
      parsed.narrationTone === 'steady' ||
      parsed.narrationTone === 'deep'
        ? parsed.narrationTone
        : base.narrationTone;

    return {
      narrationVoiceId,
      femaleVoiceId,
      maleVoiceId,
      narrationSpeakerId: clampSpeakerId(
        typeof parsed.narrationSpeakerId === 'number'
          ? parsed.narrationSpeakerId
          : narrManifest.speakers.find((s) => s.gender === 'male')?.id ??
              narrManifest.defaultSpeakerId,
        narrManifest
      ),
      femaleSpeakerId: clampSpeakerId(
        typeof parsed.femaleSpeakerId === 'number'
          ? parsed.femaleSpeakerId
          : femaleManifest.speakers.find((s) => s.gender === 'female')?.id ??
              femaleManifest.defaultSpeakerId,
        femaleManifest
      ),
      maleSpeakerId: clampSpeakerId(
        typeof parsed.maleSpeakerId === 'number'
          ? parsed.maleSpeakerId
          : maleManifest.speakers.find((s) => s.gender === 'male')?.id ??
              maleManifest.defaultSpeakerId,
        maleManifest
      ),
      narrationTone: validTone,
      normalizeNumbers:
        typeof parsed.normalizeNumbers === 'boolean'
          ? parsed.normalizeNumbers
          : base.normalizeNumbers,
      narrationInference: clampInferenceParams(
        parsed.narrationInference,
        base.narrationInference
      ),
      dialogueInference: clampInferenceParams(
        parsed.dialogueInference,
        base.dialogueInference
      ),
    };
  } catch {
    return base;
  }
}

export function saveGlobalTtsDefaults(partial: Partial<GlobalTtsDefaults>): GlobalTtsDefaults {
  const current = loadGlobalTtsDefaults();
  const narrationVoiceId = sanitizeVoiceId(partial.narrationVoiceId, current.narrationVoiceId);
  const femaleVoiceId = sanitizeVoiceId(partial.femaleVoiceId, current.femaleVoiceId);
  const maleVoiceId = sanitizeVoiceId(partial.maleVoiceId, current.maleVoiceId);

  const narrManifest = getVoiceManifestById(narrationVoiceId);
  const femaleManifest = getVoiceManifestById(femaleVoiceId);
  const maleManifest = getVoiceManifestById(maleVoiceId);

  const next: GlobalTtsDefaults = {
    narrationVoiceId,
    femaleVoiceId,
    maleVoiceId,
    narrationSpeakerId: clampSpeakerId(
      partial.narrationSpeakerId ?? current.narrationSpeakerId,
      narrManifest
    ),
    femaleSpeakerId: clampSpeakerId(
      partial.femaleSpeakerId ?? current.femaleSpeakerId,
      femaleManifest
    ),
    maleSpeakerId: clampSpeakerId(
      partial.maleSpeakerId ?? current.maleSpeakerId,
      maleManifest
    ),
    narrationTone: partial.narrationTone ?? current.narrationTone,
    normalizeNumbers: partial.normalizeNumbers ?? current.normalizeNumbers,
    narrationInference: clampInferenceParams(
      partial.narrationInference ?? current.narrationInference,
      DEFAULT_NARRATION_INFERENCE
    ),
    dialogueInference: clampInferenceParams(
      partial.dialogueInference ?? current.dialogueInference,
      DEFAULT_DIALOGUE_INFERENCE
    ),
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(TTS_GLOBAL_DEFAULTS_KEY, JSON.stringify(next));
    } catch {
      // Bỏ qua nếu trình duyệt chặn localStorage
    }
  }
  return next;
}

export function resetGlobalTtsDefaults(): GlobalTtsDefaults {
  const base = getBuiltInTtsDefaults();
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(TTS_GLOBAL_DEFAULTS_KEY);
    } catch {
      // ignore
    }
  }
  return base;
}

export const VOICE_NUM_SYMBOLS: Record<PiperVietnameseVoiceId, number> = Object.fromEntries(
  VIETNAMESE_VOICE_MANIFEST.map((v) => [v.id, v.numSymbols])
) as Record<PiperVietnameseVoiceId, number>;

// Register any manifest model (e.g. VITS v3 from CakeByVPBank) in piper-tts-web PATH_MAP
// so its OPFS readBlob() matches filenames directly after our downloader caches them.
function ensureManifestInPiperPathMap(): void {
  const pathMap = tts.PATH_MAP as Record<string, string> | undefined;
  if (!pathMap) return;
  for (const entry of VIETNAMESE_VOICE_MANIFEST) {
    if (!pathMap[entry.id]) {
      pathMap[entry.id] = `${entry.id}.onnx`;
    }
  }
}
ensureManifestInPiperPathMap();

export interface TtsProgressInfo {
  phase: 'downloading' | 'initializing' | 'validating' | 'synthesizing';
  percent: number;
  detail: string;
}

export interface TtsSynthesizeOptions {
  speakerId?: number;
  inference?: Partial<TtsInferenceParams>;
  normalizeNumbers?: boolean;
  /** Automatically fall back to baseline VAIS-1000 if validation/inference fails. Default: true */
  allowFallback?: boolean;
}

export interface CachedTtsClip {
  key: string;
  voiceId: PiperVietnameseVoiceId;
  text: string;
  wavBuffer: ArrayBuffer;
  durationMs: number;
  createdAt: number;
  speakerId?: number;
  inference?: TtsInferenceParams;
  sampleRate?: number;
  fallbackUsed?: boolean;
  fallbackReason?: string;
  loadTimeMs?: number;
  synthTimeMs?: number;
}

export interface StoredVoiceDetail {
  voiceId: PiperVietnameseVoiceId;
  stored: boolean;
  storageSource: 'opfs' | 'cache' | 'none';
  modelBytes: number;
  configBytes: number;
  clipCount: number;
  clipBytes: number;
  validationOk: boolean | null;
  validationErrors: string[];
  validationWarnings: string[];
}

const TTS_DB_NAME = 'inkboard_tts_cache_db';
const TTS_DB_VERSION = 1;
const TTS_STORE_NAME = 'tts_clips';
const TTS_MODEL_CACHE_NAME = 'phancanhvn-tts-models-v1';

const MODEL_LOAD_TIMEOUT_MS = 60_000;
const INFERENCE_TIMEOUT_MS = 45_000;
const MIN_VALID_ONNX_BYTES = 100_000;

function withTimeout<T>(promise: Promise<T>, ms: number, timeoutMessage: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return new Promise<T>((resolve, reject) => {
    timer = setTimeout(() => reject(new Error(timeoutMessage)), ms);
    promise.then(
      (val) => {
        if (timer) clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        if (timer) clearTimeout(timer);
        reject(err);
      }
    );
  });
}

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

function isDefaultInference(
  voiceId: PiperVietnameseVoiceId,
  params?: Partial<TtsInferenceParams>
): boolean {
  if (!params) return true;
  const def = getVoiceManifestById(voiceId).defaultInference;
  const c = clampInferenceParams(params, def);
  return (
    Math.abs(c.length_scale - def.length_scale) < 0.005 &&
    Math.abs(c.noise_scale - def.noise_scale) < 0.005 &&
    Math.abs(c.noise_w - def.noise_w) < 0.005
  );
}

/**
 * Generates deterministic cache key for a TTS clip.
 * When using default speaker_id=0, default inference params, and no number normalization,
 * keeps the exact legacy key format (`voiceId::text`) so existing cached clips stay instant.
 */
export function makeTtsClipKey(
  voiceId: PiperVietnameseVoiceId,
  text: string,
  options?: Pick<TtsSynthesizeOptions, 'speakerId' | 'inference' | 'normalizeNumbers'>
): string {
  const norm = normalizeSpeechText(text);
  const manifest = getVoiceManifestById(voiceId);
  const sid = clampSpeakerId(options?.speakerId, manifest);
  const normNum = Boolean(options?.normalizeNumbers);
  const defaultInf = isDefaultInference(voiceId, options?.inference);

  if (sid === 0 && defaultInf && !normNum) {
    return `${voiceId}::${norm}`;
  }

  const inf = clampInferenceParams(options?.inference, manifest.defaultInference);
  return `${voiceId}#s${sid}#l${inf.length_scale.toFixed(2)}#n${inf.noise_scale.toFixed(2)}#w${inf.noise_w.toFixed(2)}${normNum ? '#nv' : ''}::${norm}`;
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
  text: string,
  options?: Pick<TtsSynthesizeOptions, 'speakerId' | 'inference' | 'normalizeNumbers'>
): Promise<CachedTtsClip | null> {
  const norm = normalizeSpeechText(text);
  if (!norm) return null;
  const key = makeTtsClipKey(voiceId, norm, options);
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

export async function clearCachedTtsClipsForVoice(
  voiceId: PiperVietnameseVoiceId
): Promise<number> {
  try {
    const clips = await listAllCachedTtsClips();
    const toDelete = clips.filter((c) => c.voiceId === voiceId);
    if (toDelete.length === 0) return 0;
    const db = await openTtsDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(TTS_STORE_NAME, 'readwrite');
      const store = tx.objectStore(TTS_STORE_NAME);
      for (const c of toDelete) {
        store.delete(c.key);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    return toDelete.length;
  } catch {
    return 0;
  }
}

// ---------------------------------------------------------------------------
// OPFS + Cache Storage model store (100% offline-first, supports any HF URL)
// ---------------------------------------------------------------------------

async function getOpfsPiperDir(create = false): Promise<FileSystemDirectoryHandle | null> {
  try {
    if (typeof navigator === 'undefined' || !navigator.storage?.getDirectory) return null;
    const root = await navigator.storage.getDirectory();
    return await root.getDirectoryHandle('piper', { create });
  } catch {
    return null;
  }
}

async function writeOpfsFile(filename: string, blob: Blob): Promise<boolean> {
  try {
    const dir = await getOpfsPiperDir(true);
    if (!dir) return false;
    const file = await dir.getFileHandle(filename, { create: true });
    const writable = await file.createWritable();
    await writable.write(blob);
    await writable.close();
    return true;
  } catch {
    return false;
  }
}

async function readOpfsFile(filename: string): Promise<File | null> {
  try {
    const dir = await getOpfsPiperDir(false);
    if (!dir) return null;
    const handle = await dir.getFileHandle(filename);
    return await handle.getFile();
  } catch {
    return null;
  }
}

async function removeOpfsFile(filename: string): Promise<void> {
  try {
    const dir = await getOpfsPiperDir(false);
    if (!dir) return;
    await dir.removeEntry(filename);
  } catch {
    // ignore missing file
  }
}

async function openModelCache(): Promise<Cache | null> {
  try {
    if (typeof caches === 'undefined') return null;
    return await caches.open(TTS_MODEL_CACHE_NAME);
  } catch {
    return null;
  }
}

async function writeCacheMirror(url: string, blob: Blob): Promise<void> {
  try {
    const cache = await openModelCache();
    if (!cache) return;
    await cache.put(
      url,
      new Response(blob, {
        headers: {
          'Content-Type': blob.type || 'application/octet-stream',
          'Content-Length': String(blob.size),
        },
      })
    );
  } catch {
    // Storage quota or restricted iframe — OPFS copy may still be present
  }
}

async function readCacheMirror(url: string): Promise<Blob | null> {
  try {
    const cache = await openModelCache();
    if (!cache) return null;
    const res = await cache.match(url);
    if (!res) return null;
    return await res.blob();
  } catch {
    return null;
  }
}

async function removeCacheMirror(url: string): Promise<void> {
  try {
    const cache = await openModelCache();
    if (!cache) return;
    await cache.delete(url);
  } catch {
    // ignore
  }
}

async function fetchBlobWithProgress(
  url: string,
  onChunk?: (loaded: number, total: number) => void
): Promise<Blob> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Tải thất bại (HTTP ${res.status}) từ ${url}`);
  }
  const contentLength = Number(res.headers.get('Content-Length') || 0);
  const reader = res.body?.getReader();
  if (!reader) {
    const blob = await res.blob();
    onChunk?.(blob.size, contentLength || blob.size);
    return blob;
  }

  const chunks: Uint8Array[] = [];
  let loaded = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      loaded += value.byteLength;
      onChunk?.(loaded, contentLength);
    }
  }
  const parts = chunks.map((c) => new Uint8Array(c));
  return new Blob(parts, {
    type: res.headers.get('Content-Type') || 'application/octet-stream',
  });
}

async function readVoiceConfigBlob(voiceId: PiperVietnameseVoiceId): Promise<Blob | null> {
  const opfs = await readOpfsFile(`${voiceId}.onnx.json`);
  if (opfs && opfs.size > 20) return opfs;
  const manifest = getVoiceManifestById(voiceId);
  return await readCacheMirror(manifest.configUrl);
}

async function readVoiceOnnxSize(
  voiceId: PiperVietnameseVoiceId
): Promise<{ size: number; source: 'opfs' | 'cache' | 'none' }> {
  const opfs = await readOpfsFile(`${voiceId}.onnx`);
  if (opfs && opfs.size > MIN_VALID_ONNX_BYTES) {
    return { size: opfs.size, source: 'opfs' };
  }
  const manifest = getVoiceManifestById(voiceId);
  const cached = await readCacheMirror(manifest.onnxUrl);
  if (cached && cached.size > MIN_VALID_ONNX_BYTES) {
    return { size: cached.size, source: 'cache' };
  }
  return { size: 0, source: 'none' };
}

export async function validateStoredVoice(voiceId: PiperVietnameseVoiceId): Promise<{
  valid: boolean;
  errors: string[];
  warnings: string[];
  numSymbols: number;
  numSpeakers: number;
  sampleRate: number;
  inference: TtsInferenceParams;
}> {
  const manifest = getVoiceManifestById(voiceId);
  const cfgBlob = await readVoiceConfigBlob(voiceId);
  if (!cfgBlob) {
    return {
      valid: false,
      errors: [`Chưa có file cấu hình ${voiceId}.onnx.json trong bộ nhớ cục bộ.`],
      warnings: [],
      numSymbols: manifest.numSymbols,
      numSpeakers: manifest.speakers.length,
      sampleRate: manifest.sampleRate,
      inference: manifest.defaultInference,
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(await cfgBlob.text());
  } catch {
    return {
      valid: false,
      errors: [`File ${voiceId}.onnx.json bị lỗi cú pháp JSON (tải thiếu hoặc hỏng).`],
      warnings: [],
      numSymbols: manifest.numSymbols,
      numSpeakers: manifest.speakers.length,
      sampleRate: manifest.sampleRate,
      inference: manifest.defaultInference,
    };
  }

  const check = validatePiperModelConfig(parsed, manifest);
  return {
    valid: check.valid,
    errors: check.errors,
    warnings: check.warnings,
    numSymbols: check.normalizedConfig?.numSymbols ?? manifest.numSymbols,
    numSpeakers: check.normalizedConfig?.numSpeakers ?? manifest.speakers.length,
    sampleRate: check.normalizedConfig?.sampleRate ?? manifest.sampleRate,
    inference: check.normalizedConfig?.inference ?? manifest.defaultInference,
  };
}

// ---------------------------------------------------------------------------
// WASM Runtime & ORT Interceptor (numThreads guard + phoneme guard + sid/scales)
// ---------------------------------------------------------------------------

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

interface ActiveRunOverride {
  voiceId: PiperVietnameseVoiceId;
  numSymbols: number;
  numSpeakers: number;
  speakerId: number;
  inference: TtsInferenceParams;
}

let activeExpectedNumSymbols = 256;
let activeRunOverride: ActiveRunOverride | null = null;
const sessionNumSymbolsMap = new WeakMap<object, number>();
const sessionNumSpeakersMap = new WeakMap<object, number>();

interface OrtTensorLike {
  type?: string;
  data?: ArrayLike<number | bigint>;
  dims?: readonly number[];
  constructor: new (
    type: string,
    data: BigInt64Array | Float32Array | ArrayLike<number>,
    dims?: readonly number[]
  ) => OrtTensorLike;
}

type OrtFeedsLike = Record<string, OrtTensorLike | unknown>;

function applyPiperRunOverrides(
  feeds: OrtFeedsLike,
  maxSymbols: number,
  maxSpeakers: number,
  override: ActiveRunOverride | null,
  FallbackTensorCtor?: OrtTensorLike['constructor']
): { feeds: OrtFeedsLike; modified: boolean } {
  const inputTensor = feeds?.input as OrtTensorLike | undefined;
  const TensorCtor = inputTensor?.constructor || FallbackTensorCtor;
  let nextFeeds: OrtFeedsLike = feeds;
  let modified = false;

  // 1. Phoneme ID bounds protection (prevents Gather crash on 130-symbol legacy checkpoints)
  if (inputTensor && inputTensor.type === 'int64' && inputTensor.data && TensorCtor) {
    const sanitized = sanitizePhonemeIdSequence(inputTensor.data, maxSymbols);
    if (sanitized.modified) {
      const nextInputData = BigInt64Array.from(sanitized.ids, (n) => BigInt(n));
      nextFeeds = {
        ...nextFeeds,
        input: new TensorCtor('int64', nextInputData, [1, sanitized.ids.length]),
      };
      const lengthsTensor = nextFeeds.input_lengths as OrtTensorLike | undefined;
      if (lengthsTensor && lengthsTensor.type === 'int64') {
        const LengthsCtor = lengthsTensor.constructor || TensorCtor;
        const dims =
          Array.isArray(lengthsTensor.dims) && lengthsTensor.dims.length > 0
            ? lengthsTensor.dims
            : [1];
        nextFeeds.input_lengths = new LengthsCtor(
          'int64',
          BigInt64Array.from([BigInt(sanitized.ids.length)]),
          dims
        );
      }
      modified = true;
    }
  }

  // 2. Inject real speaker_id (sid) for multi-speaker models (piper-tts-web hardcodes sid=0)
  if (override && TensorCtor && ('sid' in nextFeeds || maxSpeakers > 1)) {
    const clampedSid = Math.max(0, Math.min(Math.max(0, maxSpeakers - 1), Math.floor(override.speakerId)));
    const existingSid = nextFeeds.sid as OrtTensorLike | undefined;
    const SidCtor = existingSid?.constructor || TensorCtor;
    const dims =
      existingSid && Array.isArray(existingSid.dims) && existingSid.dims.length > 0
        ? existingSid.dims
        : [1];
    nextFeeds = nextFeeds === feeds ? { ...nextFeeds } : nextFeeds;
    nextFeeds.sid = new SidCtor('int64', BigInt64Array.from([BigInt(clampedSid)]), dims);
    modified = true;
  }

  // 3. Inject custom scales [noise_scale, length_scale, noise_w] (separate Narration vs Dialogue)
  if (override && TensorCtor && 'scales' in nextFeeds) {
    const existingScales = nextFeeds.scales as OrtTensorLike | undefined;
    const ScalesCtor = existingScales?.constructor || TensorCtor;
    const inf = override.inference;
    nextFeeds = nextFeeds === feeds ? { ...nextFeeds } : nextFeeds;
    nextFeeds.scales = new ScalesCtor(
      'float32',
      new Float32Array([inf.noise_scale, inf.length_scale, inf.noise_w]),
      [3]
    );
    modified = true;
  }

  return { feeds: nextFeeds, modified };
}

interface OrtInferenceSessionCtor {
  create: (...args: unknown[]) => Promise<object>;
  prototype?: {
    run: (feeds: OrtFeedsLike, ...rest: unknown[]) => Promise<unknown>;
    __piperPhonemeGuarded?: boolean;
  };
}

interface OrtEnvShape {
  wasm?: {
    numThreads?: number;
    wasmPaths?: string;
    proxy?: boolean;
  };
}

interface OrtModuleShape {
  default?: OrtModuleShape;
  env?: OrtEnvShape;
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
    // Fix piper-tts-web bug: it unconditionally forces numThreads = hardwareConcurrency,
    // which stalls/crashes when COOP/COEP (crossOriginIsolated) isn't enabled.
    if (ort.env?.wasm) {
      ort.env.wasm.wasmPaths = getPiperWasmPaths().onnxWasm;
      const safeThreads =
        typeof crossOriginIsolated !== 'undefined' && crossOriginIsolated
          ? Math.min(4, Math.max(1, navigator.hardwareConcurrency || 2))
          : 1;
      ort.env.wasm.numThreads = safeThreads;
    }

    const expectedSymbols = activeExpectedNumSymbols;
    const expectedSpeakers = activeRunOverride?.numSpeakers ?? 1;
    const session = await origCreate.apply(this, args);
    if (session && typeof session === 'object') {
      sessionNumSymbolsMap.set(session, expectedSymbols);
      sessionNumSpeakersMap.set(session, expectedSpeakers);
    }
    return session;
  };

  const origRun = InferenceSession.prototype.run;
  InferenceSession.prototype.run = async function (feeds: OrtFeedsLike, ...rest: unknown[]) {
    const maxSymbols = sessionNumSymbolsMap.get(this) ?? activeExpectedNumSymbols;
    const maxSpeakers = sessionNumSpeakersMap.get(this) ?? activeRunOverride?.numSpeakers ?? 1;
    const prepared = applyPiperRunOverrides(
      feeds,
      maxSymbols,
      maxSpeakers,
      activeRunOverride,
      ort.Tensor
    );
    try {
      return await origRun.call(this, prepared.feeds, ...rest);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const match = msg.match(/within the inclusive range \[-\d+,(\d+)\]/);
      if (match) {
        const inferredMax = Number(match[1]) + 1;
        if (Number.isFinite(inferredMax) && inferredMax >= 3 && inferredMax < maxSymbols) {
          sessionNumSymbolsMap.set(this, inferredMax);
          const retried = applyPiperRunOverrides(
            feeds,
            inferredMax,
            maxSpeakers,
            activeRunOverride,
            ort.Tensor
          );
          if (retried.modified) {
            return await origRun.call(this, retried.feeds, ...rest);
          }
        }
      }
      throw err;
    }
  };
}

// ---------------------------------------------------------------------------
// Public Storage & Cache Management API
// ---------------------------------------------------------------------------

export async function getStoredPiperVoices(): Promise<PiperVietnameseVoiceId[]> {
  ensureManifestInPiperPathMap();
  const result: PiperVietnameseVoiceId[] = [];
  for (const entry of VIETNAMESE_VOICE_MANIFEST) {
    const onnx = await readVoiceOnnxSize(entry.id);
    if (onnx.size > MIN_VALID_ONNX_BYTES) {
      result.push(entry.id);
    }
  }
  return result;
}

export async function getStoredVoiceDetails(): Promise<StoredVoiceDetail[]> {
  ensureManifestInPiperPathMap();
  const clips = await listAllCachedTtsClips();
  const clipStats = new Map<string, { count: number; bytes: number }>();
  for (const c of clips) {
    const prev = clipStats.get(c.voiceId) || { count: 0, bytes: 0 };
    clipStats.set(c.voiceId, {
      count: prev.count + 1,
      bytes: prev.bytes + (c.wavBuffer?.byteLength || 0),
    });
  }

  const details: StoredVoiceDetail[] = [];
  for (const entry of VIETNAMESE_VOICE_MANIFEST) {
    const onnx = await readVoiceOnnxSize(entry.id);
    const cfgBlob = await readVoiceConfigBlob(entry.id);
    let validationOk: boolean | null = null;
    let validationErrors: string[] = [];
    let validationWarnings: string[] = [];

    if (cfgBlob) {
      const check = await validateStoredVoice(entry.id);
      validationOk = check.valid;
      validationErrors = check.errors;
      validationWarnings = check.warnings;
    }

    const cs = clipStats.get(entry.id) || { count: 0, bytes: 0 };
    details.push({
      voiceId: entry.id,
      stored: onnx.size > MIN_VALID_ONNX_BYTES,
      storageSource: onnx.source,
      modelBytes: onnx.size,
      configBytes: cfgBlob?.size || 0,
      clipCount: cs.count,
      clipBytes: cs.bytes,
      validationOk,
      validationErrors,
      validationWarnings,
    });
  }
  return details;
}

/**
 * Downloads a voice's .onnx.json and .onnx directly from its manifest URL
 * (works for both diffusionstudio/piper-voices and CakeByVPBank VITS v3).
 * Validates config.json before saving the large ONNX model.
 */
export async function downloadPiperVoice(
  voiceId: PiperVietnameseVoiceId,
  onProgress?: (info: TtsProgressInfo) => void
): Promise<void> {
  ensureManifestInPiperPathMap();
  const manifest = getVoiceManifestById(voiceId);

  await enqueueTtsTask(async () => {
    onProgress?.({
      phase: 'validating',
      percent: 2,
      detail: `Đang tải & kiểm tra config.json cho ${manifest.shortLabel}...`,
    });

    const configBlob = await withTimeout(
      fetchBlobWithProgress(manifest.configUrl),
      20_000,
      `Hết thời gian tải config.json của ${manifest.shortLabel}.`
    );

    let parsedCfg: unknown;
    try {
      parsedCfg = JSON.parse(await configBlob.text());
    } catch {
      throw new Error(`config.json của ${manifest.shortLabel} không đúng định dạng JSON.`);
    }

    const validation = validatePiperModelConfig(parsedCfg, manifest);
    if (!validation.valid) {
      throw new Error(
        `Cấu hình ${manifest.shortLabel} không tương thích: ${validation.errors.join(' ')}`
      );
    }

    const savedCfgOpfs = await writeOpfsFile(`${voiceId}.onnx.json`, configBlob);
    await writeCacheMirror(manifest.configUrl, configBlob);

    onProgress?.({
      phase: 'downloading',
      percent: 5,
      detail: `Đang tải ${manifest.shortLabel} (${manifest.sizeLabel})...`,
    });

    const onnxBlob = await fetchBlobWithProgress(manifest.onnxUrl, (loaded, total) => {
      const denom = total > 0 ? total : manifest.estimatedBytes;
      const pct = denom > 0 ? Math.min(97, Math.max(5, Math.round((loaded / denom) * 95))) : 50;
      const mb = (loaded / (1024 * 1024)).toFixed(1);
      const totalMb = denom > 0 ? (denom / (1024 * 1024)).toFixed(1) : '?';
      onProgress?.({
        phase: 'downloading',
        percent: pct,
        detail: `Đang tải ${manifest.shortLabel}: ${mb}/${totalMb} MB (${pct}%)...`,
      });
    });

    if (onnxBlob.size < MIN_VALID_ONNX_BYTES) {
      throw new Error(`File ONNX tải về cho ${manifest.shortLabel} bị thiếu hoặc lỗi (${onnxBlob.size} B).`);
    }

    const savedOnnxOpfs = await writeOpfsFile(`${voiceId}.onnx`, onnxBlob);
    if (!savedOnnxOpfs || !savedCfgOpfs) {
      // Cache Storage fallback if OPFS isn't available
      await writeCacheMirror(manifest.onnxUrl, onnxBlob);
    } else {
      // Best-effort Cache Storage mirror for extra offline resilience
      writeCacheMirror(manifest.onnxUrl, onnxBlob).catch(() => {});
    }

    // Reset session so next run picks up fresh model cleanly
    if (tts.TtsSession._instance?.voiceId === voiceId) {
      tts.TtsSession._instance = null;
    }

    onProgress?.({
      phase: 'downloading',
      percent: 100,
      detail: `Đã lưu ${manifest.shortLabel} (${(onnxBlob.size / (1024 * 1024)).toFixed(1)} MB) vào bộ nhớ cục bộ.`,
    });
  });
}

export async function removePiperVoice(voiceId: PiperVietnameseVoiceId): Promise<void> {
  const manifest = getVoiceManifestById(voiceId);
  await enqueueTtsTask(async () => {
    if (tts.TtsSession._instance?.voiceId === voiceId) {
      tts.TtsSession._instance = null;
    }
    await removeOpfsFile(`${voiceId}.onnx`);
    await removeOpfsFile(`${voiceId}.onnx.json`);
    await removeCacheMirror(manifest.onnxUrl);
    await removeCacheMirror(manifest.configUrl);
    try {
      await tts.remove(voiceId);
    } catch {
      // ignore if not registered in piper-tts-web legacy PATH_MAP
    }
  });
}

async function getOrCreateSession(
  voiceId: PiperVietnameseVoiceId,
  onProgress?: (info: TtsProgressInfo) => void
): Promise<{
  session: tts.TtsSession;
  numSymbols: number;
  numSpeakers: number;
  sampleRate: number;
  loadTimeMs: number;
}> {
  ensureManifestInPiperPathMap();
  await ensureOrtPhonemeGuard();

  const manifest = getVoiceManifestById(voiceId);
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();

  // Ensure model files exist locally before invoking piper-tts-web (so VITS v3 downloads
  // from its own verified manifest URL rather than diffusionstudio's HF_BASE).
  const onnxState = await readVoiceOnnxSize(voiceId);
  if (onnxState.size < MIN_VALID_ONNX_BYTES) {
    await downloadPiperVoiceDirect(voiceId, onProgress);
  } else if (onnxState.source === 'cache') {
    // Re-hydrate OPFS from Cache Storage mirror so piper-tts-web readBlob finds it offline
    const cachedOnnx = await readCacheMirror(manifest.onnxUrl);
    const cachedCfg = await readCacheMirror(manifest.configUrl);
    if (cachedOnnx) await writeOpfsFile(`${voiceId}.onnx`, cachedOnnx);
    if (cachedCfg) await writeOpfsFile(`${voiceId}.onnx.json`, cachedCfg);
  }

  // Validate config.json BEFORE creating the ONNX inference session
  onProgress?.({
    phase: 'validating',
    percent: 20,
    detail: `Đang kiểm tra hợp lệ config & bảng âm cho ${manifest.shortLabel}...`,
  });
  const validation = await validateStoredVoice(voiceId);
  if (!validation.valid) {
    throw new Error(validation.errors.join(' '));
  }

  activeExpectedNumSymbols = validation.numSymbols;
  activeRunOverride = {
    voiceId,
    numSymbols: validation.numSymbols,
    numSpeakers: validation.numSpeakers,
    speakerId: clampSpeakerId(manifest.defaultSpeakerId, manifest),
    inference: validation.inference,
  };

  const wasmPaths = getPiperWasmPaths();
  tts.TtsSession.WASM_LOCATIONS = wasmPaths;

  // Fix piper-tts-web singleton quirk: reset instance whenever switching voiceId
  if (tts.TtsSession._instance && tts.TtsSession._instance.voiceId !== voiceId) {
    tts.TtsSession._instance = null;
  }

  try {
    const session = await withTimeout(
      tts.TtsSession.create({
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
      }),
      MODEL_LOAD_TIMEOUT_MS,
      `Hết thời gian nạp mô hình WASM ${manifest.shortLabel} (>60s).`
    );
    const loadTimeMs = Math.round(
      (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0
    );
    return {
      session,
      numSymbols: validation.numSymbols,
      numSpeakers: validation.numSpeakers,
      sampleRate: validation.sampleRate,
      loadTimeMs,
    };
  } catch (err) {
    tts.TtsSession._instance = null;
    throw err;
  }
}

/**
 * Internal lock-free download helper called inside enqueueTtsTask to avoid queue deadlocks.
 */
async function downloadPiperVoiceDirect(
  voiceId: PiperVietnameseVoiceId,
  onProgress?: (info: TtsProgressInfo) => void
): Promise<void> {
  const manifest = getVoiceManifestById(voiceId);

  onProgress?.({
    phase: 'validating',
    percent: 4,
    detail: `Đang tải config.json cho ${manifest.shortLabel}...`,
  });

  const configBlob = await withTimeout(
    fetchBlobWithProgress(manifest.configUrl),
    20_000,
    `Hết thời gian tải config.json của ${manifest.shortLabel}.`
  );
  const parsed = JSON.parse(await configBlob.text()) as unknown;
  const check = validatePiperModelConfig(parsed, manifest);
  if (!check.valid) {
    throw new Error(`config.json không hợp lệ: ${check.errors.join(' ')}`);
  }
  await writeOpfsFile(`${voiceId}.onnx.json`, configBlob);
  await writeCacheMirror(manifest.configUrl, configBlob);

  onProgress?.({
    phase: 'downloading',
    percent: 8,
    detail: `Đang tải ${manifest.shortLabel} (${manifest.sizeLabel})...`,
  });

  const onnxBlob = await fetchBlobWithProgress(manifest.onnxUrl, (loaded, total) => {
    const denom = total > 0 ? total : manifest.estimatedBytes;
    const pct = denom > 0 ? Math.min(96, Math.max(8, Math.round((loaded / denom) * 90))) : 50;
    onProgress?.({
      phase: 'downloading',
      percent: pct,
      detail: `Đang tải ${manifest.shortLabel}: ${(loaded / (1024 * 1024)).toFixed(1)} MB (${pct}%)...`,
    });
  });

  if (onnxBlob.size < MIN_VALID_ONNX_BYTES) {
    throw new Error(`File ONNX của ${manifest.shortLabel} không hợp lệ (${onnxBlob.size} B).`);
  }

  const opfsOk = await writeOpfsFile(`${voiceId}.onnx`, onnxBlob);
  if (!opfsOk) {
    await writeCacheMirror(manifest.onnxUrl, onnxBlob);
  } else {
    writeCacheMirror(manifest.onnxUrl, onnxBlob).catch(() => {});
  }
}

async function runInferenceSingle(
  voiceId: PiperVietnameseVoiceId,
  rawText: string,
  speakText: string,
  options: TtsSynthesizeOptions | undefined,
  onProgress?: (info: TtsProgressInfo) => void
): Promise<CachedTtsClip> {
  const manifest = getVoiceManifestById(voiceId);
  const speakerId = clampSpeakerId(options?.speakerId, manifest);
  const inference = clampInferenceParams(options?.inference, manifest.defaultInference);

  onProgress?.({
    phase: 'initializing',
    percent: 12,
    detail: `Đang nạp ${manifest.shortLabel}${manifest.isMultiSpeaker ? ` · giọng #${speakerId}` : ''}...`,
  });

  const { session, numSymbols, numSpeakers, sampleRate, loadTimeMs } = await getOrCreateSession(
    voiceId,
    onProgress
  );

  activeRunOverride = {
    voiceId,
    numSymbols,
    numSpeakers,
    speakerId,
    inference,
  };

  onProgress?.({
    phase: 'synthesizing',
    percent: 60,
    detail: `Đang đọc: "${rawText.slice(0, 36)}${rawText.length > 36 ? '...' : ''}"`,
  });

  const synthStart = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const wavBlob = await withTimeout(
    session.predict(speakText),
    INFERENCE_TIMEOUT_MS,
    `Hết thời gian tổng hợp giọng đọc WASM (>45s) với ${manifest.shortLabel}.`
  );
  const synthTimeMs = Math.round(
    (typeof performance !== 'undefined' ? performance.now() : Date.now()) - synthStart
  );

  const wavBuffer = await wavBlob.arrayBuffer();
  if (wavBuffer.byteLength <= 44) {
    throw new Error(`Dữ liệu WAV trả về rỗng từ mô hình ${manifest.shortLabel}.`);
  }
  const durationMs = parseWavDurationMs(wavBuffer);

  const clip: CachedTtsClip = {
    key: makeTtsClipKey(voiceId, rawText, options),
    voiceId,
    text: rawText,
    wavBuffer,
    durationMs: Math.max(250, durationMs),
    createdAt: Date.now(),
    speakerId,
    inference,
    sampleRate,
    loadTimeMs,
    synthTimeMs,
  };
  await putCachedTtsClip(clip);
  return clip;
}

/**
 * Synthesizes a single line of Vietnamese text (narration or dialogue) with local Piper/VITS WASM
 * and caches the resulting WAV buffer inside IndexedDB for instant offline replay & video export.
 * Automatically validates config.json and falls back to VAIS-1000 baseline if requested voice fails.
 */
export async function synthesizeVietnameseLine(
  text: string,
  voiceId: PiperVietnameseVoiceId = DEFAULT_VIETNAMESE_VOICE_ID,
  onProgress?: (info: TtsProgressInfo) => void,
  options?: TtsSynthesizeOptions
): Promise<CachedTtsClip | null> {
  const norm = normalizeSpeechText(text);
  // Skip strings that contain no speakable alphanumeric/Vietnamese letters
  if (!norm || !/[0-9A-Za-zÀ-ỹ]/i.test(norm)) return null;

  const existing = await getCachedTtsClip(voiceId, norm, options);
  if (existing && existing.wavBuffer.byteLength > 44) {
    return existing;
  }

  return enqueueTtsTask(async () => {
    const recheck = await getCachedTtsClip(voiceId, norm, options);
    if (recheck && recheck.wavBuffer.byteLength > 44) {
      return recheck;
    }

    const speakText = options?.normalizeNumbers
      ? normalizeVietnameseNumbersForSpeech(norm)
      : norm;

    try {
      return await runInferenceSingle(voiceId, norm, speakText, options, onProgress);
    } catch (primaryErr) {
      const allowFallback = options?.allowFallback ?? true;
      const manifest = getVoiceManifestById(voiceId);
      const fallbackId = manifest.fallbackVoiceId || BASELINE_FALLBACK_VOICE_ID;
      const primaryMsg =
        primaryErr instanceof Error ? primaryErr.message : String(primaryErr);

      if (!allowFallback || voiceId === fallbackId) {
        throw primaryErr;
      }

      // Reset stuck singleton before attempting baseline fallback
      tts.TtsSession._instance = null;
      onProgress?.({
        phase: 'initializing',
        percent: 15,
        detail: `Lỗi ${manifest.shortLabel} — tự chuyển về baseline ${getVoiceManifestById(fallbackId).shortLabel}...`,
      });

      const fallbackClip = await runInferenceSingle(
        fallbackId,
        norm,
        norm,
        {
          speakerId: 0,
          inference: options?.inference,
          normalizeNumbers: false,
          allowFallback: false,
        },
        onProgress
      );

      return {
        ...fallbackClip,
        fallbackUsed: true,
        fallbackReason: primaryMsg,
      };
    }
  });
}

// ---------------------------------------------------------------------------
// Cue Voice & Multi-Speaker Resolution
// ---------------------------------------------------------------------------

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
  speakerId?: number;
}

export interface ResolvedCueVoice {
  profile: 'narration' | 'female' | 'male' | 'kid';
  voiceId: PiperVietnameseVoiceId;
  speakerId: number;
  speakerShortLabel?: string;
  inference: TtsInferenceParams;
  normalizeNumbers: boolean;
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
  narrationSpeakerId: number;
  femaleSpeakerId: number;
  maleSpeakerId: number;
  narrationInference: TtsInferenceParams;
  dialogueInference: TtsInferenceParams;
  normalizeNumbers: boolean;
  narrationTone: NarrationTone;
} {
  const globalDefaults = loadGlobalTtsDefaults();
  const narrationVoiceId = project.ttsNarrationVoiceId || globalDefaults.narrationVoiceId;
  const femaleVoiceId =
    project.ttsFemaleVoiceId || project.ttsVoiceId || globalDefaults.femaleVoiceId;
  const maleVoiceId = project.ttsMaleVoiceId || globalDefaults.maleVoiceId;

  const narrManifest = getVoiceManifestById(narrationVoiceId);
  const femaleManifest = getVoiceManifestById(femaleVoiceId);
  const maleManifest = getVoiceManifestById(maleVoiceId);

  // Sensible multi-speaker defaults on VITS v3 (Quang Huy=2 for male/narration, Ngọc Lan=0 for female)
  const defaultNarrSid =
    narrationVoiceId === globalDefaults.narrationVoiceId
      ? globalDefaults.narrationSpeakerId
      : narrManifest.speakers.find((s) => s.gender === 'male')?.id ?? narrManifest.defaultSpeakerId;
  const defaultFemaleSid =
    femaleVoiceId === globalDefaults.femaleVoiceId
      ? globalDefaults.femaleSpeakerId
      : femaleManifest.speakers.find((s) => s.gender === 'female')?.id ??
        femaleManifest.defaultSpeakerId;
  const defaultMaleSid =
    maleVoiceId === globalDefaults.maleVoiceId
      ? globalDefaults.maleSpeakerId
      : maleManifest.speakers.find((s) => s.gender === 'male')?.id ?? maleManifest.defaultSpeakerId;

  return {
    narrationVoiceId,
    femaleVoiceId,
    maleVoiceId,
    narrationSpeakerId: clampSpeakerId(
      project.ttsNarrationSpeakerId ?? defaultNarrSid,
      narrManifest
    ),
    femaleSpeakerId: clampSpeakerId(
      project.ttsFemaleSpeakerId ?? defaultFemaleSid,
      femaleManifest
    ),
    maleSpeakerId: clampSpeakerId(
      project.ttsMaleSpeakerId ?? defaultMaleSid,
      maleManifest
    ),
    narrationInference: clampInferenceParams(
      project.ttsNarrationInference,
      globalDefaults.narrationInference
    ),
    dialogueInference: clampInferenceParams(
      project.ttsDialogueInference,
      globalDefaults.dialogueInference
    ),
    normalizeNumbers: project.ttsNormalizeNumbers ?? globalDefaults.normalizeNumbers,
    narrationTone: project.ttsNarrationTone || globalDefaults.narrationTone,
  };
}

/**
 * Resolves the exact Piper/VITS ONNX model, speaker_id, inference scales, and pitch/tone detune
 * for a cue, cleanly separating Narration vs Male Dialogue vs Female Dialogue vs Kid.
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

  const manifest = getVoiceManifestById(voiceId);

  const rawSpeakerId =
    typeof cue.speakerId === 'number'
      ? cue.speakerId
      : profile === 'narration'
        ? settings.narrationSpeakerId
        : profile === 'male'
          ? settings.maleSpeakerId
          : settings.femaleSpeakerId;
  const speakerId = clampSpeakerId(rawSpeakerId, manifest);
  const speakerInfo = manifest.isMultiSpeaker
    ? manifest.speakers.find((s) => s.id === speakerId)
    : undefined;

  const isMaleBaseVoice = speakerInfo
    ? speakerInfo.gender === 'male'
    : manifest.gender === 'male';

  const inference =
    profile === 'narration' ? settings.narrationInference : settings.dialogueInference;

  let detuneCents = 0;
  if (profile === 'narration') {
    if (settings.narrationTone === 'deep') {
      detuneCents = isMaleBaseVoice ? -75 : -130;
    } else if (settings.narrationTone === 'steady') {
      detuneCents = 0;
    } else {
      detuneCents = isMaleBaseVoice ? -20 : -55;
    }
  } else if (profile === 'male') {
    detuneCents = isMaleBaseVoice ? 0 : -175;
  } else if (profile === 'female') {
    detuneCents = isMaleBaseVoice ? 210 : 0;
  } else if (profile === 'kid') {
    detuneCents = isMaleBaseVoice ? 310 : 210;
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
    speakerId,
    speakerShortLabel: speakerInfo?.shortLabel,
    inference,
    normalizeNumbers: settings.normalizeNumbers,
    detuneCents,
    profileLabel,
    voiceShortLabel: speakerInfo
      ? `${manifest.shortLabel} · ${speakerInfo.shortLabel}`
      : manifest.shortLabel,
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
