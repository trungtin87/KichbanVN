import { PiperVietnameseVoiceId, TtsInferenceParams } from '../types/storyboard';

export type TtsModelKind = 'piper-vits-v3' | 'piper-vits-baseline';

export interface TtsSpeakerInfo {
  id: number;
  key: string;
  label: string;
  shortLabel: string;
  gender: 'female' | 'male' | 'neutral';
  region?: 'Bắc' | 'Nam' | 'Trung';
  style?: string;
  defaultLengthScale?: number;
}

export interface PiperVoiceManifestEntry {
  id: PiperVietnameseVoiceId;
  label: string;
  shortLabel: string;
  modelType: TtsModelKind;
  gender: 'female' | 'male' | 'neutral';
  quality: string;
  trainingHours?: number;
  sizeLabel: string;
  estimatedBytes: number;
  onnxUrl: string;
  configUrl: string;
  defaultSpeakerId: number;
  isMultiSpeaker: boolean;
  speakers: TtsSpeakerInfo[];
  sampleRate: number;
  numSymbols: number;
  espeakVoice: string;
  phonemeType: 'espeak';
  phonemizerNotes: string;
  defaultInference: TtsInferenceParams;
  isBaseline: boolean;
  fallbackVoiceId: PiperVietnameseVoiceId;
  repoUrl: string;
  licenseNote: string;
  description: string;
}

export interface PiperModelConfigJson {
  audio?: {
    sample_rate?: number;
  };
  espeak?: {
    voice?: string;
  };
  phoneme_type?: string;
  num_symbols?: number;
  num_speakers?: number;
  inference?: {
    noise_scale?: number;
    length_scale?: number;
    noise_w?: number;
  };
  phoneme_id_map?: Record<string, number[]>;
  speaker_id_map?: Record<string, number>;
  hop_length?: number;
  piper_version?: string;
}

export interface ValidatedPiperConfig {
  sampleRate: number;
  espeakVoice: string;
  numSymbols: number;
  numSpeakers: number;
  speakerIdMap: Record<string, number>;
  phonemeMapSize: number;
  maxPhonemeId: number;
  inference: TtsInferenceParams;
}

export interface PiperConfigValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  normalizedConfig?: ValidatedPiperConfig;
}

export const BASELINE_FALLBACK_VOICE_ID: PiperVietnameseVoiceId = 'vi_VN-vais1000-medium';

export const DEFAULT_NARRATION_INFERENCE: TtsInferenceParams = {
  length_scale: 1.02,
  noise_scale: 0.6,
  noise_w: 0.75,
};

export const DEFAULT_DIALOGUE_INFERENCE: TtsInferenceParams = {
  length_scale: 1.0,
  noise_scale: 0.667,
  noise_w: 0.8,
};

/**
 * Standardized Vietnamese Piper / VITS voice manifest.
 * Keeps all legacy baseline voices (VAIS-1000, 25h Single, VIVOS) intact as fallback/baseline
 * alongside the 257h 5-speaker Piper VITS v3 checkpoint (MIT, CakeByVPBank).
 */
