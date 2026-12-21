import React, { useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';

export type ProcessingAccent = 'white' | 'emerald' | 'amber' | 'sky';

export interface ProcessingTaskState {
  stage?: string;
  title: string;
  status?: string;
  percent?: number | null;
  stepLabel?: string;
  accent?: ProcessingAccent;
  hint?: string;
}

interface ProcessingOverlayProps extends ProcessingTaskState {
  open: boolean;
  onCancel?: () => void;
  cancelLabel?: string;
  variant?: 'fullscreen' | 'contained';
  zIndexClass?: string;
}

const ACCENT_MAP: Record<
  ProcessingAccent,
  {
    badge: string;
    bar: string;
    spinner: string;
    percent: string;
  }
> = {
  white: {
    badge: 'bg-white/10 border-white/25 text-white',
    bar: 'bg-white',
    spinner: 'text-white',
    percent: 'text-white',
  },
  emerald: {
    badge: 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300',
    bar: 'bg-emerald-400',
    spinner: 'text-emerald-400',
    percent: 'text-emerald-300',
  },
  amber: {
    badge: 'bg-amber-500/15 border-amber-400/40 text-amber-300',
    bar: 'bg-amber-400',
    spinner: 'text-amber-400',
    percent: 'text-amber-300',
  },
  sky: {
    badge: 'bg-sky-500/15 border-sky-400/40 text-sky-300',
    bar: 'bg-sky-400',
    spinner: 'text-sky-400',
    percent: 'text-sky-300',
  },
};

function formatElapsed(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return m > 0 ? `${m}:${String(s).padStart(2, '0')}` : `${s}s`;
}

/**
 * Reusable studio loading overlay with determinate/indeterminate progress bar.
 * Tracks elapsed time internally so parent heavy views never re-render every second.
 */
export const ProcessingOverlay: React.FC<ProcessingOverlayProps> = ({
  open,
  stage,
  title,
  status,
  percent,
  stepLabel,
  accent = 'white',
  hint = 'Vui lòng giữ tab trình duyệt mở trong khi hệ thống xử lý.',
  onCancel,
  cancelLabel = 'Hủy',
  variant = 'fullscreen',
  zIndexClass = 'z-[95]',
}) => {
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    if (!open) {
      setElapsedMs(0);
      return;
    }
    const start = Date.now();
    setElapsedMs(0);
    const id = window.setInterval(() => {
      setElapsedMs(Date.now() - start);
    }, 500);
    return () => window.clearInterval(id);
  }, [open]);

  if (!open) return null;

  const isDeterminate = typeof percent === 'number' && Number.isFinite(percent);
  const clampedPct = isDeterminate
    ? Math.max(0, Math.min(100, Math.round(percent)))
    : 0;
  const styles = ACCENT_MAP[accent];

  const posClass = variant === 'fullscreen' ? 'fixed inset-0' : 'absolute inset-0';

  return (
    <div
      className={`${posClass} ${zIndexClass} flex items-center justify-center bg-black/72 backdrop-blur-[2px] p-4 select-none`}
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label={title}
    >
      <div className="w-full max-w-md bg-[#16161c] border-2 border-[#3a3a4a] shadow-[6px_6px_0_#000000] p-5 space-y-4 text-white">
        {/* Top Row: Stage badge + Elapsed timer */}
        <div className="flex items-center justify-between gap-2">
          {stage ? (
            <span
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 border font-mono text-[10px] font-bold uppercase tracking-[0.08em] ${styles.badge}`}
            >
              <Loader2 className={`w-3 h-3 animate-spin shrink-0 ${styles.spinner}`} />
              {stage}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-white/65">
              <Loader2 className={`w-3.5 h-3.5 animate-spin shrink-0 ${styles.spinner}`} />
              ĐANG XỬ LÝ
            </span>
          )}
          <div className="flex items-center gap-2 font-mono text-[10px] text-white/55 tabular-nums">
            {stepLabel && (
              <span className="px-1.5 py-0.5 bg-[#0e0e12] border border-[#2f2f3c] text-white/80 font-bold">
                {stepLabel}
              </span>
            )}
            <span>{formatElapsed(elapsedMs)}</span>
          </div>
        </div>

        {/* Title & live status */}
        <div className="space-y-1">
          <h3 className="text-sm sm:text-[15px] font-bold text-white leading-snug">
            {title}
          </h3>
          {status && (
            <p className="font-mono text-[11px] text-white/70 leading-relaxed line-clamp-2 min-h-[1.5rem]">
              {status}
            </p>
          )}
        </div>

        {/* Progress Bar */}
        <div className="space-y-1.5">
          <div className="w-full h-2.5 bg-[#0b0b0f] border border-[#363644] overflow-hidden relative">
            {isDeterminate ? (
              <div
                className={`h-full transition-[width] duration-150 ease-out ${styles.bar}`}
                style={{ width: `${clampedPct}%` }}
              />
            ) : (
              <div className={`h-full w-2/5 progress-indeterminate ${styles.bar}`} />
            )}
          </div>
          <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
            <span className="text-white/45 truncate text-[10px]">{hint}</span>
            <span className={`font-bold tabular-nums shrink-0 ${styles.percent}`}>
              {isDeterminate ? `${clampedPct}%` : '...'}
            </span>
          </div>
        </div>

        {/* Optional Cancel Action */}
        {onCancel && (
          <div className="pt-1 flex justify-end border-t border-dashed border-[#2f2f3c]">
            <button
              type="button"
              onClick={onCancel}
              className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#454558] bg-[#1f1f28] hover:bg-red-950/70 hover:border-red-400/60 hover:text-red-200 text-white/85 font-mono text-[11px] font-bold transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              {cancelLabel}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
