import React from 'react';
import { WifiOff } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';

export const OfflineIndicator: React.FC = () => {
  const { isOnline } = usePWAInstall();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="no-print fixed bottom-11 left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-24px)] px-3.5 py-2 bg-[#1B1814] text-white border-[1.5px] border-[#1B1814] shadow-[3px_3px_0_#B23A22] flex items-center gap-2 font-mono text-[11px]"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#F6C8B8] shrink-0" />
      <span className="truncate">
        Đang ngoại tuyến — vẫn làm việc cục bộ trên thiết bị
      </span>
    </div>
  );
};
