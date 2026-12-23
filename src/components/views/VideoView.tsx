import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Clock,
  Download,
  Film,
  Loader2,
  MessageSquare,
  Mic,
  Music,
  Pause,
  Play,
  Printer,
  RefreshCw,
  Repeat,
  RotateCcw,
  Save,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Subtitles,
  Trash2,
  Upload,
  UserRound,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  CameraEasing,
  CameraMotionPreset,
  CharacterElement,
  CharacterMouthConfig,
  CueVoiceProfile,
  MouthPack,
  NarrationTone,
  NarratorAvatarConfig,
  PiperVietnameseVoiceId,
  Project,
  Shot,
  ShotTransitionType,
} from '../../types/storyboard';
import {
  DEFAULT_NARRATOR_AVATAR_CONFIG,
  NARRATOR_AVATAR_TARGET_ID,
} from '../../types/mouthRig';
import {
  buildCameraMotionFromPreset,
  CAMERA_EASING_OPTIONS,
  CAMERA_MOTION_PRESETS,
  evaluateCameraAtRatio,
  getMovementLabelForPreset,
  isCameraMotionAnimated,
  resolveShotCameraMotion,
  resolveShotTransition,
  SHOT_TRANSITION_OPTIONS,
} from '../../utils/cameraMotion';
import { LOOK_STYLES } from '../../data/presets';
import { ShotArtboardPreview } from '../canvas/ShotArtboardPreview';
import { ProcessingOverlay } from '../ui/ProcessingOverlay';
import { getShotPrimaryText } from '../../utils/export';
import {
  exportProjectToVideo,
  VideoExportResolution,
  VideoExportScope,
  VideoExportStage,
  VideoRenderProgress,
} from '../../utils/videoExport';
import { exportStoryboardPdf, PRINT_LAYOUT_META, PrintColumns } from '../../utils/pdfExport';
import {
  AudioRmsEnvelope,
  buildShotLipSyncPlan,
  computeAudioRmsEnvelope,
  getActiveDialogueSubtitle,
  getLipSyncEligibleElements,
  getMouthPackOverridesAtTime,
  getVisemesAtTime,
  LipSyncCue,
  NARRATION_TO_DIALOGUE_PAUSE_MS,
  ShotLipSyncPlan,
} from '../../utils/lipSync';
import {
  getAllMouthPacks,
  loadCustomMouthPacksFromDb,
  saveCharacterMouthConfigsToDb,
  saveCustomMouthPacksToDb,
} from '../../utils/mouthPacks';
import {
  deleteAudioTrack,
  loadAudioTrack,
  saveAudioTrackFile,
  trackToBlob,
} from '../../utils/audioAssetStore';
import {
  clearCachedTtsClipsForVoice,
  downloadPiperVoice,
  getCachedTtsClip,
  getProjectVoiceSettings,
  getStoredPiperVoices,
  getStoredVoiceDetails,
  getVoiceManifestById,
  loadGlobalTtsDefaults,
  makeTtsClipKey,
  normalizeSpeechText,
  removePiperVoice,
  resetGlobalTtsDefaults,
  resolveCueVoiceConfig,
  saveGlobalTtsDefaults,
  StoredVoiceDetail,
  synthesizeVietnameseLine,
  TtsProgressInfo,
  VIETNAMESE_PIPER_VOICES,
} from '../../utils/piperTtsEngine';
import { TtsAdvancedPanel } from './TtsAdvancedPanel';
import { LipSyncRigPanel } from './LipSyncRigPanel';
import { NarratorAvatarOverlay } from '../vector/NarratorAvatarOverlay';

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
  const [exportResolution, setExportResolution] = useState<VideoExportResolution>('720p');
  const [exportScope, setExportScope] = useState<VideoExportScope>('all');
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
  const [storedVoices, setStoredVoices] = useState<PiperVietnameseVoiceId[]>([]);
  const [voiceDetails, setVoiceDetails] = useState<StoredVoiceDetail[]>([]);
  const [showTtsAdvanced, setShowTtsAdvanced] = useState(false);
  const [showMouthRigPanel, setShowMouthRigPanel] = useState(false);
  const [rmsEnvelopes, setRmsEnvelopes] = useState<Record<string, AudioRmsEnvelope>>({});
  const [lastFallbackInfo, setLastFallbackInfo] = useState<{
    voiceId: PiperVietnameseVoiceId;
    reason: string;
  } | null>(null);
  const [lastTimingInfo, setLastTimingInfo] = useState<{
    voiceId: PiperVietnameseVoiceId;
    loadTimeMs?: number;
    synthTimeMs?: number;
  } | null>(null);
  const [ttsBusy, setTtsBusy] = useState(false);
  const [ttsTaskKind, setTtsTaskKind] = useState<'downloading' | 'batch' | 'audition' | null>(null);
  const [ttsProgress, setTtsProgress] = useState<TtsProgressInfo | null>(null);
  const [ttsNotice, setTtsNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [lineDurationOverrides, setLineDurationOverrides] = useState<Record<string, number>>({});
  const [auditioningCueId, setAuditioningCueId] = useState<string | null>(null);
  const [isPreparingVoice, setIsPreparingVoice] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const ttsAbortRef = useRef<boolean>(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const ttsAudioCtxRef = useRef<AudioContext | null>(null);
  const decodedBuffersRef = useRef<Map<string, AudioBuffer>>(new Map());
  const activeVoiceSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const activeVoiceRef = useRef<{
    cueId: string;
    role: 'narration' | 'dialogue';
    src: AudioBufferSourceNode;
  } | null>(null);
  const lastVoiceEndedPerfRef = useRef<number>(0);
  const lastVoiceEndedRoleRef = useRef<'narration' | 'dialogue' | null>(null);
  const playbackSessionRef = useRef<number>(0);
  const failedPrepShotKeyRef = useRef<string | null>(null);
  const playedCueKeyRef = useRef<Set<string>>(new Set());

  const lastPrintSignalRef = useRef<number>(openPrintSignal || 0);

  const [ttsDefaultsVersion, setTtsDefaultsVersion] = useState(0);
  const globalTtsDefaults = useMemo(
    () => loadGlobalTtsDefaults(),
    [ttsDefaultsVersion]
  );
  const ttsEnabled = Boolean(project.ttsEnabled);
  const voiceSettings = useMemo(
    () => getProjectVoiceSettings(project),
    [project, ttsDefaultsVersion]
  );
  const ttsFemaleVoiceId = voiceSettings.femaleVoiceId;
  const ttsMaleVoiceId = voiceSettings.maleVoiceId;
  const ttsNarrationVoiceId = voiceSettings.narrationVoiceId;
  const ttsFemaleSpeakerId = voiceSettings.femaleSpeakerId;
  const ttsMaleSpeakerId = voiceSettings.maleSpeakerId;
  const ttsNarrationSpeakerId = voiceSettings.narrationSpeakerId;
  const ttsNarrationInference = voiceSettings.narrationInference;
  const ttsDialogueInference = voiceSettings.dialogueInference;
  const narrInfKey = `${ttsNarrationInference.length_scale}:${ttsNarrationInference.noise_scale}:${ttsNarrationInference.noise_w}`;
  const dialInfKey = `${ttsDialogueInference.length_scale}:${ttsDialogueInference.noise_scale}:${ttsDialogueInference.noise_w}`;
  const ttsNormalizeNumbers = voiceSettings.normalizeNumbers;
  const ttsNarrationTone = voiceSettings.narrationTone;
  const ttsReadNarration = project.ttsReadNarration ?? true;
  const ttsReadDialogue = project.ttsReadDialogue ?? true;
  const ttsVolume = project.ttsVolume ?? 0.95;

  const customMouthPacks = useMemo(
    () => project.customMouthPacks || [],
    [project.customMouthPacks]
  );
  const allMouthPacks = useMemo(
    () => getAllMouthPacks(customMouthPacks),
    [customMouthPacks]
  );
  const characterMouthConfigs = useMemo(
    () => project.characterMouthConfigs || {},
    [project.characterMouthConfigs]
  );
  const narratorAvatar: NarratorAvatarConfig = useMemo(
    () => project.narratorAvatar || DEFAULT_NARRATOR_AVATAR_CONFIG,
    [project.narratorAvatar]
  );

  // Hydrate offline custom mouth packs from IndexedDB once on mount
  const hydratedPacksRef = useRef(false);
  useEffect(() => {
    if (hydratedPacksRef.current) return;
    hydratedPacksRef.current = true;
    loadCustomMouthPacksFromDb()
      .then((dbPacks) => {
        if (!dbPacks || dbPacks.length === 0) return;
        onUpdateProject((prev) => {
          const existing = prev.customMouthPacks || [];
          const existingIds = new Set(existing.map((p) => p.id));
          const missing = dbPacks.filter((p) => !existingIds.has(p.id));
          if (missing.length === 0) return prev;
          return { ...prev, customMouthPacks: [...existing, ...missing] };
        });
      })
      .catch(() => {});
  }, [onUpdateProject]);

  const handleChangeCustomPacks = (next: MouthPack[]) => {
    saveCustomMouthPacksToDb(next).catch(() => {});
    onUpdateProject((prev) => ({ ...prev, customMouthPacks: next }));
  };

  const handleUpdateCharacterConfig = (
    targetKey: string,
    next: CharacterMouthConfig | null
  ) => {
    onUpdateProject((prev) => {
      const merged: Record<string, CharacterMouthConfig> = {
        ...(prev.characterMouthConfigs || {}),
      };
      if (next === null) {
        delete merged[targetKey];
      } else {
        merged[targetKey] = next;
      }
      saveCharacterMouthConfigsToDb(merged).catch(() => {});
      return { ...prev, characterMouthConfigs: merged };
    });
  };

  const handleChangeNarratorAvatar = (next: NarratorAvatarConfig) => {
    onUpdateProject((prev) => ({ ...prev, narratorAvatar: next }));
  };

  const mergeRmsEnvelopes = (updates: Record<string, AudioRmsEnvelope>) => {
    const keys = Object.keys(updates);
    if (keys.length === 0) return;
    setRmsEnvelopes((prev) => {
      let changed = false;
      const merged = { ...prev };
      for (const k of keys) {
        const nextEnv = updates[k];
        const prevEnv = prev[k];
        if (
          !prevEnv ||
          prevEnv.values.length !== nextEnv.values.length ||
          prevEnv.peak !== nextEnv.peak
        ) {
          merged[k] = nextEnv;
          changed = true;
        }
      }
      return changed ? merged : prev;
    });
  };

  const narrationManifest = useMemo(
    () => getVoiceManifestById(ttsNarrationVoiceId),
    [ttsNarrationVoiceId]
  );
  const femaleManifest = useMemo(
    () => getVoiceManifestById(ttsFemaleVoiceId),
    [ttsFemaleVoiceId]
  );
  const maleManifest = useMemo(
    () => getVoiceManifestById(ttsMaleVoiceId),
    [ttsMaleVoiceId]
  );

  const selectedModelIds = useMemo(() => {
    const ids = new Set<PiperVietnameseVoiceId>();
    if (ttsReadNarration) ids.add(ttsNarrationVoiceId);
    if (ttsReadDialogue) {
      ids.add(ttsFemaleVoiceId);
      ids.add(ttsMaleVoiceId);
    }
    for (const s of project.shots) {
      for (const ln of s.scriptLines) {
        if (ln.voiceId) ids.add(ln.voiceId);
      }
    }
    if (ids.size === 0) ids.add(ttsFemaleVoiceId);
    return Array.from(ids);
  }, [
    project.shots,
    ttsReadNarration,
    ttsReadDialogue,
    ttsNarrationVoiceId,
    ttsFemaleVoiceId,
    ttsMaleVoiceId,
  ]);

  const missingModelIds = useMemo(
    () => selectedModelIds.filter((id) => !storedVoices.includes(id)),
    [selectedModelIds, storedVoices]
  );

  const missingModelEstMb = useMemo(
    () =>
      Math.round(
        missingModelIds.reduce((sum, id) => sum + getVoiceManifestById(id).estimatedBytes, 0) /
          (1024 * 1024)
      ),
    [missingModelIds]
  );

  const refreshVoiceStorage = async () => {
    try {
      const [ids, details] = await Promise.all([
        getStoredPiperVoices(),
        getStoredVoiceDetails(),
      ]);
      setStoredVoices(ids);
      setVoiceDetails(details);
    } catch {
      // ignore storage probe errors
    }
  };

  const stopAllVoicePlayback = (invalidateSession = true) => {
    if (invalidateSession) {
      playbackSessionRef.current += 1;
    }
    activeVoiceRef.current = null;
    lastVoiceEndedPerfRef.current = 0;
    lastVoiceEndedRoleRef.current = null;
    for (const src of activeVoiceSourcesRef.current) {
      src.onended = null;
      try {
        src.stop();
      } catch {
        // ignore if already stopped
      }
    }
    activeVoiceSourcesRef.current = [];
    playedCueKeyRef.current.clear();
    setIsPreparingVoice(false);
  };

  useEffect(() => {
    refreshVoiceStorage();
    return () => {
      abortRef.current?.abort();
      stopAllVoicePlayback();
      if (ttsAudioCtxRef.current) {
        ttsAudioCtxRef.current.close().catch(() => {});
        ttsAudioCtxRef.current = null;
      }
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

  // Hydrate cached WAV durations from IndexedDB so timeline & lip-sync match real Piper audio lengths
  useEffect(() => {
    let active = true;
    const loadCachedDurations = async () => {
      const nextOverrides: Record<string, number> = {};
      for (const s of project.shots) {
        const basePlan = buildShotLipSyncPlan(s, project, {
          includeNarration: ttsEnabled && ttsReadNarration,
          includeDialogue: ttsReadDialogue,
        });
        for (const cue of basePlan.cues) {
          const resolved = resolveCueVoiceConfig(cue, s, project);
          const cached = await getCachedTtsClip(resolved.voiceId, cue.text, {
            speakerId: resolved.speakerId,
            inference: resolved.inference,
            normalizeNumbers: resolved.normalizeNumbers,
          });
          if (cached) {
            nextOverrides[cue.id] = cached.durationMs;
          }
        }
      }
      if (active) {
        setLineDurationOverrides((prev) => {
          const nextKeys = Object.keys(nextOverrides);
          const prevKeys = Object.keys(prev);
          if (nextKeys.length === prevKeys.length && nextKeys.every((k) => prev[k] === nextOverrides[k])) {
            return prev;
          }
          return nextOverrides;
        });
      }
    };
    loadCachedDurations().catch(() => {});
    return () => {
      active = false;
    };
  }, [
    project,
    ttsEnabled,
    ttsFemaleVoiceId,
    ttsMaleVoiceId,
    ttsNarrationVoiceId,
    ttsFemaleSpeakerId,
    ttsMaleSpeakerId,
    ttsNarrationSpeakerId,
    narrInfKey,
    dialInfKey,
    ttsNormalizeNumbers,
    ttsNarrationTone,
    ttsReadNarration,
    ttsReadDialogue,
  ]);

  const lipSyncPlans = useMemo(
    () =>
      project.shots.map((s) =>
        buildShotLipSyncPlan(s, project, {
          includeNarration: ttsEnabled && ttsReadNarration,
          includeDialogue: ttsReadDialogue,
          lineDurationOverrides,
          rmsEnvelopes,
        })
      ),
    [
      project,
      ttsEnabled,
      ttsReadNarration,
      ttsReadDialogue,
      lineDurationOverrides,
      rmsEnvelopes,
    ]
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
    if (!isPlaying || isPreparingVoice) {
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
  }, [isPlaying, isPreparingVoice, safeIdx, audioUrl]);

  const ensureVoiceAudioCtx = async (): Promise<AudioContext | null> => {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ttsAudioCtxRef.current) {
      ttsAudioCtxRef.current = new AudioCtx();
    }
    if (ttsAudioCtxRef.current.state === 'suspended') {
      await ttsAudioCtxRef.current.resume().catch(() => {});
    }
    return ttsAudioCtxRef.current;
  };

  const isSpeakableCueText = (text: string) =>
    /[0-9A-Za-zÀ-ỹ]/i.test(normalizeSpeechText(text));

  const startDecodedCueAudio = (
    ctx: AudioContext,
    audioBuf: AudioBuffer,
    cue: LipSyncCue,
    shot: Shot,
    offsetSec = 0
  ) => {
    if (offsetSec >= audioBuf.duration) return;
    const gain = ctx.createGain();
    gain.gain.value = Math.max(0, Math.min(1.5, ttsVolume));
    gain.connect(ctx.destination);

    const src = ctx.createBufferSource();
    src.buffer = audioBuf;
    const rate = Math.max(0.6, Math.min(1.8, cue.speechRate ?? 1));
    src.playbackRate.value = Math.max(0.35, Math.min(4.0, rate * speed));
    src.detune.value = resolveCueVoiceConfig(cue, shot, project).detuneCents;
    src.connect(gain);

    activeVoiceRef.current = { cueId: cue.id, role: cue.role, src };
    src.onended = () => {
      activeVoiceSourcesRef.current = activeVoiceSourcesRef.current.filter((item) => item !== src);
      if (activeVoiceRef.current?.src === src) {
        activeVoiceRef.current = null;
        lastVoiceEndedPerfRef.current = performance.now();
        lastVoiceEndedRoleRef.current = cue.role;
      }
    };
    activeVoiceSourcesRef.current.push(src);
    src.start(0, Math.max(0, offsetSec));
  };

  const arePlanCuesDecoded = (shot: Shot, plan: ShotLipSyncPlan): boolean => {
    for (const cue of plan.cues) {
      if (!isSpeakableCueText(cue.text)) continue;
      const resolved = resolveCueVoiceConfig(cue, shot, project);
      const clipKey = makeTtsClipKey(resolved.voiceId, cue.text, {
        speakerId: resolved.speakerId,
        inference: resolved.inference,
        normalizeNumbers: resolved.normalizeNumbers,
      });
      if (!decodedBuffersRef.current.has(clipKey)) {
        return false;
      }
    }
    return true;
  };

  // Pre-synthesize & decode all voice cues for the active shot before advancing its clock
  // so narration and dialogue never race or overlap during live synthesis.
  useEffect(() => {
    if (!isPlaying || !ttsEnabled || !activeShot || !activePlan || ttsVolume <= 0) {
      setIsPreparingVoice(false);
      return;
    }
    if (activePlan.cues.length === 0 || arePlanCuesDecoded(activeShot, activePlan)) {
      setIsPreparingVoice(false);
      return;
    }

    const prepKey = `${safeIdx}:${ttsFemaleVoiceId}#${ttsFemaleSpeakerId}:${ttsMaleVoiceId}#${ttsMaleSpeakerId}:${ttsNarrationVoiceId}#${ttsNarrationSpeakerId}:${ttsNormalizeNumbers}:${activePlan.cues
      .map((c) => `${c.id}:${c.voiceProfile || ''}:${c.voiceId || ''}:${c.speakerId ?? ''}:${c.text}`)
      .join('|')}`;
    if (failedPrepShotKeyRef.current === prepKey) {
      setIsPreparingVoice(false);
      return;
    }

    const sessionId = playbackSessionRef.current;
    let cancelled = false;
    setIsPreparingVoice(true);

    (async () => {
      try {
        const ctx = await ensureVoiceAudioCtx();
        if (!ctx || cancelled || playbackSessionRef.current !== sessionId) return;

        const nextBatch: Record<string, number> = {};
        for (const cue of activePlan.cues) {
          if (cancelled || playbackSessionRef.current !== sessionId) return;
          if (!isSpeakableCueText(cue.text)) continue;

          const resolved = resolveCueVoiceConfig(cue, activeShot, project);
          const synthOpts = {
            speakerId: resolved.speakerId,
            inference: resolved.inference,
            normalizeNumbers: resolved.normalizeNumbers,
          };
          const clipKey = makeTtsClipKey(resolved.voiceId, cue.text, synthOpts);
          let buf = decodedBuffersRef.current.get(clipKey);

          if (!buf) {
            const clip = await synthesizeVietnameseLine(
              cue.text,
              resolved.voiceId,
              (p) => {
                if (!cancelled && playbackSessionRef.current === sessionId) {
                  setTtsProgress(p);
                }
              },
              synthOpts
            );
            if (cancelled || playbackSessionRef.current !== sessionId) return;
            if (clip) {
              setLastTimingInfo({
                voiceId: clip.voiceId,
                loadTimeMs: clip.loadTimeMs,
                synthTimeMs: clip.synthTimeMs,
              });
              if (clip.fallbackUsed && clip.fallbackReason) {
                setLastFallbackInfo({ voiceId: resolved.voiceId, reason: clip.fallbackReason });
              }
              buf = await ctx.decodeAudioData(clip.wavBuffer.slice(0));
              if (cancelled || playbackSessionRef.current !== sessionId) return;
              decodedBuffersRef.current.set(clipKey, buf);
            }
          }

          if (buf) {
            nextBatch[cue.id] = Math.max(200, Math.round(buf.duration * 1000));
            mergeRmsEnvelopes({ [cue.id]: computeAudioRmsEnvelope(buf, 33) });
          }
        }

        if (cancelled || playbackSessionRef.current !== sessionId) return;
        if (Object.keys(nextBatch).length > 0) {
          setLineDurationOverrides((prev) => {
            let changed = false;
            const merged = { ...prev };
            for (const [k, val] of Object.entries(nextBatch)) {
              if (merged[k] !== val) {
                merged[k] = val;
                changed = true;
              }
            }
            return changed ? merged : prev;
          });
        }
        refreshVoiceStorage();
      } catch (err) {
        if (!cancelled && playbackSessionRef.current === sessionId) {
          failedPrepShotKeyRef.current = prepKey;
          setTtsNotice({
            type: 'err',
            text: err instanceof Error ? err.message : 'Không thể phát giọng đọc WASM.',
          });
        }
      } finally {
        if (!cancelled && playbackSessionRef.current === sessionId) {
          setTtsProgress(null);
          setIsPreparingVoice(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    isPlaying,
    ttsEnabled,
    safeIdx,
    activeShot,
    activePlan,
    project,
    ttsFemaleVoiceId,
    ttsMaleVoiceId,
    ttsNarrationVoiceId,
    ttsFemaleSpeakerId,
    ttsMaleSpeakerId,
    ttsNarrationSpeakerId,
    ttsNormalizeNumbers,
    ttsVolume,
  ]);

  // Trigger synchronized, strictly sequential Piper WASM narration -> pause -> dialogue playback
  useEffect(() => {
    if (!isPlaying || !ttsEnabled || !activeShot || !activePlan || ttsVolume <= 0) {
      if (!isPlaying) stopAllVoicePlayback();
      return;
    }
    if (isPreparingVoice) return;
    // Never overlap a new voice cue while the previous one is still speaking
    if (activeVoiceRef.current !== null) return;

    const ctx = ttsAudioCtxRef.current;
    if (!ctx) return;

    const candidate = activePlan.cues.find((cue) => {
      if (!isSpeakableCueText(cue.text)) return false;
      const cueKey = `${safeIdx}:${cue.id}`;
      if (playedCueKeyRef.current.has(cueKey)) return false;
      return elapsedShotMs >= cue.startMs - 25 && elapsedShotMs <= cue.endMs;
    });
    if (!candidate) return;

    // Enforce a clear pause after narration finishes before character dialogue begins
    if (lastVoiceEndedPerfRef.current > 0) {
      const minGapMs =
        (lastVoiceEndedRoleRef.current === 'narration' && candidate.role === 'dialogue'
          ? Math.max(0, NARRATION_TO_DIALOGUE_PAUSE_MS - 30)
          : 160) / speed;
      if (performance.now() - lastVoiceEndedPerfRef.current < minGapMs) {
        return;
      }
    }

    const resolved = resolveCueVoiceConfig(candidate, activeShot, project);
    const clipKey = makeTtsClipKey(resolved.voiceId, candidate.text, {
      speakerId: resolved.speakerId,
      inference: resolved.inference,
      normalizeNumbers: resolved.normalizeNumbers,
    });
    const audioBuf = decodedBuffersRef.current.get(clipKey);
    if (!audioBuf) return;

    const cueKey = `${safeIdx}:${candidate.id}`;
    playedCueKeyRef.current.add(cueKey);

    const rate = Math.max(0.6, Math.min(1.8, candidate.speechRate ?? 1));
    // Start from 0 on sequential transitions so the first word isn't clipped;
    // only seek inside the buffer when resuming/scrubbing mid-cue.
    const offsetSec =
      lastVoiceEndedPerfRef.current > 0 || elapsedShotMs <= candidate.startMs + 120
        ? 0
        : Math.max(0, ((elapsedShotMs - candidate.startMs) / 1000) * rate);

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    startDecodedCueAudio(ctx, audioBuf, candidate, activeShot, offsetSec);
  }, [
    isPlaying,
    isPreparingVoice,
    ttsEnabled,
    elapsedShotMs,
    safeIdx,
    activeShot,
    activePlan,
    project,
    ttsFemaleVoiceId,
    ttsMaleVoiceId,
    ttsNarrationVoiceId,
    ttsNarrationTone,
    ttsVolume,
    speed,
  ]);

  // Continuous playback loop synced with lip-sync viseme clock
  useEffect(() => {
    if (!isPlaying || !activeShot || isPreparingVoice) return;
    const targetMs = Math.max(300, activeEffectiveSec * 1000);
    let rafId = 0;
    let lastTs = performance.now();
    let localElapsed = elapsedShotMs >= targetMs - 16 ? 0 : elapsedShotMs;

    const tick = (now: number) => {
      const dt = Math.min(120, Math.max(0, now - lastTs));
      lastTs = now;
      localElapsed += dt * speed;

      if (localElapsed >= targetMs) {
        stopAllVoicePlayback();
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
  }, [
    isPlaying,
    isPreparingVoice,
    safeIdx,
    activeShot,
    activeEffectiveSec,
    project.shots.length,
    loop,
    speed,
  ]);

  const handleSelectShot = (nextIndex: number) => {
    stopAllVoicePlayback();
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

  const handleDownloadModels = async (voiceIds: PiperVietnameseVoiceId[]) => {
    if (ttsBusy || voiceIds.length === 0) return;
    setTtsBusy(true);
    setTtsTaskKind('downloading');
    setTtsNotice(null);
    setTtsProgress({
      phase: 'downloading',
      percent: 2,
      detail: `Đang chuẩn bị tải ${voiceIds.length} mô hình giọng đọc...`,
    });
    try {
      for (let i = 0; i < voiceIds.length; i++) {
        const vId = voiceIds[i];
        await downloadPiperVoice(vId, (p) =>
          setTtsProgress({
            ...p,
            detail:
              voiceIds.length > 1
                ? `[${i + 1}/${voiceIds.length}] ${p.detail}`
                : p.detail,
          })
        );
      }
      await refreshVoiceStorage();
      setTtsNotice({
        type: 'ok',
        text: `Đã tải xong ${voiceIds.length} mô hình giọng đọc vào trình duyệt để chạy ngoại tuyến!`,
      });
    } catch (err) {
      setTtsNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Không thể tải mô hình giọng đọc WASM.',
      });
    } finally {
      setTtsBusy(false);
      setTtsTaskKind(null);
      setTtsProgress(null);
    }
  };

  const handleRemoveStoredModels = async () => {
    if (ttsBusy || storedVoices.length === 0) return;
    for (const vId of storedVoices) {
      await removePiperVoice(vId);
    }
    await refreshVoiceStorage();
    setTtsNotice({ type: 'ok', text: 'Đã xóa toàn bộ file mô hình giọng đọc khỏi bộ nhớ trình duyệt.' });
  };

  const handleRemoveSingleVoice = async (voiceId: PiperVietnameseVoiceId) => {
    if (ttsBusy) return;
    await removePiperVoice(voiceId);
    await refreshVoiceStorage();
    setTtsNotice({
      type: 'ok',
      text: `Đã xóa cache model ${getVoiceManifestById(voiceId).shortLabel}.`,
    });
  };

  const handleClearSingleVoiceClips = async (voiceId: PiperVietnameseVoiceId) => {
    if (ttsBusy) return;
    const removedCount = await clearCachedTtsClipsForVoice(voiceId);
    decodedBuffersRef.current.clear();
    await refreshVoiceStorage();
    setTtsNotice({
      type: 'ok',
      text: `Đã xóa ${removedCount} file WAV đệm của ${getVoiceManifestById(voiceId).shortLabel}.`,
    });
  };

  const handleSynthesizeAllProjectCues = async () => {
    if (ttsBusy) return;
    setIsPlaying(false);
    stopAllVoicePlayback();
    ttsAbortRef.current = false;
    setTtsBusy(true);
    setTtsTaskKind('batch');
    setTtsNotice(null);
    setLastFallbackInfo(null);
    setTtsProgress({
      phase: 'initializing',
      percent: 0,
      detail: 'Đang quét danh sách lời dẫn và lời thoại...',
    });
    try {
      const ctx = await ensureVoiceAudioCtx();
      const jobs: {
        cue: LipSyncCue;
        voiceId: PiperVietnameseVoiceId;
        clipKey: string;
        synthOpts: {
          speakerId: number;
          inference: typeof ttsDialogueInference;
          normalizeNumbers: boolean;
        };
      }[] = [];
      for (const s of project.shots) {
        const plan = buildShotLipSyncPlan(s, project, {
          includeNarration: ttsReadNarration,
          includeDialogue: ttsReadDialogue,
        });
        for (const cue of plan.cues) {
          const resolved = resolveCueVoiceConfig(cue, s, project);
          const synthOpts = {
            speakerId: resolved.speakerId,
            inference: resolved.inference,
            normalizeNumbers: resolved.normalizeNumbers,
          };
          jobs.push({
            cue,
            voiceId: resolved.voiceId,
            clipKey: makeTtsClipKey(resolved.voiceId, cue.text, synthOpts),
            synthOpts,
          });
        }
      }

      if (jobs.length === 0) {
        setTtsNotice({
          type: 'err',
          text: 'Chưa có câu lời dẫn hoặc lời thoại nào trong kịch bản để tổng hợp.',
        });
        return;
      }

      // Deduplicate synthesis calls by clipKey so identical lines are generated/decoded once
      const uniqueJobs: typeof jobs = [];
      const cueIdsByClipKey = new Map<string, string[]>();
      for (const job of jobs) {
        const list = cueIdsByClipKey.get(job.clipKey);
        if (list) {
          list.push(job.cue.id);
        } else {
          cueIdsByClipKey.set(job.clipKey, [job.cue.id]);
          uniqueJobs.push(job);
        }
      }

      let fallbackCount = 0;
      let doneCount = 0;
      let cancelled = false;
      const nextOverrides: Record<string, number> = { ...lineDurationOverrides };
      const batchedEnvelopes: Record<string, AudioRmsEnvelope> = {};
      const envelopeByClipKey = new Map<string, AudioRmsEnvelope>();

      for (let i = 0; i < uniqueJobs.length; i++) {
        if (ttsAbortRef.current) {
          cancelled = true;
          break;
        }
        const { cue, voiceId, clipKey, synthOpts } = uniqueJobs[i];
        setTtsProgress({
          phase: 'synthesizing',
          percent: Math.round((i / uniqueJobs.length) * 100),
          detail: `Đang tạo giọng WASM (${i + 1}/${uniqueJobs.length}): "${cue.text.slice(0, 36)}${cue.text.length > 36 ? '...' : ''}"`,
        });
        const clip = await synthesizeVietnameseLine(
          cue.text,
          voiceId,
          (p) => {
            if (p.phase === 'downloading' || p.phase === 'validating' || p.phase === 'initializing') {
              setTtsProgress({
                ...p,
                detail: `[${i + 1}/${uniqueJobs.length}] ${p.detail}`,
              });
            }
          },
          synthOpts
        );
        if (clip) {
          doneCount += 1;
          setLastTimingInfo({
            voiceId: clip.voiceId,
            loadTimeMs: clip.loadTimeMs,
            synthTimeMs: clip.synthTimeMs,
          });
          if (clip.fallbackUsed && clip.fallbackReason) {
            fallbackCount += 1;
            setLastFallbackInfo({ voiceId, reason: clip.fallbackReason });
          }
          let audioBuf = decodedBuffersRef.current.get(clipKey);
          if (ctx && !audioBuf) {
            audioBuf = await ctx.decodeAudioData(clip.wavBuffer.slice(0));
            decodedBuffersRef.current.set(clipKey, audioBuf);
          }
          let env = envelopeByClipKey.get(clipKey);
          if (!env && audioBuf) {
            env = computeAudioRmsEnvelope(audioBuf, 33);
            envelopeByClipKey.set(clipKey, env);
          }
          const linkedCueIds = cueIdsByClipKey.get(clipKey) || [cue.id];
          for (const cid of linkedCueIds) {
            nextOverrides[cid] = clip.durationMs;
            if (env) batchedEnvelopes[cid] = env;
          }
        }
      }
      setLineDurationOverrides(nextOverrides);
      if (Object.keys(batchedEnvelopes).length > 0) {
        mergeRmsEnvelopes(batchedEnvelopes);
      }
      await refreshVoiceStorage();
      if (doneCount > 0) {
        onUpdateProject((prev) => ({ ...prev, ttsEnabled: true }));
      }
      setTtsNotice({
        type: 'ok',
        text: cancelled
          ? `Đã hủy sau khi tạo ${doneCount}/${uniqueJobs.length} đoạn giọng đọc.`
          : fallbackCount > 0
            ? `Đã tạo ${doneCount} đoạn (có ${fallbackCount} đoạn tự chuyển về baseline VAIS-1000).`
            : `Đã tạo sẵn ${jobs.length} đoạn giọng đọc tiếng Việt cục bộ (WASM) và căn lại thời lượng thoại!`,
      });
    } catch (err) {
      setTtsNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Lỗi khi tổng hợp giọng đọc Piper WASM.',
      });
    } finally {
      setTtsBusy(false);
      setTtsTaskKind(null);
      setTtsProgress(null);
      ttsAbortRef.current = false;
    }
  };

  const handleAuditionCue = async (cue: LipSyncCue) => {
    if (!activeShot) return;
    setIsPlaying(false);
    stopAllVoicePlayback();
    const sessionId = playbackSessionRef.current;
    setAuditioningCueId(cue.id);
    setTtsNotice(null);
    try {
      const ctx = await ensureVoiceAudioCtx();
      if (!ctx || playbackSessionRef.current !== sessionId) return;
      const resolved = resolveCueVoiceConfig(cue, activeShot, project);
      const synthOpts = {
        speakerId: resolved.speakerId,
        inference: resolved.inference,
        normalizeNumbers: resolved.normalizeNumbers,
      };
      const clipKey = makeTtsClipKey(resolved.voiceId, cue.text, synthOpts);
      let audioBuf = decodedBuffersRef.current.get(clipKey);
      if (!audioBuf) {
        setTtsTaskKind('audition');
        setTtsProgress({
          phase: 'initializing',
          percent: 10,
          detail: `Đang chuẩn bị giọng đọc: "${cue.text.slice(0, 32)}..."`,
        });
        const clip = await synthesizeVietnameseLine(
          cue.text,
          resolved.voiceId,
          (p) => setTtsProgress(p),
          synthOpts
        );
        if (!clip || playbackSessionRef.current !== sessionId) return;
        setTtsProgress(null);
        setTtsTaskKind(null);
        setLastTimingInfo({
          voiceId: clip.voiceId,
          loadTimeMs: clip.loadTimeMs,
          synthTimeMs: clip.synthTimeMs,
        });
        if (clip.fallbackUsed && clip.fallbackReason) {
          setLastFallbackInfo({ voiceId: resolved.voiceId, reason: clip.fallbackReason });
        }
        audioBuf = await ctx.decodeAudioData(clip.wavBuffer.slice(0));
        if (playbackSessionRef.current !== sessionId) return;
        decodedBuffersRef.current.set(clipKey, audioBuf);
        refreshVoiceStorage();
      }
      const exactMs = Math.max(200, Math.round(audioBuf.duration * 1000));
      mergeRmsEnvelopes({ [cue.id]: computeAudioRmsEnvelope(audioBuf, 33) });
      setLineDurationOverrides((prev) =>
        prev[cue.id] === exactMs ? prev : { ...prev, [cue.id]: exactMs }
      );
      startDecodedCueAudio(ctx, audioBuf, cue, activeShot, 0);
      setElapsedShotMs(Math.min(activeDurationMs - 50, cue.startMs + 60));
    } catch (err) {
      setTtsNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Không thể phát thử giọng đọc câu này.',
      });
    } finally {
      setAuditioningCueId(null);
      setTtsTaskKind((prev) => (prev === 'audition' ? null : prev));
      setTtsProgress(null);
    }
  };

  const handleExportVideo = async () => {
    if (isRendering) return;
    setIsPlaying(false);
    stopAllVoicePlayback();
    setRenderNotice(null);
    const controller = new AbortController();
    abortRef.current = controller;
    setIsRendering(true);
    const exportFps = exportResolution === '1080p' ? 30 : 24;
    const expectedShots = exportScope === 'current' ? 1 : project.shots.length;
    setRenderProgress({
      stage: ttsEnabled ? 'tts' : 'load',
      currentShot: 1,
      totalShots: expectedShots,
      percent: 0,
      status: ttsEnabled
        ? 'Đang chuẩn bị giọng đọc Piper WASM...'
        : 'Đang khởi tạo FFmpeg.wasm...',
    });

    try {
      const res = await exportProjectToVideo(project, {
        scope: exportScope,
        currentShotIndex: safeIdx,
        resolution: exportResolution,
        fps: exportFps,
        speed,
        showSubtitles,
        enableLipSync,
        autoExtendDuration,
        audioTrackBlob: audioBlob,
        audioVolume,
        audioMuted,
        enableTtsVoice: ttsEnabled,
        ttsVoiceId: ttsFemaleVoiceId,
        ttsFemaleVoiceId,
        ttsMaleVoiceId,
        ttsNarrationVoiceId,
        ttsNarrationTone,
        ttsReadNarration,
        ttsReadDialogue,
        ttsVolume,
        signal: controller.signal,
        onProgress: (p) => setRenderProgress(p),
      });
      const hasBg = Boolean(audioBlob && !audioMuted && audioVolume > 0);
      const features: string[] = [`${res.resolution}@${res.fps}fps`, `${res.shotCount} cảnh`];
      if (enableLipSync) features.push('lip-sync');
      if (ttsEnabled) features.push('giọng Piper WASM');
      if (hasBg) features.push('nhạc nền');
      setRenderNotice({
        type: 'ok',
        text: `Đã xuất ${res.filename} (${features.join(' · ')}) bằng ${res.modeLabel}.${res.warning ? ` Lưu ý: ${res.warning}` : ''}`,
      });
      setTimeout(() => setRenderProgress(null), 900);
    } catch (err) {
      setRenderProgress(null);
      if (!controller.signal.aborted) {
        console.error('[VideoExport]', err);
        setRenderNotice({
          type: 'err',
          text: err instanceof Error ? err.message : 'Không thể xuất video MP4.',
        });
      }
    } finally {
      setIsRendering(false);
      abortRef.current = null;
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
  const activePackOverrides =
    enableLipSync && activePlan
      ? getMouthPackOverridesAtTime(activePlan, elapsedShotMs, activeEffectiveSec)
      : undefined;

  const activeDurationMs = Math.max(300, activeEffectiveSec * 1000);
  const shotProgressPct = Math.min(100, Math.max(0, (elapsedShotMs / activeDurationMs) * 100));
  const shotEligibleSpeakers = getLipSyncEligibleElements(activeShot, project);
  const shotCharacters = shotEligibleSpeakers.filter(
    (el): el is CharacterElement => el.type === 'character'
  );

  const activeMotion = resolveShotCameraMotion(activeShot);
  const activeTransition = resolveShotTransition(activeShot);
  const activeCameraRect = evaluateCameraAtRatio(
    activeMotion,
    elapsedShotMs / activeDurationMs
  );
  const nextShot = safeIdx < project.shots.length - 1 ? project.shots[safeIdx + 1] : null;
  const nextEffectiveSec = nextShot ? effectiveDurations[safeIdx + 1] || 2 : 0;
  const nextDurationMs = Math.max(300, nextEffectiveSec * 1000);
  const transitionMs =
    nextShot && activeTransition.type !== 'cut'
      ? Math.min(
          activeTransition.durationSec * 1000,
          activeDurationMs * 0.45,
          nextDurationMs * 0.45
        )
      : 0;
  const inTransition = Boolean(
    nextShot && transitionMs > 0 && elapsedShotMs >= activeDurationMs - transitionMs
  );
  const transProgress = inTransition
    ? Math.max(0, Math.min(1, (elapsedShotMs - (activeDurationMs - transitionMs)) / transitionMs))
    : 0;
  const nextCameraRect = nextShot
    ? evaluateCameraAtRatio(resolveShotCameraMotion(nextShot), 0)
    : undefined;

  return (
    <div className="print-root flex-1 flex flex-col min-h-0 min-w-0 ledger-grid overflow-y-auto overflow-x-hidden studio-scroll">
      <div className="no-print max-w-[1080px] w-full min-w-0 mx-auto px-2.5 sm:px-6 lg:px-10 py-3.5 sm:py-7 pb-16 space-y-4 sm:space-y-6">
        {/* Stage Monitor */}
        <div className="relative bg-[#1a1a1f] border-2 border-[#363644] shadow-[5px_5px_0_#000000] overflow-hidden min-w-0">
          <div className="mx-auto max-h-[42vh] sm:max-h-[54vh] flex items-center justify-center bg-[#09090B]">
            <div
              className="relative w-full overflow-hidden"
              style={{
                maxWidth: `${Math.round((project.canvasWidth / project.canvasHeight) * 52)}vh`,
              }}
            >
              {(() => {
                const trType = inTransition ? activeTransition.type : 'cut';
                const showFadeOverlay = trType === 'fade-black' || trType === 'fade-white';
                const showNextInsteadOfCurr = showFadeOverlay && transProgress >= 0.5;
                const fadeOverlayOpacity = showFadeOverlay
                  ? transProgress < 0.5
                    ? transProgress * 2
                    : (1 - transProgress) * 2
                  : 0;

                const outgoingStyle: React.CSSProperties | undefined =
                  trType === 'slide-left'
                    ? { transform: `translateX(${-transProgress * 100}%)` }
                    : trType === 'slide-right'
                      ? { transform: `translateX(${transProgress * 100}%)` }
                      : undefined;

                const incomingStyle: React.CSSProperties | undefined =
                  trType === 'dissolve'
                    ? { opacity: transProgress }
                    : trType === 'slide-left'
                      ? { transform: `translateX(${(1 - transProgress) * 100}%)` }
                      : trType === 'slide-right'
                        ? { transform: `translateX(${-(1 - transProgress) * 100}%)` }
                        : trType === 'wipe-left'
                          ? { clipPath: `inset(0 0 0 ${(1 - transProgress) * 100}%)` }
                          : undefined;

                return (
                  <>
                    <div style={outgoingStyle}>
                      <ShotArtboardPreview
                        shot={showNextInsteadOfCurr && nextShot ? nextShot : activeShot}
                        canvasWidth={project.canvasWidth}
                        canvasHeight={project.canvasHeight}
                        strokeColor={lookStroke}
                        lipSyncVisemes={showNextInsteadOfCurr ? undefined : activeVisemes}
                        lipSyncPackOverrides={showNextInsteadOfCurr ? undefined : activePackOverrides}
                        mouthPacks={allMouthPacks}
                        characterMouthConfigs={characterMouthConfigs}
                        cameraRect={showNextInsteadOfCurr ? nextCameraRect : activeCameraRect}
                      />
                    </div>
                    {inTransition && nextShot && !showFadeOverlay && (
                      <div className="absolute inset-0 pointer-events-none" style={incomingStyle}>
                        <ShotArtboardPreview
                          shot={nextShot}
                          canvasWidth={project.canvasWidth}
                          canvasHeight={project.canvasHeight}
                          strokeColor={lookStroke}
                          mouthPacks={allMouthPacks}
                          characterMouthConfigs={characterMouthConfigs}
                          cameraRect={nextCameraRect}
                        />
                      </div>
                    )}
                    {showFadeOverlay && (
                      <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          backgroundColor: trType === 'fade-white' ? '#FFFFFF' : '#000000',
                          opacity: fadeOverlayOpacity,
                        }}
                      />
                    )}
                  </>
                );
              })()}
              {narratorAvatar.enabled && (
                <NarratorAvatarOverlay
                  config={narratorAvatar}
                  mouthPacks={allMouthPacks}
                  activeViseme={activeVisemes?.[NARRATOR_AVATAR_TARGET_ID] || 'closed'}
                  packOverrideId={activePackOverrides?.[NARRATOR_AVATAR_TARGET_ID]}
                  isSpeaking={
                    Boolean(activeVisemes?.[NARRATOR_AVATAR_TARGET_ID]) &&
                    activeVisemes?.[NARRATOR_AVATAR_TARGET_ID] !== 'closed'
                  }
                />
              )}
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
                stopAllVoicePlayback();
                const rect = e.currentTarget.getBoundingClientRect();
                const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
                const nextMs = ratio * activeDurationMs;
                setElapsedShotMs(nextMs);
                seekAudioTo(safeIdx, nextMs);
              }}
              className="relative flex-1 h-3 bg-[#1c1c24] border border-[#363644] cursor-pointer overflow-hidden"
              title="Nhấn để tua nhanh trong cảnh và kiểm tra chuyển động môi"
            >
              {/* Narration (sky) & dialogue (emerald) cue spans on scrub bar */}
              {activePlan?.cues.map((cue) => {
                const leftPct = Math.min(100, (cue.startMs / activeDurationMs) * 100);
                const widthPct = Math.max(
                  2,
                  Math.min(100 - leftPct, ((cue.endMs - cue.startMs) / activeDurationMs) * 100)
                );
                return (
                  <div
                    key={cue.id}
                    className={`absolute inset-y-0 border-x pointer-events-none ${
                      cue.role === 'narration'
                        ? 'bg-sky-400/25 border-sky-400/60'
                        : 'bg-emerald-400/25 border-emerald-400/60'
                    }`}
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
          <div className="px-3 sm:px-5 py-3 sm:py-3.5 bg-[#141418] border-t-2 border-[#363644] space-y-2.5 min-w-0">
            {/* Row 1: Playback cluster + shot counter */}
            <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                <button
                  onClick={() => handleSelectShot(Math.max(0, safeIdx - 1))}
                  className="w-9 h-9 border-[1.5px] border-[#363644] bg-[#1c1c24] hover:bg-[#252530] hover:border-[#666678] inline-flex items-center justify-center text-white/85 cursor-pointer shrink-0 shadow-[2px_2px_0_#000000]"
                  title="Cảnh trước"
                >
                  <SkipBack className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    if (!isPlaying) {
                      ensureVoiceAudioCtx().catch(() => {});
                      if (elapsedShotMs >= activeDurationMs - 20) {
                        setElapsedShotMs(0);
                      }
                    } else {
                      stopAllVoicePlayback();
                    }
                    setIsPlaying((p) => !p);
                  }}
                  className="btn-ink-solid inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 h-9 font-mono text-[11px] font-bold uppercase tracking-[0.05em] whitespace-nowrap cursor-pointer shrink-0"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span className="sm:hidden">{isPlaying ? 'Dừng' : 'Phát'}</span>
                  <span className="hidden sm:inline">{isPlaying ? 'Tạm dừng' : 'Phát thử'}</span>
                </button>
                <button
                  onClick={() => handleSelectShot((safeIdx + 1) % project.shots.length)}
                  className="w-9 h-9 border-[1.5px] border-[#363644] bg-[#1c1c24] hover:bg-[#252530] hover:border-[#666678] inline-flex items-center justify-center text-white/85 cursor-pointer shrink-0 shadow-[2px_2px_0_#000000]"
                  title="Cảnh tiếp"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
              </div>

              <div className="font-mono text-[11px] sm:text-xs font-bold uppercase tracking-[0.04em] sm:tracking-[0.06em] tabular-nums text-white/85 text-right leading-tight">
                <span>
                  Cảnh {pad2(safeIdx + 1)}/{pad2(project.shots.length)}
                </span>
                <span className="text-white/40"> · </span>
                <span className="text-[10px] sm:text-xs text-white/60 sm:text-white/75 whitespace-nowrap">
                  {totalDuration.toFixed(1)}s
                </span>
              </div>
            </div>

            {/* Row 2: Utility toggles (wrap cleanly on phone & narrow preview) */}
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 pt-2.5 border-t border-dashed border-[#363644] min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                <button
                  onClick={() =>
                    onUpdateProject((prev) => ({
                      ...prev,
                      ttsEnabled: !prev.ttsEnabled,
                    }))
                  }
                  className={`h-8 sm:h-9 px-2.5 border-[1.5px] inline-flex items-center justify-center gap-1.5 font-mono text-[10px] font-bold uppercase whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    ttsEnabled
                      ? 'bg-white text-[#121214] border-white shadow-[2px_2px_0_#000000]'
                      : 'bg-[#1c1c24] text-white/75 border-[#363644] hover:bg-[#252530] hover:text-white'
                  }`}
                  title="Bật/tắt đọc lời dẫn và lời thoại bằng giọng nói Piper WASM cục bộ"
                >
                  <Mic className="w-3.5 h-3.5 shrink-0" />
                  <span>Giọng WASM</span>
                </button>
                <button
                  onClick={() => setEnableLipSync((v) => !v)}
                  className={`h-8 sm:h-9 px-2.5 border-[1.5px] inline-flex items-center justify-center gap-1.5 font-mono text-[10px] font-bold uppercase whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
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
                  className={`h-8 sm:h-9 px-2.5 border-[1.5px] inline-flex items-center justify-center gap-1.5 font-mono text-[10px] font-bold uppercase whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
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
                  className={`h-8 sm:h-9 px-2.5 border-[1.5px] inline-flex items-center justify-center gap-1.5 font-mono text-[10px] font-bold uppercase whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    showSubtitles
                      ? 'bg-white text-[#121214] border-white shadow-[2px_2px_0_#000000]'
                      : 'bg-[#1c1c24] text-white/75 border-[#363644] hover:bg-[#252530] hover:text-white'
                  }`}
                  title="Bật/tắt phụ đề"
                >
                  <Subtitles className="w-3.5 h-3.5 shrink-0" />
                  <span className="sm:hidden lg:hidden xl:inline">Phụ đề</span>
                </button>
                <button
                  onClick={() => setLoop((v) => !v)}
                  className={`h-8 sm:h-9 px-2.5 border-[1.5px] inline-flex items-center justify-center gap-1.5 font-mono text-[10px] font-bold uppercase whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    loop
                      ? 'bg-white text-[#121214] border-white shadow-[2px_2px_0_#000000]'
                      : 'bg-[#1c1c24] text-white/75 border-[#363644] hover:bg-[#252530] hover:text-white'
                  }`}
                  title="Lặp lại"
                >
                  <Repeat className="w-3.5 h-3.5 shrink-0" />
                  <span className="sm:hidden lg:hidden xl:inline">Lặp</span>
                </button>
                <select
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                  aria-label="Tốc độ phát"
                  className="h-8 sm:h-9 px-2 font-mono text-xs font-bold border-[1.5px] border-[#363644] bg-[#1c1c24] outline-none text-white shrink-0"
                >
                  <option value={0.5}>0.5x</option>
                  <option value={1}>1.0x</option>
                  <option value={1.5}>1.5x</option>
                  <option value={2}>2.0x</option>
                </select>
              </div>

              {/* FFmpeg.wasm MP4 Export cluster */}
              <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center gap-1.5 min-w-0">
                <select
                  value={exportScope}
                  onChange={(e) => setExportScope(e.target.value as VideoExportScope)}
                  aria-label="Phạm vi xuất video"
                  disabled={isRendering}
                  className="h-9 px-2 font-mono text-[11px] font-bold border-[1.5px] border-[#363644] bg-[#1c1c24] text-white outline-none focus:border-white min-w-0"
                >
                  <option value="all">Tất cả ({project.shots.length} cảnh)</option>
                  <option value="current">Cảnh #{pad2(safeIdx + 1)}</option>
                </select>
                <select
                  value={exportResolution}
                  onChange={(e) => setExportResolution(e.target.value as VideoExportResolution)}
                  aria-label="Chất lượng xuất MP4"
                  disabled={isRendering}
                  className="h-9 px-2 font-mono text-[11px] font-bold border-[1.5px] border-[#363644] bg-[#1c1c24] text-white outline-none focus:border-white min-w-0"
                >
                  <option value="720p">720p · 24fps</option>
                  <option value="1080p">1080p · 30fps</option>
                </select>
                <button
                  onClick={handleExportVideo}
                  disabled={isRendering}
                  className="btn-ink-solid inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 h-9 font-mono text-[11px] font-bold uppercase tracking-[0.05em] disabled:opacity-60 whitespace-nowrap cursor-pointer"
                  title="Xuất trực tiếp tệp .mp4 (H.264/AAC) bằng FFmpeg.wasm cục bộ"
                >
                  {isRendering ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  ) : (
                    <Film className="w-3.5 h-3.5 shrink-0" />
                  )}
                  {isRendering ? 'Đang xuất...' : 'Xuất MP4'}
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

          {/* Local Piper WASM Vietnamese Voice Strip */}
          <div className="px-3 sm:px-5 py-3 bg-[#101015] border-t border-[#282832] space-y-2.5">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <Mic className="w-3.5 h-3.5 text-white/70 shrink-0" />
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-white/75">
                  Piper WASM Tiếng Việt:
                </span>
                <button
                  onClick={() =>
                    onUpdateProject((prev) => ({
                      ...prev,
                      ttsReadDialogue: !(prev.ttsReadDialogue ?? true),
                    }))
                  }
                  className={`h-7 px-2 border font-mono text-[10px] font-bold uppercase inline-flex items-center gap-1 cursor-pointer ${
                    ttsReadDialogue
                      ? 'bg-white text-[#121214] border-white'
                      : 'bg-[#1c1c24] text-white/65 border-[#363644] hover:text-white'
                  }`}
                >
                  {ttsReadDialogue && <Check className="w-3 h-3" />}
                  <span>Lời thoại</span>
                </button>
                <button
                  onClick={() =>
                    onUpdateProject((prev) => ({
                      ...prev,
                      ttsReadNarration: !(prev.ttsReadNarration ?? true),
                    }))
                  }
                  className={`h-7 px-2 border font-mono text-[10px] font-bold uppercase inline-flex items-center gap-1 cursor-pointer ${
                    ttsReadNarration
                      ? 'bg-white text-[#121214] border-white'
                      : 'bg-[#1c1c24] text-white/65 border-[#363644] hover:text-white'
                  }`}
                >
                  {ttsReadNarration && <Check className="w-3 h-3" />}
                  <span>Lời dẫn (Hành động / Phụ đề)</span>
                </button>
                {missingModelIds.length === 0 ? (
                  <span className="px-1.5 py-0.5 bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-mono text-[9px] font-bold uppercase">
                    Đã lưu Offline ({selectedModelIds.length} model)
                  </span>
                ) : (
                  <span className="px-1.5 py-0.5 bg-amber-500/15 border border-amber-500/40 text-amber-200 font-mono text-[9px] font-bold uppercase">
                    Thiếu {missingModelIds.length} model (~{missingModelEstMb}MB)
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <div className="flex items-center gap-1 px-1.5 h-7 border border-[#363644] bg-[#1c1c24]">
                  <Volume2 className="w-3 h-3 text-white/60" />
                  <input
                    type="range"
                    min={0}
                    max={140}
                    value={Math.round(ttsVolume * 100)}
                    onChange={(e) =>
                      onUpdateProject((prev) => ({
                        ...prev,
                        ttsVolume: Number(e.target.value) / 100,
                      }))
                    }
                    aria-label="Âm lượng giọng đọc"
                    className="w-16 accent-white cursor-pointer"
                  />
                  <span className="font-mono text-[9px] text-white/75 tabular-nums w-7 text-right">
                    {Math.round(ttsVolume * 100)}%
                  </span>
                </div>

                {missingModelIds.length > 0 && (
                  <button
                    onClick={() => handleDownloadModels(missingModelIds)}
                    disabled={ttsBusy}
                    className="h-7 px-2.5 border border-[#363644] bg-[#1c1c24] hover:bg-white hover:text-[#121214] text-white font-mono text-[10px] font-bold uppercase inline-flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                    title="Tải sẵn các mô hình giọng đọc còn thiếu để chạy ngoại tuyến"
                  >
                    <Download className="w-3 h-3" />
                    <span>Tải {missingModelIds.length} model</span>
                  </button>
                )}

                <button
                  onClick={() => setShowTtsAdvanced((v) => !v)}
                  className={`h-7 px-2 border font-mono text-[10px] font-bold uppercase inline-flex items-center gap-1 cursor-pointer ${
                    showTtsAdvanced
                      ? 'bg-white text-[#121214] border-white'
                      : 'bg-[#1c1c24] text-white/80 border-[#363644] hover:text-white'
                  }`}
                  title="Cấu hình nâng cao VITS v3 (length_scale, noise_scale, noise_w) và quản lý cache từng voice"
                >
                  <SlidersHorizontal className="w-3 h-3" />
                  <span>Cấu hình & Cache</span>
                </button>

                <button
                  onClick={() => setShowMouthRigPanel((v) => !v)}
                  className={`h-7 px-2 border font-mono text-[10px] font-bold uppercase inline-flex items-center gap-1 cursor-pointer ${
                    showMouthRigPanel
                      ? 'bg-emerald-300 text-[#121214] border-emerald-200'
                      : 'bg-[#1c1c24] text-emerald-200/90 border-emerald-500/40 hover:border-emerald-300'
                  }`}
                  title="Chọn/nhập bộ miệng SVG/PNG, đặt điểm neo & miếng vá mặt, bật nhân vật lời dẫn"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Bộ miệng & Lip-sync</span>
                </button>

                {storedVoices.length > 0 && (
                  <button
                    onClick={handleRemoveStoredModels}
                    disabled={ttsBusy}
                    className="h-7 w-7 border border-[#363644] bg-[#1c1c24] hover:bg-red-950/70 hover:border-red-500/60 text-white/65 hover:text-red-200 inline-flex items-center justify-center disabled:opacity-50 cursor-pointer"
                    title={`Xóa ${storedVoices.length} file model đã tải khỏi trình duyệt`}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}

                <button
                  onClick={handleSynthesizeAllProjectCues}
                  disabled={ttsBusy}
                  className="h-7 px-2.5 border border-white/80 bg-white text-[#121214] hover:bg-white/90 font-mono text-[10px] font-bold uppercase inline-flex items-center gap-1.5 disabled:opacity-55 cursor-pointer"
                  title="Tạo sẵn âm thanh WAV cho toàn bộ lời dẫn và lời thoại trong dự án"
                >
                  {ttsBusy ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <RefreshCw className="w-3 h-3" />
                  )}
                  <span>{ttsBusy ? 'Đang tạo...' : 'Tạo giọng đọc'}</span>
                </button>
              </div>
            </div>

            {/* Separate Voice Selection Row: Narration vs Female Dialogue vs Male Dialogue */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 pt-2 border-t border-dashed border-[#282832] min-w-0">
              <div className="flex flex-col gap-1 bg-[#15151c] border border-[#2f2f3c] px-2 py-1.5">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-[10px] font-bold uppercase text-sky-300 shrink-0">
                    Lời dẫn:
                  </span>
                  <select
                    aria-label="Chọn giọng lời dẫn"
                    title="Mô hình Piper/VITS ONNX riêng cho Lời dẫn"
                    value={ttsNarrationVoiceId}
                    onChange={(e) => {
                      const v = e.target.value as PiperVietnameseVoiceId;
                      const m = getVoiceManifestById(v);
                      const defSid = m.speakers.find((s) => s.gender === 'male')?.id ?? m.defaultSpeakerId;
                      onUpdateProject((prev) => ({
                        ...prev,
                        ttsNarrationVoiceId: v,
                        ttsNarrationSpeakerId: defSid,
                      }));
                    }}
                    className="flex-1 min-w-0 h-6 px-1.5 font-mono text-[10px] bg-[#1c1c24] border border-[#363644] text-white outline-none focus:border-white"
                  >
                    {VIETNAMESE_PIPER_VOICES.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.shortLabel} {storedVoices.includes(v.id) ? '✓' : ''}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Âm sắc giọng dẫn"
                    title="Âm sắc giọng dẫn tách biệt với lời thoại"
                    value={ttsNarrationTone}
                    onChange={(e) =>
                      onUpdateProject((prev) => ({
                        ...prev,
                        ttsNarrationTone: e.target.value as NarrationTone,
                      }))
                    }
                    className="h-6 px-1 font-mono text-[10px] bg-[#1c1c24] border border-[#363644] text-white/85 outline-none focus:border-white"
                  >
                    <option value="warm">Ấm</option>
                    <option value="steady">Chuẩn</option>
                    <option value="deep">Trầm</option>
                  </select>
                </div>
                {narrationManifest.isMultiSpeaker && (
                  <select
                    aria-label="Chọn speaker lời dẫn"
                    title="Chọn giọng (speaker_id) trong mô hình đa giọng cho Lời dẫn"
                    value={ttsNarrationSpeakerId}
                    onChange={(e) =>
                      onUpdateProject((prev) => ({
                        ...prev,
                        ttsNarrationSpeakerId: Number(e.target.value),
                      }))
                    }
                    className="w-full h-6 px-1.5 font-mono text-[9px] bg-[#101016] border border-sky-500/40 text-sky-200 outline-none focus:border-sky-300"
                  >
                    {narrationManifest.speakers.map((sp) => (
                      <option key={sp.id} value={sp.id}>
                        {sp.label}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="flex flex-col gap-1 bg-[#15151c] border border-[#2f2f3c] px-2 py-1.5">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-[10px] font-bold uppercase text-emerald-300 shrink-0">
                    Thoại Nữ:
                  </span>
                  <select
                    aria-label="Chọn giọng đọc nhân vật nữ"
                    title="Mô hình Piper/VITS ONNX cho nhân vật Nữ"
                    value={ttsFemaleVoiceId}
                    onChange={(e) => {
                      const v = e.target.value as PiperVietnameseVoiceId;
                      const m = getVoiceManifestById(v);
                      const defSid = m.speakers.find((s) => s.gender === 'female')?.id ?? m.defaultSpeakerId;
                      onUpdateProject((prev) => ({
                        ...prev,
                        ttsFemaleVoiceId: v,
                        ttsVoiceId: v,
                        ttsFemaleSpeakerId: defSid,
                      }));
                    }}
                    className="flex-1 min-w-0 h-6 px-1.5 font-mono text-[10px] bg-[#1c1c24] border border-[#363644] text-white outline-none focus:border-white"
                  >
                    {VIETNAMESE_PIPER_VOICES.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.shortLabel} {storedVoices.includes(v.id) ? '✓' : ''}
                      </option>
                    ))}
                  </select>
                </div>
                {femaleManifest.isMultiSpeaker && (
                  <select
                    aria-label="Chọn speaker thoại nữ"
                    title="Chọn giọng (speaker_id) trong mô hình đa giọng cho Thoại Nữ"
                    value={ttsFemaleSpeakerId}
                    onChange={(e) =>
                      onUpdateProject((prev) => ({
                        ...prev,
                        ttsFemaleSpeakerId: Number(e.target.value),
                      }))
                    }
                    className="w-full h-6 px-1.5 font-mono text-[9px] bg-[#101016] border border-emerald-500/40 text-emerald-200 outline-none focus:border-emerald-300"
                  >
                    {femaleManifest.speakers.map((sp) => (
                      <option key={sp.id} value={sp.id}>
                        {sp.label}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="flex flex-col gap-1 bg-[#15151c] border border-[#2f2f3c] px-2 py-1.5">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-[10px] font-bold uppercase text-amber-300 shrink-0">
                    Thoại Nam:
                  </span>
                  <select
                    aria-label="Chọn giọng đọc nhân vật nam"
                    title="Mô hình Piper/VITS ONNX cho nhân vật Nam"
                    value={ttsMaleVoiceId}
                    onChange={(e) => {
                      const v = e.target.value as PiperVietnameseVoiceId;
                      const m = getVoiceManifestById(v);
                      const defSid = m.speakers.find((s) => s.gender === 'male')?.id ?? m.defaultSpeakerId;
                      onUpdateProject((prev) => ({
                        ...prev,
                        ttsMaleVoiceId: v,
                        ttsMaleSpeakerId: defSid,
                      }));
                    }}
                    className="flex-1 min-w-0 h-6 px-1.5 font-mono text-[10px] bg-[#1c1c24] border border-[#363644] text-white outline-none focus:border-white"
                  >
                    {VIETNAMESE_PIPER_VOICES.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.shortLabel} {storedVoices.includes(v.id) ? '✓' : ''}
                      </option>
                    ))}
                  </select>
                </div>
                {maleManifest.isMultiSpeaker && (
                  <select
                    aria-label="Chọn speaker thoại nam"
                    title="Chọn giọng (speaker_id) trong mô hình đa giọng cho Thoại Nam"
                    value={ttsMaleSpeakerId}
                    onChange={(e) =>
                      onUpdateProject((prev) => ({
                        ...prev,
                        ttsMaleSpeakerId: Number(e.target.value),
                      }))
                    }
                    className="w-full h-6 px-1.5 font-mono text-[9px] bg-[#101016] border border-amber-500/40 text-amber-200 outline-none focus:border-amber-300"
                  >
                    {maleManifest.speakers.map((sp) => (
                      <option key={sp.id} value={sp.id}>
                        {sp.label}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            {/* Global Default Voice Bar (saves VITS v3 & preferred male/female/narration voices across projects) */}
            {(() => {
              const isDefaultSynced =
                ttsNarrationVoiceId === globalTtsDefaults.narrationVoiceId &&
                ttsNarrationSpeakerId === globalTtsDefaults.narrationSpeakerId &&
                ttsFemaleVoiceId === globalTtsDefaults.femaleVoiceId &&
                ttsFemaleSpeakerId === globalTtsDefaults.femaleSpeakerId &&
                ttsMaleVoiceId === globalTtsDefaults.maleVoiceId &&
                ttsMaleSpeakerId === globalTtsDefaults.maleSpeakerId &&
                ttsNarrationTone === globalTtsDefaults.narrationTone &&
                ttsNormalizeNumbers === globalTtsDefaults.normalizeNumbers;

              const describeRole = (vId: PiperVietnameseVoiceId, sid: number) => {
                const m = getVoiceManifestById(vId);
                if (m.isMultiSpeaker) {
                  const sp = m.speakers.find((s) => s.id === sid);
                  return sp ? sp.shortLabel : m.shortLabel;
                }
                return m.shortLabel;
              };

              const handleSaveAsDefault = () => {
                saveGlobalTtsDefaults({
                  narrationVoiceId: ttsNarrationVoiceId,
                  femaleVoiceId: ttsFemaleVoiceId,
                  maleVoiceId: ttsMaleVoiceId,
                  narrationSpeakerId: ttsNarrationSpeakerId,
                  femaleSpeakerId: ttsFemaleSpeakerId,
                  maleSpeakerId: ttsMaleSpeakerId,
                  narrationTone: ttsNarrationTone,
                  normalizeNumbers: ttsNormalizeNumbers,
                  narrationInference: ttsNarrationInference,
                  dialogueInference: ttsDialogueInference,
                });
                setTtsDefaultsVersion((v) => v + 1);
                setTtsNotice({
                  type: 'ok',
                  text: `Đã lưu giọng mặc định: Lời dẫn ${describeRole(ttsNarrationVoiceId, ttsNarrationSpeakerId)} · Nữ ${describeRole(ttsFemaleVoiceId, ttsFemaleSpeakerId)} · Nam ${describeRole(ttsMaleVoiceId, ttsMaleSpeakerId)}. Các dự án mới sẽ tự áp dụng!`,
                });
              };

              const handleResetVitsV3Defaults = () => {
                const next = resetGlobalTtsDefaults();
                onUpdateProject((prev) => ({
                  ...prev,
                  ttsVoiceId: next.femaleVoiceId,
                  ttsNarrationVoiceId: next.narrationVoiceId,
                  ttsFemaleVoiceId: next.femaleVoiceId,
                  ttsMaleVoiceId: next.maleVoiceId,
                  ttsNarrationSpeakerId: next.narrationSpeakerId,
                  ttsFemaleSpeakerId: next.femaleSpeakerId,
                  ttsMaleSpeakerId: next.maleSpeakerId,
                  ttsNarrationTone: next.narrationTone,
                  ttsNormalizeNumbers: next.normalizeNumbers,
                  ttsNarrationInference: next.narrationInference,
                  ttsDialogueInference: next.dialogueInference,
                }));
                setTtsDefaultsVersion((v) => v + 1);
                setTtsNotice({
                  type: 'ok',
                  text: 'Đã khôi phục mặc định VITS v3 (Lời dẫn & Nam: Quang Huy · Nữ: Ngọc Lan).',
                });
              };

              return (
                <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2 px-2.5 py-2 bg-[#121218] border border-[#2b2b36] font-mono text-[10px] min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap text-white/70 min-w-0">
                    <span className="px-1.5 py-0.5 bg-sky-500/15 border border-sky-400/40 text-sky-200 text-[9px] font-bold uppercase shrink-0">
                      Mặc định đã lưu
                    </span>
                    <span className="text-white/80 break-words leading-snug">
                      Dẫn: <strong className="text-sky-200">{describeRole(globalTtsDefaults.narrationVoiceId, globalTtsDefaults.narrationSpeakerId)}</strong>
                      {' · '}Nữ: <strong className="text-emerald-200">{describeRole(globalTtsDefaults.femaleVoiceId, globalTtsDefaults.femaleSpeakerId)}</strong>
                      {' · '}Nam: <strong className="text-amber-200">{describeRole(globalTtsDefaults.maleVoiceId, globalTtsDefaults.maleSpeakerId)}</strong>
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                    <button
                      type="button"
                      onClick={handleSaveAsDefault}
                      className={`h-6 px-2 border font-mono text-[9px] font-bold uppercase inline-flex items-center gap-1 cursor-pointer ${
                        isDefaultSynced
                          ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20'
                          : 'border-white/80 bg-white text-[#121214] hover:bg-white/90'
                      }`}
                      title="Lưu bộ giọng Lời dẫn / Thoại Nữ / Thoại Nam hiện tại làm mặc định cho mọi dự án"
                    >
                      {isDefaultSynced ? (
                        <Check className="w-3 h-3" />
                      ) : (
                        <Save className="w-3 h-3" />
                      )}
                      <span>{isDefaultSynced ? 'Đang là mặc định' : 'Lưu làm mặc định'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleResetVitsV3Defaults}
                      className="h-6 px-2 border border-[#363644] bg-[#1c1c24] hover:border-white text-white/75 hover:text-white font-mono text-[9px] font-bold uppercase inline-flex items-center gap-1 cursor-pointer"
                      title="Đưa cả mặc định hệ thống và dự án này về VITS v3 (Nam: Quang Huy · Nữ: Ngọc Lan)"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Mặc định VITS v3</span>
                    </button>
                  </div>
                </div>
              );
            })()}

            {(showTtsAdvanced || lastFallbackInfo) && (
              <TtsAdvancedPanel
                narrationInference={ttsNarrationInference}
                dialogueInference={ttsDialogueInference}
                normalizeNumbers={ttsNormalizeNumbers}
                voiceDetails={voiceDetails}
                ttsBusy={ttsBusy}
                lastFallbackInfo={lastFallbackInfo}
                lastTimingInfo={lastTimingInfo}
                onChangeNarrationInference={(next) =>
                  onUpdateProject((prev) => ({ ...prev, ttsNarrationInference: next }))
                }
                onChangeDialogueInference={(next) =>
                  onUpdateProject((prev) => ({ ...prev, ttsDialogueInference: next }))
                }
                onToggleNormalizeNumbers={(next) =>
                  onUpdateProject((prev) => ({ ...prev, ttsNormalizeNumbers: next }))
                }
                onDownloadVoice={(vId) => handleDownloadModels([vId])}
                onRemoveVoiceModel={handleRemoveSingleVoice}
                onClearVoiceClips={handleClearSingleVoiceClips}
                onClearFallbackBanner={() => setLastFallbackInfo(null)}
              />
            )}

            {showMouthRigPanel && (
              <LipSyncRigPanel
                shot={activeShot}
                allMouthPacks={allMouthPacks}
                customMouthPacks={customMouthPacks}
                characterMouthConfigs={characterMouthConfigs}
                narratorAvatar={narratorAvatar}
                strokeColor={lookStroke}
                onChangeCustomPacks={handleChangeCustomPacks}
                onUpdateCharacterConfig={handleUpdateCharacterConfig}
                onChangeNarratorAvatar={handleChangeNarratorAvatar}
                onClose={() => setShowMouthRigPanel(false)}
              />
            )}

            {(ttsProgress || ttsNotice) && (
              <div className="p-2 bg-[#16161d] border border-[#363644] space-y-1.5">
                {ttsProgress && (
                  <>
                    <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-white/85">
                      <span className="truncate">{ttsProgress.detail}</span>
                      <span className="tabular-nums font-bold shrink-0">{ttsProgress.percent}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-[#0c0c10] border border-[#363644] overflow-hidden">
                      <div
                        className="h-full bg-emerald-400 transition-all duration-150"
                        style={{ width: `${ttsProgress.percent}%` }}
                      />
                    </div>
                  </>
                )}
                {!ttsProgress && ttsNotice && (
                  <div
                    className={`flex items-center justify-between gap-2 font-mono text-[11px] font-bold ${
                      ttsNotice.type === 'ok' ? 'text-emerald-300' : 'text-red-300'
                    }`}
                  >
                    <span>{ttsNotice.text}</span>
                    <button
                      onClick={() => setTtsNotice(null)}
                      className="p-0.5 hover:bg-white/10 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Inline Video Render Progress / Notice */}
          {(renderProgress || renderNotice) && (
            <div className="px-3 sm:px-5 py-3 bg-[#181820] border-t-2 border-[#363644] space-y-2 min-w-0">
              {renderProgress && (() => {
                const steps: Array<{ id: VideoExportStage[]; label: string }> = [
                  { id: ['tts', 'load'], label: '1. Nạp Core' },
                  { id: ['render'], label: '2. Dựng khung' },
                  { id: ['encode'], label: '3. Mã hóa H.264' },
                  { id: ['mux', 'done'], label: '4. Ghép MP4' },
                ];
                const activeStepIdx = Math.max(
                  0,
                  steps.findIndex((st) => st.id.includes(renderProgress.stage))
                );
                return (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs min-w-0">
                      <span className="font-bold text-white break-words min-w-0">
                        {renderProgress.status}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        {renderProgress.coreModeLabel && (
                          <span className="hidden sm:inline px-1.5 py-0.5 bg-[#121214] border border-[#363644] text-[10px] text-sky-300">
                            {renderProgress.coreModeLabel}
                          </span>
                        )}
                        <span className="tabular-nums text-white/80 font-bold">
                          {renderProgress.percent}%
                        </span>
                        {isRendering && (
                          <button
                            onClick={() => abortRef.current?.abort()}
                            className="inline-flex items-center gap-1 px-2 py-0.5 border border-[#363644] bg-[#1c1c24] hover:bg-red-950/70 hover:border-red-400/60 hover:text-red-200 text-white text-[11px] font-bold cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                            Hủy
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 font-mono text-[10px] uppercase">
                      {steps.map((st, idx) => {
                        const isDone = idx < activeStepIdx || renderProgress.stage === 'done';
                        const isCurrent = idx === activeStepIdx && renderProgress.stage !== 'done';
                        return (
                          <div
                            key={st.label}
                            className={`px-2 py-1 border text-center truncate ${
                              isDone
                                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                : isCurrent
                                  ? 'bg-white text-[#121214] border-white font-bold'
                                  : 'bg-[#121214] border-[#2e2e3a] text-white/45'
                            }`}
                          >
                            {st.label}
                          </div>
                        );
                      })}
                    </div>
                    <div className="w-full h-2 bg-[#0d0d10] border border-[#363644] overflow-hidden">
                      <div
                        className="h-full bg-white transition-all duration-150"
                        style={{ width: `${renderProgress.percent}%` }}
                      />
                    </div>
                  </div>
                );
              })()}
              {!renderProgress && renderNotice && (
                <div
                  className={`flex items-start justify-between gap-2 font-mono text-xs font-bold min-w-0 ${
                    renderNotice.type === 'ok' ? 'text-emerald-300' : 'text-red-400'
                  }`}
                >
                  <span className="break-words min-w-0 leading-relaxed">{renderNotice.text}</span>
                  <button
                    onClick={() => setRenderNotice(null)}
                    className="p-0.5 hover:bg-white/10 cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Active Shot Camera 2D & Transition Controls */}
        <div className="bg-[#1a1a1f] border-2 border-[#363644] shadow-[4px_4px_0_#000000] p-3.5 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap border-b border-dashed border-[#363644] pb-2.5">
            <div className="flex items-center gap-2">
              <Video className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="font-mono text-xs font-bold uppercase tracking-[0.08em] text-white">
                Camera 2D & Chuyển cảnh — Cảnh #{pad2(safeIdx + 1)}
              </span>
            </div>
            <button
              onClick={() => onEditShot(activeShot.id)}
              className="font-mono text-[10px] font-bold uppercase text-sky-300 hover:text-white cursor-pointer"
            >
              Kéo khung A/B trực tiếp trên Canvas →
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            <div className="md:col-span-6 flex items-center gap-1.5 flex-wrap">
              {CAMERA_MOTION_PRESETS.filter((p) => p.id !== 'custom').map((preset) => {
                const isSelected = activeMotion.preset === preset.id;
                return (
                  <button
                    key={preset.id}
                    onClick={() =>
                      onUpdateShot(activeShot.id, (prev) => ({
                        ...prev,
                        properties: {
                          ...prev.properties,
                          cameraMotion: buildCameraMotionFromPreset(preset.id),
                          movement: getMovementLabelForPreset(preset.id),
                        },
                      }))
                    }
                    className={`h-7 px-2.5 border font-mono text-[10px] font-bold uppercase cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-white text-[#121214] border-white'
                        : 'bg-[#121214] text-white/80 border-[#363644] hover:border-white/70 hover:text-white'
                    }`}
                  >
                    {preset.shortLabel}
                  </button>
                );
              })}
              {activeMotion.preset === 'custom' && (
                <span className="px-2 py-1 border border-amber-400/60 bg-amber-500/15 text-amber-200 font-mono text-[10px] font-bold uppercase">
                  Khung A→B tùy chỉnh ({activeMotion.start.zoom.toFixed(1)}×→{activeMotion.end.zoom.toFixed(1)}×)
                </span>
              )}
            </div>

            <div className="md:col-span-6 flex items-center gap-2 flex-wrap md:justify-end">
              <select
                aria-label="Nhịp chuyển động camera"
                value={activeMotion.easing || 'ease-in-out'}
                onChange={(e) =>
                  onUpdateShot(activeShot.id, (prev) => ({
                    ...prev,
                    properties: {
                      ...prev.properties,
                      cameraMotion: {
                        ...resolveShotCameraMotion(prev),
                        easing: e.target.value as CameraEasing,
                      },
                    },
                  }))
                }
                className="h-8 px-2 font-mono text-[11px] bg-[#121214] border border-[#363644] text-white outline-none focus:border-white"
              >
                {CAMERA_EASING_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    Nhịp: {opt.label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Chuyển cảnh sang cảnh sau"
                value={activeTransition.type}
                onChange={(e) =>
                  onUpdateShot(activeShot.id, (prev) => ({
                    ...prev,
                    properties: {
                      ...prev.properties,
                      transitionOut: {
                        ...resolveShotTransition(prev),
                        type: e.target.value as ShotTransitionType,
                      },
                    },
                  }))
                }
                className="h-8 px-2 font-mono text-[11px] bg-[#121214] border border-[#363644] text-white outline-none focus:border-white"
              >
                {SHOT_TRANSITION_OPTIONS.map((tr) => (
                  <option key={tr.id} value={tr.id}>
                    Chuyển: {tr.label}
                  </option>
                ))}
              </select>

              {activeTransition.type !== 'cut' && (
                <select
                  aria-label="Thời gian chuyển cảnh"
                  value={activeTransition.durationSec}
                  onChange={(e) =>
                    onUpdateShot(activeShot.id, (prev) => ({
                      ...prev,
                      properties: {
                        ...prev.properties,
                        transitionOut: {
                          ...resolveShotTransition(prev),
                          durationSec: Number(e.target.value) || 0.5,
                        },
                      },
                    }))
                  }
                  className="h-8 px-2 font-mono text-[11px] bg-[#121214] border border-[#363644] text-white outline-none tabular-nums focus:border-white"
                >
                  <option value={0.3}>0.3s</option>
                  <option value={0.5}>0.5s</option>
                  <option value={0.8}>0.8s</option>
                  <option value={1.0}>1.0s</option>
                  <option value={1.5}>1.5s</option>
                </select>
              )}
            </div>
          </div>
        </div>

        {/* Horizontal Timeline Strip */}
        <div className="bg-[#1a1a1f] border-2 border-[#363644] shadow-[4px_4px_0_#000000] p-3 sm:p-5 space-y-3 sm:space-y-4 min-w-0 overflow-hidden">
          <div className="flex items-center justify-between gap-2 flex-wrap border-b border-dashed border-[#363644] pb-2.5">
            <span className="font-mono text-xs font-bold uppercase tracking-[0.1em] text-white">
              Dòng thời gian ({project.shots.length} cảnh)
            </span>
            <button
              onClick={() => onEditShot(activeShot.id)}
              className="font-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.06em] text-white/75 hover:text-white hover:underline cursor-pointer"
            >
              Chỉnh sửa cảnh #{pad2(safeIdx + 1)} →
            </button>
          </div>
          <div className="flex items-stretch gap-2.5 sm:gap-3 w-full overflow-x-auto overscroll-x-contain pb-2 studio-scroll">
            {project.shots.map((shot, idx) => {
              const active = idx === safeIdx;
              const plan = lipSyncPlans[idx];
              const displayDur = effectiveDurations[idx] || 2;
              const widthPx = Math.max(118, Math.round(displayDur * 36));
              const extendDelta = plan?.needsExtend
                ? plan.recommendedDurationSec - (shot.properties.duration || 2)
                : 0;
              const shotCam = resolveShotCameraMotion(shot);
              const shotCamMeta = CAMERA_MOTION_PRESETS.find((p) => p.id === shotCam.preset);
              const shotTr = resolveShotTransition(shot);
              const shotTrMeta = SHOT_TRANSITION_OPTIONS.find((t) => t.id === shotTr.type);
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
                    {isCameraMotionAnimated(shotCam) && (
                      <div className="absolute top-1 left-1 px-1 py-0.5 bg-amber-400 text-[#121214] font-mono text-[9px] font-bold uppercase">
                        {shotCamMeta?.shortLabel || 'Cam'}
                      </div>
                    )}
                    {plan && plan.cues.length > 0 && (
                      <div className="absolute top-1 right-1 px-1 py-0.5 bg-[#121214]/90 border border-white/25 font-mono text-[9px] font-bold text-white uppercase">
                        {plan.cues.length} câu
                      </div>
                    )}
                    {idx < project.shots.length - 1 && shotTr.type !== 'cut' && (
                      <div className="absolute bottom-1 right-1 px-1 py-0.5 bg-[#121214]/90 border border-sky-400/50 font-mono text-[9px] font-bold text-sky-300 uppercase">
                        {shotTrMeta?.shortLabel} · {shotTr.durationSec.toFixed(1)}s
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
                  Lời dẫn, Thoại & Lip-Sync — Cảnh #{pad2(safeIdx + 1)}
                </span>
                {activePlan && activePlan.cues.length > 0 && (
                  <span className="px-1.5 py-0.5 bg-white text-[#121214] font-mono text-[10px] font-bold">
                    {activePlan.cues.length} CÂU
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
              Cảnh #{pad2(safeIdx + 1)} chưa có lời dẫn hay câu thoại nào. Hãy thêm dòng{' '}
              <span className="text-white font-bold">Hành động / Phụ đề / Thoại</span> ở tab{' '}
              <span className="text-white font-bold">Kịch bản</span> để đọc tự động bằng giọng Piper WASM và khớp lip-sync.
            </div>
          ) : (
            <div className="space-y-2.5 min-w-0">
              {activePlan.cues.map((cue) => {
                const isCueActive =
                  elapsedShotMs >= cue.startMs - 40 && elapsedShotMs <= cue.endMs + 40;
                const activeVisemeNow =
                  cue.role === 'dialogue' && isCueActive && cue.targetElementId
                    ? activeVisemes?.[cue.targetElementId]
                    : undefined;
                const cachedMs = lineDurationOverrides[cue.id];
                const isAuditioning = auditioningCueId === cue.id;
                const resolvedVoice = resolveCueVoiceConfig(cue, activeShot, project);
                return (
                  <div
                    key={cue.id}
                    onClick={() => {
                      setIsPlaying(false);
                      stopAllVoicePlayback();
                      setElapsedShotMs(Math.min(activeDurationMs - 50, cue.startMs + 80));
                    }}
                    className={`p-3 border-[1.5px] transition-colors cursor-pointer flex flex-col gap-3 min-w-0 ${
                      isCueActive
                        ? 'border-white bg-[#252530] shadow-[2px_2px_0_#000000]'
                        : 'border-[#363644] bg-[#141418] hover:border-white/55'
                    }`}
                  >
                    {/* Hàng 1: Metadata (thời gian, nhãn vai, model/giọng, thời lượng WAV) */}
                    <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap font-mono text-[10px] font-bold uppercase w-full min-w-0">
                      <span className="px-1.5 py-0.5 bg-[#121214] border border-[#363644] text-white/85 tabular-nums whitespace-nowrap shrink-0">
                        {(cue.startMs / 1000).toFixed(1)}s – {(cue.endMs / 1000).toFixed(1)}s
                      </span>
                      <span
                        className={`px-1.5 py-0.5 border text-[9px] whitespace-nowrap shrink-0 ${
                          cue.role === 'narration'
                            ? 'bg-sky-500/15 border-sky-400/40 text-sky-300'
                            : 'bg-white/10 border-white/25 text-white'
                        }`}
                      >
                        {cue.role === 'narration' ? 'Lời dẫn' : 'Thoại'}
                      </span>
                      <span className="text-white break-words">{cue.speaker}</span>
                      <span
                        className={`px-1.5 py-0.5 border text-[9px] whitespace-nowrap shrink-0 ${
                          resolvedVoice.profile === 'male'
                            ? 'bg-amber-500/15 border-amber-400/40 text-amber-200'
                            : resolvedVoice.profile === 'narration'
                              ? 'bg-sky-500/10 border-sky-400/30 text-sky-200'
                              : 'bg-emerald-500/10 border-emerald-400/30 text-emerald-200'
                        }`}
                      >
                        {resolvedVoice.profileLabel} · {resolvedVoice.voiceShortLabel}
                      </span>
                      {cachedMs && (
                        <span className="px-1.5 py-0.5 bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 tabular-nums whitespace-nowrap shrink-0">
                          WAV {(cachedMs / 1000).toFixed(1)}s
                        </span>
                      )}
                      {activeVisemeNow && (
                        <span className="px-1.5 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 whitespace-nowrap shrink-0">
                          Khẩu hình: {activeVisemeNow}
                        </span>
                      )}
                      {cue.role === 'dialogue' && !cue.targetElementId && (
                        <span className="px-1.5 py-0.5 bg-amber-500/20 text-amber-300 border border-amber-500/40">
                          Chưa có nhân vật Stick trên khung hình
                        </span>
                      )}
                    </div>

                    {/* Hàng 2: Nội dung lời dẫn / thoại trọn chiều ngang thẻ */}
                    <div className="w-full min-w-0">
                      <p className="text-sm sm:text-[15px] text-white/95 font-serif leading-relaxed break-words">
                        “{cue.text}”
                      </p>
                    </div>

                    {/* Hàng 3: Nút Nghe thử & các điều khiển co giãn đều */}
                    <div
                      className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 w-full min-w-0 pt-2 border-t border-dashed border-[#2b2b36]"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        onClick={() => handleAuditionCue(cue)}
                        disabled={ttsBusy || isAuditioning}
                        className="w-full h-8 px-2.5 border border-[#363644] bg-[#1c1c24] hover:bg-white hover:text-[#121214] text-white font-mono text-[10px] font-bold uppercase inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                        title="Nghe thử câu này bằng giọng Piper WASM"
                      >
                        {isAuditioning ? (
                          <Loader2 className="w-3 h-3 animate-spin shrink-0" />
                        ) : (
                          <Play className="w-3 h-3 shrink-0" />
                        )}
                        <span>Nghe thử</span>
                      </button>

                      {cue.source === 'script' && cue.lineId && (
                        <>
                          <select
                            aria-label="Chọn kiểu giọng đọc câu này"
                            title="Chọn giọng Nam / Nữ / Trẻ em / Lời dẫn riêng cho câu này"
                            value={cue.voiceProfile || 'auto'}
                            onChange={(e) => {
                              const nextProfile = e.target.value as CueVoiceProfile;
                              onUpdateShot(activeShot.id, (prev) => ({
                                ...prev,
                                scriptLines: prev.scriptLines.map((ln) =>
                                  ln.id === cue.lineId
                                    ? {
                                        ...ln,
                                        voiceProfile:
                                          nextProfile === 'auto' ? undefined : nextProfile,
                                      }
                                    : ln
                                ),
                              }));
                            }}
                            className="w-full min-w-0 h-8 px-2 font-mono text-[11px] bg-[#121214] border border-[#363644] text-white/90 outline-none focus:border-white"
                          >
                            <option value="auto">Vai: Tự động</option>
                            <option value="female">Giọng Nữ</option>
                            <option value="male">Giọng Nam</option>
                            <option value="kid">Giọng Trẻ em</option>
                            <option value="narration">Giọng Lời dẫn</option>
                          </select>
                          <select
                            aria-label="Chọn mô hình Piper riêng cho câu này"
                            title="Chọn mô hình giọng nói riêng cho câu này"
                            value={cue.voiceId || ''}
                            onChange={(e) => {
                              const nextVoiceId = (e.target.value || undefined) as
                                | PiperVietnameseVoiceId
                                | undefined;
                              onUpdateShot(activeShot.id, (prev) => ({
                                ...prev,
                                scriptLines: prev.scriptLines.map((ln) =>
                                  ln.id === cue.lineId
                                    ? { ...ln, voiceId: nextVoiceId, speakerId: undefined }
                                    : ln
                                ),
                              }));
                            }}
                            className="w-full min-w-0 h-8 px-2 font-mono text-[11px] bg-[#121214] border border-[#363644] text-white/90 outline-none focus:border-white"
                          >
                            <option value="">Model: Chung</option>
                            {VIETNAMESE_PIPER_VOICES.map((v) => (
                              <option key={v.id} value={v.id}>
                                {v.shortLabel}
                              </option>
                            ))}
                          </select>
                          {getVoiceManifestById(resolvedVoice.voiceId).isMultiSpeaker && (
                            <select
                              aria-label="Chọn speaker riêng cho câu này"
                              title="Chọn speaker_id trong mô hình đa giọng cho riêng câu này"
                              value={cue.speakerId ?? ''}
                              onChange={(e) => {
                                const raw = e.target.value;
                                const nextSpeakerId = raw === '' ? undefined : Number(raw);
                                onUpdateShot(activeShot.id, (prev) => ({
                                  ...prev,
                                  scriptLines: prev.scriptLines.map((ln) =>
                                    ln.id === cue.lineId ? { ...ln, speakerId: nextSpeakerId } : ln
                                  ),
                                }));
                              }}
                              className="w-full min-w-0 h-8 px-2 font-mono text-[11px] bg-[#121214] border border-violet-500/40 text-violet-200 outline-none focus:border-violet-300"
                            >
                              <option value="">Giọng: Mặc định</option>
                              {getVoiceManifestById(resolvedVoice.voiceId).speakers.map((sp) => (
                                <option key={sp.id} value={sp.id}>
                                  {sp.shortLabel}
                                </option>
                              ))}
                            </select>
                          )}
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
                            className="w-full min-w-0 h-8 px-2 font-mono text-[11px] bg-[#121214] border border-[#363644] text-white/90 outline-none focus:border-white tabular-nums"
                          >
                            <option value={0.75}>0.75x chậm</option>
                            <option value={1}>1.0x vừa</option>
                            <option value={1.25}>1.25x nhanh</option>
                            <option value={1.5}>1.5x gấp</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => {
                              const nextEnabled = cue.lipSyncEnabled === false ? true : false;
                              onUpdateShot(activeShot.id, (prev) => ({
                                ...prev,
                                scriptLines: prev.scriptLines.map((ln) =>
                                  ln.id === cue.lineId ? { ...ln, lipSyncEnabled: nextEnabled } : ln
                                ),
                              }));
                            }}
                            className={`w-full h-8 px-2 border font-mono text-[10px] font-bold uppercase cursor-pointer whitespace-nowrap ${
                              cue.lipSyncEnabled === false
                                ? 'bg-[#18181f] border-[#363644] text-white/45 line-through'
                                : 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200 hover:border-emerald-300'
                            }`}
                            title="Bật hoặc tắt chuyển động miệng riêng cho câu này (vẫn giữ âm thanh & phụ đề)"
                          >
                            {cue.lipSyncEnabled === false ? 'Tắt môi' : 'Lip-sync'}
                          </button>

                          <select
                            aria-label="Chọn bộ miệng riêng cho câu này"
                            title="Chọn kiểu miệng riêng cho câu này"
                            value={cue.mouthPackOverrideId || ''}
                            onChange={(e) => {
                              const nextPackId = e.target.value || undefined;
                              onUpdateShot(activeShot.id, (prev) => ({
                                ...prev,
                                scriptLines: prev.scriptLines.map((ln) =>
                                  ln.id === cue.lineId
                                    ? { ...ln, mouthPackOverrideId: nextPackId }
                                    : ln
                                ),
                              }));
                            }}
                            className="w-full min-w-0 h-8 px-2 font-mono text-[11px] bg-[#121214] border border-emerald-500/35 text-emerald-200 outline-none focus:border-emerald-300"
                          >
                            <option value="">Miệng: Mặc định</option>
                            {allMouthPacks.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name}
                              </option>
                            ))}
                          </select>

                          {(shotEligibleSpeakers.length > 0 || narratorAvatar.enabled) && (
                            <div className="col-span-2 sm:col-span-3 lg:col-span-2 flex items-center gap-1.5 min-w-0">
                              <UserRound className="w-3.5 h-3.5 text-white/55 shrink-0" />
                              <select
                                aria-label="Chọn nhân vật cử động miệng cho câu này"
                                value={cue.targetElementId || ''}
                                onChange={(e) => {
                                  const nextCharId = e.target.value || undefined;
                                  onUpdateShot(activeShot.id, (prev) => ({
                                    ...prev,
                                    scriptLines: prev.scriptLines.map((ln) =>
                                      ln.id === cue.lineId
                                        ? {
                                            ...ln,
                                            characterElementId: nextCharId,
                                            targetCharacterId: nextCharId,
                                          }
                                        : ln
                                    ),
                                  }));
                                }}
                                className="w-full min-w-0 h-8 px-2 font-mono text-[11px] bg-[#121214] border border-[#363644] text-white outline-none focus:border-white"
                              >
                                <option value="">
                                  {cue.role === 'narration'
                                    ? narratorAvatar.enabled
                                      ? `Lời dẫn: ${narratorAvatar.label || 'Người dẫn'}`
                                      : 'Không cử động miệng'
                                    : 'Tự động khớp nhân vật'}
                                </option>
                                {narratorAvatar.enabled && (
                                  <option value={NARRATOR_AVATAR_TARGET_ID}>
                                    [Người dẫn] {narratorAvatar.label || 'Nhân vật lời dẫn'}
                                  </option>
                                )}
                                {shotEligibleSpeakers.map((el, cIdx) => (
                                  <option key={el.id} value={el.id}>
                                    {el.name || `Nhân vật #${cIdx + 1}`}
                                    {el.type === 'image' ? ' (Ảnh)' : ''}
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}
                        </>
                      )}
                    </div>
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

      {/* Global Processing Overlays for Video Export, TTS Synthesis, Voice Download & PDF Export */}
      <ProcessingOverlay
        open={isRendering}
        stage={
          renderProgress?.stage === 'tts'
            ? 'TỔNG HỢP GIỌNG ĐỌC'
            : renderProgress?.stage === 'load'
              ? 'TẢI FFMPEG.WASM'
              : renderProgress?.stage === 'encode'
                ? 'MÃ HÓA H.264'
                : renderProgress?.stage === 'mux'
                  ? 'GHÉP MP4 + AAC'
                  : 'DỰNG KHUNG HÌNH'
        }
        title={`Đang xuất tệp .mp4 (${exportResolution}@${exportResolution === '1080p' ? 30 : 24}fps)...`}
        status={renderProgress?.status || 'Đang khởi tạo FFmpeg.wasm...'}
        percent={renderProgress?.percent ?? 0}
        stepLabel={
          renderProgress
            ? `Cảnh ${renderProgress.currentShot}/${renderProgress.totalShots}`
            : undefined
        }
        accent="white"
        hint={
          renderProgress?.coreModeLabel
            ? `${renderProgress.coreModeLabel} — giải phóng RAM sau mỗi cảnh.`
            : 'Chạy cục bộ trên trình duyệt — giữ tab mở tới khi tải xong.'
        }
        onCancel={() => abortRef.current?.abort()}
        cancelLabel="Hủy xuất MP4"
        zIndexClass="z-[95]"
      />

      <ProcessingOverlay
        open={!isRendering && (ttsBusy || (Boolean(auditioningCueId) && Boolean(ttsProgress)))}
        stage={
          ttsTaskKind === 'downloading'
            ? 'TẢI MÔ HÌNH GIỌNG'
            : ttsTaskKind === 'audition'
              ? 'NGHE THỬ TTS'
              : 'TỔNG HỢP GIỌNG ĐỌC'
        }
        title={
          ttsTaskKind === 'downloading'
            ? 'Đang tải mô hình giọng đọc tiếng Việt...'
            : ttsTaskKind === 'audition'
              ? 'Đang tạo bản nghe thử câu thoại...'
              : 'Đang tổng hợp giọng đọc toàn dự án...'
        }
        status={ttsProgress?.detail || 'Đang khởi tạo nhân Piper WASM cục bộ...'}
        percent={ttsProgress?.percent ?? null}
        accent="emerald"
        hint="Mô hình & file WAV được lưu đệm cục bộ để lần sau chạy tức thì."
        onCancel={
          ttsTaskKind === 'batch'
            ? () => {
                ttsAbortRef.current = true;
              }
            : undefined
        }
        cancelLabel="Dừng sau câu hiện tại"
        zIndexClass="z-[95]"
      />

      <ProcessingOverlay
        open={!isRendering && !ttsBusy && isExportingPdf}
        stage="XUẤT BẢN IN PDF"
        title="Đang kết xuất tài liệu bảng phân cảnh (.pdf)..."
        status={
          pdfProgress
            ? `Đang dựng hình ảnh cảnh ${pdfProgress.current}/${pdfProgress.total}...`
            : 'Đang chuẩn bị trang in A4...'
        }
        percent={
          pdfProgress && pdfProgress.total > 0
            ? Math.round((pdfProgress.current / pdfProgress.total) * 100)
            : 0
        }
        stepLabel={
          pdfProgress ? `${pdfProgress.current}/${pdfProgress.total}` : undefined
        }
        accent="amber"
        hint="Đang đóng gói PDF sắc nét theo bố cục in đã chọn."
        zIndexClass="z-[95]"
      />
    </div>
  );
};
