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
  { id: 'character', label: 'Nhân vật', icon: <UserRound className="w-4 h-4" /> },
  { id: 'location', label: 'Bối cảnh', icon: <MapPin className="w-4 h-4" /> },
  { id: 'prop', label: 'Đạo cụ', icon: <Package className="w-4 h-4" /> },
  { id: 'vehicle', label: 'Phương tiện', icon: <Car className="w-4 h-4" /> },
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

  // Auto-detect characters & props appearing in shots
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
    <div className="flex-1 overflow-y-auto studio-scroll bg-white">
      {/* Cover Header (matching screenshot 9!) */}
      <div className={`relative bg-gradient-to-br ${coverCss} border-b border-black/[0.06] px-6 py-10 sm:py-12`}>
        <div className="max-w-3xl mx-auto">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-[11px] font-bold tracking-wider uppercase text-violet-700 mb-2">
                Story Bible
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold text-[#14171A] tracking-tight">
                {project.title || 'Chưa có tiêu đề'}
              </h1>
              <p className="text-sm text-neutral-600 mt-1.5">
                Thế giới câu chuyện, nhân vật và bối cảnh tập trung tại một nơi.
              </p>
            </div>
            <div className="relative shrink-0">
              <button
                onClick={() => setShowCoverPicker((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white/90 hover:bg-white border border-black/10 rounded-lg shadow-sm whitespace-nowrap"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                Đổi ảnh bìa
              </button>
              {showCoverPicker && (
                <div className="absolute right-0 top-10 bg-white rounded-xl border border-black/10 shadow-xl p-2 flex gap-2 z-20">
                  {COVER_STYLES.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => {
                        onUpdateProject((p) => ({ ...p, coverStyle: c.id }));
                        setShowCoverPicker(false);
                      }}
                      className={`w-10 h-10 rounded-lg bg-gradient-to-br ${c.css} border ${
                        project.coverStyle === c.id ? 'ring-2 ring-violet-600 border-white' : 'border-black/10'
                      }`}
                      title={c.label}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-3xl mx-auto px-6 py-8 space-y-8">
        {/* Synopsis */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold tracking-wider uppercase text-neutral-500">
              Tóm tắt cốt truyện
            </h2>
            <span className="text-[11px] text-neutral-400">
              {project.synopsis.length} ký tự
            </span>
          </div>
          <textarea
            rows={4}
            value={project.synopsis}
            onChange={(e) => onUpdateProject((p) => ({ ...p, synopsis: e.target.value }))}
            placeholder="Viết tóm tắt ngắn về câu chuyện, thông điệp, nhân vật chính..."
            className="w-full px-4 py-3 text-sm text-neutral-800 leading-relaxed bg-white border border-black/10 focus:border-violet-400 focus:ring-2 focus:ring-violet-500/15 rounded-xl outline-none resize-y"
          />
        </section>

        {/* Cast, Locations, Props */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-1 p-1 bg-neutral-100 rounded-xl overflow-x-auto">
              <button
                onClick={() => setActiveKind('all')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
                  activeKind === 'all' ? 'bg-white text-[#14171A] shadow-sm' : 'text-neutral-600'
                }`}
              >
                Tất cả ({project.bibleEntries.length})
              </button>
              {KIND_META.map((k) => (
                <button
                  key={k.id}
                  onClick={() => setActiveKind(k.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
                    activeKind === k.id ? 'bg-white text-[#14171A] shadow-sm' : 'text-neutral-600'
                  }`}
                >
                  {k.label}
                </button>
              ))}
            </div>

            <button
              onClick={() => setAddingEntry(activeKind === 'all' ? 'character' : activeKind)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#14171A] text-white hover:bg-neutral-800 rounded-xl transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Thêm hồ sơ
            </button>
          </div>

          {addingEntry && (
            <div className="p-4 rounded-xl bg-neutral-50 border border-black/10 space-y-3">
              <div className="flex items-center gap-2 flex-wrap">
                {KIND_META.map((k) => (
                  <button
                    key={k.id}
                    onClick={() => setAddingEntry(k.id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-lg font-medium ${
                      addingEntry === k.id
                        ? 'bg-[#14171A] text-white'
                        : 'bg-white border border-black/10 text-neutral-700'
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
                  placeholder="Tên (vd: Alex, Quán cà phê...)"
                  className="px-3 py-2 text-sm bg-white border border-black/10 rounded-lg outline-none"
                />
                <input
                  type="text"
                  value={draftRole}
                  onChange={(e) => setDraftRole(e.target.value)}
                  placeholder="Vai trò (vd: Nhân vật chính)"
                  className="px-3 py-2 text-sm bg-white border border-black/10 rounded-lg outline-none"
                />
              </div>
              {addingEntry === 'character' && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  <span className="text-xs text-neutral-500 shrink-0">Mẫu vector:</span>
                  {CHARACTER_CATALOG.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => setDraftCharId(c.id)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium shrink-0 ${
                        draftCharId === c.id
                          ? 'bg-violet-600 text-white'
                          : 'bg-white border border-black/10 text-neutral-700'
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
                className="w-full px-3 py-2 text-sm bg-white border border-black/10 rounded-lg outline-none resize-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setAddingEntry(null)}
                  className="px-3.5 py-1.5 text-xs font-medium text-neutral-600 hover:bg-neutral-200 rounded-lg"
                >
                  Hủy
                </button>
                <button
                  onClick={handleSaveEntry}
                  className="px-4 py-1.5 text-xs font-semibold bg-[#14171A] text-white rounded-lg"
                >
                  Lưu hồ sơ
                </button>
              </div>
            </div>
          )}

          {filteredEntries.length === 0 ? (
            <div className="py-12 text-center text-sm text-neutral-400">
              Chưa có nhân vật, bối cảnh, đạo cụ hoặc phương tiện nào.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filteredEntries.map((entry) => {
                const count = usedCounts.get(entry.name.toLowerCase()) || 0;
                return (
                  <div
                    key={entry.id}
                    className="flex gap-3 p-4 rounded-xl border border-black/[0.08] bg-white hover:border-black/20 transition-colors"
                  >
                    <div className="w-16 h-20 rounded-lg bg-neutral-50 border border-black/[0.06] flex items-center justify-center p-1 shrink-0 overflow-hidden">
                      {entry.characterId ? (
                        <VectorCharacter
                          characterId={entry.characterId}
                          expression="happy"
                          className="w-full h-full"
                        />
                      ) : entry.propId ? (
                        <VectorPropSvg propId={entry.propId} className="w-full h-full" />
                      ) : (
                        <span className="text-neutral-400">
                          {KIND_META.find((k) => k.id === entry.kind)?.icon}
                        </span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-bold text-[#14171A]">{entry.name}</h3>
                          <div className="text-[11px] text-neutral-500">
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
                          className="p-1 text-neutral-400 hover:text-red-500 rounded"
                          title="Xóa"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {entry.description && (
                        <p className="text-xs text-neutral-600 mt-1.5 leading-relaxed">
                          {entry.description}
                        </p>
                      )}
                      {count > 0 && (
                        <div className="text-[11px] text-violet-700 font-medium mt-1.5 font-mono tabular-nums">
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