export const VIETNAMESE_VOICE_MANIFEST: PiperVoiceManifestEntry[] = [
  {
    id: 'vi_VN-csa-voice-piper-v3-medium',
    label: 'VITS v3 Đa giọng 257h (5 giọng · 22kHz)',
    shortLabel: 'VITS v3 (5 giọng)',
    modelType: 'piper-vits-v3',
    gender: 'neutral',
    quality: 'Medium v3',
    trainingHours: 257,
    sizeLabel: '~78 MB',
    estimatedBytes: 77_711_583,
    onnxUrl:
      'https://huggingface.co/CakeByVPBank/piper-pgl-v4-vi_VN-version39_epoch39/resolve/main/vi_VN-csa-voice-piper-v3-medium.onnx',
    configUrl:
      'https://huggingface.co/CakeByVPBank/piper-pgl-v4-vi_VN-version39_epoch39/resolve/main/vi_VN-csa-voice-piper-v3-medium.onnx.json',
    defaultSpeakerId: 0,
    isMultiSpeaker: true,
    speakers: [
      {
        id: 0,
        key: 'femalenorth-01',
        label: '0 · Ngọc Lan (Nữ Bắc · Tự nhiên)',
        shortLabel: 'Ngọc Lan (Nữ)',
        gender: 'female',
        region: 'Bắc',
        style: 'Tổng quát',
      },
      {
        id: 1,
        key: 'femalenorth-02',
        label: '1 · Minh Anh (Nữ Bắc · Dứt khoát)',
        shortLabel: 'Minh Anh (Nữ)',
        gender: 'female',
        region: 'Bắc',
        style: 'Chính luận / Dứt khoát',
      },
      {
        id: 2,
        key: 'malenorth-01',
        label: '2 · Quang Huy (Nam Bắc · Nhẹ nhàng)',
        shortLabel: 'Quang Huy (Nam)',
        gender: 'male',
        region: 'Bắc',
        style: 'Tổng quát / Dẫn chuyện',
      },
      {
        id: 3,
        key: 'femalenorth-03',
        label: '3 · Thu Hà (Nữ Bắc · Thân thiện)',
        shortLabel: 'Thu Hà (Nữ)',
        gender: 'female',
        region: 'Bắc',
        style: 'Chăm sóc / Hội thoại',
      },
      {
        id: 4,
        key: 'femalesouth-01',
        label: '4 · Yến Nhi (Nữ Nam · Trẻ trung)',
        shortLabel: 'Yến Nhi (Nữ Nam)',
        gender: 'female',
        region: 'Nam',
        style: 'Quảng cáo (giải tần trầm hơn)',
      },
    ],
    sampleRate: 22050,
    numSymbols: 256,
    espeakVoice: 'vi',
    phonemeType: 'espeak',
    phonemizerNotes:
      'Tương thích eSpeak-NG ("vi") & bảng 256 ký hiệu Piper v1.3.0 (khớp ID 0–153 của piper-wasm). Nên bật chuẩn hóa số/ngày trước khi đọc.',
    defaultInference: {
      length_scale: 1.0,
      noise_scale: 0.667,
      noise_w: 0.8,
    },
    isBaseline: false,
    fallbackVoiceId: BASELINE_FALLBACK_VOICE_ID,
    repoUrl: 'https://huggingface.co/CakeByVPBank/piper-pgl-v4-vi_VN-version39_epoch39',
    licenseNote: 'MIT License (CakeByVPBank / OHF-Voice/piper1-gpl)',
    description:
      'Mô hình VITS v3 cải tiến (Pre-LayerNorm + Snake activation), huấn luyện trên 260.189 câu tiếng Việt (257 giờ) gồm 4 giọng nữ và 1 giọng nam.',
  },
  {
    id: 'vi_VN-vais1000-medium',
    label: 'VAIS-1000 Chuẩn (Nữ · 22kHz · Baseline)',
    shortLabel: 'VAIS-1000 (Nữ)',
    modelType: 'piper-vits-baseline',
    gender: 'female',
    quality: 'Medium',
    sizeLabel: '~63 MB',
    estimatedBytes: 63_000_000,
    onnxUrl:
      'https://huggingface.co/diffusionstudio/piper-voices/resolve/main/vi/vi_VN/vais1000/medium/vi_VN-vais1000-medium.onnx',
    configUrl:
      'https://huggingface.co/diffusionstudio/piper-voices/resolve/main/vi/vi_VN/vais1000/medium/vi_VN-vais1000-medium.onnx.json',
    defaultSpeakerId: 0,
    isMultiSpeaker: false,
    speakers: [
      {
        id: 0,
        key: 'default',
        label: '0 · VAIS-1000 (Nữ mặc định)',
        shortLabel: 'VAIS-1000',
        gender: 'female',
      },
    ],
    sampleRate: 22050,
    numSymbols: 256,
    espeakVoice: 'vi',
    phonemeType: 'espeak',
    phonemizerNotes:
      'Baseline ổn định nhất với eSpeak-NG ("vi"), 256 ký hiệu (ID 0–153). Dùng làm giọng dự phòng tự động khi mô hình mới lỗi.',
    defaultInference: {
      length_scale: 1.0,
      noise_scale: 0.667,
      noise_w: 0.8,
    },
    isBaseline: true,
    fallbackVoiceId: BASELINE_FALLBACK_VOICE_ID,
    repoUrl: 'https://huggingface.co/diffusionstudio/piper-voices',
    licenseNote: 'MIT / VAIS-1000 corpus',
    description:
      'Giọng nữ tiếng Việt tự nhiên, rõ thanh điệu — giữ làm baseline và tự động fallback an toàn.',
  },
  {
    id: 'vi_VN-25hours_single-low',
    label: 'InfoRe 25h Single (Nam · 16kHz · Baseline)',
    shortLabel: '25h Single (Nam)',
    modelType: 'piper-vits-baseline',
    gender: 'male',
    quality: 'Low',
    trainingHours: 25,
    sizeLabel: '~63 MB',
    estimatedBytes: 63_000_000,
    onnxUrl:
      'https://huggingface.co/diffusionstudio/piper-voices/resolve/main/vi/vi_VN/25hours_single/low/vi_VN-25hours_single-low.onnx',
    configUrl:
      'https://huggingface.co/diffusionstudio/piper-voices/resolve/main/vi/vi_VN/25hours_single/low/vi_VN-25hours_single-low.onnx.json',
    defaultSpeakerId: 0,
    isMultiSpeaker: false,
    speakers: [
      {
        id: 0,
        key: 'default',
        label: '0 · InfoRe 25h (Nam mặc định)',
        shortLabel: '25h Single',
        gender: 'male',
      },
    ],
    sampleRate: 16000,
    numSymbols: 130,
    espeakVoice: 'vi',
    phonemeType: 'espeak',
    phonemizerNotes:
      'Bảng cũ 130 ký hiệu [0..129]; engine tự lọc các ID thanh điệu 130–153 từ piper-wasm để tránh lỗi vượt biên ONNX Gather.',
    defaultInference: {
      length_scale: 1.0,
      noise_scale: 0.667,
      noise_w: 0.8,
    },
    isBaseline: true,
    fallbackVoiceId: BASELINE_FALLBACK_VOICE_ID,
    repoUrl: 'https://huggingface.co/diffusionstudio/piper-voices',
    licenseNote: 'InfoRe 25h Single',
    description: 'Giọng trầm nam tính (16kHz) — giữ nguyên làm baseline cho lời dẫn hoặc nhân vật nam.',
  },
  {
    id: 'vi_VN-vivos-x_low',
    label: 'VIVOS Corpus (Nhẹ · 16kHz · Baseline)',
    shortLabel: 'VIVOS (Nhẹ)',
    modelType: 'piper-vits-baseline',
    gender: 'neutral',
    quality: 'X-Low',
    sizeLabel: '~60 MB',
    estimatedBytes: 60_000_000,
    onnxUrl:
      'https://huggingface.co/diffusionstudio/piper-voices/resolve/main/vi/vi_VN/vivos/x_low/vi_VN-vivos-x_low.onnx',
    configUrl:
      'https://huggingface.co/diffusionstudio/piper-voices/resolve/main/vi/vi_VN/vivos/x_low/vi_VN-vivos-x_low.onnx.json',
    defaultSpeakerId: 0,
    isMultiSpeaker: false,
    speakers: [
      {
        id: 0,
        key: 'default',
        label: '0 · VIVOS (Mặc định)',
        shortLabel: 'VIVOS',
        gender: 'neutral',
      },
    ],
    sampleRate: 16000,
    numSymbols: 130,
    espeakVoice: 'vi',
    phonemeType: 'espeak',
    phonemizerNotes:
      'Bảng cũ 130 ký hiệu [0..129]; engine tự lọc ID vượt biên để giữ tương thích ngược.',
    defaultInference: {
      length_scale: 1.0,
      noise_scale: 0.667,
      noise_w: 0.8,
    },
    isBaseline: true,
    fallbackVoiceId: BASELINE_FALLBACK_VOICE_ID,
    repoUrl: 'https://huggingface.co/diffusionstudio/piper-voices',
    licenseNote: 'VIVOS Vietnamese Corpus',
    description: 'Phiên bản nhẹ từ tập dữ liệu VIVOS (16kHz), giữ nguyên làm baseline.',
  },
];

