import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  ImagePlus,
  Move,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  UserRound,
  X,
} from 'lucide-react';
import {
  CharacterElement,
  CharacterId,
  CharacterMouthConfig,
  ImageElement,
  MouthAnchor,
  MouthPack,
  NarratorAvatarConfig,
  Shot,
  VisemeKey,
} from '../../types/storyboard';
import {
  ALL_VISEME_KEYS,
  DEFAULT_CHARACTER_LOCAL_ANCHOR,
  DEFAULT_NARRATOR_AVATAR_CONFIG,
  DEFAULT_OVERLAY_MOUTH_ANCHOR,
  NarratorAvatarPosition,
  VISEME_LABELS_VI,
  VisibleMouthAngleKey,
} from '../../types/mouthRig';
import {
  createEmptyCustomMouthPack,
  DEFAULT_MOUTH_PACK_ID,
  exportMouthPackJson,
  findMouthPack,
  getCharacterMouthAnchor,
  parseImportedMouthPackJson,
  readMouthVariantFile,
  resolveMouthVariant,
} from '../../utils/mouthPacks';
import { MouthGraphic } from '../vector/MouthGraphic';
import { VectorCharacter } from '../vector/VectorCharacter';
import { NarratorAvatarOverlay } from '../vector/NarratorAvatarOverlay';

type RigTab = 'packs' | 'anchor' | 'narrator';

const ANGLE_OPTIONS: Array<{ id: VisibleMouthAngleKey; label: string }> = [
  { id: 'front', label: 'Chính diện' },
  { id: 'three_quarter', label: '3/4' },
  { id: 'profile', label: 'Nghiêng' },
];

const BUILTIN_CHAR_OPTIONS: Array<{ id: CharacterId; label: string }> = [
  { id: 'adult-male', label: 'Nam lớn (stick)' },
  { id: 'adult-female', label: 'Nữ lớn (stick)' },
  { id: 'kid-male', label: 'Bé trai (stick)' },
  { id: 'kid-female', label: 'Bé gái (stick)' },
  { id: 'trixcy', label: 'Trixcy' },
  { id: 'jim', label: 'Jim' },
  { id: 'niko', label: 'Niko' },
  { id: 'luna', label: 'Luna' },
  { id: 'alex', label: 'Alex' },
  { id: 'maya', label: 'Maya' },
  { id: 'mina', label: 'Mina' },
  { id: 'meo-map', label: 'Mèo Mập (Hoodie đỏ · khớp)' },
];

interface LipSyncRigPanelProps {
  shot: Shot;
  allMouthPacks: MouthPack[];
  customMouthPacks: MouthPack[];
  characterMouthConfigs: Record<string, CharacterMouthConfig>;
  narratorAvatar: NarratorAvatarConfig;
  strokeColor?: string;
  onChangeCustomPacks: (next: MouthPack[]) => void;
  onUpdateCharacterConfig: (targetKey: string, next: CharacterMouthConfig | null) => void;
  onChangeNarratorAvatar: (next: NarratorAvatarConfig) => void;
  onClose?: () => void;
}

