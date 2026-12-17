import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Clock,
  Download,
  Film,
  Loader2,
  MessageSquare,
  Music,
  Pause,
  Play,
  Printer,
  Repeat,
  SkipBack,
  SkipForward,
  Sparkles,
  Subtitles,
  Trash2,
  Upload,
  UserRound,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CharacterElement, Project, Shot } from '../../types/storyboard';
import { LOOK_STYLES } from '../../data/presets';
import { ShotArtboardPreview } from '../canvas/ShotArtboardPreview';
import { getShotPrimaryText } from '../../utils/export';
import { exportProjectToVideo, VideoRenderProgress } from '../../utils/videoExport';
import { exportStoryboardPdf, PRINT_LAYOUT_META, PrintColumns } from '../../utils/pdfExport';
import {
  buildShotLipSyncPlan,
  getActiveDialogueSubtitle,
  getVisemesAtTime,
} from '../../utils/lipSync';
import {
  deleteAudioTrack,
  loadAudioTrack,
  saveAudioTrackFile,
  trackToBlob,
} from '../../utils/audioAssetStore';

interface VideoViewProps {
  project: Project;
  onUpdateProject: (updater: (project: Project) => Project) => void;
  onUpdateShot: (shotId: string, updater: (shot: Shot) => Shot) => void;
  onEditShot: (shotId: string) => void;
  openPrintSignal?: number;
}

const pad2 = (n: number) => String(n).padStart(2, '0');

