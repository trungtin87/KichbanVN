import React, { useRef, useState } from 'react';
import { FileUp, X } from 'lucide-react';
import { ParsedScript, parseScriptText } from '../../utils/scriptParser';

interface ImportScriptModalProps {
  onClose: () => void;
  onImport: (data: ParsedScript) => void;
}

export const ImportScriptModal: React.FC<ImportScriptModalProps> = ({
  onClose,
  onImport,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [rawText, setRawText] = useState('');
  const [preview, setPreview] = useState<ParsedScript | null>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      setRawText(content);
      setPreview(null);
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleReview = () => {
    if (!rawText.trim()) return;
    setPreview(parseScriptText(rawText));
  };

  const directorNotesCount = preview?.metadata?.directorNotesCount || 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1B1814]/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-white border-[1.5px] border-[#1B1814] shadow-[6px_6px_0_#1B1814] overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b-[1.5px] border-[#1B1814] bg-[#F2EFE9]">
          <h2 className="font-serif text-xl font-semibold text-[#1B1814]">Nhập kịch bản</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 border border-[#1B1814] bg-white hover:bg-[#1B1814] hover:text-white inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto studio-scroll space-y-4">
          {!preview ? (
            <>
              <p className="text-xs text-[#1B1814]/70 leading-relaxed">
                Dán kịch bản bên dưới hoặc chọn tệp. Hỗ trợ đầy đủ trang tiêu đề tiếng Việt, tóm tắt cảnh, lời thoại nhiều dòng và ghi chú đạo diễn.
              </p>
              <textarea
                rows={9}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder={`Tên tác phẩm: CHUYẾN TÀU ĐÊM\nTác giả: Nguyễn Minh Khang\n\nNỘI. SÂN GA HÀ NỘI - ĐÊM\n= Minh đợi chuyến tàu cuối năm.\n\nĐồng hồ lớn chỉ 22 giờ 45 phút.\n\nMINH\n(khẽ cười)\nCô vẫn bán muộn thế này ạ?`}
                className="w-full px-4 py-3 font-serif text-base bg-white border-[1.5px] border-[#1B1814] focus:border-[#B23A22] outline-none resize-none leading-relaxed placeholder:text-[#1B1814]/35"
              />
              <button
                onClick={() => fileRef.current?.click()}
                className="w-full py-5 border-[1.5px] border-dashed border-[#1B1814] bg-[#F7F5F0] hover:bg-[#F2EFE9] flex flex-col items-center justify-center gap-1 text-[#1B1814] transition-colors cursor-pointer"
              >
                <FileUp className="w-5 h-5 text-[#B23A22]" />
                <span className="font-mono text-xs font-bold uppercase tracking-[0.06em]">
                  Chọn tệp kịch bản từ máy
                </span>
                <span className="font-mono text-[10px] text-[#1B1814]/55">
                  Tệp kịch bản (.fdx), tệp văn bản (.fountain) hoặc tệp chữ (.txt)
                </span>
              </button>
              <input
                ref={fileRef}
                type="file"
                accept=".txt,.fountain,.fdx,.xml"
                className="hidden"
                onChange={handleFile}
              />
            </>
          ) : (
            <div className="space-y-3">
              {(preview.detectedTitle || preview.metadata?.authors || preview.metadata?.subtitle) && (
                <div className="border-[1.5px] border-[#1B1814] bg-white px-3.5 py-2.5 space-y-0.5">
                  {preview.detectedTitle && (
                    <div className="font-serif text-base font-bold text-[#1B1814]">
                      {preview.detectedTitle}
                    </div>
                  )}
                  {preview.metadata?.subtitle && (
                    <div className="text-xs italic text-[#1B1814]/70">
                      {preview.metadata.subtitle}
                    </div>
                  )}
                  {preview.metadata?.authors && (
                    <div className="font-mono text-[11px] text-[#1B1814]/80">
                      {preview.metadata.credit ? `${preview.metadata.credit}: ` : 'Tác giả: '}
                      <strong>{preview.metadata.authors}</strong>
                    </div>
                  )}
                  {(preview.metadata?.version || preview.metadata?.draftDate) && (
                    <div className="font-mono text-[10px] text-[#1B1814]/55">
                      {[preview.metadata.version, preview.metadata.draftDate]
                        .filter(Boolean)
                        .join(' · ')}
                    </div>
                  )}
                </div>
              )}

              <div className="font-mono text-xs uppercase tracking-[0.06em] text-[#1B1814]/75">
                Phát hiện <strong className="text-[#B23A22]">{preview.scenes.length} phân cảnh</strong> và{' '}
                <strong className="text-[#B23A22]">{preview.shots.length} cảnh quay</strong>
                {directorNotesCount > 0 ? (
                  <>
                    {' '}· <strong className="text-[#B23A22]">{directorNotesCount} ghi chú đạo diễn</strong>
                  </>
                ) : null}
                :
              </div>
              <div className="max-h-72 overflow-y-auto studio-scroll space-y-3 border-[1.5px] border-[#1B1814] p-3.5 bg-[#F7F5F0]">
                {preview.scenes.map((sc, i) => (
                  <div key={sc.id} className="space-y-1.5">
                    <div className="font-mono text-[11px] font-bold text-[#1B1814] uppercase border-b border-[#1B1814]/20 pb-1">
                      PHÂN CẢNH {String(i + 1).padStart(2, '0')} · {sc.title}
                    </div>
                    {sc.synopsis && (
                      <div className="text-[11px] italic text-[#1B1814]/70 px-1">
                        Tóm tắt: {sc.synopsis}
                      </div>
                    )}
                    {preview.shots
                      .filter((sh) => sh.sceneId === sc.id)
                      .map((sh, j) => (
                        <div
                          key={sh.id}
                          className="bg-white border border-[#1B1814]/25 px-3 py-2 text-[#1B1814] font-serif text-sm space-y-1"
                        >
                          {sh.scriptLines.map((ln, k) => (
                            <div key={ln.id}>
                              {k === 0 && (
                                <span className="font-mono text-[11px] font-bold text-[#B23A22] mr-2">
                                  #{String(j + 1).padStart(2, '0')}
                                </span>
                              )}
                              {ln.type === 'dialogue' && ln.speaker ? (
                                <>
                                  <strong className="font-mono text-[11px] uppercase mr-1">
                                    {ln.speaker}:
                                  </strong>
                                  <span>{ln.text}</span>
                                </>
                              ) : ln.type === 'note' ? (
                                <span className="italic text-[#1B1814]/75 text-xs">{ln.text}</span>
                              ) : ln.type === 'caption' ? (
                                <span className="font-mono text-xs font-bold uppercase text-[#B23A22]">
                                  {ln.text}
                                </span>
                              ) : (
                                <span>{ln.text}</span>
                              )}
                            </div>
                          ))}
                        </div>
                      ))}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t-[1.5px] border-[#1B1814] flex items-center justify-between bg-[#F2EFE9]">
          <button
            onClick={preview ? () => setPreview(null) : onClose}
            className="btn-ink-outline px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.06em] cursor-pointer"
          >
            {preview ? 'Quay lại sửa' : 'Hủy'}
          </button>
          {preview ? (
            <button
              onClick={() => onImport(preview)}
              className="btn-ink-solid px-5 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.06em] cursor-pointer"
            >
              Tạo bảng phân cảnh
            </button>
          ) : (
            <button
              onClick={handleReview}
              disabled={!rawText.trim()}
              className="btn-ink-solid px-5 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.06em] disabled:opacity-40 cursor-pointer"
            >
              Xem trước
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
