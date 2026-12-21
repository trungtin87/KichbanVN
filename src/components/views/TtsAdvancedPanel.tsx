import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  HardDrive,
  RotateCcw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { PiperVietnameseVoiceId, TtsInferenceParams } from '../../types/storyboard';
import {
  DEFAULT_DIALOGUE_INFERENCE,
  DEFAULT_NARRATION_INFERENCE,
  formatBytesCompact,
  StoredVoiceDetail,
  VIETNAMESE_VOICE_MANIFEST,
} from '../../utils/piperTtsEngine';

interface TtsAdvancedPanelProps {
  narrationInference: TtsInferenceParams;
  dialogueInference: TtsInferenceParams;
  normalizeNumbers: boolean;
  voiceDetails: StoredVoiceDetail[];
  ttsBusy: boolean;
  lastFallbackInfo: { voiceId: PiperVietnameseVoiceId; reason: string } | null;
  lastTimingInfo: { voiceId: PiperVietnameseVoiceId; loadTimeMs?: number; synthTimeMs?: number } | null;
  onChangeNarrationInference: (next: TtsInferenceParams) => void;
  onChangeDialogueInference: (next: TtsInferenceParams) => void;
  onToggleNormalizeNumbers: (next: boolean) => void;
  onDownloadVoice: (voiceId: PiperVietnameseVoiceId) => void;
  onRemoveVoiceModel: (voiceId: PiperVietnameseVoiceId) => void;
  onClearVoiceClips: (voiceId: PiperVietnameseVoiceId) => void;
  onClearFallbackBanner: () => void;
}

const SliderRow: React.FC<{
  label: string;
  hint: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (val: number) => void;
}> = ({ label, hint, value, min, max, step, onChange }) => (
  <label className="block space-y-1">
    <div className="flex items-center justify-between gap-2 font-mono text-[9px] uppercase">
      <span className="text-white/75" title={hint}>
        {label}
      </span>
      <span className="tabular-nums font-bold text-white">{value.toFixed(2)}</span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      title={hint}
      className="w-full h-1.5 accent-white cursor-pointer"
    />
  </label>
);

