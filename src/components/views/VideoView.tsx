import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Film,
  Loader2,
  Pause,
  Play,
  Printer,
  Repeat,
  SkipBack,
  SkipForward,
  Subtitles,
  X,
} from 'lucide-react';
import { Project, Shot } from '../../types/storyboard';
import { LOOK_STYLES } from '../../data/presets';
import { ShotArtboardPreview } from '../canvas/ShotArtboardPreview';
import { getShotPrimaryText } from '../../utils/export';
import { exportProjectToVideo, VideoRenderProgress } from '../../utils/videoExport';
import { exportStoryboardPdf, PRINT_LAYOUT_META, PrintColumns } from '../../utils/pdfExport';

interface VideoViewProps {
  project: Project;
  onUpdateShot: (shotId: string, updater: (shot: Shot) => Shot) => void;
  onEditShot: (shotId: string) => void;
  openPrintSignal?: number;
}

const pad2 = (n: number) => String(n).padStart(2, '0');

export const VideoView: React.FC<VideoViewProps> = ({
  project,
  onUpdateShot,
  onEditShot,
  openPrintSignal,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loop, setLoop] = useState(true);
  const [showSubtitles, setShowSubtitles] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [isRendering, setIsRendering] = useState(false);
  const [renderProgress, setRenderProgress] = useState<VideoRenderProgress | null>(null);
  const [renderNotice, setRenderNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [pdfProgress, setPdfProgress] = useState<{ current: number; total: number } | null>(null);
  const [printNotice, setPrintNotice] = useState<{ type: 'ok' | 'err' | 'info'; text: string } | null>(null);
  const [printColumns, setPrintColumns] = useState<PrintColumns>(2);
  const abortRef = useRef<AbortController | null>(null);

  const lastPrintSignalRef = useRef<number>(openPrintSignal || 0);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (openPrintSignal && openPrintSignal > lastPrintSignalRef.current) {
      lastPrintSignalRef.current = openPrintSignal;
      setIsPlaying(false);
      setPrintNotice(null);
      setShowPrintModal(true);
    }
  }, [openPrintSignal]);

  const handleExportVideo = async () => {
    if (isRendering) return;
    setIsPlaying(false);
    setRenderNotice(null);
    const controller = new AbortController();
    abortRef.current = controller;
    setIsRendering(true);
    setRenderProgress({
      currentShot: 1,
      totalShots: project.shots.length,
      percent: 0,
      status: 'Đang khởi tạo...',
    });

    try {
      const res = await exportProjectToVideo(project, {
        speed,
        showSubtitles,
        signal: controller.signal,
        onProgress: (p) => setRenderProgress(p),
      });
      setRenderNotice({
        type: 'ok',
        text: `Đã xuất tệp ${res.filename} (${res.ext.toUpperCase()}).`,
      });
    } catch (err) {
      if (!controller.signal.aborted) {
        setRenderNotice({
          type: 'err',
          text: err instanceof Error ? err.message : 'Không thể xuất video.',
        });
      }
    } finally {
      setIsRendering(false);
      abortRef.current = null;
      setTimeout(() => setRenderProgress(null), 1200);
    }
  };

  const handleDownloadPdf = async () => {
    if (isExportingPdf) return;
    setPrintNotice(null);
    setIsExportingPdf(true);
    setPdfProgress({ current: 0, total: project.shots.length });
    try {
      const filename = await exportStoryboardPdf(project, {
        columns: printColumns,
        onProgress: (current, total) => {
          setPdfProgress({ current, total });
        },
      });
      setPrintNotice({
        type: 'ok',
        text: `Đã tải tệp bản in ${filename}.`,
      });
    } catch (err) {
      setPrintNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Không thể tạo tệp bản in.',
      });
    } finally {
      setIsExportingPdf(false);
      setPdfProgress(null);
    }
  };

  const handleBrowserPrint = () => {
    setPrintNotice({
      type: 'info',
      text: 'Đang mở hộp thoại in của trình duyệt. Nếu cửa sổ in không hiện trong khung xem trước này, hãy bấm "Tải bản in (.pdf)" bên cạnh để lưu và in trực tiếp.',
    });
    window.setTimeout(() => {
      try {
        window.print();
      } catch {
        setPrintNotice({
          type: 'err',
          text: 'Trình duyệt đang chặn in trực tiếp trong khung xem trước. Hãy bấm "Tải bản in (.pdf)" để tải về và in.',
        });
      }
    }, 120);
  };

  const lookStroke = LOOK_STYLES.find((s) => s.id === project.style)?.stroke || '#1B1814';
  const totalDuration = useMemo(
    () => project.shots.reduce((sum, s) => sum + (s.properties.duration || 2), 0),
    [project.shots]
  );

  const safeIdx = Math.min(currentIndex, Math.max(0, project.shots.length - 1));
  const activeShot = project.shots[safeIdx];

  useEffect(() => {
    if (!isPlaying || !activeShot) return;
    const ms = ((activeShot.properties.duration || 2) * 1000) / speed;
    const timer = window.setTimeout(() => {
      if (safeIdx < project.shots.length - 1) {
        setCurrentIndex(safeIdx + 1);
      } else if (loop) {
        setCurrentIndex(0);
      } else {
        setIsPlaying(false);
      }
    }, ms);
    return () => window.clearTimeout(timer);
  }, [isPlaying, safeIdx, activeShot, project.shots.length, loop, speed]);

  if (!activeShot) {
    return (
      <div className="flex-1 flex items-center justify-center font-mono text-xs uppercase tracking-[0.08em] text-white/50 ledger-grid">
        Chưa có cảnh quay nào để xem trước.
      </div>
    );
  }

  const subtitle = getShotPrimaryText(activeShot);

  const sceneNumberMap = useMemo(
    () => new Map(project.scenes.map((sc, idx) => [sc.id, idx + 1])),
    [project.scenes]
  );

  return (
    <div className="print-root flex-1 flex flex-col min-h-0 ledger-grid overflow-y-auto studio-scroll">
      <div className="no-print max-w-[1080px] w-full mx-auto px-3 sm:px-10 py-4 sm:py-8 pb-16 space-y-4 sm:space-y-6">
        {/* Stage Monitor */}
        <div className="relative bg-[#1a1a1f] border-2 border-[#363644] shadow-[5px_5px_0_#000000] overflow-hidden">
          <div className="mx-auto max-h-[42vh] sm:max-h-[54vh] flex items-center justify-center bg-[#09090B]">
            <div
              className="relative w-full"
              style={{
                maxWidth: `${Math.round((project.canvasWidth / project.canvasHeight) * 52)}vh`,
              }}
            >
              <ShotArtboardPreview
                shot={activeShot}
                canvasWidth={project.canvasWidth}
                canvasHeight={project.canvasHeight}
                strokeColor={lookStroke}
              />
              {showSubtitles && subtitle && (
                <div className="absolute inset-x-2.5 sm:inset-x-4 bottom-2.5 sm:bottom-4 flex justify-center pointer-events-none">
                  <div className="px-3 sm:px-4 py-1.5 sm:py-2 bg-[#0c0c0e]/90 border border-white/25 text-white font-serif text-xs sm:text-base text-center max-w-[94%] sm:max-w-[90%] leading-snug line-clamp-2 sm:line-clamp-none">
                    {subtitle}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Transport Controls */}
          <div className="px-3 sm:px-5 py-3 sm:py-3.5 bg-[#141418] border-t-2 border-[#363644] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 sm:gap-3">
            {/* Playback cluster + shot counter */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                  className="w-9 h-9 border-[1.5px] border-[#363644] bg-[#1c1c24] hover:bg-[#252530] hover:border-[#666678] inline-flex items-center justify-center text-white/85 cursor-pointer shrink-0 shadow-[2px_2px_0_#000000]"
                  title="Cảnh trước"
                >
                  <SkipBack className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setIsPlaying((p) => !p)}
                  className="btn-ink-solid inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 h-9 font-mono text-[11px] font-bold uppercase tracking-[0.05em] whitespace-nowrap cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span className="sm:hidden">{isPlaying ? 'Dừng' : 'Phát'}</span>
                  <span className="hidden sm:inline">{isPlaying ? 'Tạm dừng' : 'Phát thử chuyển cảnh'}</span>
                </button>
                <button
                  onClick={() => setCurrentIndex((i) => (i + 1) % project.shots.length)}
                  className="w-9 h-9 border-[1.5px] border-[#363644] bg-[#1c1c24] hover:bg-[#252530] hover:border-[#666678] inline-flex items-center justify-center text-white/85 cursor-pointer shrink-0 shadow-[2px_2px_0_#000000]"
                  title="Cảnh tiếp"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
              </div>

              <div className="font-mono text-[11px] sm:text-xs font-bold uppercase tracking-[0.04em] sm:tracking-[0.06em] tabular-nums text-white/85 text-right leading-tight lg:ml-3">
                <span className="block sm:inline">
                  Cảnh {pad2(safeIdx + 1)}/{pad2(project.shots.length)}
                </span>
                <span className="hidden sm:inline text-white/40"> · </span>
                <span className="block sm:inline text-[10px] sm:text-xs text-white/55 sm:text-white/75">
                  Tổng {totalDuration.toFixed(1)} giây
                </span>
              </div>
            </div>

            {/* Utility toggles + export/print actions */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-1.5 pt-2.5 lg:pt-0 border-t lg:border-t-0 border-dashed border-[#363644]">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setShowSubtitles((v) => !v)}
                  className={`h-9 px-2.5 sm:w-9 sm:px-0 border-[1.5px] inline-flex items-center justify-center gap-1.5 font-mono text-[10px] font-bold uppercase transition-colors cursor-pointer ${
                    showSubtitles
                      ? 'bg-white text-[#121214] border-white shadow-[2px_2px_0_#000000]'
                      : 'bg-[#1c1c24] text-white/75 border-[#363644] hover:bg-[#252530] hover:text-white'
                  }`}
                  title="Bật/tắt phụ đề"
                >
                  <Subtitles className="w-4 h-4 shrink-0" />
                  <span className="sm:hidden">Phụ đề</span>
                </button>
                <button
                  onClick={() => setLoop((v) => !v)}
                  className={`h-9 px-2.5 sm:w-9 sm:px-0 border-[1.5px] inline-flex items-center justify-center gap-1.5 font-mono text-[10px] font-bold uppercase transition-colors cursor-pointer ${
                    loop
                      ? 'bg-white text-[#121214] border-white shadow-[2px_2px_0_#000000]'
                      : 'bg-[#1c1c24] text-white/75 border-[#363644] hover:bg-[#252530] hover:text-white'
                  }`}
                  title="Lặp lại"
                >
                  <Repeat className="w-4 h-4 shrink-0" />
                  <span className="sm:hidden">Lặp</span>
                </button>
                <select
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                  aria-label="Tốc độ phát"
                  className="h-9 px-2.5 font-mono text-xs font-bold border-[1.5px] border-[#363644] bg-[#1c1c24] outline-none text-white ml-auto sm:ml-0"
                >
                  <option value={0.5}>0.5x</option>
                  <option value={1}>1.0x</option>
                  <option value={1.5}>1.5x</option>
                  <option value={2}>2.0x</option>
                </select>
              </div>

              <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 sm:gap-1.5">
                <button
                  onClick={handleExportVideo}
                  disabled={isRendering}
                  className="btn-ink-solid inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 h-9 font-mono text-[11px] font-bold uppercase tracking-[0.05em] disabled:opacity-60 whitespace-nowrap cursor-pointer"
                >
                  {isRendering ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  ) : (
                    <Film className="w-3.5 h-3.5 shrink-0" />
                  )}
                  {isRendering ? 'Đang xuất...' : 'Xuất video'}
                </button>
                <button
                  onClick={() => {
                    setIsPlaying(false);
                    setPrintNotice(null);
                    setShowPrintModal(true);
                  }}
                  className="btn-ink-outline inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 h-9 font-mono text-[11px] font-bold uppercase tracking-[0.05em] whitespace-nowrap cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 shrink-0" />
                  In tài liệu
                </button>
              </div>
            </div>
          </div>

          {/* Inline Video Render Progress / Notice */}
          {(renderProgress || renderNotice) && (
            <div className="px-3.5 sm:px-5 py-3 bg-[#181820] border-t-2 border-[#363644] space-y-2">
              {renderProgress && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 font-mono text-xs">
                    <span className="font-bold text-white">{renderProgress.status}</span>
                    <div className="flex items-center gap-2">
                      <span className="tabular-nums text-white/75">
                        {renderProgress.percent}%
                      </span>
                      {isRendering && (
                        <button
                          onClick={() => abortRef.current?.abort()}
                          className="inline-flex items-center gap-1 px-2 py-0.5 border border-[#363644] bg-[#1c1c24] hover:bg-white hover:text-[#121214] text-white text-[11px] font-bold cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                          Hủy
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="w-full h-2 bg-[#0d0d10] border border-[#363644] overflow-hidden">
                    <div
                      className="h-full bg-white transition-all duration-150"
                      style={{ width: `${renderProgress.percent}%` }}
                    />
                  </div>
                </div>
              )}
              {!renderProgress && renderNotice && (
                <div
                  className={`flex items-center justify-between font-mono text-xs font-bold ${
                    renderNotice.type === 'ok' ? 'text-white' : 'text-red-400'
                  }`}
                >
                  <span>{renderNotice.text}</span>
                  <button
                    onClick={() => setRenderNotice(null)}
                    className="p-0.5 hover:bg-white/10 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Horizontal Timeline Strip */}
        <div className="bg-[#1a1a1f] border-2 border-[#363644] shadow-[4px_4px_0_#000000] p-3.5 sm:p-5 space-y-3 sm:space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap border-b border-dashed border-[#363644] pb-2.5">
            <span className="font-mono text-xs font-bold uppercase tracking-[0.1em] text-white">
              Dòng thời gian
            </span>
            <button
              onClick={() => onEditShot(activeShot.id)}
              className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-white/75 hover:text-white hover:underline cursor-pointer"
            >
              Chỉnh sửa cảnh #{pad2(safeIdx + 1)} trên bàn dựng →
            </button>
          </div>
          <div className="flex items-stretch gap-3 overflow-x-auto pb-2 studio-scroll">
            {project.shots.map((shot, idx) => {
              const active = idx === safeIdx;
              const widthPx = Math.max(122, Math.round((shot.properties.duration || 2) * 44));
              return (
                <div
                  key={shot.id}
                  onClick={() => {
                    setCurrentIndex(idx);
                    setIsPlaying(false);
                  }}
                  className={`shrink-0 p-1.5 cursor-pointer transition-all border-2 ${
                    active
                      ? 'border-white bg-[#252530] shadow-[3px_3px_0_#000000]'
                      : 'border-[#363644] bg-[#141418] hover:border-white/60 hover:bg-[#1f1f26]'
                  }`}
                  style={{ width: `${widthPx}px` }}
                >
                  <div className="overflow-hidden border border-[#2e2e38] bg-white">
                    <ShotArtboardPreview
                      shot={shot}
                      canvasWidth={project.canvasWidth}
                      canvasHeight={project.canvasHeight}
                      strokeColor={lookStroke}
                    />
                  </div>
                  <div
                    className="flex items-center justify-between gap-1 mt-1.5 px-0.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span
                      className={`font-mono text-[11px] font-bold tabular-nums px-1 ${
                        active ? 'bg-white text-[#121214]' : 'text-white/80'
                      }`}
                    >
                      #{pad2(idx + 1)}
                    </span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min={0.5}
                        max={20}
                        step={0.5}
                        value={shot.properties.duration}
                        onChange={(e) =>
                          onUpdateShot(shot.id, (prev) => ({
                            ...prev,
                            properties: {
                              ...prev.properties,
                              duration: Math.max(0.5, Number(e.target.value) || 1),
                            },
                          }))
                        }
                        className="w-11 px-1 py-0.5 text-[11px] font-mono tabular-nums text-right bg-[#121214] text-white border border-[#363644] outline-none focus:border-white"
                      />
                      <span className="font-mono text-[10px] text-white/50">giây</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Print Preview Modal */}
      {showPrintModal && (
        <div
          className="no-print fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-2 sm:p-6"
          onClick={() => setShowPrintModal(false)}
        >
          <div
            className="w-full max-w-4xl max-h-[94dvh] sm:max-h-[90vh] bg-[#181820] border-2 border-[#363644] shadow-[8px_8px_0_#000000] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-3.5 sm:px-5 py-3 sm:py-4 bg-[#141418] border-b-2 border-[#363644] space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="font-serif text-lg sm:text-xl font-semibold text-white leading-tight">
                    Xem trước bản in bảng phân cảnh
                  </h2>
                  <p className="font-mono text-[10px] sm:text-[11px] text-white/55 mt-1 tabular-nums leading-snug">
                    {project.scenes.length} phân cảnh · {project.shots.length} cảnh quay · Tổng {totalDuration.toFixed(1)} giây · A4 dọc ({PRINT_LAYOUT_META[printColumns].perPage} cảnh / trang)
                  </p>
                </div>
                <button
                  onClick={() => setShowPrintModal(false)}
                  className="w-9 h-9 border-[1.5px] border-[#363644] bg-[#1c1c24] text-white/80 hover:bg-white hover:text-[#121214] inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  title="Đóng"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="grid grid-cols-3 sm:inline-flex items-center border-[1.5px] border-[#363644] bg-[#121214] p-0.5">
                  {([1, 2, 3] as PrintColumns[]).map((cols) => {
                    const active = printColumns === cols;
                    return (
                      <button
                        key={cols}
                        onClick={() => setPrintColumns(cols)}
                        className={`px-2.5 h-8 sm:h-7 font-mono text-[10px] font-bold uppercase tracking-[0.04em] transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-white text-[#121214]'
                            : 'text-white/65 hover:text-white hover:bg-[#1f1f26]'
                        }`}
                      >
                        {PRINT_LAYOUT_META[cols].label}
                      </button>
                    );
                  })}
                </div>
                <div className="grid grid-cols-2 sm:flex sm:items-center gap-2">
                  <button
                    onClick={handleDownloadPdf}
                    disabled={isExportingPdf}
                    className="btn-ink-solid inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 h-9 font-mono text-[11px] font-bold uppercase tracking-[0.05em] disabled:opacity-60 whitespace-nowrap cursor-pointer"
                  >
                    {isExportingPdf ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    ) : (
                      <Download className="w-3.5 h-3.5 shrink-0" />
                    )}
                    {isExportingPdf
                      ? `(${pdfProgress?.current || 0}/${pdfProgress?.total || project.shots.length})...`
                      : 'Tải bản in (.pdf)'}
                  </button>
                  <button
                    onClick={handleBrowserPrint}
                    className="btn-ink-outline inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 h-9 font-mono text-[11px] font-bold uppercase tracking-[0.05em] whitespace-nowrap cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5 shrink-0" />
                    In trực tiếp
                  </button>
                </div>
              </div>
            </div>

            {printNotice && (
              <div
                className={`px-5 py-2.5 border-b border-[#363644] font-mono text-xs font-medium flex items-center justify-between gap-2 ${
                  printNotice.type === 'ok'
                    ? 'bg-emerald-950/70 text-emerald-200'
                    : printNotice.type === 'err'
                      ? 'bg-red-950/70 text-red-200'
                      : 'bg-[#1f1f26] text-white/85'
                }`}
              >
                <span>{printNotice.text}</span>
                <button
                  onClick={() => setPrintNotice(null)}
                  className="p-0.5 hover:bg-white/10 shrink-0 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Inner A4 print sheet stays pure white for accurate WYSIWYG printing */}
            <div className="flex-1 overflow-y-auto studio-scroll p-3 sm:p-7 bg-[#0d0d10]">
              <div className="max-w-[780px] mx-auto bg-white border-[1.5px] border-[#1B1814] shadow-[6px_6px_0_#000000] p-4 sm:p-8 space-y-5 sm:space-y-6">
                <div className="border-b-[2px] border-[#1B1814] pb-3.5 relative">
                  <div className="h-[3px] w-24 bg-[#B23A22] absolute -bottom-[2.5px] left-0" />
                  <h3 className="font-serif text-2xl font-normal text-[#1B1814]">
                    {project.title || 'Bảng phân cảnh chưa đặt tên'}
                  </h3>
                  {(project.synopsis || project.info) && (
                    <p className="text-xs text-[#1B1814]/70 mt-1">
                      {project.synopsis || project.info}
                    </p>
                  )}
                </div>
                <div
                  className={`grid gap-4 ${
                    printColumns === 1
                      ? 'grid-cols-1 max-w-[560px] mx-auto'
                      : printColumns === 3
                        ? 'grid-cols-1 sm:grid-cols-3 gap-3'
                        : 'grid-cols-1 sm:grid-cols-2'
                  }`}
                >
                  {project.shots.map((shot, i) => {
                    const scNum = sceneNumberMap.get(shot.sceneId);
                    const spec = [shot.properties.shotSize, shot.properties.cameraAngle]
                      .filter(Boolean)
                      .map((s) => String(s).split('(')[0].trim())
                      .join(' · ');
                    return (
                      <div
                        key={shot.id}
                        className="border-[1.5px] border-[#1B1814] overflow-hidden bg-white flex flex-col"
                      >
                        <div className="bg-[#F7F5F0]">
                          <ShotArtboardPreview
                            shot={shot}
                            canvasWidth={project.canvasWidth}
                            canvasHeight={project.canvasHeight}
                            strokeColor={lookStroke}
                          />
                        </div>
                        <div className="p-2.5 border-t-[1.5px] border-[#1B1814] bg-[#F2EFE9] text-xs space-y-1 flex-1">
                          <div className="flex items-center justify-between gap-2 font-mono text-[10px] font-bold uppercase tabular-nums">
                            <span className="text-[#B23A22]">
                              {scNum ? `Phân cảnh ${pad2(scNum)} · ` : ''}CẢNH #{pad2(i + 1)}
                            </span>
                            <span className="text-[#1B1814]">
                              {(shot.properties.duration || 2).toFixed(1)} GIÂY
                            </span>
                          </div>
                          {spec && (
                            <div className="text-[10px] font-semibold text-[#1B1814]/65 truncate">
                              {spec}
                            </div>
                          )}
                          <div className="font-serif text-[13px] leading-snug text-[#1B1814] line-clamp-3">
                            {getShotPrimaryText(shot) || 'Chưa có mô tả cảnh quay.'}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Printable Storyboard Sheet (for browser native print — stays white) */}
      <div className="hidden print-only p-4 space-y-6 bg-white">
        <div className="border-b-2 border-[#1B1814] pb-3">
          <h1 className="font-serif text-3xl font-normal text-[#1B1814]">
            {project.title || 'Bảng phân cảnh chưa đặt tên'}
          </h1>
          <div className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#1B1814]/65 mt-1 tabular-nums">
            {project.scenes.length} phân cảnh · {project.shots.length} cảnh quay · Tổng {totalDuration.toFixed(1)} giây
          </div>
          {(project.synopsis || project.info) && (
            <p className="text-sm text-[#1B1814]/75 mt-1.5">{project.synopsis || project.info}</p>
          )}
        </div>
        <div
          className={`grid gap-4 ${
            printColumns === 1
              ? 'grid-cols-1'
              : printColumns === 3
                ? 'grid-cols-3 gap-3'
                : 'grid-cols-2'
          }`}
        >
          {project.shots.map((shot, i) => {
            const scNum = sceneNumberMap.get(shot.sceneId);
            const spec = [shot.properties.shotSize, shot.properties.cameraAngle]
              .filter(Boolean)
              .map((s) => String(s).split('(')[0].trim())
              .join(' · ');
            return (
              <div key={shot.id} className="border-[1.5px] border-[#1B1814] overflow-hidden break-inside-avoid">
                <ShotArtboardPreview
                  shot={shot}
                  canvasWidth={project.canvasWidth}
                  canvasHeight={project.canvasHeight}
                  strokeColor={lookStroke}
                />
                <div className="p-2.5 border-t-[1.5px] border-[#1B1814] bg-[#F2EFE9] text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px] font-bold uppercase tabular-nums">
                    <span className="text-[#B23A22]">
                      {scNum ? `Phân cảnh ${pad2(scNum)} · ` : ''}CẢNH #{pad2(i + 1)}
                    </span>
                    <span>{(shot.properties.duration || 2).toFixed(1)} GIÂY</span>
                  </div>
                  {spec && <div className="text-[10px] font-semibold text-[#1B1814]/70">{spec}</div>}
                  <div className="font-serif text-sm">{getShotPrimaryText(shot) || '—'}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
