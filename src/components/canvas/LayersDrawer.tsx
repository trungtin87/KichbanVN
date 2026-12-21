import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpToLine,
  ArrowDownToLine,
  Check,
  Eye,
  EyeOff,
  GripVertical,
  Group,
  Lock,
  Pencil,
  Trash2,
  Ungroup,
  Unlock,
  X,
} from 'lucide-react';
import { CanvasElement } from '../../types/storyboard';
import { ElementVisual } from '../vector/ElementRenderer';

interface LayersDrawerProps {
  elements: CanvasElement[];
  selectedIds: string[];
  lookStroke: string;
  onSelectElement: (id: string, toggleMulti: boolean) => void;
  onMoveLayer: (id: string, dir: 'up' | 'down' | 'front' | 'back') => void;
  onReorderLayer?: (sourceId: string, targetId: string, place: 'above' | 'below') => void;
  onToggleHidden: (id: string) => void;
  onToggleLocked: (id: string) => void;
  onRenameElement: (id: string, name: string) => void;
  onDeleteElement: (id: string) => void;
  onGroupSelected: () => void;
  onUngroupSelected: () => void;
  onContextMenuLayer?: (e: React.MouseEvent, el: CanvasElement) => void;
  onClose: () => void;
  docked?: boolean;
}

export const LayersDrawer: React.FC<LayersDrawerProps> = React.memo(
  ({
    elements,
    selectedIds,
    lookStroke,
    onSelectElement,
    onMoveLayer,
    onReorderLayer,
    onToggleHidden,
    onToggleLocked,
    onRenameElement,
    onDeleteElement,
    onGroupSelected,
    onUngroupSelected,
    onContextMenuLayer,
    onClose,
    docked = false,
  }) => {
    const [renamingId, setRenamingId] = useState<string | null>(null);
    const [renameValue, setRenameValue] = useState('');
    const [dragId, setDragId] = useState<string | null>(null);
    const [dropHint, setDropHint] = useState<{ targetId: string; place: 'above' | 'below' } | null>(null);

    const selectedSet = new Set(selectedIds);
    const hasGroupInSelection = elements.some((el) => selectedSet.has(el.id) && Boolean(el.groupId));

    const commitRename = (id: string) => {
      const trimmed = renameValue.trim();
      if (trimmed) {
        onRenameElement(id, trimmed);
      }
      setRenamingId(null);
    };

    const clearDrag = () => {
      setDragId(null);
      setDropHint(null);
    };

    return (
      <div
        className={
          docked
            ? 'h-full flex-1 min-h-0 flex flex-col px-2.5 pt-2.5 pb-3 text-white'
            : 'pointer-events-auto bg-[#181820] border-t-2 border-[#363644] shadow-[0_-6px_0_rgba(0,0,0,0.45)] px-4 pt-2 pb-4 max-h-full h-full flex flex-col text-white'
        }
      >
        {!docked && <div className="w-10 h-1 bg-white/25 mx-auto mb-2.5 shrink-0" />}
        <div className="flex items-center justify-between gap-2 mb-2 shrink-0 flex-wrap">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.05em] text-white truncate">
              Thành phần & Lớp ({elements.length})
            </span>
            {selectedIds.length >= 2 && (
              <button
                onClick={onGroupSelected}
                className="px-2 py-0.5 border border-[#363644] bg-[#1c1c24] hover:border-white font-mono text-[10px] font-bold uppercase inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Group className="w-3 h-3" />
                Nhóm ({selectedIds.length})
              </button>
            )}
            {hasGroupInSelection && (
              <button
                onClick={onUngroupSelected}
                className="px-2 py-0.5 border border-[#363644] bg-[#1c1c24] hover:border-white font-mono text-[10px] font-bold uppercase inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Ungroup className="w-3 h-3" />
                Bỏ nhóm
              </button>
            )}
          </div>
          {!docked && (
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center border border-[#363644] bg-[#1c1c24] hover:bg-white hover:text-[#121214] text-white/80 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {elements.length > 1 && onReorderLayer && (
          <div className="hidden md:block text-[10px] text-white/40 mb-1.5 shrink-0">
            Kéo biểu tượng ⋮⋮ để đổi thứ tự lớp · Nhấp chuột phải để mở menu
          </div>
        )}

        {elements.length === 0 ? (
          <div className="py-8 text-center text-xs text-white/45">
            Khung hình chưa có thành phần nào.
          </div>
        ) : (
          <div className="flex-1 min-h-0 overflow-y-auto studio-scroll divide-y divide-[#2e2e38]">
            {[...elements].reverse().map((el) => {
              const isSel = selectedSet.has(el.id);
              const isRenaming = renamingId === el.id;
              const isDragging = dragId === el.id;
              const dropAbove = dropHint?.targetId === el.id && dropHint.place === 'above';
              const dropBelow = dropHint?.targetId === el.id && dropHint.place === 'below';
              return (
                <div
                  key={el.id}
                  draggable={Boolean(onReorderLayer) && !isRenaming}
                  onDragStart={(e) => {
                    if (!onReorderLayer) return;
                    setDragId(el.id);
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/plain', el.id);
                  }}
                  onDragOver={(e) => {
                    if (!onReorderLayer || !dragId || dragId === el.id) return;
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    const rect = e.currentTarget.getBoundingClientRect();
                    const place: 'above' | 'below' =
                      e.clientY - rect.top < rect.height / 2 ? 'above' : 'below';
                    setDropHint((prev) =>
                      prev?.targetId === el.id && prev.place === place ? prev : { targetId: el.id, place }
                    );
                  }}
                  onDragLeave={() => {
                    setDropHint((prev) => (prev?.targetId === el.id ? null : prev));
                  }}
                  onDrop={(e) => {
                    if (!onReorderLayer) return;
                    e.preventDefault();
                    const sourceId = dragId || e.dataTransfer.getData('text/plain');
                    const rect = e.currentTarget.getBoundingClientRect();
                    const place: 'above' | 'below' =
                      e.clientY - rect.top < rect.height / 2 ? 'above' : 'below';
                    if (sourceId && sourceId !== el.id) {
                      onReorderLayer(sourceId, el.id, place);
                    }
                    clearDrag();
                  }}
                  onDragEnd={clearDrag}
                  onContextMenu={(e) => {
                    if (!onContextMenuLayer) return;
                    e.preventDefault();
                    e.stopPropagation();
                    onContextMenuLayer(e, el);
                  }}
                  onClick={(e) => onSelectElement(el.id, e.shiftKey || e.metaKey || e.ctrlKey)}
                  className={`relative flex items-center gap-1.5 py-2 px-1.5 cursor-pointer border transition-colors ${
                    isSel ? 'bg-[#252530] border-white' : 'border-transparent hover:bg-[#1f1f26]'
                  } ${isDragging ? 'opacity-40' : ''} ${el.hidden ? 'opacity-55' : ''}`}
                >
                  {dropAbove && (
                    <div className="absolute -top-[1px] inset-x-0 h-[2px] bg-sky-400 z-10 pointer-events-none" />
                  )}
                  {dropBelow && (
                    <div className="absolute -bottom-[1px] inset-x-0 h-[2px] bg-sky-400 z-10 pointer-events-none" />
                  )}

                  {onReorderLayer && (
                    <span
                      className="hidden md:flex items-center text-white/30 hover:text-white/70 cursor-grab active:cursor-grabbing shrink-0"
                      title="Kéo để sắp xếp thứ tự lớp"
                    >
                      <GripVertical className="w-3.5 h-3.5" />
                    </span>
                  )}

                  {/* Multi-select checkbox */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectElement(el.id, true);
                    }}
                    title="Chọn nhiều lớp cùng lúc"
                    className={`w-4 h-4 border flex items-center justify-center shrink-0 cursor-pointer ${
                      isSel ? 'bg-white border-white text-[#121214]' : 'border-[#444455] bg-[#121214]'
                    }`}
                  >
                    {isSel && <Check className="w-3 h-3 stroke-[3]" />}
                  </button>

                  <div className="w-8 h-8 border border-white/80 bg-white flex items-center justify-center p-0.5 shrink-0 overflow-hidden">
                    <ElementVisual element={el} strokeColor={lookStroke} />
                  </div>

                  <div className="flex-1 min-w-0">
                    {isRenaming ? (
                      <input
                        autoFocus
                        value={renameValue}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => setRenameValue(e.target.value)}
                        onBlur={() => commitRename(el.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitRename(el.id);
                          if (e.key === 'Escape') setRenamingId(null);
                        }}
                        className="w-full px-1.5 py-0.5 bg-[#121214] border border-white text-xs text-white outline-none"
                      />
                    ) : (
                      <div
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          setRenamingId(el.id);
                          setRenameValue(el.name);
                        }}
                        className="flex items-center gap-1 min-w-0"
                      >
                        <span className="text-xs font-semibold text-white truncate">{el.name}</span>
                        {el.groupId && (
                          <span className="px-1 py-0.2 bg-sky-500/20 border border-sky-400/40 text-sky-300 font-mono text-[8px] shrink-0">
                            NHÓM
                          </span>
                        )}
                      </div>
                    )}
                    <div className="text-[10px] text-white/45 font-mono tabular-nums">
                      {Math.round(el.width)} × {Math.round(el.height)}
                      {(el.opacity ?? 1) < 1 ? ` · ${Math.round((el.opacity ?? 1) * 100)}%` : ''}
                    </div>
                  </div>

                  <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                    {!docked && (
                      <button
                        onClick={() => {
                          setRenamingId(el.id);
                          setRenameValue(el.name);
                        }}
                        title="Đổi tên lớp"
                        className="hidden sm:flex w-7 h-7 items-center justify-center text-white/60 hover:bg-white/10 hover:text-white cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                    )}
                    {!docked && (
                      <button
                        onClick={() => onMoveLayer(el.id, 'front')}
                        title="Lên trên cùng"
                        className="hidden sm:flex w-7 h-7 items-center justify-center text-white/75 hover:bg-white/10 hover:text-white cursor-pointer"
                      >
                        <ArrowUpToLine className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      onClick={() => onMoveLayer(el.id, 'up')}
                      title="Đưa lên 1 lớp (])"
                      className={`${docked ? 'w-6 h-6' : 'w-7 h-7'} flex items-center justify-center text-white/75 hover:bg-white/10 hover:text-white cursor-pointer`}
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => onMoveLayer(el.id, 'down')}
                      title="Đưa xuống 1 lớp ([)"
                      className={`${docked ? 'w-6 h-6' : 'w-7 h-7'} flex items-center justify-center text-white/75 hover:bg-white/10 hover:text-white cursor-pointer`}
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    {!docked && (
                      <button
                        onClick={() => onMoveLayer(el.id, 'back')}
                        title="Xuống dưới cùng"
                        className="hidden sm:flex w-7 h-7 items-center justify-center text-white/75 hover:bg-white/10 hover:text-white cursor-pointer"
                      >
                        <ArrowDownToLine className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      onClick={() => onToggleHidden(el.id)}
                      title={el.hidden ? 'Hiện lớp' : 'Ẩn lớp (Alt+H)'}
                      className={`${docked ? 'w-6 h-6' : 'w-7 h-7'} flex items-center justify-center text-white/75 hover:bg-white/10 hover:text-white cursor-pointer`}
                    >
                      {el.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      onClick={() => onToggleLocked(el.id)}
                      title={el.locked ? 'Mở khóa (Ctrl+L)' : 'Khóa vị trí (Ctrl+L)'}
                      className={`${docked ? 'w-6 h-6' : 'w-7 h-7'} flex items-center justify-center text-white/75 hover:bg-white/10 hover:text-white cursor-pointer`}
                    >
                      {el.locked ? <Lock className="w-3.5 h-3.5 text-amber-400" /> : <Unlock className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      onClick={() => onDeleteElement(el.id)}
                      title="Xóa lớp (Del)"
                      className={`${docked ? 'w-6 h-6' : 'w-7 h-7'} flex items-center justify-center text-white/75 hover:bg-red-500/20 hover:text-red-400 cursor-pointer`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }
);
LayersDrawer.displayName = 'LayersDrawer';