export const TtsAdvancedPanel: React.FC<TtsAdvancedPanelProps> = ({
  narrationInference,
  dialogueInference,
  normalizeNumbers,
  voiceDetails,
  ttsBusy,
  lastFallbackInfo,
  lastTimingInfo,
  onChangeNarrationInference,
  onChangeDialogueInference,
  onToggleNormalizeNumbers,
  onDownloadVoice,
  onRemoveVoiceModel,
  onClearVoiceClips,
  onClearFallbackBanner,
}) => {
  const detailsMap = new Map(voiceDetails.map((d) => [d.voiceId, d]));

  return (
    <div className="pt-2.5 border-t border-dashed border-[#282832] space-y-3">
      {/* Fallback Warning Banner */}
      {lastFallbackInfo && (
        <div className="p-2 bg-amber-950/50 border border-amber-500/50 flex items-start justify-between gap-2 font-mono text-[10px] text-amber-200">
          <div className="flex items-start gap-1.5 min-w-0">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-300" />
            <span className="leading-snug">
              <strong>Đã tự chuyển về Baseline (VAIS-1000)</strong> do lỗi từ{' '}
              <code>{lastFallbackInfo.voiceId}</code>: {lastFallbackInfo.reason}
            </span>
          </div>
          <button
            onClick={onClearFallbackBanner}
            className="text-[9px] uppercase px-1.5 py-0.5 border border-amber-500/40 hover:bg-amber-500/20 shrink-0 cursor-pointer"
          >
            Đóng
          </button>
        </div>
      )}

      {/* Per-role Inference Parameters: Narration vs Dialogue */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        <div className="p-2.5 bg-[#15151c] border border-[#2f2f3c] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-bold uppercase text-sky-300">
              Tham số Lời dẫn
            </span>
            <button
              onClick={() => onChangeNarrationInference({ ...DEFAULT_NARRATION_INFERENCE })}
              className="inline-flex items-center gap-1 font-mono text-[9px] uppercase text-white/55 hover:text-white cursor-pointer"
              title="Đưa về mặc định cho lời dẫn"
            >
              <RotateCcw className="w-2.5 h-2.5" />
              Mặc định
            </button>
          </div>
          <SliderRow
            label="length_scale (Tốc độ)"
            hint="Lớn hơn 1.0 đọc chậm rõ hơn, nhỏ hơn 1.0 đọc nhanh hơn"
            value={narrationInference.length_scale}
            min={0.65}
            max={1.5}
            step={0.02}
            onChange={(length_scale) =>
              onChangeNarrationInference({ ...narrationInference, length_scale })
            }
          />
          <SliderRow
            label="noise_scale (Biểu cảm)"
            hint="Độ biến thiên thanh điệu/cảm xúc (mặc định Piper: 0.60–0.67)"
            value={narrationInference.noise_scale}
            min={0.15}
            max={1.2}
            step={0.02}
            onChange={(noise_scale) =>
              onChangeNarrationInference({ ...narrationInference, noise_scale })
            }
          />
          <SliderRow
            label="noise_w (Nhịp âm)"
            hint="Độ tự nhiên trường độ âm tiết (mặc định Piper: 0.75–0.80)"
            value={narrationInference.noise_w}
            min={0.15}
            max={1.2}
            step={0.02}
            onChange={(noise_w) =>
              onChangeNarrationInference({ ...narrationInference, noise_w })
            }
          />
        </div>

        <div className="p-2.5 bg-[#15151c] border border-[#2f2f3c] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-bold uppercase text-emerald-300">
              Tham số Lời thoại
            </span>
            <button
              onClick={() => onChangeDialogueInference({ ...DEFAULT_DIALOGUE_INFERENCE })}
              className="inline-flex items-center gap-1 font-mono text-[9px] uppercase text-white/55 hover:text-white cursor-pointer"
              title="Đưa về mặc định cho lời thoại"
            >
              <RotateCcw className="w-2.5 h-2.5" />
              Mặc định
            </button>
          </div>
          <SliderRow
            label="length_scale (Tốc độ)"
            hint="Lớn hơn 1.0 đọc chậm hơn, nhỏ hơn 1.0 đọc nhanh hơn"
            value={dialogueInference.length_scale}
            min={0.65}
            max={1.5}
            step={0.02}
            onChange={(length_scale) =>
              onChangeDialogueInference({ ...dialogueInference, length_scale })
            }
          />
          <SliderRow
            label="noise_scale (Biểu cảm)"
            hint="Độ biến thiên thanh điệu/cảm xúc (khuyên dùng VITS v3: 0.67)"
            value={dialogueInference.noise_scale}
            min={0.15}
            max={1.2}
            step={0.02}
            onChange={(noise_scale) =>
              onChangeDialogueInference({ ...dialogueInference, noise_scale })
            }
          />
          <SliderRow
            label="noise_w (Nhịp âm)"
            hint="Độ tự nhiên trường độ âm tiết (khuyên dùng VITS v3: 0.80)"
            value={dialogueInference.noise_w}
            min={0.15}
            max={1.2}
            step={0.02}
            onChange={(noise_w) =>
              onChangeDialogueInference({ ...dialogueInference, noise_w })
            }
          />
        </div>
      </div>

      {/* Text Normalization & Timing Readout */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-2 bg-[#15151c] border border-[#2f2f3c]">
        <label className="inline-flex items-center gap-2 font-mono text-[10px] text-white/85 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={normalizeNumbers}
            onChange={(e) => onToggleNormalizeNumbers(e.target.checked)}
            className="accent-white cursor-pointer"
          />
          <span>
            Chuẩn hóa số, ngày (dd/mm), tiền tệ & % sang chữ tiếng Việt trước khi đọc{' '}
            <span className="text-white/45">(khuyên bật cho VITS v3)</span>
          </span>
        </label>

        {lastTimingInfo && (
          <span className="font-mono text-[9px] text-white/55 tabular-nums">
            Lần đọc gần nhất ({lastTimingInfo.voiceId.replace('vi_VN-', '')}): nạp{' '}
            {lastTimingInfo.loadTimeMs ?? 0}ms · tổng hợp {lastTimingInfo.synthTimeMs ?? 0}ms
          </span>
        )}
      </div>

      {/* Per-Voice Manifest & Local Cache Manager */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2 font-mono text-[9px] uppercase tracking-[0.06em] text-white/55">
          <span className="inline-flex items-center gap-1.5">
            <HardDrive className="w-3 h-3" />
            Danh mục mô hình & bộ nhớ đệm cục bộ (OPFS / Cache Storage / IndexedDB)
          </span>
          <span className="hidden sm:inline text-white/40">
            eSpeak-NG &quot;vi&quot; · tự động kiểm tra config.json trước khi suy luận
          </span>
        </div>

        <div className="grid grid-cols-1 gap-1.5">
          {VIETNAMESE_VOICE_MANIFEST.map((entry) => {
            const detail = detailsMap.get(entry.id);
            const isStored = Boolean(detail?.stored);
            const hasClips = (detail?.clipCount || 0) > 0;
            const validationWarnCount = detail?.validationWarnings?.length || 0;
            const validationErrCount = detail?.validationErrors?.length || 0;

            return (
              <div
                key={entry.id}
                className="p-2 bg-[#15151c] border border-[#2f2f3c] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-1.5 flex-wrap font-mono text-[10px]">
                    <span
                      className={`px-1.5 py-0.5 text-[9px] font-bold uppercase border ${
                        entry.modelType === 'piper-vits-v3'
                          ? 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                          : 'bg-white/5 border-[#363644] text-white/65'
                      }`}
                    >
                      {entry.modelType === 'piper-vits-v3' ? 'VITS v3 · 257h' : 'Baseline'}
                    </span>
                    <span className="font-bold text-white truncate">{entry.label}</span>
                    {entry.isMultiSpeaker && (
                      <span className="px-1 py-0.5 text-[9px] bg-violet-500/15 border border-violet-400/40 text-violet-200">
                        {entry.speakers.length} giọng
                      </span>
                    )}
                    <span className="text-[9px] text-white/45 tabular-nums">
                      {(entry.sampleRate / 1000).toFixed(1)}kHz · {entry.numSymbols} ký hiệu ·{' '}
                      {entry.sizeLabel}
                    </span>
                    {isStored && detail?.validationOk === true && (
                      <span
                        className="inline-flex items-center gap-0.5 text-[9px] text-emerald-300"
                        title={
                          validationWarnCount > 0
                            ? detail.validationWarnings.join('\n')
                            : 'config.json & phoneme_id_map hợp lệ'
                        }
                      >
                        <ShieldCheck className="w-3 h-3" />
                        {validationWarnCount > 0 ? `Hợp lệ (${validationWarnCount} lưu ý)` : 'Hợp lệ'}
                      </span>
                    )}
                    {isStored && detail?.validationOk === false && (
                      <span
                        className="inline-flex items-center gap-0.5 text-[9px] text-red-300"
                        title={detail.validationErrors.join('\n')}
                      >
                        <AlertTriangle className="w-3 h-3" />
                        Lỗi config ({validationErrCount})
                      </span>
                    )}
                  </div>
                  <p className="font-mono text-[9px] text-white/50 leading-snug">
                    {entry.phonemizerNotes}
                  </p>
                  <div className="flex items-center gap-2 flex-wrap font-mono text-[9px] text-white/55 tabular-nums">
                    {isStored ? (
                      <span className="inline-flex items-center gap-1 text-emerald-300/90">
                        <CheckCircle2 className="w-2.5 h-2.5" />
                        Model: {formatBytesCompact(detail?.modelBytes || 0)} (
                        {detail?.storageSource === 'opfs' ? 'OPFS' : 'Cache'})
                      </span>
                    ) : (
                      <span className="text-white/40">Chưa tải về máy</span>
                    )}
                    {hasClips && (
                      <span className="text-sky-300/90">
                        · WAV cache: {detail?.clipCount} câu (
                        {formatBytesCompact(detail?.clipBytes || 0)})
                      </span>
                    )}
                    <span className="text-white/35">· {entry.licenseNote}</span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                  <button
                    onClick={() => onDownloadVoice(entry.id)}
                    disabled={ttsBusy}
                    className="h-7 px-2 border border-[#363644] bg-[#1c1c24] hover:bg-white hover:text-[#121214] text-white font-mono text-[9px] font-bold uppercase inline-flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                    title={isStored ? 'Tải lại mô hình này' : 'Tải mô hình về bộ nhớ cục bộ'}
                  >
                    <Download className="w-3 h-3" />
                    <span>{isStored ? 'Tải lại' : 'Tải'}</span>
                  </button>
                  {isStored && (
                    <button
                      onClick={() => onRemoveVoiceModel(entry.id)}
                      disabled={ttsBusy}
                      className="h-7 px-2 border border-[#363644] bg-[#1c1c24] hover:bg-red-950/70 hover:border-red-500/60 text-white/75 hover:text-red-200 font-mono text-[9px] font-bold uppercase inline-flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                      title={`Xóa cache file model ${entry.shortLabel}`}
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Xóa model</span>
                    </button>
                  )}
                  {hasClips && (
                    <button
                      onClick={() => onClearVoiceClips(entry.id)}
                      disabled={ttsBusy}
                      className="h-7 px-2 border border-[#363644] bg-[#1c1c24] hover:bg-amber-950/60 hover:border-amber-500/50 text-white/65 hover:text-amber-200 font-mono text-[9px] font-bold uppercase inline-flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                      title={`Xóa ${detail?.clipCount} file WAV đã sinh bởi ${entry.shortLabel}`}
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                      <span>Xóa WAV</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
