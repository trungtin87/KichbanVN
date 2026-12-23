import React from 'react';
import { Mic, RotateCcw, Sparkles } from 'lucide-react';
import { ImageElement } from '../../types/storyboard';
import {
  MEO_MAP_MOUTH_TILES,
  MEO_MAP_POSES,
  findMeoMapPose,
} from '../../data/meoMapCharacter';

interface MeoMapPoseInspectorProps {
  element: ImageElement;
  onUpdateElement: (updater: (el: ImageElement) => ImageElement) => void;
  onSwitchToRig?: () => void;
}

export const MeoMapPoseInspector: React.FC<MeoMapPoseInspectorProps> = React.memo(
  ({ element, onUpdateElement, onSwitchToRig }) => {
    const activePose = findMeoMapPose(element.characterPoseId);
    const lipEnabled = element.lipSyncEnabled ?? activePose.lipSyncDefault;

    const handleSelectPose = (poseId: string) => {
      const nextPose = findMeoMapPose(poseId);
      onUpdateElement((el) => {
        // Keep center position and visual height consistent when swapping poses
        const centerX = el.x + el.width / 2;
        const bottomY = el.y + el.height;
        const nextH = el.height;
        const nextW = Math.round(nextH * nextPose.aspect);
        return {
          ...el,
          src: nextPose.src,
          name: `Mèo Mập - ${nextPose.label}`,
          characterPoseId: nextPose.id,
          lipSyncEnabled: nextPose.lipSyncDefault,
          width: Math.max(40, nextW),
          height: nextH,
          x: Math.round(centerX - nextW / 2),
          y: Math.round(bottomY - nextH),
        };
      });
    };

    const handleToggleLipSync = () => {
      onUpdateElement((el) => ({
        ...el,
        lipSyncEnabled: !(el.lipSyncEnabled ?? activePose.lipSyncDefault),
      }));
    };

    const handleSelectStaticMouth = (mouthId?: string) => {
      onUpdateElement((el) => ({
        ...el,
        staticMouthId: mouthId,
      }));
    };

    return (
      <div className="space-y-3 pt-3 border-t border-[#262632]">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-amber-300">
            Mèo Mập · Tư thế PNG phụ
          </span>
          <button
            type="button"
            onClick={handleToggleLipSync}
            title="Tự động nhép miệng theo 12 khẩu hình gốc khi phát thoại/video"
            className={`h-6 px-2 inline-flex items-center gap-1 border text-[9px] font-mono font-bold uppercase cursor-pointer transition-colors ${
              lipEnabled
                ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                : 'bg-[#1a1a22] border-[#2e2e3a] text-white/55 hover:text-white'
            }`}
          >
            <Mic className="w-3 h-3" />
            {lipEnabled ? 'Lip-sync Bật' : 'Lip-sync Tắt'}
          </button>
        </div>

        {onSwitchToRig && (
          <button
            type="button"
            onClick={onSwitchToRig}
            title="Chuyển sang nhân vật Mèo Mập có khung xương khớp nối, kéo khớp tự do và dùng 78 dáng"
            className="w-full h-8 px-2.5 inline-flex items-center justify-center gap-1.5 border border-amber-400/70 bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 font-mono text-[10px] font-bold uppercase cursor-pointer transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Chuyển sang Khung xương (Rigged)
          </button>
        )}

        {/* 12 Pose Swapper Grid */}
        <div className="space-y-1.5">
          <div className="text-[10px] font-mono text-white/50">
            Tư thế đang dùng: <span className="text-white/90">{activePose.label}</span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {MEO_MAP_POSES.map((pose) => {
              const isActive = pose.id === activePose.id;
              return (
                <button
                  key={pose.id}
                  type="button"
                  onClick={() => handleSelectPose(pose.id)}
                  title={pose.label}
                  className={`group relative aspect-square p-1 border bg-[#121217] cursor-pointer overflow-hidden transition-colors ${
                    isActive
                      ? 'border-amber-300 ring-1 ring-amber-300/60'
                      : 'border-[#2c2c38] hover:border-white/60'
                  }`}
                >
                  <img
                    src={pose.src}
                    alt={pose.label}
                    draggable={false}
                    className="w-full h-full object-contain"
                  />
                  <span className="sr-only">{pose.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 12 Real Lip-Sync Mouth Expression Override */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono text-white/50">
              Khẩu hình miệng gốc (12 kiểu)
            </span>
            {element.staticMouthId && (
              <button
                type="button"
                onClick={() => handleSelectStaticMouth(undefined)}
                className="inline-flex items-center gap-1 text-[9px] font-mono text-sky-300 hover:text-sky-200 cursor-pointer"
                title="Trả về miệng gốc của tư thế"
              >
                <RotateCcw className="w-2.5 h-2.5" />
                Mặc định
              </button>
            )}
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {MEO_MAP_MOUTH_TILES.map((tile) => {
              const isActive = element.staticMouthId === tile.id;
              return (
                <button
                  key={tile.id}
                  type="button"
                  onClick={() =>
                    handleSelectStaticMouth(isActive ? undefined : tile.id)
                  }
                  title={tile.label}
                  className={`relative aspect-square p-1 border bg-[#232329] cursor-pointer overflow-hidden transition-colors ${
                    isActive
                      ? 'border-emerald-400 ring-1 ring-emerald-400/60'
                      : 'border-[#333340] hover:border-white/60'
                  }`}
                >
                  <img
                    src={tile.src}
                    alt={tile.label}
                    draggable={false}
                    className="w-full h-full object-contain"
                  />
                </button>
              );
            })}
          </div>
          <p className="text-[10px] text-white/45 leading-snug">
            Chọn miệng để khóa biểu cảm cho cảnh này; khi phát thoại ở mục Video, Mèo Mập sẽ tự động nhép theo 12 khẩu hình gốc.
          </p>
        </div>
      </div>
    );
  }
);
MeoMapPoseInspector.displayName = 'MeoMapPoseInspector';
