import type { FFmpeg } from '@ffmpeg/ffmpeg';

export type FfmpegThreadMode = 'mt' | 'st';

export interface LoadedFfmpegHandle {
  ffmpeg: FFmpeg;
  mode: FfmpegThreadMode;
  coreLabel: string;
}

export interface FfmpegLoadProgress {
  percent: number;
  detail: string;
}

interface CoreCandidate {
  mode: FfmpegThreadMode;
  label: string;
  baseUrl: string;
}

const CORE_VERSION = '0.13.0';

const MT_CANDIDATES: CoreCandidate[] = [
  {
    mode: 'mt',
    label: 'FFmpeg.wasm đa luồng (jsDelivr)',
    baseUrl: `https://cdn.jsdelivr.net/npm/@ffmpeg/core-mt@${CORE_VERSION}/dist/esm`,
  },
  {
    mode: 'mt',
    label: 'FFmpeg.wasm đa luồng (unpkg)',
    baseUrl: `https://unpkg.com/@ffmpeg/core-mt@${CORE_VERSION}/dist/esm`,
  },
];

const ST_CANDIDATES: CoreCandidate[] = [
  {
    mode: 'st',
    label: 'FFmpeg.wasm đơn luồng (jsDelivr)',
    baseUrl: `https://cdn.jsdelivr.net/npm/@ffmpeg/core@${CORE_VERSION}/dist/esm`,
  },
  {
    mode: 'st',
    label: 'FFmpeg.wasm đơn luồng (unpkg)',
    baseUrl: `https://unpkg.com/@ffmpeg/core@${CORE_VERSION}/dist/esm`,
  },
];

let cachedHandle: LoadedFfmpegHandle | null = null;
const cachedBlobUrls = new Map<string, string>();

/** Kiểm tra môi trường hiện tại có hỗ trợ SharedArrayBuffer + crossOriginIsolated hay không */
export function canUseFfmpegMultiThread(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    typeof SharedArrayBuffer !== 'undefined' &&
    Boolean((globalThis as { crossOriginIsolated?: boolean }).crossOriginIsolated)
  );
}

/** Nhận diện lỗi hết bộ nhớ WebAssembly để báo người dùng cách khắc phục */
export function isFfmpegMemoryError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || '');
  return /memory access out of bounds|cannot enlarge memory|out of memory|oom|allocation failed|array buffer allocation|runtimeerror/i.test(
    msg
  );
}