export const VOICE_MANIFEST_MAP: Record<PiperVietnameseVoiceId, PiperVoiceManifestEntry> =
  Object.fromEntries(VIETNAMESE_VOICE_MANIFEST.map((v) => [v.id, v])) as Record<
    PiperVietnameseVoiceId,
    PiperVoiceManifestEntry
  >;

export function getVoiceManifestById(voiceId: string | undefined): PiperVoiceManifestEntry {
  if (voiceId && voiceId in VOICE_MANIFEST_MAP) {
    return VOICE_MANIFEST_MAP[voiceId as PiperVietnameseVoiceId];
  }
  return VOICE_MANIFEST_MAP[BASELINE_FALLBACK_VOICE_ID];
}

export function getVoiceSpeakers(voiceId: PiperVietnameseVoiceId): TtsSpeakerInfo[] {
  return getVoiceManifestById(voiceId).speakers;
}

export function clampSpeakerId(
  speakerId: number | undefined,
  manifest: PiperVoiceManifestEntry
): number {
  if (!manifest.isMultiSpeaker || manifest.speakers.length <= 1) return 0;
  const raw = typeof speakerId === 'number' && Number.isFinite(speakerId)
    ? Math.floor(speakerId)
    : manifest.defaultSpeakerId;
  return Math.max(0, Math.min(manifest.speakers.length - 1, raw));
}

