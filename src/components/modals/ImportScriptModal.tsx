import React, { useRef, useState } from 'react';
import { FileUp, X } from 'lucide-react';
import { parseScriptText } from '../../utils/scriptParser';
import { Scene, Shot } from '../../types/storyboard';

interface ImportScriptModalProps {
  onClose: () => void;
  onImport: (data: { scenes: Scene[]; shots: Shot[]; detectedTitle?: string }) => void;
}

export const ImportScriptModal: React.FC<ImportScriptModalProps> = ({
  onClose,
  onImport,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [rawText, setRawText] = useState('');
  const [preview, setPreview] = useState<{
    scenes: Scene[];
    shots: Shot[];
    detectedTitle?: string;
  } | null>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setRawText(String(reader.result || ''));
      setPreview(null);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleReview = () => {
    if (!rawText.trim()) return;
    setPreview(parseScriptText(rawText));
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-black/[0.06]">
          <h2 className="text-base font-bold text-[#14171A]">Nhập kịch bản</h2>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-neutral-100">
            <X className="w-4 h-4 text-neutral-600" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto studio-scroll space-y-4">
          {!preview ? (
            <>
              <p className="text-xs text-neutral-600 leading-relaxed">
                Dán kịch bản bên dưới hoặc chọn tệp. Hệ thống sẽ tự động nhận diện phân cảnh và từng cảnh quay.
              </p>
              <textarea
                rows={9}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder={`NỘI. QUÁN CÀ PHÊ - SÁNG\nAlex ngồi bên cửa sổ, mở laptop.\n\nALEX: Ý tưởng này quá hay!\n\nNGOẠI. CÔNG VIÊN - CHIỀU\nJim và Mina chạy bộ dọc hàng cây.`}
                className="w-full px-3.5 py-3 text-sm bg-white border border-black/15 focus:border-violet-500 rounded-xl outline-none resize-none leading-relaxed"
              />
              <button
                onClick={() => fileRef.current?.click()}
                className="w-full py-5 border-2 border-dashed border-black/15 hover:border-violet-500 rounded-xl flex flex-col items-center justify-center gap-1 text-neutral-600 hover:text-violet-700 transition-colors"
              >
                <FileUp className="w-5 h-5" />
                <span className="text-xs font-semibold">Chọn tệp kịch bản từ máy</span>
                <span className="text-[11px] text-neutral-400">.fdx, .fountain, hoặc .txt</span>
              </button>
              <input
                ref={fileRef}
                type="file"
                accept=".txt,.fountain,.fdx"
                className="hidden"
                onChange={handleFile}
              />
            </>
          ) : (
            <div className="space-y-3">
              <div className="text-xs text-neutral-600">
                Phát hiện <strong>{preview.scenes.length} phân cảnh</strong> và{' '}
                <strong>{preview.shots.length} cảnh quay</strong>:
              </div>
              <div className="max-h-72 overflow-y-auto studio-scroll space-y-2 border border-black/[0.08] rounded-xl p-3 bg-neutral-50">
                {preview.scenes.map((sc, i) => (
                  <div key={sc.id} className="space-y-1.5">
                    <div className="text-[11px] font-bold text-[#14171A] uppercase">
                      {i + 1}. {sc.title}
                    </div>
                    {preview.shots
                      .filter((sh) => sh.sceneId === sc.id)
                      .map((sh, j) => (
                        <div
                          key={sh.id}
                          className="text-xs bg-white border border-black/[0.06] rounded-lg px-3 py-2 text-neutral-700"
                        >
                          <span className="font-mono text-neutral-400 mr-1.5">#{j + 1}</span>
                          {sh.scriptLines[0]?.speaker ? `${sh.scriptLines[0].speaker}: ` : ''}
                          {sh.scriptLines[0]?.text}
                        </div>
                      ))}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-black/[0.06] flex items-center justify-between bg-neutral-50/70">
          <button
            onClick={preview ? () => setPreview(null) : onClose}
            className="px-4 py-2 text-xs font-medium text-neutral-600 hover:bg-neutral-200 rounded-xl"
          >
            {preview ? 'Quay lại sửa' : 'Hủy'}
          </button>
          {preview ? (
            <button
              onClick={() => onImport(preview)}
              className="px-5 py-2 text-xs font-semibold bg-[#14171A] text-white hover:bg-neutral-800 rounded-xl"
            >
              Tạo bảng phân cảnh
            </button>
          ) : (
            <button
              onClick={handleReview}
              disabled={!rawText.trim()}
              className="px-5 py-2 text-xs font-semibold bg-[#14171A] text-white hover:bg-neutral-800 disabled:bg-neutral-300 disabled:text-neutral-500 rounded-xl"
            >
              Xem trước
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
