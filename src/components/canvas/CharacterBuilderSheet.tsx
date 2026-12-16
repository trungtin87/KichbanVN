import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Download, Heart, Search, X } from 'lucide-react';
import {
  CharacterElement,
  CharacterParts,
  CharacterPartTab,
} from '../../types/storyboard';
import {
  CHARACTER_PART_TABS,
  resolveCharacterParts,
} from '../../data/characterParts';
import { PartThumbnail } from '../vector/characterPaths';
import { exportCharacterRigTemplateSvg } from '../../utils/vectorExport';

const FAVORITES_KEY = 'inkboard_part_favs_v1';

function loadFavorites(): string[] {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

interface CharacterBuilderSheetProps {
  character: CharacterElement;
  onUpdateParts: (nextParts: CharacterParts) => void;
  onClose: () => void;
}

/** Crisp inline SVG icons for the 8-tab character builder */
const TabIcon: React.FC<{ tab: CharacterPartTab; active: boolean }> = ({ tab, active }) => {
  const c = active ? '#121214' : '#E4E4EA';
  switch (tab) {
    case 'hair':
      return (
        <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 11 C9 6, 19 6, 19 11 C19 15, 17 18, 14 18 C11 18, 9 15, 9 11 Z" />
          <path d="M9 11 C6 13, 5 18, 7 23 C8 22, 9 20, 9 18" />
          <path d="M19 11 C22 13, 23 18, 21 23 C20 22, 19 20, 19 18" />
          <path d="M9 10 Q14 8 19 10" />
        </svg>
      );
    case 'face':
      return (
        <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="14" cy="14" r="9.5" />
          <path d="M9.5 11.5 Q10.8 9.5 12 11.5" />
          <path d="M16 11.5 Q17.2 9.5 18.5 11.5" />
          <path d="M9 16.5 Q14 21 19 16.5 Z" />
          <line x1="11.5" y1="17" x2="11.5" y2="18.8" />
          <line x1="14" y1="17" x2="14" y2="19.3" />
          <line x1="16.5" y1="17" x2="16.5" y2="18.8" />
        </svg>
      );
    case 'top':
      return (
        <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 6 L11.5 5 Q14 7.5 16.5 5 L19 6 L24 9.5 L21.5 13.5 L19 12 L19 22.5 L9 22.5 L9 12 L6.5 13.5 L4 9.5 Z" />
        </svg>
      );
    case 'arms':
      return (
        <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 9 C5 10, 4 14, 7 16 L18 16 C21 16, 23 14, 21 12" />
          <path d="M20 9 C23 10, 24 14, 21 18 L10 18 C7 18, 5 16, 7 14" />
          <path d="M8 9 L12 12 M20 9 L16 12" />
        </svg>
      );
    case 'legs':
      return (
        <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10 6 L16 6 L19 13 L15 21 L12 20 L14 14 L10 13 L7 19 L4 18 L7 11 Z" />
          <line x1="14" y1="21" x2="18.5" y2="21.5" />
          <line x1="4" y1="18" x2="7.5" y2="21" />
        </svg>
      );
    case 'wrinkles':
      return (
        <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="14" cy="14" r="9" />
          <path d="M10 8.8 Q14 7.8 18 8.8" />
          <path d="M10.5 11 Q14 10.2 17.5 11" />
          <circle cx="10.8" cy="14" r="0.8" fill={c} />
          <circle cx="17.2" cy="14" r="0.8" fill={c} />
          <path d="M11 18.5 Q14 17 17 18.5" />
        </svg>
      );
    case 'facialHair':
      return (
        <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 15.5 C5 18, 9 18, 12 15.5 C13 14.5, 13.5 13, 14 13 C14.5 13, 15 14.5, 16 15.5 C19 18, 23 18, 24 15.5 C22 14.5, 20 12, 17 12.5 C15.5 12.8, 14.6 13.4, 14 13 C13.4 13.4, 12.5 12.8, 11 12.5 C8 12, 6 14.5, 4 15.5 Z" />
        </svg>
      );
    case 'glasses':
      return (
        <svg viewBox="0 0 28 28" className="w-6 h-6" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="11" width="8.5" height="6.5" rx="2" />
          <rect x="15.5" y="11" width="8.5" height="6.5" rx="2" />
          <line x1="12.5" y1="13.5" x2="15.5" y2="13.5" />
          <line x1="4" y1="12.5" x2="2" y2="11" />
          <line x1="24" y1="12.5" x2="26" y2="11" />
        </svg>
      );
  }
};

export const CharacterBuilderSheet: React.FC<CharacterBuilderSheetProps> = ({
  character,
  onUpdateParts,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<CharacterPartTab>('hair');
  const [filterByTab, setFilterByTab] = useState<Record<string, string>>({});
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [favorites, setFavorites] = useState<string[]>(loadFavorites);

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

  const tabConfig = useMemo(
    () => CHARACTER_PART_TABS.find((t) => t.id === activeTab) || CHARACTER_PART_TABS[0],
    [activeTab]
  );

  const activeFilter = filterByTab[activeTab] || 'all';
  const activeFilterLabel =
    tabConfig.filters.find((f) => f.id === activeFilter)?.label || 'Tất cả';

  const visibleItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tabConfig.items.filter((item) => {
      if (activeFilter !== 'all' && !item.categories.includes(activeFilter) && !q) {
        return false;
      }
      if (!q) return true;
      return (
        item.label.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        (item.keywords || []).some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [tabConfig, activeFilter, searchQuery]);

  const activePartId = currentParts[activeTab];
  const allowNone = activeTab !== 'top';

  const handleSelectPart = (partId: string) => {
    const next: CharacterParts = { ...currentParts, [activeTab]: partId };
    // Auto-sync dress legs when choosing a dress top
    if (activeTab === 'top' && (partId === 'dressBlack' || partId === 'dressWhite')) {
      next.legs = 'dressLegs';
    } else if (
      activeTab === 'top' &&
      partId !== 'dressBlack' &&
      partId !== 'dressWhite' &&
      currentParts.legs === 'dressLegs'
    ) {
      next.legs = 'standWhite';
    }
    onUpdateParts(next);
  };

  const toggleFavorite = (e: React.MouseEvent, tab: CharacterPartTab, id: string) => {
    e.stopPropagation();
    const key = `${tab}:${id}`;
    setFavorites((prev) => {
      const next = prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key];
      try {
        localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      return next;
    });
  };

  return (
    <div className="relative bg-[#181820] border-t-2 border-[#363644] shadow-[0_-6px_0_rgba(0,0,0,0.45)] shrink-0 z-40">
      {/* Radio filter popover */}
      {filterMenuOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setFilterMenuOpen(false)}
          />
          <div className="absolute left-4 right-4 bottom-full mb-2 max-w-sm mx-auto bg-[#141418] text-white border-2 border-[#363644] shadow-[4px_4px_0_#000000] overflow-hidden z-50">
            {tabConfig.filters.map((f, idx) => {
              const selected = activeFilter === f.id;
              return (
                <button
                  key={f.id}
                  onClick={() => {
                    setFilterByTab((prev) => ({ ...prev, [activeTab]: f.id }));
                    setFilterMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-4 py-3 font-mono text-xs font-bold uppercase tracking-[0.05em] transition-colors cursor-pointer ${
                    idx > 0 ? 'border-t border-[#2e2e38]' : ''
                  } ${selected ? 'bg-[#252530] text-white' : 'text-white/70 hover:bg-[#1f1f26] hover:text-white'}`}
                >
                  <span>{f.label}</span>
                  <span
                    className={`w-4 h-4 border-2 flex items-center justify-center ${
                      selected ? 'border-white' : 'border-white/35'
                    }`}
                  >
                    {selected && <span className="w-2 h-2 bg-white" />}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* Drag handle bar */}
      <div className="w-10 h-1 bg-white/25 mx-auto mt-2 mb-1.5" />

      {/* Category title + Style filter dropdown + Search + Close */}
      <div className="flex items-center justify-between gap-2 px-3.5 pb-2">
        <span className="font-mono text-xs font-bold uppercase tracking-[0.08em] text-white truncate">
          {tabConfig.label}
        </span>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => setFilterMenuOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 h-8 bg-[#1c1c24] hover:bg-[#252530] font-mono text-[11px] font-bold uppercase text-white/85 border-[1.5px] border-[#363644] whitespace-nowrap cursor-pointer shadow-[2px_2px_0_#000000]"
          >
            {activeFilterLabel}
            {filterMenuOpen ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>

          <button
            onClick={() => exportCharacterRigTemplateSvg(character)}
            className="w-8 h-8 flex items-center justify-center bg-[#1c1c24] text-white/80 hover:bg-[#252530] hover:text-white border-[1.5px] border-[#363644] transition-colors cursor-pointer shadow-[2px_2px_0_#000000]"
            title="Tải bộ mẫu thiết kế 4 góc và 8 lớp (.svg)"
          >
            <Download className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => {
              setSearchOpen((v) => !v);
              setSearchQuery('');
            }}
            className={`w-8 h-8 flex items-center justify-center border-[1.5px] transition-colors cursor-pointer shadow-[2px_2px_0_#000000] ${
              searchOpen
                ? 'bg-white text-[#121214] border-white'
                : 'bg-[#1c1c24] text-white/80 border-[#363644] hover:bg-[#252530] hover:text-white'
            }`}
            title="Tìm kiếm"
          >
            <Search className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center bg-[#1c1c24] border-[1.5px] border-[#363644] text-white/80 hover:bg-white hover:text-[#121214] transition-colors cursor-pointer shadow-[2px_2px_0_#000000]"
            title="Thu gọn"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Inline search input when toggled */}
      {searchOpen && (
        <div className="px-3.5 pb-2">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Tìm ${tabConfig.label.toLowerCase()}...`}
            className="w-full px-3 py-1.5 text-xs text-white placeholder:text-white/30 bg-[#121214] border-[1.5px] border-[#363644] outline-none focus:border-white"
          />
        </div>
      )}

      {/* Horizontal Scrollable Vector Part Picker (white tiles keep black-ink parts razor sharp) */}
      <div className="flex items-center gap-2.5 px-3.5 pb-3 overflow-x-auto studio-scroll snap-x">
        {allowNone && !searchQuery.trim() && (
          <button
            onClick={() => handleSelectPart('none')}
            className={`w-[72px] h-[72px] shrink-0 snap-start flex items-center justify-center font-mono text-[10px] font-bold uppercase border-2 transition-all cursor-pointer ${
              activePartId === 'none'
                ? 'bg-white border-white text-[#121214] shadow-[3px_3px_0_#000000]'
                : 'bg-[#1c1c24] border-[#363644] text-white/65 hover:border-white/70 hover:text-white'
            }`}
          >
            Không có
          </button>
        )}

        {visibleItems.map((item) => {
          const isSelected = activePartId === item.id;
          const isFav = favorites.includes(`${activeTab}:${item.id}`);
          return (
            <button
              key={item.id}
              onClick={() => handleSelectPart(item.id)}
              title={item.label}
              className={`relative w-[76px] h-[76px] shrink-0 snap-start p-1.5 flex items-center justify-center border-2 transition-all active:scale-95 cursor-pointer bg-[#F7F5F0] ${
                isSelected
                  ? 'border-white shadow-[3px_3px_0_#000000] ring-2 ring-white/40'
                  : 'border-[#363644] hover:border-white/80'
              }`}
            >
              <PartThumbnail tab={activeTab} partId={item.id} className="w-full h-full" />
              <span
                onClick={(e) => toggleFavorite(e, activeTab, item.id)}
                className="absolute top-1 right-1 w-5 h-5 bg-white border border-[#1B1814]/40 flex items-center justify-center"
              >
                <Heart
                  className={`w-2.5 h-2.5 ${
                    isFav ? 'fill-[#B23A22] text-[#B23A22]' : 'text-[#1B1814]/55'
                  }`}
                />
              </span>
            </button>
          );
        })}
      </div>

      {/* Bottom 8-Icon Category Bar */}
      <div className="border-t-2 border-[#363644] bg-[#141418] px-1.5 pt-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] flex items-center justify-between gap-0.5 overflow-x-auto studio-scroll">
        {CHARACTER_PART_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                setFilterMenuOpen(false);
                setSearchQuery('');
              }}
              title={tab.label}
              className={`flex flex-col items-center justify-center min-w-[44px] flex-1 py-1.5 border transition-colors cursor-pointer ${
                isActive
                  ? 'bg-white border-white shadow-[2px_2px_0_#000000]'
                  : 'border-transparent hover:bg-[#252530]'
              }`}
            >
              <TabIcon tab={tab.id} active={isActive} />
              <span
                className={`font-mono text-[9px] uppercase tracking-[0.04em] mt-0.5 leading-none whitespace-nowrap ${
                  isActive ? 'text-[#121214] font-bold' : 'text-white/60'
                }`}
              >
                {tab.id === 'facialHair'
                  ? 'Râu'
                  : tab.id === 'wrinkles'
                    ? 'Nhăn'
                    : tab.id === 'glasses'
                      ? 'Kính'
                      : tab.id === 'arms'
                        ? 'Tay'
                        : tab.id === 'legs'
                          ? 'Chân'
                          : tab.id === 'top'
                            ? 'Áo'
                            : tab.id === 'face'
                              ? 'Mặt'
                              : 'Tóc'}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
