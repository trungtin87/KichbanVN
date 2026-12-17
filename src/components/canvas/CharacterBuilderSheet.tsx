import React, { useMemo } from 'react';
import { FlipHorizontal2, RotateCcw, X } from 'lucide-react';
import {
  CharacterElement,
  CharacterParts,
} from '../../types/storyboard';
import { resolveCharacterParts } from '../../data/characterParts';
import { getStickPoseMeta } from '../../data/stickPoses';

interface CharacterBuilderSheetProps {
  character: CharacterElement;
  onUpdateParts: (nextParts: CharacterParts) => void;
  onToggleFlipX?: () => void;
  onClose: () => void;
}

const BOW_COLORS = [
  { label: 'Mực đen', value: '#14171A' },
  { label: 'Trắng viền đen', value: '#FFFFFF' },
  { label: 'Đỏ đô', value: '#B91C1C' },
  { label: 'Xanh biển', value: '#1D4ED8' },
  { label: 'Tím', value: '#7C3AED' },
  { label: 'Xanh lá', value: '#047857' },
];

const STROKE_WEIGHTS = [
  { label: 'Mảnh', value: 0.75 },
  { label: 'Vừa', value: 1 },
  { label: 'Đậm', value: 1.35 },
];

export const CharacterBuilderSheet: React.FC<CharacterBuilderSheetProps> = ({
  character,
  onUpdateParts,
  onToggleFlipX,
  onClose,
}) => {
  const currentParts = useMemo(
    () =>
      resolveCharacterParts(
        character.characterId,
        character.pose,
        character.expression,
        character.parts
      ),
    [character.characterId, character.pose, character.expression, character.parts]
  );

  const poseMeta = useMemo(() => getStickPoseMeta(character.pose), [character.pose]);
  const isKid = Boolean(currentParts.isKid);
  const hasBow = Boolean(currentParts.hasBow);
  const bowColor = currentParts.bowColor || '#14171A';
  const strokeWeight = currentParts.strokeWeight ?? 1;
  const spineBend = currentParts.customRig?.spineBend ?? poseMeta.rig.spineBend;
  const hasCustomRig = Boolean(currentParts.customRig && Object.keys(currentParts.customRig).length > 0);

  const updateStickRig = (patch: Partial<NonNullable<CharacterParts['customRig']>>) => {
    onUpdateParts({
      ...currentParts,
      customRig: {
        ...(currentParts.customRig || {}),
        ...patch,
      },
    });
  };

  return (
    <div className="relative bg-[#181820] border-t-2 border-[#363644] shadow-[0_-6px_0_rgba(0,0,0,0.45)] shrink-0 z-40 px-3.5 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-white">
      {/* Drag handle bar */}
      <div className="w-10 h-1 bg-white/25 mx-auto mb-2" />

      <div className="max-w-2xl mx-auto space-y-3">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="font-mono text-xs font-bold uppercase tracking-[0.08em] text-white truncate">
              Chỉnh khớp & Kiểu Stick
            </div>
            <div className="text-[11px] text-white/55 truncate">
              Kéo các chấm tròn trực tiếp trên nhân vật để tự do chỉnh từng khớp tay, chân, đầu, hông
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {onToggleFlipX && (
              <button
                onClick={onToggleFlipX}
                className={`inline-flex items-center gap-1 px-2.5 h-8 border-[1.5px] font-mono text-[10px] font-bold uppercase cursor-pointer ${
                  character.flipX
                    ? 'bg-white text-[#121214] border-white'
                    : 'bg-[#1c1c24] text-white/80 border-[#363644] hover:border-white'
                }`}
                title="Đảo hướng trái/phải"
              >
                <FlipHorizontal2 className="w-3.5 h-3.5" />
                Đổi hướng
              </button>
            )}
            {hasCustomRig && (
              <button
                onClick={() =>
                  onUpdateParts({
                    ...currentParts,
                    customRig: undefined,
                  })
                }
                className="inline-flex items-center gap-1 px-2.5 h-8 border-[1.5px] border-[#363644] bg-[#1c1c24] text-amber-300 hover:border-amber-300 font-mono text-[10px] font-bold uppercase cursor-pointer"
                title="Đưa các khớp về đúng tư thế mẫu"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Đặt lại khớp
              </button>
            )}
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center bg-[#1c1c24] border-[1.5px] border-[#363644] text-white/80 hover:bg-white hover:text-[#121214] transition-colors cursor-pointer"
              title="Đóng"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Age & Gender Bow Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="flex items-center justify-between gap-2 bg-[#141418] border border-[#2e2e38] px-2.5 py-1.5">
            <span className="font-mono text-[10px] font-bold uppercase text-white/60 shrink-0">
              Vóc dáng
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => onUpdateParts({ ...currentParts, isKid: false })}
                className={`px-2.5 py-1 border font-mono text-[10px] font-bold uppercase cursor-pointer ${
                  !isKid
                    ? 'bg-white text-[#121214] border-white'
                    : 'bg-[#1c1c24] text-white/75 border-[#363644] hover:border-white/70'
                }`}
              >
                Người lớn
              </button>
              <button
                onClick={() => onUpdateParts({ ...currentParts, isKid: true })}
                className={`px-2.5 py-1 border font-mono text-[10px] font-bold uppercase cursor-pointer ${
                  isKid
                    ? 'bg-white text-[#121214] border-white'
                    : 'bg-[#1c1c24] text-white/75 border-[#363644] hover:border-white/70'
                }`}
              >
                Trẻ con
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 bg-[#141418] border border-[#2e2e38] px-2.5 py-1.5">
            <span className="font-mono text-[10px] font-bold uppercase text-white/60 shrink-0">
              Phân biệt
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => onUpdateParts({ ...currentParts, hasBow: false })}
                className={`px-2.5 py-1 border font-mono text-[10px] font-bold uppercase cursor-pointer ${
                  !hasBow
                    ? 'bg-white text-[#121214] border-white'
                    : 'bg-[#1c1c24] text-white/75 border-[#363644] hover:border-white/70'
                }`}
              >
                Không nơ (Nam)
              </button>
              <button
                onClick={() => onUpdateParts({ ...currentParts, hasBow: true })}
                className={`px-2.5 py-1 border font-mono text-[10px] font-bold uppercase cursor-pointer ${
                  hasBow
                    ? 'bg-white text-[#121214] border-white'
                    : 'bg-[#1c1c24] text-white/75 border-[#363644] hover:border-white/70'
                }`}
              >
                Có nơ (Nữ)
              </button>
            </div>
          </div>
        </div>

        {/* Spine Curve + Stroke Weight + Optional Bow Color */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-center">
          <label className="flex items-center gap-2.5 bg-[#141418] border border-[#2e2e38] px-2.5 py-1.5">
            <span className="font-mono text-[10px] font-bold uppercase text-white/60 shrink-0">
              Cong lưng
            </span>
            <input
              type="range"
              min={-28}
              max={28}
              step={2}
              value={spineBend}
              onChange={(e) => updateStickRig({ spineBend: Number(e.target.value) })}
              className="flex-1 accent-white h-5"
            />
            <span className="font-mono text-[10px] tabular-nums text-white/75 w-7 text-right">
              {spineBend}
            </span>
          </label>

          <div className="flex items-center justify-between gap-2 bg-[#141418] border border-[#2e2e38] px-2.5 py-1.5">
            <span className="font-mono text-[10px] font-bold uppercase text-white/60 shrink-0">
              Độ nét
            </span>
            <div className="flex items-center gap-1">
              {STROKE_WEIGHTS.map((w) => (
                <button
                  key={w.label}
                  onClick={() => onUpdateParts({ ...currentParts, strokeWeight: w.value })}
                  className={`px-2 py-0.5 border font-mono text-[10px] font-bold uppercase cursor-pointer ${
                    Math.abs(strokeWeight - w.value) < 0.05
                      ? 'bg-white text-[#121214] border-white'
                      : 'bg-[#1c1c24] text-white/75 border-[#363644] hover:border-white/70'
                  }`}
                >
                  {w.label}
                </button>
              ))}
            </div>
            {hasBow && (
              <div className="flex items-center gap-1 pl-1 border-l border-[#2e2e38]">
                {BOW_COLORS.map((col) => (
                  <button
                    key={col.value}
                    title={`Màu nơ: ${col.label}`}
                    onClick={() => onUpdateParts({ ...currentParts, bowColor: col.value })}
                    className={`w-5 h-5 rounded-full border cursor-pointer ${
                      bowColor.toLowerCase() === col.value.toLowerCase()
                        ? 'ring-2 ring-white ring-offset-1 ring-offset-[#141418] border-white'
                        : 'border-white/35'
                    }`}
                    style={{ backgroundColor: col.value }}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