export function clampInferenceParams(
  params: Partial<TtsInferenceParams> | undefined,
  fallback: TtsInferenceParams = DEFAULT_DIALOGUE_INFERENCE
): TtsInferenceParams {
  const num = (v: unknown, def: number, min: number, max: number) => {
    if (typeof v !== 'number' || !Number.isFinite(v)) return def;
    return Math.max(min, Math.min(max, Number(v.toFixed(3))));
  };
  return {
    length_scale: num(params?.length_scale, fallback.length_scale, 0.55, 1.8),
    noise_scale: num(params?.noise_scale, fallback.noise_scale, 0.05, 1.5),
    noise_w: num(params?.noise_w, fallback.noise_w, 0.05, 1.5),
  };
}

/**
 * Validates a Piper/VITS .onnx.json config before running WASM inference.
 * Catches corrupted JSON, missing core tokens, mismatched phoneme maps, wrong espeak language,
 * or invalid sample rates / speaker counts so UI never hangs silently.
 */
export function validatePiperModelConfig(
  rawConfig: unknown,
  manifest?: PiperVoiceManifestEntry
): PiperConfigValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!rawConfig || typeof rawConfig !== 'object' || Array.isArray(rawConfig)) {
    return {
      valid: false,
      errors: ['File config.json không hợp lệ (không phải JSON object).'],
      warnings,
    };
  }

  const cfg = rawConfig as PiperModelConfigJson;

  // 1. Sample rate
  const sampleRate = cfg.audio?.sample_rate;
  if (
    typeof sampleRate !== 'number' ||
    !Number.isFinite(sampleRate) ||
    sampleRate < 8000 ||
    sampleRate > 48000
  ) {
    errors.push(`audio.sample_rate không hợp lệ (${String(sampleRate)}).`);
  }

  // 2. eSpeak voice compatibility
  const espeakVoice = typeof cfg.espeak?.voice === 'string' ? cfg.espeak.voice.trim() : '';
  if (!espeakVoice) {
    errors.push('Thiếu cấu hình espeak.voice trong config.json.');
  } else if (!espeakVoice.toLowerCase().startsWith('vi')) {
    warnings.push(
      `espeak.voice là "${espeakVoice}" (khác "vi") — phát âm tiếng Việt có thể sai thanh điệu.`
    );
  }

  // 3. Phoneme ID map & core token verification
  const phonemeMap = cfg.phoneme_id_map;
  let phonemeMapSize = 0;
  let maxPhonemeId = -1;
  if (!phonemeMap || typeof phonemeMap !== 'object' || Array.isArray(phonemeMap)) {
    errors.push('Thiếu bảng phoneme_id_map trong config.json.');
  } else {
    const entries = Object.entries(phonemeMap);
    phonemeMapSize = entries.length;
    if (phonemeMapSize < 20) {
      errors.push(`Bảng phoneme_id_map quá ngắn (${phonemeMapSize} ký hiệu).`);
    }
    const requiredCore: Array<[string, number]> = [
      ['_', 0],
      ['^', 1],
      ['$', 2],
      [' ', 3],
    ];
    for (const [token, expectedId] of requiredCore) {
      const mapped = phonemeMap[token];
      if (!Array.isArray(mapped) || mapped.length === 0) {
        errors.push(`Thiếu ký hiệu bắt buộc "${token}" trong phoneme_id_map.`);
      } else if (mapped[0] !== expectedId) {
        warnings.push(
          `Ký hiệu "${token}" ánh xạ tới ID ${mapped[0]} (khác chuẩn Piper ${expectedId}).`
        );
      }
    }
    for (const [, ids] of entries) {
      if (!Array.isArray(ids)) continue;
      for (const id of ids) {
        if (typeof id === 'number' && Number.isFinite(id) && id > maxPhonemeId) {
          maxPhonemeId = id;
        }
      }
    }
  }

  // 4. num_symbols bounds check
  const numSymbols = cfg.num_symbols;
  if (typeof numSymbols !== 'number' || !Number.isFinite(numSymbols) || numSymbols < 3) {
    errors.push(`num_symbols không hợp lệ (${String(numSymbols)}).`);
  } else if (maxPhonemeId >= numSymbols) {
    errors.push(
      `ID ký hiệu lớn nhất (${maxPhonemeId}) vượt quá num_symbols (${numSymbols}) — có thể gây crash ONNX Gather.`
    );
  } else if (numSymbols < 154) {
    warnings.push(
      `Mô hình dùng bảng ${numSymbols} ký hiệu (cũ) — engine sẽ tự lọc ID vượt biên khi chạy eSpeak-NG.`
    );
  }

  // 5. Speaker map check
  const speakerIdMap: Record<string, number> =
    cfg.speaker_id_map && typeof cfg.speaker_id_map === 'object' ? cfg.speaker_id_map : {};
  const mapCount = Object.keys(speakerIdMap).length;
  const declaredSpeakers =
    typeof cfg.num_speakers === 'number' && cfg.num_speakers > 0
      ? Math.floor(cfg.num_speakers)
      : Math.max(1, mapCount || 1);

  if (manifest?.isMultiSpeaker && declaredSpeakers < 2) {
    warnings.push(
      `Manifest đánh dấu multi-speaker nhưng config.json chỉ khai báo ${declaredSpeakers} giọng.`
    );
  }
  if (mapCount > 0 && declaredSpeakers !== mapCount) {
    warnings.push(
      `num_speakers (${declaredSpeakers}) khác số mục trong speaker_id_map (${mapCount}).`
    );
  }

  // 6. Inference defaults
  const inference = clampInferenceParams(
    cfg.inference,
    manifest?.defaultInference || DEFAULT_DIALOGUE_INFERENCE
  );

  if (errors.length > 0) {
    return { valid: false, errors, warnings };
  }

  return {
    valid: true,
    errors,
    warnings,
    normalizedConfig: {
      sampleRate: sampleRate as number,
      espeakVoice,
      numSymbols: numSymbols as number,
      numSpeakers: declaredSpeakers,
      speakerIdMap,
      phonemeMapSize,
      maxPhonemeId,
      inference,
    },
  };
}