/** Tải tệp từ CDN có báo tiến trình và hỗ trợ hủy giữa chừng bằng AbortSignal */
async function fetchAssetToBlobUrl(
  url: string,
  mimeType: string,
  signal?: AbortSignal,
  onProgress?: (loadedBytes: number, totalBytes: number) => void
): Promise<string> {
  const existing = cachedBlobUrls.get(url);
  if (existing) {
    onProgress?.(1, 1);
    return existing;
  }

  const res = await fetch(url, { signal, mode: 'cors', credentials: 'omit' });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} khi tải ${url}`);
  }

  const contentLengthHeader = res.headers.get('content-length');
  const totalBytes = contentLengthHeader ? Number(contentLengthHeader) || 0 : 0;

  let blob: Blob;
  if (res.body && typeof res.body.getReader === 'function') {
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let loadedBytes = 0;

    while (true) {
      if (signal?.aborted) {
        await reader.cancel().catch(() => {});
        throw new DOMException('Đã hủy tải FFmpeg.', 'AbortError');
      }
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        loadedBytes += value.byteLength;
        onProgress?.(loadedBytes, totalBytes);
      }
    }
    blob = new Blob(chunks as BlobPart[], { type: mimeType });
  } else {
    const buf = await res.arrayBuffer();
    onProgress?.(buf.byteLength, buf.byteLength);
    blob = new Blob([buf], { type: mimeType });
  }

  const blobUrl = URL.createObjectURL(blob);
  cachedBlobUrls.set(url, blobUrl);
  return blobUrl;
}

/** Chấm dứt worker FFmpeg khi bị hủy hoặc gặp lỗi crash/OOM để giải phóng RAM */
export function resetSharedFFmpeg(): void {
  if (cachedHandle) {
    try {
      cachedHandle.ffmpeg.terminate();
    } catch {
      // bỏ qua nếu worker đã dừng
    }
    cachedHandle = null;
  }
}

/**
 * Lazy-load FFmpeg.wasm chỉ khi người dùng bấm xuất video.
 * Tự động ưu tiên đa luồng khi có SharedArrayBuffer + COOP/COEP, fallback về đơn luồng
 * trong iframe hoặc trình duyệt hạn chế isolation.
 */
export async function getSharedFFmpeg(options: {
  signal?: AbortSignal;
  onProgress?: (p: FfmpegLoadProgress) => void;
}): Promise<LoadedFfmpegHandle> {
  const { signal, onProgress } = options;
  if (signal?.aborted) {
    throw new Error('Đã hủy xuất video.');
  }

  if (cachedHandle && cachedHandle.ffmpeg.loaded) {
    onProgress?.({
      percent: 100,
      detail: `Sẵn sàng ${cachedHandle.coreLabel} (đã nạp trong bộ nhớ).`,
    });
    return cachedHandle;
  }

  resetSharedFFmpeg();

  onProgress?.({ percent: 5, detail: 'Đang nạp mô-đun FFmpeg.wasm...' });
  const { FFmpeg } = await import('@ffmpeg/ffmpeg');

  const mtAllowed = canUseFfmpegMultiThread();
  const candidates: CoreCandidate[] = mtAllowed
    ? [...MT_CANDIDATES, ...ST_CANDIDATES]
    : [...ST_CANDIDATES];

  let lastErr: unknown = null;

  for (let i = 0; i < candidates.length; i++) {
    const cand = candidates[i];
    if (signal?.aborted) {
      throw new Error('Đã hủy xuất video.');
    }

    const ffmpeg = new FFmpeg();
    try {
      const jsUrl = `${cand.baseUrl}/ffmpeg-core.js`;
      const wasmUrl = `${cand.baseUrl}/ffmpeg-core.wasm`;

      onProgress?.({
        percent: 10,
        detail: `Đang tải ${cand.label}...`,
      });

      const coreBlobUrl = await fetchAssetToBlobUrl(jsUrl, 'text/javascript', signal);
      let lastReportMs = 0;
      const wasmBlobUrl = await fetchAssetToBlobUrl(
        wasmUrl,
        'application/wasm',
        signal,
        (loaded, total) => {
          const now = performance.now();
          if (now - lastReportMs < 120 && loaded < total) return;
          lastReportMs = now;
          const mb = (loaded / (1024 * 1024)).toFixed(1);
          if (total > 0) {
            const totalMb = (total / (1024 * 1024)).toFixed(1);
            const pct = Math.min(88, 12 + Math.round((loaded / total) * 76));
            onProgress?.({
              percent: pct,
              detail: `Đang tải nhân ${cand.mode === 'mt' ? 'đa luồng' : 'đơn luồng'} (${mb}/${totalMb} MB)...`,
            });
          } else {
            onProgress?.({
              percent: 55,
              detail: `Đang tải nhân ${cand.mode === 'mt' ? 'đa luồng' : 'đơn luồng'} (${mb} MB)...`,
            });
          }
        }
      );

      onProgress?.({
        percent: 90,
        detail: `Đang khởi tạo ${cand.label}...`,
      });

      const threadCount =
        cand.mode === 'mt'
          ? Math.max(2, Math.min(4, (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 2))
          : 1;

      await ffmpeg.load(
        {
          coreURL: coreBlobUrl,
          wasmURL: wasmBlobUrl,
          threads: threadCount,
        },
        { signal }
      );

      const handle: LoadedFfmpegHandle = {
        ffmpeg,
        mode: cand.mode,
        coreLabel: cand.mode === 'mt' ? 'FFmpeg.wasm (Đa luồng)' : 'FFmpeg.wasm (Đơn luồng)',
      };
      cachedHandle = handle;
      onProgress?.({
        percent: 100,
        detail: `Đã sẵn sàng ${handle.coreLabel}.`,
      });
      return handle;
    } catch (err) {
      try {
        ffmpeg.terminate();
      } catch {
        // bỏ qua lỗi khi dọn dẹp
      }
      if (signal?.aborted) {
        throw new Error('Đã hủy xuất video.');
      }
      lastErr = err;
      console.warn(`Không tải được ${cand.label}, thử nguồn dự phòng:`, err);
    }
  }

  const errDetail = lastErr instanceof Error ? lastErr.message : String(lastErr || '');
  throw new Error(
    `Không thể tải FFmpeg.wasm (${errDetail || 'kiểm tra kết nối mạng'}). Lần đầu xuất MP4 cần tải nhân mã hóa ~32MB từ CDN (các lần sau tự lưu cache cục bộ).`
  );
}

/** Xóa an toàn danh sách tệp tạm trong hệ thống tệp ảo MEMFS của FFmpeg */
export async function deleteFfmpegFilesSafe(ffmpeg: FFmpeg, paths: string[]): Promise<void> {
  for (const p of paths) {
    try {
      await ffmpeg.deleteFile(p);
    } catch {
      // tệp có thể không tồn tại hoặc worker đã đóng
    }
  }
}

/** Dọn toàn bộ thư mục làm việc tạm trong MEMFS sau khi xuất hoặc khi gặp lỗi */
export async function cleanupFfmpegWorkDir(ffmpeg: FFmpeg, dirPath: string): Promise<void> {
  try {
    const entries = await ffmpeg.listDir(dirPath);
    for (const entry of entries) {
      if (entry.name === '.' || entry.name === '..') continue;
      const fullPath = `${dirPath}/${entry.name}`;
      if (entry.isDir) {
        await cleanupFfmpegWorkDir(ffmpeg, fullPath);
        try {
          await ffmpeg.deleteDir(fullPath);
        } catch {
          // bỏ qua
        }
      } else {
        try {
          await ffmpeg.deleteFile(fullPath);
        } catch {
          // bỏ qua
        }
      }
    }
  } catch {
    // thư mục chưa tạo hoặc worker đã dừng
  }
}

/** Chuyển AudioBuffer đã trộn thành tệp WAV PCM 16-bit chuẩn để FFmpeg ghép AAC */
export function encodeAudioBufferToWav(buffer: AudioBuffer): Uint8Array {
  const numChannels = Math.min(2, Math.max(1, buffer.numberOfChannels));
  const sampleRate = buffer.sampleRate;
  const numFrames = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataByteLength = numFrames * blockAlign;
  const wavBuffer = new ArrayBuffer(44 + dataByteLength);
  const view = new DataView(wavBuffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataByteLength, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // AudioFormat = PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true); // BitsPerSample
  writeStr(36, 'data');
  view.setUint32(40, dataByteLength, true);

  const channels: Float32Array[] = [];
  for (let ch = 0; ch < numChannels; ch++) {
    channels.push(buffer.getChannelData(ch));
  }

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, channels[ch][i] || 0));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Uint8Array(wavBuffer);
}
