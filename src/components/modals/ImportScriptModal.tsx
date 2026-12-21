import React, { useRef, useState } from 'react';
import { BookOpen, FileText, FileUp, PlusCircle, Replace, X } from 'lucide-react';
import { DetectedScriptFormat, ParsedScript, parseScriptText } from '../../utils/scriptParser';

export type ImportTargetMode = 'append' | 'replace' | 'new_project';

interface ImportScriptModalProps {
  onClose: () => void;
  onImport: (data: ParsedScript, mode: ImportTargetMode) => void;
  allowInsertIntoActiveProject?: boolean;
  activeProjectTitle?: string;
}

const FORMAT_LABELS: Record<DetectedScriptFormat, string> = {
  'external-screenplay-json': 'Mẫu Biên kịch (.json)',
  'external-novel-json': 'Mẫu Tiểu thuyết (.json)',
  'native-project-json': 'Bản sao lưu Phân Cảnh VN (.json)',
  fdx: 'Kịch bản Final Draft (.fdx)',
  fountain: 'Kịch bản Fountain / Văn bản',
  'novel-text': 'Tiểu thuyết văn xuôi',
  'screenplay-text': 'Kịch bản văn bản',
};

const MAX_SHOTS_PREVIEW_PER_SCENE = 10;

export const ImportScriptModal: React.FC<ImportScriptModalProps> = ({
  onClose,
  onImport,
  allowInsertIntoActiveProject = false,
  activeProjectTitle,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [rawText, setRawText] = useState('');
  const [preview, setPreview] = useState<ParsedScript | null>(null);
  const [expandedScenes, setExpandedScenes] = useState<Record<string, boolean>>({});

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      setRawText(content);
      setExpandedScenes({});
      // Auto-parse structured files (.json, .fdx) right away so users see clean scenes instead of raw JSON
      if (/\.(json|fdx|xml)$/i.test(file.name) || content.trim().startsWith('{')) {
        setPreview(parseScriptText(content));
      } else {
        setPreview(null);
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleReview = () => {
    if (!rawText.trim()) return;
    setExpandedScenes({});
    setPreview(parseScriptText(rawText));
  };

  const directorNotesCount = preview?.metadata?.directorNotesCount || 0;
  const bibleChars = (preview?.bibleEntries || []).filter((b) => b.kind === 'character').length;
  const bibleLore = (preview?.bibleEntries || []).filter((b) => b.kind !== 'character').length;
  const isNovel =
    preview?.detectedFormat === 'external-novel-json' || preview?.detectedFormat === 'novel-text';
  const formatLabel = preview?.detectedFormat ? FORMAT_LABELS[preview.detectedFormat] : null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl bg-[#181820] border-2 border-[#363644] shadow-[6px_6px_0_#000000] overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b-2 border-[#363644] bg-[#141418]">
          <h2 className="font-serif text-xl font-semibold text-white">
            Nhập kịch bản & tiểu thuyết
          </h2>
          <button
            onClick={onClose}
            className="w-8 h-8 border-[1.5px] border-[#363644] bg-[#1c1c24] text-white/80 hover:bg-white hover:text-[#121214] inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto studio-scroll space-y-4">
          {!preview ? (
            <>
              <p className="text-xs text-white/65 leading-relaxed">
                Chọn tệp dự án <strong className="text-white">.json</strong> (từ ứng dụng biên kịch / tiểu thuyết),{' '}
                <strong className="text-white">.fdx</strong>, <strong className="text-white">.fountain</strong>,{' '}
                <strong className="text-white">.txt</strong> hoặc dán trực tiếp kịch bản / chương truyện vào đây.
              </p>
              <textarea
                rows={8}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder={`Ví dụ Kịch bản:\nNỘI. SÂN GA HÀ NỘI - ĐÊM\nMinh đợi chuyến tàu cuối năm.\n\nVí dụ Tiểu thuyết:\nPhần I: Đêm mưa\nNgoài trời đêm tối lạnh lẽo...\n— Nghe tiếng gió kìa — ông White nói.`}
                className="w-full px-4 py-3 font-serif text-base text-white bg-[#121214] border-[1.5px] border-[#363644] focus:border-white outline-none resize-none leading-relaxed placeholder:text-white/25"
              />
              <button
                onClick={() => fileRef.current?.click()}
                className="w-full py-5 border-2 border-dashed border-[#444455] bg-[#1c1c24]/50 hover:bg-[#1f1f26] hover:border-white flex flex-col items-center justify-center gap-1 text-white transition-colors cursor-pointer"
              >
                <FileUp className="w-5 h-5 text-white/80" />
                <span className="font-mono text-xs font-bold uppercase tracking-[0.06em]">
                  Chọn tệp dự án hoặc kịch bản từ máy
                </span>
                <span className="font-mono text-[10px] text-white/45">
                  Hỗ trợ .json (Biên kịch / Tiểu thuyết), .fdx, .fountain, .txt
                </span>
              </button>
              <input
                ref={fileRef}
                type="file"
                accept=".json,.txt,.fountain,.fdx,.xml"
                className="hidden"
                onChange={handleFile}
              />
            </>
          ) : (
            <div className="space-y-3">
              {(preview.detectedTitle || preview.metadata?.authors || preview.metadata?.subtitle || formatLabel) && (
                <div className="border-[1.5px] border-[#363644] bg-[#141418] px-3.5 py-2.5 space-y-1">
                  {formatLabel && (
                    <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-amber-300">
                      {isNovel ? (
                        <BookOpen className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <FileText className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>Nhận dạng: {formatLabel}</span>
                    </div>
                  )}
                  {preview.detectedTitle && (
                    <div className="font-serif text-base font-bold text-white">
                      {preview.detectedTitle}
                    </div>
                  )}
                  {preview.metadata?.subtitle && (
                    <div className="text-xs italic text-white/65">
                      {preview.metadata.subtitle}
                    </div>
                  )}
                  {preview.metadata?.authors && (
                    <div className="font-mono text-[11px] text-white/75">
                      {preview.metadata.credit ? `${preview.metadata.credit}: ` : 'Tác giả: '}
                      <strong className="text-white">{preview.metadata.authors}</strong>
                    </div>
                  )}
                  {(preview.metadata?.version || preview.metadata?.draftDate) && (
                    <div className="font-mono text-[10px] text-white/50">
                      {[preview.metadata.version, preview.metadata.draftDate]
                        .filter(Boolean)
                        .join(' · ')}
                    </div>
                  )}
                </div>
              )}

              <div className="font-mono text-xs uppercase tracking-[0.06em] text-white/70 tabular-nums leading-relaxed">
                Phát hiện{' '}
                <strong className="text-white">
                  {preview.scenes.length} {isNovel ? 'chương / phần' : 'phân cảnh'}
                </strong>{' '}
                · <strong className="text-white">{preview.shots.length} cảnh quay</strong>
                {bibleChars > 0 ? (
                  <>
                    {' '}· <strong className="text-white">{bibleChars} nhân vật</strong>
                  </>
                ) : null}
                {bibleLore > 0 ? (
                  <>
                    {' '}· <strong className="text-white">{bibleLore} bối cảnh & đạo cụ</strong>
                  </>
                ) : null}
                {directorNotesCount > 0 ? (
                  <>
                    {' '}· <strong className="text-white">{directorNotesCount} ghi chú đạo diễn</strong>
                  </>
                ) : null}
              </div>

              <div className="max-h-72 overflow-y-auto studio-scroll space-y-3 border-[1.5px] border-[#363644] p-3.5 bg-[#121214]">
                {preview.scenes.map((sc, i) => {
                  const sceneShots = preview.shots.filter((sh) => sh.sceneId === sc.id);
                  const isExpanded = Boolean(expandedScenes[sc.id]);
                  const visibleShots = isExpanded
                    ? sceneShots
                    : sceneShots.slice(0, MAX_SHOTS_PREVIEW_PER_SCENE);
                  const hiddenCount = sceneShots.length - visibleShots.length;

                  return (
                    <div key={sc.id} className="space-y-1.5">
                      <div className="font-mono text-[11px] font-bold text-white uppercase border-b border-[#363644] pb-1 flex items-center justify-between gap-2">
                        <span className="truncate">
                          {isNovel ? 'CHƯƠNG' : 'PHÂN CẢNH'} {String(i + 1).padStart(2, '0')} · {sc.title}
                        </span>
                        <span className="text-[10px] text-white/50 shrink-0 tabular-nums">
                          {sceneShots.length} cảnh
                        </span>
                      </div>
                      {sc.synopsis && (
                        <div className="text-[11px] italic text-white/60 px-1">
                          Tóm tắt: {sc.synopsis}
                        </div>
                      )}
                      {visibleShots.map((sh, j) => (
                        <div
                          key={sh.id}
                          className="bg-[#1a1a1f] border border-[#363644] px-3 py-2 text-white/90 font-serif text-sm space-y-1"
                        >
                          {sh.scriptLines.map((ln, k) => (
                            <div key={ln.id}>
                              {k === 0 && (
                                <span className="font-mono text-[11px] font-bold text-white bg-white/10 px-1 mr-2 tabular-nums">
                                  #{String(j + 1).padStart(2, '0')}
                                </span>
                              )}
                              {ln.type === 'dialogue' && ln.speaker ? (
                                <>
                                  <strong className="font-mono text-[11px] uppercase text-white mr-1">
                                    {ln.speaker}:
                                  </strong>
                                  <span>{ln.text}</span>
                                </>
                              ) : ln.type === 'note' ? (
                                <span className="italic text-white/60 text-xs">{ln.text}</span>
                              ) : ln.type === 'caption' ? (
                                <span className="font-mono text-xs font-bold uppercase text-white">
                                  {ln.text}
                                </span>
                              ) : (
                                <span>{ln.text}</span>
                              )}
                            </div>
                          ))}
                        </div>
                      ))}
                      {hiddenCount > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedScenes((prev) => ({ ...prev, [sc.id]: true }))
                          }
                          className="w-full py-1.5 border border-dashed border-[#363644] hover:border-white font-mono text-[10px] font-bold uppercase text-white/65 hover:text-white cursor-pointer"
                        >
                          Xem thêm {hiddenCount} cảnh quay nữa trong phần này
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {allowInsertIntoActiveProject && (
                <div className="text-[11px] text-white/60 leading-relaxed bg-[#141418] border border-[#363644] px-3 py-2">
                  Đang mở dự án <strong className="text-white">{activeProjectTitle || 'hiện tại'}</strong> — bạn có thể{' '}
                  <strong className="text-white">chèn tiếp các phân cảnh</strong> vào cuối, thay thế toàn bộ hoặc tạo dự án mới.
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t-2 border-[#363644] flex flex-wrap items-center justify-between gap-2 bg-[#141418]">
          <button
            onClick={preview ? () => setPreview(null) : onClose}
            className="btn-ink-outline px-4 h-[38px] font-mono text-[11px] font-bold uppercase tracking-[0.06em] cursor-pointer"
          >
            {preview ? 'Quay lại sửa' : 'Hủy'}
          </button>

          {preview ? (
            allowInsertIntoActiveProject ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => onImport(preview, 'new_project')}
                  className="btn-ink-outline px-3 h-[38px] font-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.04em] cursor-pointer"
                  title="Tạo một dự án riêng mới từ tệp này"
                >
                  Tạo dự án mới
                </button>
                <button
                  onClick={() => onImport(preview, 'replace')}
                  className="btn-ink-outline px-3 h-[38px] font-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.04em] text-amber-300 hover:text-amber-200 inline-flex items-center gap-1.5 cursor-pointer"
                  title="Thay thế toàn bộ phân cảnh trong dự án đang mở"
                >
                  <Replace className="w-3.5 h-3.5" />
                  Thay thế
                </button>
                <button
                  onClick={() => onImport(preview, 'append')}
                  className="btn-ink-solid px-4 h-[38px] font-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.04em] inline-flex items-center gap-1.5 cursor-pointer"
                  title="Chèn tiếp các phân cảnh mới vào cuối dự án đang mở"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  Chèn phân cảnh
                </button>
              </div>
            ) : (
              <button
                onClick={() => onImport(preview, 'new_project')}
                className="btn-ink-solid px-5 h-[38px] font-mono text-[11px] font-bold uppercase tracking-[0.06em] cursor-pointer"
              >
                Tạo bảng phân cảnh
              </button>
            )
          ) : (
            <button
              onClick={handleReview}
              disabled={!rawText.trim()}
              className="btn-ink-solid px-5 h-[38px] font-mono text-[11px] font-bold uppercase tracking-[0.06em] disabled:opacity-40 cursor-pointer"
            >
              Xem trước
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