// ---------------------------------------------------------------------------
// Lightweight Vietnamese number/date/percent normalizer (100% offline/local)
// Helps VITS v3 read numbers cleanly without altering on-screen subtitles.
// ---------------------------------------------------------------------------

const VI_DIGITS = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];

function readThreeDigitsVi(n: number, isFirstGroup: boolean): string {
  const hundreds = Math.floor(n / 100);
  const tens = Math.floor((n % 100) / 10);
  const ones = n % 10;
  const parts: string[] = [];

  if (hundreds > 0 || !isFirstGroup) {
    parts.push(`${VI_DIGITS[hundreds]} trăm`);
  }
  if (tens === 0) {
    if (ones > 0) {
      if (hundreds > 0 || !isFirstGroup) parts.push('lẻ');
      parts.push(VI_DIGITS[ones]);
    }
  } else if (tens === 1) {
    parts.push('mười');
    if (ones === 5) parts.push('lăm');
    else if (ones > 0) parts.push(VI_DIGITS[ones]);
  } else {
    parts.push(`${VI_DIGITS[tens]} mươi`);
    if (ones === 1) parts.push('mốt');
    else if (ones === 4) parts.push('tư');
    else if (ones === 5) parts.push('lăm');
    else if (ones > 0) parts.push(VI_DIGITS[ones]);
  }

  return parts.join(' ');
}