export const LipSyncRigPanel: React.FC<LipSyncRigPanelProps> = ({
  shot,
  allMouthPacks,
  customMouthPacks,
  characterMouthConfigs,
  narratorAvatar,
  strokeColor = '#14171A',
  onChangeCustomPacks,
  onUpdateCharacterConfig,
  onChangeNarratorAvatar,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<RigTab>('packs');
  const [selectedPackId, setSelectedPackId] = useState<string>(
    allMouthPacks[0]?.id || DEFAULT_MOUTH_PACK_ID
  );
  const [editAngle, setEditAngle] = useState<VisibleMouthAngleKey>('front');
  const [previewViseme, setPreviewViseme] = useState<VisemeKey>('open');
  const [newPackName, setNewPackName] = useState('');
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const packTargets = useMemo(
    () =>
      shot.elements.filter(
        (el): el is CharacterElement | ImageElement =>
          !el.hidden && (el.type === 'character' || (el.type === 'image' && !el.isBackground))
      ),
    [shot.elements]
  );

  const [selectedTargetId, setSelectedTargetId] = useState<string>(
    () => packTargets[0]?.id || ''
  );

  const activeTarget = useMemo(() => {
    const hit = packTargets.find((el) => el.id === selectedTargetId);
    return hit || packTargets[0] || null;
  }, [packTargets, selectedTargetId]);

  const activePack = useMemo(
    () => findMouthPack(selectedPackId, customMouthPacks),
    [selectedPackId, customMouthPacks]
  );

  const importJsonRef = useRef<HTMLInputElement | null>(null);
  const uploadVariantRef = useRef<HTMLInputElement | null>(null);
  const pendingUploadVisemeRef = useRef<VisemeKey>('open');
  const uploadNarratorImgRef = useRef<HTMLInputElement | null>(null);
  const dragBoxRef = useRef<HTMLDivElement | null>(null);
  const narratorDragRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef(false);
  const isDraggingNarratorRef = useRef(false);

  const targetConfig: CharacterMouthConfig | undefined = activeTarget
    ? characterMouthConfigs[activeTarget.id] ||
      (activeTarget.type === 'character'
        ? characterMouthConfigs[activeTarget.characterId]
        : undefined)
    : undefined;

  const activeTargetIsImage = activeTarget?.type === 'image';
  const activeTargetAnchor: MouthAnchor = activeTarget
    ? getCharacterMouthAnchor(targetConfig, editAngle, activeTargetIsImage)
    : { ...DEFAULT_OVERLAY_MOUTH_ANCHOR };

  const activeTargetPack = findMouthPack(
    targetConfig?.mouthPackId || DEFAULT_MOUTH_PACK_ID,
    customMouthPacks
  );

  const updateTargetAnchor = (patch: Partial<MouthAnchor>) => {
    if (!activeTarget) return;
    const prevCfg: CharacterMouthConfig = characterMouthConfigs[activeTarget.id] || {
      mouthPackId: targetConfig?.mouthPackId || DEFAULT_MOUTH_PACK_ID,
      anchorsByAngle: {},
    };
    const nextAnchor: MouthAnchor = {
      ...getCharacterMouthAnchor(prevCfg, editAngle, activeTargetIsImage),
      ...patch,
    };
    onUpdateCharacterConfig(activeTarget.id, {
      ...prevCfg,
      anchorsByAngle: {
        ...prevCfg.anchorsByAngle,
        [editAngle]: nextAnchor,
      },
    });
  };

  const handleCreateCustomPack = () => {
    const pack = createEmptyCustomMouthPack(newPackName || `Bộ miệng #${customMouthPacks.length + 1}`);
    const next = [...customMouthPacks, pack];
    onChangeCustomPacks(next);
    setSelectedPackId(pack.id);
    setNewPackName('');
    setNotice({
      type: 'ok',
      text: `Đã tạo "${pack.name}". Bấm vào từng ô khẩu hình bên dưới để tải ảnh .svg / .png.`,
    });
  };

  const handleDeleteCustomPack = (packId: string) => {
    const next = customMouthPacks.filter((p) => p.id !== packId);
    onChangeCustomPacks(next);
    setSelectedPackId(DEFAULT_MOUTH_PACK_ID);
    setNotice({ type: 'ok', text: 'Đã xóa bộ miệng tùy chỉnh.' });
  };

  const handleExportPackJson = (pack: MouthPack) => {
    const json = exportMouthPackJson(pack);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${pack.id}.mouthpack.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1200);
  };

  const handleImportPackJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const imported = parseImportedMouthPackJson(text);
      const filtered = customMouthPacks.filter((p) => p.id !== imported.id);
      onChangeCustomPacks([...filtered, imported]);
      setSelectedPackId(imported.id);
      setNotice({ type: 'ok', text: `Đã nhập bộ miệng "${imported.name}" thành công.` });
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Không thể nhập file JSON.',
      });
    }
  };

  const handleUploadVariantFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || activePack.isBuiltIn) return;
    const viseme = pendingUploadVisemeRef.current;
    try {
      const dataUrl = await readMouthVariantFile(file);
      const next = customMouthPacks.map((p) => {
        if (p.id !== activePack.id) return p;
        return {
          ...p,
          variantsByAngle: {
            ...p.variantsByAngle,
            [editAngle]: {
              ...(p.variantsByAngle[editAngle] || {}),
              [viseme]: {
                viseme,
                svgOrDataUrl: dataUrl,
                viewBox: '-12 -8 24 16',
              },
            },
          },
        };
      });
      onChangeCustomPacks(next);
      setNotice({
        type: 'ok',
        text: `Đã gắn ảnh cho "${VISEME_LABELS_VI[viseme]}" (${ANGLE_OPTIONS.find((a) => a.id === editAngle)?.label}).`,
      });
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Không thể tải file ảnh miệng.',
      });
    }
  };

  const handleClearVariant = (viseme: VisemeKey) => {
    if (activePack.isBuiltIn) return;
    const next = customMouthPacks.map((p) => {
      if (p.id !== activePack.id) return p;
      const angleMap = { ...(p.variantsByAngle[editAngle] || {}) };
      delete angleMap[viseme];
      return {
        ...p,
        variantsByAngle: {
          ...p.variantsByAngle,
          [editAngle]: angleMap,
        },
      };
    });
    onChangeCustomPacks(next);
  };

  const handleAnchorPointer = (clientX: number, clientY: number) => {
    const box = dragBoxRef.current;
    if (!box || !activeTarget) return;
    const rect = box.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    if (activeTargetIsImage) {
      const xPct = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
      const yPct = Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100));
      updateTargetAnchor({
        x: Math.round(xPct * 10) / 10,
        y: Math.round(yPct * 10) / 10,
      });
    } else {
      // Map pointer offset relative to box center into local SVG mouth units (-12..12)
      const dx = ((clientX - (rect.left + rect.width / 2)) / rect.width) * 28;
      const dy = ((clientY - (rect.top + rect.height / 2)) / rect.height) * 28;
      updateTargetAnchor({
        x: Math.round(Math.max(-18, Math.min(18, dx)) * 10) / 10,
        y: Math.round(Math.max(-18, Math.min(18, dy)) * 10) / 10,
      });
    }
  };

  const handleNarratorAnchorPointer = (clientX: number, clientY: number) => {
    const box = narratorDragRef.current;
    if (!box) return;
    const rect = box.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const xPct = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100));
    onChangeNarratorAvatar({
      ...narratorAvatar,
      anchor: {
        ...narratorAvatar.anchor,
        x: Math.round(xPct * 10) / 10,
        y: Math.round(yPct * 10) / 10,
      },
    });
  };

  const handleUploadNarratorImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await readMouthVariantFile(file);
      onChangeNarratorAvatar({
        ...narratorAvatar,
        enabled: true,
        characterOrPackId: 'custom-image',
        customImageDataUrl: dataUrl,
      });
      setNotice({ type: 'ok', text: 'Đã tải ảnh linh vật dẫn chuyện (lưu cục bộ offline).' });
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Không thể đọc ảnh linh vật.',
      });
    }
  };

  const activeTargetAngleHeadTurn =
    editAngle === 'profile' ? 2 : editAngle === 'three_quarter' ? 1 : 0;

  return (
    <div className="p-3 bg-[#141419] border border-[#363644] space-y-3 text-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2a2a36] pb-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          {(
            [
              { id: 'packs', label: 'Bộ miệng (MouthPack)' },
              { id: 'anchor', label: 'Điểm neo & Ghép mặt' },
              { id: 'narrator', label: 'Nhân vật lời dẫn' },
            ] as Array<{ id: RigTab; label: string }>
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`h-7 px-2.5 font-mono text-[10px] font-bold uppercase border cursor-pointer transition-colors ${
                activeTab === t.id
                  ? 'bg-white text-[#121214] border-white'
                  : 'bg-[#1c1c24] text-white/75 border-[#363644] hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="h-7 w-7 border border-[#363644] bg-[#1c1c24] hover:bg-white/10 text-white/70 hover:text-white inline-flex items-center justify-center cursor-pointer"
            title="Đóng bảng cấu hình miệng"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {notice && (
        <div
          className={`px-2.5 py-1.5 text-[11px] font-mono border flex items-center justify-between gap-2 ${
            notice.type === 'ok'
              ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
              : 'bg-red-950/50 border-red-500/40 text-red-200'
          }`}
        >
          <span>{notice.text}</span>
          <button
            onClick={() => setNotice(null)}
            className="text-white/60 hover:text-white cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* ---------------- TAB 1: MOUTH PACK LIBRARY ---------------- */}
      {activeTab === 'packs' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Chọn bộ miệng"
              value={activePack.id}
              onChange={(e) => setSelectedPackId(e.target.value)}
              className="h-8 px-2 bg-[#0f0f13] border border-[#363644] font-mono text-[11px] text-white outline-none focus:border-white"
            >
              {allMouthPacks.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} {p.isBuiltIn ? '(Mặc định)' : '(Tùy chỉnh)'}
                </option>
              ))}
            </select>

            <div className="flex items-center border border-[#363644]">
              {ANGLE_OPTIONS.map((ang) => (
                <button
                  key={ang.id}
                  onClick={() => setEditAngle(ang.id)}
                  className={`h-8 px-2 font-mono text-[10px] uppercase cursor-pointer ${
                    editAngle === ang.id
                      ? 'bg-white text-[#121214] font-bold'
                      : 'bg-[#1c1c24] text-white/75 hover:text-white'
                  }`}
                >
                  {ang.label}
                </button>
              ))}
            </div>

            <button
              onClick={() => handleExportPackJson(activePack)}
              className="h-8 px-2.5 border border-[#363644] bg-[#1c1c24] hover:border-white font-mono text-[10px] uppercase inline-flex items-center gap-1 cursor-pointer"
              title="Xuất bộ miệng này thành file JSON"
            >
              <Download className="w-3 h-3" />
              <span>Xuất JSON</span>
            </button>

            <button
              onClick={() => importJsonRef.current?.click()}
              className="h-8 px-2.5 border border-[#363644] bg-[#1c1c24] hover:border-white font-mono text-[10px] uppercase inline-flex items-center gap-1 cursor-pointer"
              title="Nhập bộ miệng từ file JSON"
            >
              <Upload className="w-3 h-3" />
              <span>Nhập JSON</span>
            </button>
            <input
              ref={importJsonRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={handleImportPackJson}
            />

            {!activePack.isBuiltIn && (
              <button
                onClick={() => handleDeleteCustomPack(activePack.id)}
                className="h-8 px-2 border border-red-500/40 bg-red-950/40 hover:bg-red-900/60 text-red-200 font-mono text-[10px] inline-flex items-center gap-1 cursor-pointer"
                title="Xóa bộ miệng tùy chỉnh này"
              >
                <Trash2 className="w-3 h-3" />
                <span>Xóa bộ</span>
              </button>
            )}
          </div>

          {/* Create custom pack */}
          <div className="flex flex-wrap items-center gap-2 p-2 bg-[#1a1a22] border border-[#2c2c38]">
            <input
              type="text"
              value={newPackName}
              onChange={(e) => setNewPackName(e.target.value)}
              placeholder="Tên bộ miệng mới (VD: Miệng Anime, Miệng Vẽ Tay)..."
              className="flex-1 min-w-[200px] h-7 px-2 bg-[#0f0f13] border border-[#363644] text-[11px] text-white outline-none focus:border-white"
            />
            <button
              onClick={handleCreateCustomPack}
              className="h-7 px-2.5 bg-white text-[#121214] hover:bg-white/90 font-mono text-[10px] font-bold uppercase inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>Tạo bộ miệng riêng</span>
            </button>
          </div>

          {!activePack.isBuiltIn && (
            <p className="text-[10px] font-mono text-amber-200/85">
              Mẹo: Chỉ cần tải 1–3 ảnh (vd: Ngậm, Mở vừa, Tròn môi). Các khẩu hình hoặc góc còn thiếu sẽ tự mượn hình gần nhất để không bao giờ bị mất miệng.
            </p>
          )}

          {/* 8-viseme grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {ALL_VISEME_KEYS.map((v) => {
              const rawEntry = activePack.variantsByAngle[editAngle]?.[v];
              const resolved = resolveMouthVariant(activePack, editAngle, v);
              const isFallback = !activePack.isBuiltIn && !rawEntry;
              return (
                <div
                  key={v}
                  className={`p-2 border bg-[#FAF8F4] text-[#14171A] flex flex-col gap-1.5 ${
                    isFallback ? 'border-amber-500/60 border-dashed' : 'border-[#363644]'
                  }`}
                >
                  <div className="h-12 flex items-center justify-center bg-white border border-black/10 rounded-sm overflow-hidden">
                    {resolved ? (
                      <MouthGraphic variant={resolved} className="w-16 h-10 block" />
                    ) : (
                      <span className="text-[10px] text-black/40">Trống</span>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] font-mono font-bold truncate">
                      {VISEME_LABELS_VI[v]}
                    </span>
                    {isFallback && (
                      <span className="text-[9px] font-mono px-1 bg-amber-100 text-amber-800 rounded">
                        Tự bù
                      </span>
                    )}
                  </div>
                  {!activePack.isBuiltIn && (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          pendingUploadVisemeRef.current = v;
                          uploadVariantRef.current?.click();
                        }}
                        className="flex-1 h-6 bg-[#14171A] hover:bg-black text-white font-mono text-[9px] uppercase inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <ImagePlus className="w-3 h-3" />
                        <span>{rawEntry ? 'Thay ảnh' : 'Tải SVG/PNG'}</span>
                      </button>
                      {rawEntry && (
                        <button
                          onClick={() => handleClearVariant(v)}
                          className="h-6 w-6 border border-black/20 hover:bg-red-100 text-red-700 inline-flex items-center justify-center cursor-pointer"
                          title="Xóa ảnh khẩu hình này"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <input
            ref={uploadVariantRef}
            type="file"
            accept=".svg,.png,.webp,image/svg+xml,image/png,image/webp"
            className="hidden"
            onChange={handleUploadVariantFile}
          />
        </div>
      )}

      {/* ---------------- TAB 2: MOUTH ANCHOR & COMPOSITING ---------------- */}
      {activeTab === 'anchor' && (
        <div className="space-y-3">
          {packTargets.length === 0 ? (
            <div className="p-4 text-center text-xs font-mono text-white/60 border border-dashed border-[#363644]">
              Cảnh này chưa có nhân vật hoặc ảnh nhân vật nào. Hãy thêm nhân vật hoặc tải ảnh lên trong khung vẽ.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-3">
              {/* Interactive drag preview */}
              <div className="space-y-2">
                <div
                  ref={dragBoxRef}
                  onPointerDown={(e) => {
                    isDraggingRef.current = true;
                    e.currentTarget.setPointerCapture(e.pointerId);
                    handleAnchorPointer(e.clientX, e.clientY);
                  }}
                  onPointerMove={(e) => {
                    if (!isDraggingRef.current) return;
                    handleAnchorPointer(e.clientX, e.clientY);
                  }}
                  onPointerUp={() => {
                    isDraggingRef.current = false;
                  }}
                  onPointerCancel={() => {
                    isDraggingRef.current = false;
                  }}
                  className="relative aspect-square w-full bg-[#FAF8F4] border-2 border-[#363644] overflow-hidden cursor-crosshair select-none touch-none"
                  title="Kéo trực tiếp để dời vị trí miệng"
                >
                  {activeTarget && activeTarget.type === 'character' ? (
                    <VectorCharacter
                      characterId={activeTarget.characterId}
                      pose={activeTarget.pose}
                      bodyTurn={0}
                      headTurn={activeTargetAngleHeadTurn}
                      expression={activeTarget.expression}
                      crop="closeup"
                      parts={activeTarget.parts}
                      mouthViseme={previewViseme}
                      mouthPack={activeTargetPack}
                      mouthAngleOverride={editAngle}
                      mouthAnchor={activeTargetAnchor}
                      strokeColor={strokeColor}
                      className="w-full h-full block pointer-events-none"
                    />
                  ) : activeTarget && activeTarget.type === 'image' ? (
                    <>
                      <img
                        src={activeTarget.src}
                        alt={activeTarget.name}
                        draggable={false}
                        className="w-full h-full object-contain pointer-events-none"
                        style={{ position: 'relative', zIndex: 2 }}
                      />
                      {(() => {
                        const v = resolveMouthVariant(activeTargetPack, editAngle, previewViseme);
                        if (!v) return null;
                        return (
                          <div
                            className="absolute pointer-events-none"
                            style={{
                              left: `${activeTargetAnchor.x}%`,
                              top: `${activeTargetAnchor.y}%`,
                              width: `${Math.max(4, Math.min(80, 18 * activeTargetAnchor.scale))}%`,
                              transform: `translate(-50%, -50%) rotate(${activeTargetAnchor.rotation}deg)`,
                              zIndex: activeTargetAnchor.zOrder === 'behind_overlay' ? 0 : 10,
                            }}
                          >
                            <MouthGraphic
                              variant={v}
                              anchor={{
                                patchShape: activeTargetAnchor.patchShape,
                                patchColor: activeTargetAnchor.patchColor,
                                patchScaleX: activeTargetAnchor.patchScaleX,
                                patchScaleY: activeTargetAnchor.patchScaleY,
                                rotation: 0,
                                scale: 1,
                              }}
                              inkColor={strokeColor}
                              className="w-full h-auto block"
                            />
                          </div>
                        );
                      })()}
                    </>
                  ) : null}
                  <div className="absolute top-1.5 left-1.5 px-1.5 py-0.5 bg-zinc-950/75 text-white text-[9px] font-mono inline-flex items-center gap-1 pointer-events-none">
                    <Move className="w-2.5 h-2.5" />
                    <span>Kéo để đặt miệng</span>
                  </div>
                </div>

                {/* Quick viseme test row */}
                <div className="grid grid-cols-4 gap-1">
                  {ALL_VISEME_KEYS.map((v) => (
                    <button
                      key={v}
                      onClick={() => setPreviewViseme(v)}
                      className={`h-6 font-mono text-[9px] border truncate px-1 cursor-pointer ${
                        previewViseme === v
                          ? 'bg-white text-[#121214] border-white font-bold'
                          : 'bg-[#1c1c24] text-white/70 border-[#363644] hover:text-white'
                      }`}
                      title={VISEME_LABELS_VI[v]}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              {/* Controls */}
              <div className="space-y-2.5 text-[11px] font-mono">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="text-[10px] text-white/60 uppercase flex items-center gap-1">
                      <UserRound className="w-3 h-3" /> Nhân vật / Ảnh ghép
                    </span>
                    <select
                      value={activeTarget?.id || ''}
                      onChange={(e) => setSelectedTargetId(e.target.value)}
                      className="w-full h-8 px-2 bg-[#0f0f13] border border-[#363644] text-white outline-none focus:border-white"
                    >
                      {packTargets.map((el) => (
                        <option key={el.id} value={el.id}>
                          {el.name} ({el.type === 'image' ? 'Ảnh tự tải' : 'Vector'})
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="text-[10px] text-white/60 uppercase block">
                      Bộ miệng gắn cho đối tượng này
                    </span>
                    <select
                      value={targetConfig?.mouthPackId || DEFAULT_MOUTH_PACK_ID}
                      onChange={(e) => {
                        if (!activeTarget) return;
                        const prevCfg = characterMouthConfigs[activeTarget.id] || {
                          mouthPackId: DEFAULT_MOUTH_PACK_ID,
                          anchorsByAngle: {},
                        };
                        onUpdateCharacterConfig(activeTarget.id, {
                          ...prevCfg,
                          mouthPackId: e.target.value,
                        });
                      }}
                      className="w-full h-8 px-2 bg-[#0f0f13] border border-[#363644] text-white outline-none focus:border-white"
                    >
                      {allMouthPacks.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {/* Angle switcher */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center border border-[#363644]">
                    {ANGLE_OPTIONS.map((ang) => (
                      <button
                        key={ang.id}
                        onClick={() => setEditAngle(ang.id)}
                        className={`h-7 px-2.5 text-[10px] uppercase cursor-pointer ${
                          editAngle === ang.id
                            ? 'bg-white text-[#121214] font-bold'
                            : 'bg-[#1c1c24] text-white/75 hover:text-white'
                        }`}
                      >
                        {ang.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => {
                        if (!activeTarget) return;
                        const prevCfg = characterMouthConfigs[activeTarget.id] || {
                          mouthPackId: targetConfig?.mouthPackId || DEFAULT_MOUTH_PACK_ID,
                          anchorsByAngle: {},
                        };
                        onUpdateCharacterConfig(activeTarget.id, {
                          ...prevCfg,
                          anchorsByAngle: {
                            front: { ...activeTargetAnchor },
                            three_quarter: { ...activeTargetAnchor },
                            profile: { ...activeTargetAnchor },
                          },
                        });
                        setNotice({ type: 'ok', text: 'Đã chép tọa độ miệng sang cả 3 góc.' });
                      }}
                      className="h-7 px-2 border border-[#363644] bg-[#1c1c24] hover:border-white text-[10px] cursor-pointer"
                    >
                      Áp cho mọi góc
                    </button>
                    <button
                      onClick={() => {
                        if (!activeTarget) return;
                        updateTargetAnchor(
                          activeTargetIsImage
                            ? DEFAULT_OVERLAY_MOUTH_ANCHOR
                            : DEFAULT_CHARACTER_LOCAL_ANCHOR
                        );
                      }}
                      className="h-7 px-2 border border-[#363644] bg-[#1c1c24] hover:border-white text-[10px] inline-flex items-center gap-1 cursor-pointer"
                      title="Đặt lại điểm neo mặc định"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Đặt lại</span>
                    </button>
                    {activeTargetIsImage && targetConfig && (
                      <button
                        onClick={() => onUpdateCharacterConfig(activeTarget.id, null)}
                        className="h-7 px-2 border border-red-500/40 bg-red-950/40 text-red-200 text-[10px] cursor-pointer"
                        title="Gỡ miệng khỏi ảnh này"
                      >
                        Gỡ miệng
                      </button>
                    )}
                  </div>
                </div>

                {/* Transform sliders */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <label className="space-y-0.5">
                    <span className="text-[10px] text-white/60">
                      X ({activeTargetIsImage ? `${activeTargetAnchor.x}%` : activeTargetAnchor.x})
                    </span>
                    <input
                      type="range"
                      min={activeTargetIsImage ? 0 : -15}
                      max={activeTargetIsImage ? 100 : 15}
                      step={activeTargetIsImage ? 0.5 : 0.2}
                      value={activeTargetAnchor.x}
                      onChange={(e) => updateTargetAnchor({ x: Number(e.target.value) })}
                      className="w-full accent-white"
                    />
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-[10px] text-white/60">
                      Y ({activeTargetIsImage ? `${activeTargetAnchor.y}%` : activeTargetAnchor.y})
                    </span>
                    <input
                      type="range"
                      min={activeTargetIsImage ? 0 : -15}
                      max={activeTargetIsImage ? 100 : 15}
                      step={activeTargetIsImage ? 0.5 : 0.2}
                      value={activeTargetAnchor.y}
                      onChange={(e) => updateTargetAnchor({ y: Number(e.target.value) })}
                      className="w-full accent-white"
                    />
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-[10px] text-white/60">
                      Cỡ ({activeTargetAnchor.scale.toFixed(2)}x)
                    </span>
                    <input
                      type="range"
                      min={0.3}
                      max={3}
                      step={0.05}
                      value={activeTargetAnchor.scale}
                      onChange={(e) => updateTargetAnchor({ scale: Number(e.target.value) })}
                      className="w-full accent-white"
                    />
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-[10px] text-white/60">
                      Xoay ({activeTargetAnchor.rotation}°)
                    </span>
                    <input
                      type="range"
                      min={-90}
                      max={90}
                      step={1}
                      value={activeTargetAnchor.rotation}
                      onChange={(e) => updateTargetAnchor({ rotation: Number(e.target.value) })}
                      className="w-full accent-white"
                    />
                  </label>
                </div>

                {/* Patch / Mask options */}
                <div className="p-2 bg-[#1a1a22] border border-[#2c2c38] space-y-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="flex items-center gap-1.5">
                      <span className="text-[10px] text-white/65">Miếng vá che miệng gốc:</span>
                      <select
                        value={activeTargetAnchor.patchShape || 'none'}
                        onChange={(e) =>
                          updateTargetAnchor({
                            patchShape: e.target.value as 'none' | 'ellipse' | 'rect',
                          })
                        }
                        className="h-7 px-1.5 bg-[#0f0f13] border border-[#363644] text-white text-[10px]"
                      >
                        <option value="none">Không vá</option>
                        <option value="ellipse">Hình bầu dục</option>
                        <option value="rect">Hình chữ nhật</option>
                      </select>
                    </label>

                    <label className="flex items-center gap-1.5">
                      <span className="text-[10px] text-white/65">Màu vá:</span>
                      <input
                        type="color"
                        value={activeTargetAnchor.patchColor || '#FFFFFF'}
                        onChange={(e) => updateTargetAnchor({ patchColor: e.target.value })}
                        className="h-7 w-9 bg-transparent border border-[#363644] cursor-pointer"
                      />
                    </label>

                    <label className="flex items-center gap-1.5">
                      <span className="text-[10px] text-white/65">Lớp:</span>
                      <select
                        value={activeTargetAnchor.zOrder}
                        onChange={(e) =>
                          updateTargetAnchor({
                            zOrder: e.target.value as 'above_overlay' | 'behind_overlay',
                          })
                        }
                        className="h-7 px-1.5 bg-[#0f0f13] border border-[#363644] text-white text-[10px]"
                      >
                        <option value="above_overlay">Đè lên trên ảnh</option>
                        <option value="behind_overlay">Dưới lớp ảnh (nền trong)</option>
                      </select>
                    </label>

                    <label className="inline-flex items-center gap-1.5 text-[10px] text-white/80 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(activeTargetAnchor.clipToFace)}
                        onChange={(e) => updateTargetAnchor({ clipToFace: e.target.checked })}
                      />
                      <span>Cắt gọn theo khung</span>
                    </label>
                  </div>

                  {activeTargetAnchor.patchShape !== 'none' && (
                    <div className="grid grid-cols-2 gap-3">
                      <label className="space-y-0.5">
                        <span className="text-[10px] text-white/60">
                          Rộng miếng vá ({(activeTargetAnchor.patchScaleX ?? 1.25).toFixed(2)}x)
                        </span>
                        <input
                          type="range"
                          min={0.5}
                          max={3}
                          step={0.05}
                          value={activeTargetAnchor.patchScaleX ?? 1.25}
                          onChange={(e) =>
                            updateTargetAnchor({ patchScaleX: Number(e.target.value) })
                          }
                          className="w-full accent-white"
                        />
                      </label>
                      <label className="space-y-0.5">
                        <span className="text-[10px] text-white/60">
                          Cao miếng vá ({(activeTargetAnchor.patchScaleY ?? 1.15).toFixed(2)}x)
                        </span>
                        <input
                          type="range"
                          min={0.5}
                          max={3}
                          step={0.05}
                          value={activeTargetAnchor.patchScaleY ?? 1.15}
                          onChange={(e) =>
                            updateTargetAnchor({ patchScaleY: Number(e.target.value) })
                          }
                          className="w-full accent-white"
                        />
                      </label>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ---------------- TAB 3: NARRATOR AVATAR ---------------- */}
      {activeTab === 'narrator' && (
        <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-3">
          {/* Live badge preview */}
          <div className="space-y-2">
            <div className="relative h-40 bg-[#09090B] border border-[#363644] overflow-hidden flex items-center justify-center">
              {narratorAvatar.enabled ? (
                narratorAvatar.characterOrPackId === 'custom-image' &&
                narratorAvatar.customImageDataUrl ? (
                  <div
                    ref={narratorDragRef}
                    onPointerDown={(e) => {
                      isDraggingNarratorRef.current = true;
                      e.currentTarget.setPointerCapture(e.pointerId);
                      handleNarratorAnchorPointer(e.clientX, e.clientY);
                    }}
                    onPointerMove={(e) => {
                      if (!isDraggingNarratorRef.current) return;
                      handleNarratorAnchorPointer(e.clientX, e.clientY);
                    }}
                    onPointerUp={() => {
                      isDraggingNarratorRef.current = false;
                    }}
                    onPointerCancel={() => {
                      isDraggingNarratorRef.current = false;
                    }}
                    className="relative w-28 h-28 rounded-full overflow-hidden bg-white cursor-crosshair touch-none"
                    title="Kéo để đặt miệng lên linh vật"
                  >
                    <img
                      src={narratorAvatar.customImageDataUrl}
                      alt="Linh vật dẫn chuyện"
                      draggable={false}
                      className="w-full h-full object-cover pointer-events-none"
                    />
                    {(() => {
                      const pack = findMouthPack(narratorAvatar.mouthPackId, customMouthPacks);
                      const v = resolveMouthVariant(pack, 'front', previewViseme);
                      if (!v) return null;
                      return (
                        <div
                          className="absolute pointer-events-none"
                          style={{
                            left: `${narratorAvatar.anchor.x}%`,
                            top: `${narratorAvatar.anchor.y}%`,
                            width: `${Math.round(32 * narratorAvatar.anchor.scale)}%`,
                            transform: `translate(-50%, -50%) rotate(${narratorAvatar.anchor.rotation}deg)`,
                          }}
                        >
                          <MouthGraphic
                            variant={v}
                            anchor={{
                              patchShape: narratorAvatar.anchor.patchShape,
                              patchColor: narratorAvatar.anchor.patchColor,
                              patchScaleX: narratorAvatar.anchor.patchScaleX,
                              patchScaleY: narratorAvatar.anchor.patchScaleY,
                              rotation: 0,
                              scale: 1,
                            }}
                            className="w-full h-auto block"
                          />
                        </div>
                      );
                    })()}
                  </div>
                ) : (
                  <NarratorAvatarOverlay
                    config={narratorAvatar}
                    mouthPacks={allMouthPacks}
                    activeViseme={previewViseme}
                    isSpeaking
                    containerScale={1}
                  />
                )
              ) : (
                <span className="text-[10px] font-mono text-white/45 px-2 text-center">
                  Đang tắt nhân vật lời dẫn
                </span>
              )}
            </div>
            <div className="grid grid-cols-4 gap-1">
              {(['closed', 'slight', 'open', 'round'] as VisemeKey[]).map((v) => (
                <button
                  key={v}
                  onClick={() => setPreviewViseme(v)}
                  className={`h-6 font-mono text-[9px] border cursor-pointer ${
                    previewViseme === v
                      ? 'bg-white text-[#121214] border-white font-bold'
                      : 'bg-[#1c1c24] text-white/70 border-[#363644]'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5 font-mono text-[11px]">
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={narratorAvatar.enabled}
                  onChange={(e) =>
                    onChangeNarratorAvatar({ ...narratorAvatar, enabled: e.target.checked })
                  }
                />
                <span className="font-bold text-white">Hiện nhân vật lời dẫn ở góc màn hình</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer text-white/80">
                <input
                  type="checkbox"
                  checked={narratorAvatar.animateOnNarration}
                  onChange={(e) =>
                    onChangeNarratorAvatar({
                      ...narratorAvatar,
                      animateOnNarration: e.target.checked,
                    })
                  }
                />
                <span>Nhép miệng khi đọc Lời dẫn</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-[10px] text-white/60 uppercase block">Hình đại diện</span>
                <select
                  value={narratorAvatar.characterOrPackId}
                  onChange={(e) => {
                    const nextChar = e.target.value;
                    onChangeNarratorAvatar({
                      ...narratorAvatar,
                      characterOrPackId: nextChar,
                      ...(nextChar === 'meo-map'
                        ? { mouthPackId: 'meo_map_official', label: narratorAvatar.label || 'Mèo Mập' }
                        : {}),
                    });
                  }}
                  className="w-full h-8 px-2 bg-[#0f0f13] border border-[#363644] text-white"
                >
                  <option value="mouth-only">Chỉ miệng (Badge tối giản)</option>
                  <option value="custom-image">Ảnh linh vật tự tải (.png/.svg)</option>
                  <optgroup label="Nhân vật có sẵn">
                    {BUILTIN_CHAR_OPTIONS.map((ch) => (
                      <option key={ch.id} value={ch.id}>
                        {ch.label}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-[10px] text-white/60 uppercase block">Bộ miệng lời dẫn</span>
                <select
                  value={narratorAvatar.mouthPackId}
                  onChange={(e) =>
                    onChangeNarratorAvatar({ ...narratorAvatar, mouthPackId: e.target.value })
                  }
                  className="w-full h-8 px-2 bg-[#0f0f13] border border-[#363644] text-white"
                >
                  {allMouthPacks.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-[10px] text-white/60 uppercase block">Góc đặt trên video</span>
                <select
                  value={narratorAvatar.position}
                  onChange={(e) =>
                    onChangeNarratorAvatar({
                      ...narratorAvatar,
                      position: e.target.value as NarratorAvatarPosition,
                    })
                  }
                  className="w-full h-8 px-2 bg-[#0f0f13] border border-[#363644] text-white"
                >
                  <option value="bottom-left">Dưới - Trái</option>
                  <option value="bottom-right">Dưới - Phải</option>
                  <option value="top-left">Trên - Trái</option>
                  <option value="top-right">Trên - Phải</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-[10px] text-white/60 uppercase block">Nhãn hiển thị</span>
                <input
                  type="text"
                  value={narratorAvatar.label || ''}
                  onChange={(e) =>
                    onChangeNarratorAvatar({ ...narratorAvatar, label: e.target.value })
                  }
                  placeholder="Người dẫn"
                  className="w-full h-8 px-2 bg-[#0f0f13] border border-[#363644] text-white"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="flex-1 min-w-[160px] space-y-0.5">
                <span className="text-[10px] text-white/60">
                  Kích thước huy hiệu ({narratorAvatar.scale.toFixed(2)}x)
                </span>
                <input
                  type="range"
                  min={0.6}
                  max={1.8}
                  step={0.05}
                  value={narratorAvatar.scale}
                  onChange={(e) =>
                    onChangeNarratorAvatar({
                      ...narratorAvatar,
                      scale: Number(e.target.value),
                    })
                  }
                  className="w-full accent-white"
                />
              </label>

              <button
                onClick={() => uploadNarratorImgRef.current?.click()}
                className="h-8 px-2.5 border border-[#363644] bg-[#1c1c24] hover:border-white text-[10px] uppercase inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                <span>Tải ảnh linh vật</span>
              </button>
              <input
                ref={uploadNarratorImgRef}
                type="file"
                accept=".svg,.png,.webp,image/svg+xml,image/png,image/webp"
                className="hidden"
                onChange={handleUploadNarratorImage}
              />

              <button
                onClick={() => onChangeNarratorAvatar({ ...DEFAULT_NARRATOR_AVATAR_CONFIG })}
                className="h-8 px-2 border border-[#363644] bg-[#1c1c24] hover:border-white text-[10px] inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Mặc định</span>
              </button>
            </div>

            {narratorAvatar.characterOrPackId === 'custom-image' && (
              <div className="p-2 bg-[#1a1a22] border border-[#2c2c38] flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-1.5">
                  <span className="text-[10px] text-white/65">Cỡ miệng:</span>
                  <input
                    type="range"
                    min={0.4}
                    max={2.4}
                    step={0.05}
                    value={narratorAvatar.anchor.scale}
                    onChange={(e) =>
                      onChangeNarratorAvatar({
                        ...narratorAvatar,
                        anchor: { ...narratorAvatar.anchor, scale: Number(e.target.value) },
                      })
                    }
                    className="w-24 accent-white"
                  />
                </label>
                <label className="flex items-center gap-1.5">
                  <span className="text-[10px] text-white/65">Vá nền:</span>
                  <select
                    value={narratorAvatar.anchor.patchShape || 'none'}
                    onChange={(e) =>
                      onChangeNarratorAvatar({
                        ...narratorAvatar,
                        anchor: {
                          ...narratorAvatar.anchor,
                          patchShape: e.target.value as 'none' | 'ellipse' | 'rect',
                        },
                      })
                    }
                    className="h-7 px-1.5 bg-[#0f0f13] border border-[#363644] text-[10px]"
                  >
                    <option value="none">Không</option>
                    <option value="ellipse">Bầu dục</option>
                    <option value="rect">Chữ nhật</option>
                  </select>
                </label>
                <input
                  type="color"
                  value={narratorAvatar.anchor.patchColor || '#FFFFFF'}
                  onChange={(e) =>
                    onChangeNarratorAvatar({
                      ...narratorAvatar,
                      anchor: { ...narratorAvatar.anchor, patchColor: e.target.value },
                    })
                  }
                  className="h-7 w-9 bg-transparent border border-[#363644] cursor-pointer"
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
