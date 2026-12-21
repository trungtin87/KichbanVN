import React, { useEffect, useState } from 'react';
import { Check, Layers, Loader2, Palette, X } from 'lucide-react';
import {
  isValidHexColor,
  normalizeHexColor,
  SVG_FILL_SWATCHES,
  SVG_STROKE_SWATCHES,
} from '../../utils/svgColorizer';

interface SvgColorPopoverProps {
  variant: 'popover' | 'sheet';
  hasFillLayer: boolean;
  fillColor: string;
  strokeColor: string;
  isGeneratingFill?: boolean;
  canUpdateMaster?: boolean;
  masterLabel?: string;
  onChangeFill: (color: string) => void;
  onChangeStroke: (color: string) => void;
  onGenerateSilhouette: () => void;
  onApplyToMaster?: () => Promise<void> | void;
  onClose: () => void;
}

export const SvgColorPopover: React.FC<SvgColorPopoverProps> = ({
  variant,
  hasFillLayer,
  fillColor,
  strokeColor,
  isGeneratingFill = false,
  canUpdateMaster = false,
  masterLabel,
  onChangeFill,
  onChangeStroke,
  onGenerateSilhouette,
  onApplyToMaster,
  onClose,
}) => {
  const [fillHex, setFillHex] = useState(
    fillColor === 'transparent' ? '' : fillColor
  );
  const [strokeHex, setStrokeHex] = useState(strokeColor);
  const [masterSaved, setMasterSaved] = useState(false);
  const [savingMaster, setSavingMaster] = useState(false);

  useEffect(() => {
    setFillHex(fillColor === 'transparent' ? '' : fillColor);
  }, [fillColor]);

  useEffect(() => {
    setStrokeHex(strokeColor);
  }, [strokeColor]);

  const isTransparent = !fillColor || fillColor.toLowerCase() === 'transparent';

  const commitFillHex = (val: string) => {
    setFillHex(val);
    const trimmed = val.trim();
    if (!trimmed) return;
    const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
    if (isValidHexColor(withHash)) {
      onChangeFill(normalizeHexColor(withHash, '#FFFDF7'));
    }
  };

  const commitStrokeHex = (val: string) => {
    setStrokeHex(val);
    const trimmed = val.trim();
    if (!trimmed) return;
    const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
    if (isValidHexColor(withHash)) {
      onChangeStroke(normalizeHexColor(withHash, '#14171A'));
    }
  };

  const handleMasterClick = async () => {
    if (!onApplyToMaster || savingMaster) return;
    setSavingMaster(true);
    try {
      await onApplyToMaster();
      setMasterSaved(true);
      window.setTimeout(() => setMasterSaved(false), 1800);
    } finally {
      setSavingMaster(false);
    }
  };

  const containerCls =
    variant === 'popover'
      ? 'w-[276px] bg-[#16161d] text-white border border-[#3a3a4a] shadow-[0_14px_34px_rgba(0,0,0,0.7)]'
      : 'w-full max-w-2xl mx-auto bg-[#16161d] text-white border border-[#2f2f3d] mb-1.5';

  return (
    <div
      className={containerCls}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-[#2a2a36] bg-[#121218]">
        <div className="flex items-center gap-1.5 min-w-0">
          <Palette className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <span className="text-[11px] font-semibold tracking-tight truncate">
            Màu nền & nét SVG
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="w-6 h-6 flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
          title="Đóng bảng màu"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className={`p-2.5 ${variant === 'sheet' ? 'space-y-2' : 'space-y-2.5'}`}>
        {/* FILL SECTION */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-white/65">
              Màu nền (Fill)
            </span>
            {hasFillLayer && (
              <span className="text-[10px] font-mono text-white/45 tabular-nums">
                {isTransparent ? 'Trong suốt' : fillColor.toUpperCase()}
              </span>
            )}
          </div>

          {!hasFillLayer ? (
            <div className="p-2 bg-[#1e1e28] border border-[#343444] space-y-1.5">
              <p className="text-[11px] text-white/65 leading-snug">
                Mẫu SVG này chưa có lớp nền kín để che cảnh phía sau.
              </p>
              <button
                type="button"
                onClick={onGenerateSilhouette}
                disabled={isGeneratingFill}
                className="w-full h-8 inline-flex items-center justify-center gap-1.5 bg-white text-[#121214] hover:bg-white/90 font-mono text-[10px] font-bold uppercase cursor-pointer disabled:opacity-50"
              >
                {isGeneratingFill ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Đang tạo lớp nền...
                  </>
                ) : (
                  <>
                    <Layers className="w-3.5 h-3.5" />
                    Tạo lớp nền tô kín
                  </>
                )}
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-1 flex-wrap">
                {/* Transparent swatch */}
                <button
                  type="button"
                  onClick={() => onChangeFill('transparent')}
                  title="Trong suốt (không lót nền)"
                  className={`relative w-6 h-6 border cursor-pointer overflow-hidden ${
                    isTransparent
                      ? 'ring-2 ring-sky-400 ring-offset-1 ring-offset-[#16161d] border-white'
                      : 'border-white/30 hover:border-white'
                  }`}
                  style={{
                    backgroundColor: '#f8fafc',
                    backgroundImage:
                      'linear-gradient(45deg, #cbd5e1 25%, transparent 25%), linear-gradient(-45deg, #cbd5e1 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #cbd5e1 75%), linear-gradient(-45deg, transparent 75%, #cbd5e1 75%)',
                    backgroundSize: '8px 8px',
                    backgroundPosition: '0 0, 0 4px, 4px -4px, -4px 0',
                  }}
                >
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 block bg-gradient-to-br from-transparent via-rose-500 to-transparent opacity-80"
                    style={{
                      background:
                        'linear-gradient(to top right, transparent calc(50% - 1px), #e11d48, transparent calc(50% + 1px))',
                    }}
                  />
                </button>
                {SVG_FILL_SWATCHES.map((sw) => {
                  const active =
                    !isTransparent &&
                    fillColor.toUpperCase() === sw.value.toUpperCase();
                  return (
                    <button
                      key={sw.value}
                      type="button"
                      onClick={() => onChangeFill(sw.value)}
                      title={sw.label}
                      className={`w-6 h-6 border cursor-pointer ${
                        active
                          ? 'ring-2 ring-sky-400 ring-offset-1 ring-offset-[#16161d] border-white'
                          : 'border-white/25 hover:border-white'
                      }`}
                      style={{ backgroundColor: sw.value }}
                    />
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5">
                <label
                  className="w-7 h-7 border border-[#3a3a4a] shrink-0 overflow-hidden cursor-pointer relative"
                  style={{ backgroundColor: isTransparent ? '#FFFFFF' : fillColor }}
                  title="Chọn màu nền tùy ý"
                >
                  <input
                    type="color"
                    value={isTransparent ? '#FFFFFF' : fillColor}
                    onChange={(e) => onChangeFill(e.target.value.toUpperCase())}
                    className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                  />
                </label>
                <input
                  type="text"
                  value={fillHex}
                  placeholder="#FFFDF7"
                  onChange={(e) => commitFillHex(e.target.value)}
                  className="flex-1 min-w-0 h-7 px-2 bg-[#0e0e13] border border-[#343442] font-mono text-[11px] text-white outline-none focus:border-sky-400 uppercase"
                />
                <button
                  type="button"
                  onClick={() => onChangeFill('transparent')}
                  className={`h-7 px-2 border text-[10px] font-semibold whitespace-nowrap cursor-pointer ${
                    isTransparent
                      ? 'bg-white text-[#121214] border-white'
                      : 'bg-[#1c1c26] text-white/75 border-[#343442] hover:border-white'
                  }`}
                >
                  Trong suốt
                </button>
              </div>
            </>
          )}
        </div>

        <div className="border-t border-[#262632]" />

        {/* STROKE / INK SECTION */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-white/65">
              Màu nét (Stroke)
            </span>
            <span className="text-[10px] font-mono text-white/45 tabular-nums">
              {strokeColor.toUpperCase()}
            </span>
          </div>

          <div className="flex items-center gap-1 flex-wrap">
            {SVG_STROKE_SWATCHES.map((sw) => {
              const active = strokeColor.toUpperCase() === sw.value.toUpperCase();
              return (
                <button
                  key={sw.value}
                  type="button"
                  onClick={() => onChangeStroke(sw.value)}
                  title={sw.label}
                  className={`w-6 h-6 border cursor-pointer ${
                    active
                      ? 'ring-2 ring-sky-400 ring-offset-1 ring-offset-[#16161d] border-white'
                      : 'border-white/25 hover:border-white'
                  }`}
                  style={{ backgroundColor: sw.value }}
                />
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            <label
              className="w-7 h-7 border border-[#3a3a4a] shrink-0 overflow-hidden cursor-pointer relative"
              style={{ backgroundColor: strokeColor }}
              title="Chọn màu nét tùy ý"
            >
              <input
                type="color"
                value={strokeColor}
                onChange={(e) => onChangeStroke(e.target.value.toUpperCase())}
                className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
              />
            </label>
            <input
              type="text"
              value={strokeHex}
              placeholder="#14171A"
              onChange={(e) => commitStrokeHex(e.target.value)}
              className="flex-1 min-w-0 h-7 px-2 bg-[#0e0e13] border border-[#343442] font-mono text-[11px] text-white outline-none focus:border-sky-400 uppercase"
            />
          </div>
        </div>

        {/* APPLY TO MASTER LIBRARY OPTION */}
        {canUpdateMaster && onApplyToMaster && (
          <>
            <div className="border-t border-[#262632]" />
            <button
              type="button"
              onClick={() => void handleMasterClick()}
              disabled={savingMaster || isGeneratingFill}
              className={`w-full h-8 inline-flex items-center justify-center gap-1.5 border font-mono text-[10px] font-bold uppercase whitespace-nowrap cursor-pointer transition-colors disabled:opacity-50 ${
                masterSaved
                  ? 'bg-emerald-500 text-[#051a12] border-emerald-400'
                  : 'bg-[#1c1c26] text-white hover:bg-white hover:text-[#121214] border-[#3a3a4a]'
              }`}
              title={masterLabel ? `Cập nhật màu cho mẫu gốc "${masterLabel}"` : 'Cập nhật mẫu gốc trong kho'}
            >
              {savingMaster ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : masterSaved ? (
                <Check className="w-3.5 h-3.5" />
              ) : null}
              {masterSaved ? 'Đã cập nhật mẫu gốc' : 'Áp dụng cho mẫu gốc'}
            </button>
          </>
        )}
      </div>
    </div>
  );
};
