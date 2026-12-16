import React, { useState } from 'react';
import { Download, PlusSquare, Share, X } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'menu' | 'header';
  onAction?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'menu',
  onAction,
}) => {
  const { canPromptInstall, isInstalled, isIOS, installApp } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;
  if (!canPromptInstall && !isIOS) return null;

  const handleClick = async () => {
    if (canPromptInstall) {
      onAction?.();
      await installApp();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      {variant === 'menu' ? (
        <button
          onClick={handleClick}
          className="w-full flex items-center gap-2.5 px-4 py-2.5 hover:bg-[#F2EFE9] text-left text-[#1B1814] font-medium cursor-pointer"
        >
          <Download className="w-4 h-4 text-[#B23A22]" />
          Cài đặt dùng ngoại tuyến
        </button>
      ) : (
        <button
          onClick={handleClick}
          className="inline-flex items-center gap-1.5 px-3 py-2 border-[1.5px] border-[#1B1814] bg-white hover:bg-[#F2EFE9] text-[#1B1814] font-mono text-[11px] font-bold uppercase tracking-[0.06em] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          title="Cài đặt ứng dụng để mở và làm việc ngay cả khi không có mạng"
        >
          <Download className="w-3.5 h-3.5 text-[#B23A22]" />
          <span className="hidden sm:inline">Cài ứng dụng</span>
        </button>
      )}

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-[100] bg-[#1B1814]/50 flex items-center justify-center p-4"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="w-full max-w-sm bg-white border-[1.5px] border-[#1B1814] shadow-[5px_5px_0_#1B1814] p-5 space-y-4 text-[#1B1814]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-serif text-xl font-semibold leading-tight">
                  Cài đặt trên iPhone / iPad
                </h3>
                <p className="text-xs text-[#1B1814]/65 mt-1">
                  Thêm Phân Cảnh VN vào màn hình chính để mở nhanh và làm việc khi không có mạng.
                </p>
              </div>
              <button
                onClick={() => setShowIOSGuide(false)}
                className="w-8 h-8 border border-[#1B1814] inline-flex items-center justify-center hover:bg-[#F2EFE9] cursor-pointer shrink-0"
                title="Đóng"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ol className="space-y-2.5 text-xs text-[#1B1814]/90 border-t border-[#1B1814]/15 pt-3">
              <li className="flex items-center gap-2.5">
                <span className="w-6 h-6 bg-[#F2EFE9] border border-[#1B1814] font-mono font-bold text-[11px] flex items-center justify-center shrink-0">
                  1
                </span>
                <span className="flex items-center gap-1 flex-wrap">
                  Nhấn biểu tượng <strong>Chia sẻ</strong> <Share className="w-3.5 h-3.5 inline text-[#B23A22]" /> trên thanh công cụ Safari.
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="w-6 h-6 bg-[#F2EFE9] border border-[#1B1814] font-mono font-bold text-[11px] flex items-center justify-center shrink-0">
                  2
                </span>
                <span className="flex items-center gap-1 flex-wrap">
                  Chọn <strong>Thêm vào MH chính</strong> <PlusSquare className="w-3.5 h-3.5 inline text-[#B23A22]" />.
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="w-6 h-6 bg-[#F2EFE9] border border-[#1B1814] font-mono font-bold text-[11px] flex items-center justify-center shrink-0">
                  3
                </span>
                <span>Nhấn <strong>Thêm</strong> ở góc trên bên phải để hoàn tất.</span>
              </li>
            </ol>

            <button
              onClick={() => {
                setShowIOSGuide(false);
                onAction?.();
              }}
              className="w-full py-2.5 bg-[#1B1814] text-white font-mono text-xs font-bold uppercase tracking-[0.08em] hover:bg-[#B23A22] transition-colors cursor-pointer"
            >
              Đã hiểu
            </button>
          </div>
        </div>
      )}
    </>
  );
};