export function numberToVietnameseWords(numStr: string): string {
  const clean = numStr.replace(/[.,_\s]/g, '');
  if (!/^\d+$/.test(clean) || clean.length > 15) return numStr;
  const value = Number(clean);
  if (!Number.isFinite(value)) return numStr;
  if (value === 0) return 'không';

  const units = ['', 'nghìn', 'triệu', 'tỷ', 'nghìn tỷ'];
  const groups: number[] = [];
  let temp = value;
  while (temp > 0) {
    groups.push(temp % 1000);
    temp = Math.floor(temp / 1000);
  }

  const out: string[] = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    const g = groups[i];
    if (g === 0) continue;
    const text = readThreeDigitsVi(g, i === groups.length - 1);
    const unit = units[i] || '';
    out.push(unit ? `${text} ${unit}` : text);
  }
  return out.join(' ').trim();
}

export function normalizeVietnameseNumbersForSpeech(text: string): string {
  let s = text;
  // Dates like 15/03/2026 or 15/3
  s = s.replace(
    /\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/g,
    (_, d: string, m: string, y?: string) => {
      const base = `${numberToVietnameseWords(d)} tháng ${numberToVietnameseWords(m)}`;
      return y ? `${base} năm ${numberToVietnameseWords(y)}` : base;
    }
  );
  // Currency with VND/đồng/đ
  s = s.replace(
    /\b(\d{1,3}(?:[.,]\d{3})+|\d+)\s*(?:đồng|vnđ|vnd|đ)\b/gi,
    (_, amt: string) => `${numberToVietnameseWords(amt)} đồng`
  );
  // Percentage
  s = s.replace(/\b(\d+)\s*%/g, (_, pct: string) => `${numberToVietnameseWords(pct)} phần trăm`);
  // Thousands-separated numbers (e.g. 8.560.000 or 1,250)
  s = s.replace(/\b\d{1,3}(?:[.,]\d{3})+\b/g, (m) => numberToVietnameseWords(m));
  // Plain integers (1–9 digits)
  s = s.replace(/\b\d{1,9}\b/g, (m) => {
    // Keep leading-zero strings (e.g. 09, 007) digit-by-digit
    if (m.length > 1 && m.startsWith('0')) {
      return m
        .split('')
        .map((c) => VI_DIGITS[Number(c)] ?? c)
        .join(' ');
    }
    return numberToVietnameseWords(m);
  });
  return s.replace(/\s+/g, ' ').trim();
}

export function formatBytesCompact(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
