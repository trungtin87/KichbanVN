import React, { useMemo, useState } from 'react';
import { Image as ImageIcon, MapPin, Package, Plus, Trash2, UserRound, Car } from 'lucide-react';
import {
  BibleEntry,
  BibleEntryKind,
  CharacterId,
  Project,
} from '../../types/storyboard';
import { COVER_STYLES, createId } from '../../data/presets';
import { CHARACTER_CATALOG, VectorCharacter } from '../vector/VectorCharacter';
import { VectorPropSvg } from '../vector/VectorAssets';

interface StoryBibleViewProps {
  project: Project;
  onUpdateProject: (updater: (project: Project) => Project) => void;
}

const KIND_META: { id: BibleEntryKind; label: string; icon: React.ReactNode }[] = [
  { id: 'character', label: 'Nhân vật', icon: <UserRound className="w-3.5 h-3.5" /> },
  { id: 'location', label: 'Bối cảnh', icon: <MapPin className="w-3.5 h-3.5" /> },
  { id: 'prop', label: 'Đạo cụ', icon: <Package className="w-3.5 h-3.5" /> },
  { id: 'vehicle', label: 'Phương tiện', icon: <Car className="w-3.5 h-3.5" /> },
];

export const StoryBibleView: React.FC<StoryBibleViewProps> = ({
  project,
  onUpdateProject,
}) => {
  const [showCoverPicker, setShowCoverPicker] = useState(false);
  const [activeKind, setActiveKind] = useState<'all' | BibleEntryKind>('all');
  const [addingEntry, setAddingEntry] = useState<BibleEntryKind | null>(null);
  const [draftName, setDraftName] = useState('');
  const [draftRole, setDraftRole] = useState('');
  const [draftDesc, setDraftDesc] = useState('');
  const [draftCharId, setDraftCharId] = useState<CharacterId>('jim');

  const coverCss =
    COVER_STYLES.find((c) => c.id === project.coverStyle)?.css || COVER_STYLES[0].css;

  const usedCounts = useMemo(() => {
    const map = new Map<string, number>();
    project.shots.forEach((sh) => {
      sh.elements.forEach((el) => {
        const key = el.name.toLowerCase();
        map.set(key, (map.get(key) || 0) + 1);
      });
    });
    return map;
  }, [project.shots]);

  const filteredEntries =
    activeKind === 'all'
      ? project.bibleEntries
      : project.bibleEntries.filter((e) => e.kind === activeKind);

  const handleSaveEntry = () => {
    if (!draftName.trim() || !addingEntry) return;
    const entry: BibleEntry = {
      id: createId('bible'),
      kind: addingEntry,
      name: draftName.trim(),
      role: draftRole.trim(),
      description: draftDesc.trim(),
      characterId: addingEntry === 'character' ? draftCharId : undefined,
    };
    onUpdateProject((p) => ({
      ...p,
      bibleEntries: [...p.bibleEntries, entry],
    }));
    setDraftName('');
    setDraftRole('');
    setDraftDesc('');
    setAddingEntry(null);
  };

  return (
    <div className="flex-1 overflow-y-auto studio-scroll ledger-grid">
      <div className="max-w-[1080px] mx-auto px-3.5 sm:px-10 lg:px-12 py-5 sm:py-10 pb-20 space-y-7 sm:space-y-10">
        {/* Cover Header Card */}
        <section
          className={`relative bg-gradient-to-br ${coverCss} border-[1.5px] border-[#1B1814] shadow-[4px_4px_0_#1B1814] px-4 sm:px-8 py-5 sm:py-9`}
        >
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="min-w-0">
              <div className="font-mono text-[11px] font-bold tracking-[0.14em] uppercase text-[#B23A22] mb-2">
                Hồ sơ câu chuyện
              </div>
              <h1 className="font-serif text-3xl sm:text-[2.75rem] font-normal text-[#1B1814] leading-[1.0] tracking-[-0.03em]">
                {project.title || 'Chưa có tiêu đề'}
              </h1>
              <p className="text-sm text-[#1B1814]/75 mt-2 max-w-xl leading-relaxed">
                Thế giới câu chuyện, nhân vật và bối cảnh tập trung tại một nơi.
              </p>
            </div>
            <div className="relative shrink-0">
              <button
                onClick={() => setShowCoverPicker((v) => !v)}
                className="btn-ink-outline inline-flex items-center gap-1.5 px-3.5 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.06em] whitespace-nowrap cursor-pointer"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                Đổi bìa
              </button>
              {showCoverPicker && (
                <div className="absolute right-0 top-11 bg-white border-[1.5px] border-[#1B1814] shadow-[4px_4px_0_#1B1814] p-2 flex gap-2 z-20">
                  {COVER_STYLES.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => {
                        onUpdateProject((p) => ({ ...p, coverStyle: c.id }));
                        setShowCoverPicker(false);
                      }}
                      className={`w-9 h-9 bg-gradient-to-br ${c.css} border-[1.5px] cursor-pointer ${
                        project.coverStyle === c.id ? 'border-[#B23A22] shadow-[2px_2px_0_#B23A22]' : 'border-[#1B1814]/30'
                      }`}
                      title={c.label}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Synopsis */}
        <section className="space-y-3">
          <div className="flex items-center justify-between border-b-2 border-[#1B1814] pb-2">
            <h2 className="font-mono text-xs font-bold tracking-[0.12em] uppercase text-[#1B1814]">
              Tóm tắt cốt truyện
            </h2>
            <span className="font-mono text-[11px] text-[#1B1814]/55 tabular-nums">
              {project.synopsis.length} ký tự
            </span>
          </div>
          <textarea
            rows={4}
            value={project.synopsis}
            onChange={(e) => onUpdateProject((p) => ({ ...p, synopsis: e.target.value }))}
            placeholder="Viết tóm tắt ngắn về câu chuyện, thông điệp, nhân vật chính..."
            className="w-full px-5 py-4 font-serif text-[1.1rem] text-[#1B1814] leading-relaxed bg-white border-[1.5px] border-[#1B1814] shadow-[3px_3px_0_rgba(27,24,20,0.12)] focus:border-[#B23A22] outline-none resize-y placeholder:text-[#1B1814]/35"
          />
        </section>

        {/* Cast, Locations, Props */}
        <section className="space-y-5">
          <div className="flex items-center justify-between gap-3 sm:gap-4 flex-wrap border-b-2 border-[#1B1814] pb-3">
            <div className="flex items-center bg-white border-[1.5px] border-[#1B1814] max-w-full overflow-x-auto studio-scroll">
              <button
                onClick={() => setActiveKind('all')}
                className={`px-3.5 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.06em] whitespace-nowrap transition-colors cursor-pointer ${
                  activeKind === 'all' ? 'bg-[#1B1814] text-white' : 'text-[#1B1814] hover:bg-[#F2EFE9]'
                }`}
              >
                Tất cả ({project.bibleEntries.length})
              </button>
              {KIND_META.map((k) => (
                <button
                  key={k.id}
                  onClick={() => setActiveKind(k.id)}
                  className={`px-3.5 py-2 border-l border-[#1B1814]/20 font-mono text-[11px] font-bold uppercase tracking-[0.06em] whitespace-nowrap transition-colors cursor-pointer ${
                    activeKind === k.id ? 'bg-[#1B1814] text-white' : 'text-[#1B1814] hover:bg-[#F2EFE9]'
                  }`}
                >
                  {k.label}
                </button>
              ))}
            </div>

            <button
              onClick={() => setAddingEntry(activeKind === 'all' ? 'character' : activeKind)}
              className="btn-ink-solid inline-flex items-center gap-1.5 px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.06em] whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              Thêm hồ sơ
            </button>
          </div>

          {addingEntry && (
            <div className="p-5 bg-white border-[1.5px] border-[#1B1814] shadow-[4px_4px_0_#1B1814] space-y-4">
              <div className="flex items-center gap-2 flex-wrap">
                {KIND_META.map((k) => (
                  <button
                    key={k.id}
                    onClick={() => setAddingEntry(k.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#1B1814] font-mono text-[11px] font-bold uppercase tracking-[0.05em] cursor-pointer ${
                      addingEntry === k.id
                        ? 'bg-[#B23A22] text-white'
                        : 'bg-[#F2EFE9] text-[#1B1814] hover:bg-[#E7E2D8]'
                    }`}
                  >
                    {k.icon}
                    {k.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  placeholder="Tên (ví dụ: Alex, Quán cà phê...)"
                  className="px-3.5 py-2 text-sm bg-white border border-[#1B1814] outline-none focus:border-[#B23A22]"
                />
                <input
                  type="text"
                  value={draftRole}
                  onChange={(e) => setDraftRole(e.target.value)}
                  placeholder="Vai trò (ví dụ: Nhân vật chính)"
                  className="px-3.5 py-2 text-sm bg-white border border-[#1B1814] outline-none focus:border-[#B23A22]"
                />
              </div>
              {addingEntry === 'character' && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#1B1814]/65 shrink-0">
                    Mẫu nhân vật:
                  </span>
                  {CHARACTER_CATALOG.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => setDraftCharId(c.id)}
                      className={`px-2.5 py-1 border border-[#1B1814] font-mono text-[11px] font-bold shrink-0 cursor-pointer ${
                        draftCharId === c.id
                          ? 'bg-[#1B1814] text-white'
                          : 'bg-white text-[#1B1814] hover:bg-[#F2EFE9]'
                      }`}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              )}
              <textarea
                rows={2}
                value={draftDesc}
                onChange={(e) => setDraftDesc(e.target.value)}
                placeholder="Mô tả ngoại hình, tính cách, không khí..."
                className="w-full px-3.5 py-2 text-sm bg-white border border-[#1B1814] outline-none focus:border-[#B23A22] resize-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setAddingEntry(null)}
                  className="btn-ink-outline px-4 py-1.5 font-mono text-[11px] font-bold uppercase cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  onClick={handleSaveEntry}
                  className="btn-ink-solid px-4 py-1.5 font-mono text-[11px] font-bold uppercase cursor-pointer"
                >
                  Lưu hồ sơ
                </button>
              </div>
            </div>
          )}

          {filteredEntries.length === 0 ? (
            <div className="border-[1.5px] border-dashed border-[#1B1814]/35 bg-white py-12 text-center font-mono text-xs uppercase tracking-[0.08em] text-[#1B1814]/55">
              Chưa có nhân vật, bối cảnh, đạo cụ hoặc phương tiện nào.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filteredEntries.map((entry) => {
                const count = usedCounts.get(entry.name.toLowerCase()) || 0;
                return (
                  <div
                    key={entry.id}
                    className="flex gap-4 p-4 border-[1.5px] border-[#1B1814] bg-white shadow-[3px_3px_0_rgba(27,24,20,0.15)]"
                  >
                    <div className="w-20 h-24 bg-[#F2EFE9] border border-[#1B1814] flex items-center justify-center p-1.5 shrink-0 overflow-hidden">
                      {entry.characterId ? (
                        <VectorCharacter
                          characterId={entry.characterId}
                          expression="happy"
                          className="w-full h-full"
                        />
                      ) : entry.propId ? (
                        <VectorPropSvg propId={entry.propId} className="w-full h-full" />
                      ) : (
                        <span className="text-[#1B1814]/55">
                          {KIND_META.find((k) => k.id === entry.kind)?.icon}
                        </span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-serif text-lg font-semibold text-[#1B1814] leading-tight">
                            {entry.name}
                          </h3>
                          <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#1B1814]/60 mt-0.5">
                            {KIND_META.find((k) => k.id === entry.kind)?.label}
                            {entry.role ? ` · ${entry.role}` : ''}
                          </div>
                        </div>
                        <button
                          onClick={() =>
                            onUpdateProject((p) => ({
                              ...p,
                              bibleEntries: p.bibleEntries.filter((x) => x.id !== entry.id),
                            }))
                          }
                          className="p-1 text-[#1B1814]/35 hover:text-[#B23A22] cursor-pointer"
                          title="Xóa"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {entry.description && (
                        <p className="text-xs text-[#1B1814]/75 mt-2 leading-relaxed">
                          {entry.description}
                        </p>
                      )}
                      {count > 0 && (
                        <div className="font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-[#B23A22] mt-2 tabular-nums">
                          Xuất hiện {count} lần trong bảng cảnh
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