export const VideoView: React.FC<VideoViewProps> = ({
  project,
  onUpdateProject,
  onUpdateShot,
  onEditShot,
  openPrintSignal,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loop, setLoop] = useState(true);
  const [showSubtitles, setShowSubtitles] = useState(true);
  const [enableLipSync, setEnableLipSync] = useState(true);
  const [autoExtendDuration, setAutoExtendDuration] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [elapsedShotMs, setElapsedShotMs] = useState(0);
  const [isRendering, setIsRendering] = useState(false);
  const [renderProgress, setRenderProgress] = useState<VideoRenderProgress | null>(null);
  const [renderNotice, setRenderNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [pdfProgress, setPdfProgress] = useState<{ current: number; total: number } | null>(null);
  const [printNotice, setPrintNotice] = useState<{ type: 'ok' | 'err' | 'info'; text: string } | null>(null);
  const [printColumns, setPrintColumns] = useState<PrintColumns>(2);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);

  const lastPrintSignalRef = useRef<number>(openPrintSignal || 0);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  // Load project background/dialogue audio track from IndexedDB whenever audioTrackId changes
  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    if (!project.audioTrackId) {
      setAudioBlob(null);
      setAudioUrl(null);
      setAudioError(null);
      return;
    }

    loadAudioTrack(project.audioTrackId)
      .then((rec) => {
        if (!active) return;
        if (!rec) {
          setAudioBlob(null);
          setAudioUrl(null);
          return;
        }
        const blob = trackToBlob(rec);
        objectUrl = URL.createObjectURL(blob);
        setAudioBlob(blob);
        setAudioUrl(objectUrl);
        setAudioError(null);
      })
      .catch(() => {
        if (active) {
          setAudioBlob(null);
          setAudioUrl(null);
        }
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [project.audioTrackId]);

  useEffect(() => {
    if (openPrintSignal && openPrintSignal > lastPrintSignalRef.current) {
      lastPrintSignalRef.current = openPrintSignal;
      setIsPlaying(false);
      setPrintNotice(null);
      setShowPrintModal(true);
    }
  }, [openPrintSignal]);

  const lookStroke = LOOK_STYLES.find((s) => s.id === project.style)?.stroke || '#1B1814';

  const lipSyncPlans = useMemo(
    () => project.shots.map((s) => buildShotLipSyncPlan(s, project)),
    [project]
  );

  const effectiveDurations = useMemo(
    () =>
      project.shots.map((s, idx) =>
        autoExtendDuration
          ? Math.max(s.properties.duration || 2, lipSyncPlans[idx]?.recommendedDurationSec || 2)
          : s.properties.duration || 2
      ),
    [project.shots, lipSyncPlans, autoExtendDuration]
  );

  const totalDuration = useMemo(
    () => effectiveDurations.reduce((sum, d) => sum + d, 0),
    [effectiveDurations]
  );

  const shotsNeedingExtendCount = useMemo(
    () => lipSyncPlans.filter((p) => p.needsExtend).length,
    [lipSyncPlans]
  );

  const sceneNumberMap = useMemo(
    () => new Map(project.scenes.map((sc, idx) => [sc.id, idx + 1])),
    [project.scenes]
  );

  const safeIdx = Math.min(currentIndex, Math.max(0, project.shots.length - 1));
  const activeShot = project.shots[safeIdx];
  const activePlan = lipSyncPlans[safeIdx];
  const activeEffectiveSec = effectiveDurations[safeIdx] || 2;

  const cumulativeShotStartSec = useMemo(() => {
    const starts: number[] = [];
    let acc = 0;
    for (const dur of effectiveDurations) {
      starts.push(acc);
      acc += dur;
    }
    return starts;
  }, [effectiveDurations]);

  const audioVolume = project.audioVolume ?? 0.85;
  const audioMuted = Boolean(project.audioMuted);

  const seekAudioTo = (shotIdx: number, shotElapsedMs: number) => {
    const audio = audioRef.current;
    if (!audio || !audioUrl) return;
    const globalSec = (cumulativeShotStartSec[shotIdx] || 0) + shotElapsedMs / 1000;
    try {
      const target =
        Number.isFinite(audio.duration) && audio.duration > 0
          ? Math.min(globalSec, Math.max(0, audio.duration - 0.05))
          : globalSec;
      audio.currentTime = Math.max(0, target);
    } catch {
      // ignore seek errors before metadata is loaded
    }
  };

  // Sync audio volume, mute & playback rate
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = Math.max(0, Math.min(1, audioVolume));
    audio.muted = audioMuted;
    audio.playbackRate = speed;
  }, [audioVolume, audioMuted, speed, audioUrl]);

  // Sync HTMLAudioElement play/pause with Stage Monitor
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !audioUrl) return;
    if (!isPlaying) {
      audio.pause();
      return;
    }
    const globalSec = (cumulativeShotStartSec[safeIdx] || 0) + elapsedShotMs / 1000;
    if (Number.isFinite(audio.duration) && audio.duration > 0 && globalSec >= audio.duration) {
      audio.pause();
      return;
    }
    if (Math.abs((audio.currentTime || 0) - globalSec) > 0.35) {
      seekAudioTo(safeIdx, elapsedShotMs);
    }
    audio.play().catch(() => {
      // ignore autoplay blocks until user interaction
    });
  }, [isPlaying, safeIdx, audioUrl]);

  // Continuous playback loop synced with lip-sync viseme clock
  useEffect(() => {
    if (!isPlaying || !activeShot) return;
    const targetMs = Math.max(300, activeEffectiveSec * 1000);
    let rafId = 0;
    let lastTs = performance.now();
    let localElapsed = elapsedShotMs >= targetMs - 16 ? 0 : elapsedShotMs;

    const tick = (now: number) => {
      const dt = Math.min(120, Math.max(0, now - lastTs));
      lastTs = now;
      localElapsed += dt * speed;

      if (localElapsed >= targetMs) {
        if (safeIdx < project.shots.length - 1) {
          setElapsedShotMs(0);
          setCurrentIndex(safeIdx + 1);
          return;
        } else if (loop) {
          setElapsedShotMs(0);
          seekAudioTo(0, 0);
          setCurrentIndex(0);
          return;
        } else {
          setElapsedShotMs(targetMs);
          setIsPlaying(false);
          return;
        }
      }

      setElapsedShotMs(localElapsed);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, safeIdx, activeShot, activeEffectiveSec, project.shots.length, loop, speed]);

  const handleSelectShot = (nextIndex: number) => {
    setCurrentIndex(nextIndex);
    setElapsedShotMs(0);
    seekAudioTo(nextIndex, 0);
  };

  const handleAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAudioError(null);
    try {
      const prevId = project.audioTrackId;
      const newId = `aud_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
      await saveAudioTrackFile(newId, file);
      if (prevId) {
        deleteAudioTrack(prevId).catch(() => {});
      }
      onUpdateProject((prev) => ({
        ...prev,
        audioTrackId: newId,
        audioTrackName: file.name,
        audioVolume: prev.audioVolume ?? 0.85,
        audioMuted: false,
      }));
    } catch {
      setAudioError('Không thể lưu tệp âm thanh vào trình duyệt.');
    }
  };

  const handleRemoveAudioTrack = async () => {
    setIsPlaying(false);
    const prevId = project.audioTrackId;
    if (prevId) {
      await deleteAudioTrack(prevId);
    }
    onUpdateProject((prev) => ({
      ...prev,
      audioTrackId: undefined,
      audioTrackName: undefined,
    }));
  };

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
        enableLipSync,
        autoExtendDuration,
        audioTrackBlob: audioBlob,
        audioVolume,
        audioMuted,
        signal: controller.signal,
        onProgress: (p) => setRenderProgress(p),
      });
      const hasMixedAudio = Boolean(audioBlob && !audioMuted && audioVolume > 0);
      setRenderNotice({
        type: 'ok',
        text: hasMixedAudio
          ? `Đã xuất tệp ${res.filename} (${res.ext.toUpperCase()}) kèm lip-sync và nhạc nền.`
          : `Đã xuất tệp ${res.filename} (${res.ext.toUpperCase()}) kèm chuyển động môi lip-sync.`,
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

  const handleApplyAllRecommendedDurations = () => {
    project.shots.forEach((s, idx) => {
      const plan = lipSyncPlans[idx];
      if (plan && plan.needsExtend) {
        onUpdateShot(s.id, (prev) => ({
          ...prev,
          properties: {
            ...prev.properties,
            duration: plan.recommendedDurationSec,
          },
        }));
      }
    });
  };

  if (!activeShot) {
    return (
      <div className="flex-1 flex items-center justify-center font-mono text-xs uppercase tracking-[0.08em] text-white/50 ledger-grid">
        Chưa có cảnh quay nào để xem trước.
      </div>
    );
  }

  const fallbackSubtitle = getShotPrimaryText(activeShot);
  const activeSubtitle = activePlan
    ? getActiveDialogueSubtitle(
        activePlan,
        activeShot,
        elapsedShotMs,
        activeEffectiveSec,
        fallbackSubtitle
      )
    : fallbackSubtitle;
  const activeVisemes =
    enableLipSync && activePlan
      ? getVisemesAtTime(activePlan, elapsedShotMs, activeEffectiveSec)
      : undefined;

  const activeDurationMs = Math.max(300, activeEffectiveSec * 1000);
  const shotProgressPct = Math.min(100, Math.max(0, (elapsedShotMs / activeDurationMs) * 100));
  const shotCharacters = activeShot.elements.filter(
    (el): el is CharacterElement => el.type === 'character' && !el.hidden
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
                lipSyncVisemes={activeVisemes}
              />
              {showSubtitles && activeSubtitle && (
                <div className="absolute inset-x-2.5 sm:inset-x-4 bottom-2.5 sm:bottom-4 flex justify-center pointer-events-none">
                  <div className="px-3 sm:px-4 py-1.5 sm:py-2 bg-[#0c0c0e]/90 border border-white/25 text-white font-serif text-xs sm:text-base text-center max-w-[94%] sm:max-w-[90%] leading-snug line-clamp-2 sm:line-clamp-none">
                    {activeSubtitle}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Interactive Shot Scrub & Lip-Sync Timeline Bar */}
          <div className="px-3 sm:px-5 py-2 bg-[#111115] border-t border-[#282832] flex items-center gap-3">
            <span className="font-mono text-[10px] font-bold tabular-nums text-white/70 shrink-0 w-10">
              {(elapsedShotMs / 1000).toFixed(1)}s
            </span>
            <div
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
                const nextMs = ratio * activeDurationMs;
                setElapsedShotMs(nextMs);
                seekAudioTo(safeIdx, nextMs);
              }}
              className="relative flex-1 h-3 bg-[#1c1c24] border border-[#363644] cursor-pointer overflow-hidden"
              title="Nhấn để tua nhanh trong cảnh và kiểm tra chuyển động môi"
            >
              {/* Dialogue cue spans on scrub bar */}
              {activePlan?.cues.map((cue) => {
                const leftPct = Math.min(100, (cue.startMs / activeDurationMs) * 100);
                const widthPct = Math.max(
                  2,
                  Math.min(100 - leftPct, ((cue.endMs - cue.startMs) / activeDurationMs) * 100)
                );
                return (
                  <div
                    key={cue.id}
                    className="absolute inset-y-0 bg-emerald-400/25 border-x border-emerald-400/50 pointer-events-none"
                    style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                  />
                );
              })}
              <div
                className="absolute inset-y-0 left-0 bg-white/90 pointer-events-none"
                style={{ width: `${shotProgressPct}%` }}
              />
            </div>
            <span className="font-mono text-[10px] font-bold tabular-nums text-white/55 shrink-0 w-10 text-right">
              {activeEffectiveSec.toFixed(1)}s
            </span>
          </div>

          {/* Transport Controls */}
          <div className="px-3 sm:px-5 py-3 sm:py-3.5 bg-[#141418] border-t-2 border-[#363644] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 sm:gap-3">
            {/* Playback cluster + shot counter */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  onClick={() => handleSelectShot(Math.max(0, safeIdx - 1))}
                  className="w-9 h-9 border-[1.5px] border-[#363644] bg-[#1c1c24] hover:bg-[#252530] hover:border-[#666678] inline-flex items-center justify-center text-white/85 cursor-pointer shrink-0 shadow-[2px_2px_0_#000000]"
                  title="Cảnh trước"
                >
                  <SkipBack className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    if (!isPlaying && elapsedShotMs >= activeDurationMs - 20) {
                      setElapsedShotMs(0);
                    }
                    setIsPlaying((p) => !p);
                  }}
                  className="btn-ink-solid inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 h-9 font-mono text-[11px] font-bold uppercase tracking-[0.05em] whitespace-nowrap cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span className="sm:hidden">{isPlaying ? 'Dừng' : 'Phát'}</span>
                  <span className="hidden sm:inline">{isPlaying ? 'Tạm dừng' : 'Phát thử chuyển cảnh'}</span>
                </button>
                <button
                  onClick={() => handleSelectShot((safeIdx + 1) % project.shots.length)}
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
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  onClick={() => setEnableLipSync((v) => !v)}
                  className={`h-9 px-2.5 border-[1.5px] inline-flex items-center justify-center gap-1.5 font-mono text-[10px] font-bold uppercase transition-colors cursor-pointer ${
                    enableLipSync
                      ? 'bg-white text-[#121214] border-white shadow-[2px_2px_0_#000000]'
                      : 'bg-[#1c1c24] text-white/75 border-[#363644] hover:bg-[#252530] hover:text-white'
                  }`}
                  title="Bật/tắt chuyển động môi Lip-Sync theo lời thoại"
                >
                  <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                  <span>Lip-Sync</span>
                </button>
                <button
                  onClick={() => setAutoExtendDuration((v) => !v)}
                  className={`h-9 px-2.5 border-[1.5px] inline-flex items-center justify-center gap-1.5 font-mono text-[10px] font-bold uppercase transition-colors cursor-pointer ${
                    autoExtendDuration
                      ? 'bg-white text-[#121214] border-white shadow-[2px_2px_0_#000000]'
                      : 'bg-[#1c1c24] text-white/75 border-[#363644] hover:bg-[#252530] hover:text-white'
                  }`}
                  title="Tự động nới thời lượng cảnh để đủ thời gian đọc hết thoại"
                >
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>Tự nới time</span>
                </button>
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

          {/* Audio / Soundtrack Track Bar */}
          {audioUrl && <audio ref={audioRef} src={audioUrl} preload="auto" className="hidden" />}
          <input
            ref={audioInputRef}
            type="file"
            accept="audio/*,.mp3,.wav,.ogg,.m4a"
            onChange={handleAudioUpload}
            className="hidden"
          />
          <div className="px-3 sm:px-5 py-2.5 bg-[#111115] border-t border-[#282832] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Music className="w-3.5 h-3.5 text-white/60 shrink-0" />
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-white/65 shrink-0">
                Âm thanh:
              </span>
              {project.audioTrackName ? (
                <span className="font-mono text-[11px] text-white font-semibold truncate">
                  {project.audioTrackName}
                </span>
              ) : (
                <span className="font-mono text-[11px] text-white/40 truncate">
                  Chưa gắn nhạc nền / lồng tiếng
                </span>
              )}
              {audioError && (
                <span className="font-mono text-[10px] text-red-400 shrink-0">{audioError}</span>
              )}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {project.audioTrackId && (
                <>
                  <button
                    onClick={() =>
                      onUpdateProject((prev) => ({
                        ...prev,
                        audioMuted: !prev.audioMuted,
                      }))
                    }
                    className={`h-7 px-2 border text-[10px] font-mono font-bold uppercase inline-flex items-center gap-1 cursor-pointer ${
                      audioMuted
                        ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                        : 'border-[#363644] bg-[#1c1c24] text-white/80 hover:text-white'
                    }`}
                    title={audioMuted ? 'Bật tiếng' : 'Tắt tiếng'}
                  >
                    {audioMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                    <span>{audioMuted ? 'Đang tắt' : `${Math.round(audioVolume * 100)}%`}</span>
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(audioVolume * 100)}
                    onChange={(e) =>
                      onUpdateProject((prev) => ({
                        ...prev,
                        audioVolume: Number(e.target.value) / 100,
                        audioMuted: false,
                      }))
                    }
                    aria-label="Âm lượng nhạc nền"
                    className="w-20 accent-white cursor-pointer"
                  />
                  <button
                    onClick={handleRemoveAudioTrack}
                    className="h-7 w-7 border border-[#363644] bg-[#1c1c24] hover:bg-red-950/70 hover:border-red-500/60 text-white/70 hover:text-red-200 inline-flex items-center justify-center cursor-pointer"
                    title="Gỡ tệp âm thanh"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
              <button
                onClick={() => audioInputRef.current?.click()}
                className="h-7 px-2.5 border border-[#363644] bg-[#1c1c24] hover:bg-white hover:text-[#121214] text-white font-mono text-[10px] font-bold uppercase inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3 h-3" />
                <span>{project.audioTrackId ? 'Đổi tệp âm thanh' : 'Gắn nhạc / thu âm'}</span>
              </button>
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
              const plan = lipSyncPlans[idx];
              const displayDur = effectiveDurations[idx] || 2;
              const widthPx = Math.max(130, Math.round(displayDur * 40));
              const extendDelta = plan?.needsExtend
                ? plan.recommendedDurationSec - (shot.properties.duration || 2)
                : 0;
              return (
                <div
                  key={shot.id}
                  onClick={() => {
                    handleSelectShot(idx);
                    setIsPlaying(false);
                  }}
                  className={`shrink-0 p-1.5 cursor-pointer transition-all border-2 ${
                    active
                      ? 'border-white bg-[#252530] shadow-[3px_3px_0_#000000]'
                      : 'border-[#363644] bg-[#141418] hover:border-white/60 hover:bg-[#1f1f26]'
                  }`}
                  style={{ width: `${widthPx}px` }}
                >
                  <div className="overflow-hidden border border-[#2e2e38] bg-white relative">
                    <ShotArtboardPreview
                      shot={shot}
                      canvasWidth={project.canvasWidth}
                      canvasHeight={project.canvasHeight}
                      strokeColor={lookStroke}
                    />
                    {plan && plan.cues.length > 0 && (
                      <div className="absolute top-1 right-1 px-1 py-0.5 bg-[#121214]/90 border border-white/25 font-mono text-[9px] font-bold text-white uppercase">
                        {plan.cues.length} thoại
                      </div>
                    )}
                  </div>
                  <div
                    className="flex items-center justify-between gap-1 mt-1.5 px-0.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center gap-1">
                      <span
                        className={`font-mono text-[11px] font-bold tabular-nums px-1 ${
                          active ? 'bg-white text-[#121214]' : 'text-white/80'
                        }`}
                      >
                        #{pad2(idx + 1)}
                      </span>
                      {extendDelta > 0.05 && (
                        <span
                          className="font-mono text-[9px] font-bold px-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                          title={`Thoại cần ~${plan.recommendedDurationSec.toFixed(1)}s`}
                        >
                          +{extendDelta.toFixed(1)}s
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min={0.5}
                        max={60}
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
                      <span className="font-mono text-[10px] text-white/50">
                        {autoExtendDuration && extendDelta > 0.05
                          ? `→${displayDur.toFixed(1)}s`
                          : 'giây'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Script-Driven Lip-Sync & Auto-Timing Panel */}
        <div className="bg-[#1a1a1f] border-2 border-[#363644] shadow-[4px_4px_0_#000000] p-3.5 sm:p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-dashed border-[#363644] pb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold uppercase tracking-[0.1em] text-white">
                  Lip-Sync & Thời lượng thoại — Cảnh #{pad2(safeIdx + 1)}
                </span>
                {activePlan && activePlan.cues.length > 0 && (
                  <span className="px-1.5 py-0.5 bg-white text-[#121214] font-mono text-[10px] font-bold">
                    {activePlan.cues.length} CÂU THOẠI
                  </span>
                )}
              </div>
              <p className="font-mono text-[11px] text-white/60 mt-1 tabular-nums">
                Thời lượng gốc: {(activeShot.properties.duration || 2).toFixed(1)}s · Khớp thoại đề xuất:{' '}
                <span className="text-white font-bold">
                  {(activePlan?.recommendedDurationSec || activeShot.properties.duration || 2).toFixed(1)}s
                </span>
                {autoExtendDuration && activePlan?.needsExtend && (
                  <span className="text-emerald-300"> (Đang tự nới khi phát & xuất video)</span>
                )}
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {activePlan?.needsExtend && (
                <button
                  onClick={() =>
                    onUpdateShot(activeShot.id, (prev) => ({
                      ...prev,
                      properties: {
                        ...prev.properties,
                        duration: activePlan.recommendedDurationSec,
                      },
                    }))
                  }
                  className="px-2.5 h-8 border-[1.5px] border-[#363644] bg-[#1c1c24] hover:bg-white hover:text-[#121214] font-mono text-[10px] font-bold uppercase text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Clock className="w-3.5 h-3.5" />
                  Lưu {activePlan.recommendedDurationSec.toFixed(1)}s cho cảnh này
                </button>
              )}
              {shotsNeedingExtendCount > 0 && (
                <button
                  onClick={handleApplyAllRecommendedDurations}
                  className="btn-ink-solid px-3 h-8 font-mono text-[10px] font-bold uppercase inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Áp dụng nới thời lượng ({shotsNeedingExtendCount} cảnh)
                </button>
              )}
            </div>
          </div>

          {!activePlan || activePlan.cues.length === 0 ? (
            <div className="p-3 bg-[#141418] border border-dashed border-[#363644] font-mono text-xs text-white/60">
              Cảnh #{pad2(safeIdx + 1)} chưa có câu thoại nào từ Kịch bản hoặc bong bóng thoại. Hãy thêm dòng{' '}
              <span className="text-white font-bold">Thoại</span> ở tab <span className="text-white font-bold">Kịch bản</span> để tự động khớp khẩu hình môi nhân vật.
            </div>
          ) : (
            <div className="space-y-2">
              {activePlan.cues.map((cue) => {
                const isCueActive =
                  elapsedShotMs >= cue.startMs - 40 && elapsedShotMs <= cue.endMs + 40;
                const activeVisemeNow =
                  isCueActive && cue.targetElementId
                    ? activeVisemes?.[cue.targetElementId]
                    : undefined;
                return (
                  <div
                    key={cue.id}
                    onClick={() => {
                      setIsPlaying(false);
                      setElapsedShotMs(Math.min(activeDurationMs - 50, cue.startMs + 80));
                    }}
                    className={`p-2.5 border-[1.5px] transition-colors cursor-pointer flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 ${
                      isCueActive
                        ? 'border-white bg-[#252530] shadow-[2px_2px_0_#000000]'
                        : 'border-[#363644] bg-[#141418] hover:border-white/55'
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap font-mono text-[10px] font-bold uppercase">
                        <span className="px-1.5 py-0.5 bg-[#121214] border border-[#363644] text-white/85 tabular-nums">
                          {(cue.startMs / 1000).toFixed(1)}s – {(cue.endMs / 1000).toFixed(1)}s
                        </span>
                        <span className="text-white">{cue.speaker}</span>
                        {activeVisemeNow && (
                          <span className="px-1.5 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                            Khẩu hình: {activeVisemeNow}
                          </span>
                        )}
                        {!cue.targetElementId && (
                          <span className="px-1.5 py-0.5 bg-amber-500/20 text-amber-300 border border-amber-500/40">
                            Chưa có nhân vật Stick trên khung hình
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-white/90 font-serif leading-snug">
                        “{cue.text}”
                      </p>
                    </div>

                    {cue.source === 'script' && cue.lineId && (
                      <div
                        className="flex items-center gap-1.5 shrink-0 flex-wrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <select
                          aria-label="Tốc độ đọc câu thoại"
                          title="Tốc độ đọc & nhịp mấp máy môi"
                          value={cue.speechRate ?? 1}
                          onChange={(e) => {
                            const nextRate = Number(e.target.value) || 1;
                            onUpdateShot(activeShot.id, (prev) => ({
                              ...prev,
                              scriptLines: prev.scriptLines.map((ln) =>
                                ln.id === cue.lineId
                                  ? { ...ln, speechRate: nextRate }
                                  : ln
                              ),
                            }));
                          }}
                          className="h-8 px-1.5 font-mono text-[11px] bg-[#121214] border border-[#363644] text-white/85 outline-none focus:border-white tabular-nums"
                        >
                          <option value={0.75}>0.75x chậm</option>
                          <option value={1}>1.0x vừa</option>
                          <option value={1.25}>1.25x nhanh</option>
                          <option value={1.5}>1.5x gấp</option>
                        </select>
                        {shotCharacters.length > 0 && (
                          <>
                            <UserRound className="w-3.5 h-3.5 text-white/55 shrink-0" />
                            <select
                              aria-label="Chọn nhân vật đọc lời thoại"
                              value={cue.targetElementId || ''}
                              onChange={(e) => {
                                const nextCharId = e.target.value || undefined;
                                onUpdateShot(activeShot.id, (prev) => ({
                                  ...prev,
                                  scriptLines: prev.scriptLines.map((ln) =>
                                    ln.id === cue.lineId
                                      ? { ...ln, characterElementId: nextCharId }
                                      : ln
                                  ),
                                }));
                              }}
                              className="h-8 px-2 font-mono text-[11px] bg-[#121214] border border-[#363644] text-white outline-none focus:border-white"
                            >
                              {shotCharacters.map((ch, cIdx) => (
                                <option key={ch.id} value={ch.id}>
                                  {ch.name || `Nhân vật #${cIdx + 1}`}
                                </option>
                              ))}
                            </select>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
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
