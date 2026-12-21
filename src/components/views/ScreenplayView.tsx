import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookMarked,
  Check,
  Download,
  FileDown,
  FileText,
  FileUp,
  Hash,
  ListTree,
  Plus,
  Printer,
  RefreshCw,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  Project,
  Scene,
  ScreenplayBlock,
  ScreenplayElementType,
  Shot,
} from '../../types/storyboard';
import {
  CHARACTER_EXTENSION_SUGGESTIONS,
  SCENE_PREFIX_SUGGESTIONS,
  SCREENPLAY_ELEMENT_META,
  SCREENPLAY_ELEMENT_ORDER,
  ScreenplaySuggestion,
  TIME_OF_DAY_SUGGESTIONS,
  TRANSITION_SUGGESTIONS,
  buildScreenplayFromProject,
  computeScreenplayStats,
  convertScreenplayToScenesAndShots,
  createScreenplayBlock,
  cycleElementType,
  exportFinalDraftFdxFile,
  exportScreenplayFountainFile,
  getNextElementTypeOnEnter,
  parseScreenplayAuto,
} from '../../utils/finalDraft';
import { parseScriptText } from '../../utils/scriptParser';

interface ScreenplayViewProps {
  project: Project;
  onUpdateProject: (updater: (proj: Project) => Project, recordHistory?: boolean | 'debounce') => void;
  onSyncToStoryboard: (
    data: { scenes: Scene[]; shots: Shot[] },
    mode: 'replace' | 'append'
  ) => void;
}

type StudioSubView = 'script' | 'title';
type SidebarTab = 'scenes' | 'cast';

export const ScreenplayView: React.FC<ScreenplayViewProps> = ({
  project,
  onUpdateProject,
  onSyncToStoryboard,
}) => {
  const blocks = useMemo(
    () => (project.screenplay && project.screenplay.length > 0 ? project.screenplay : null),
    [project.screenplay]
  );

  // Lazily seed project.screenplay from existing scenes/shots on first visit
  useEffect(() => {
    if (!blocks) {
      const seeded = buildScreenplayFromProject(project);
      onUpdateProject((proj) => ({
        ...proj,
        screenplay: seeded,
      }));
    }
  }, [blocks, project, onUpdateProject]);

  const activeBlocks = blocks || [];
  const stats = useMemo(() => computeScreenplayStats(activeBlocks), [activeBlocks]);

  const [subView, setSubView] = useState<StudioSubView>('script');
  const [showSidebar, setShowSidebar] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('scenes');
  const [activeBlockId, setActiveBlockId] = useState<string>('');
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showSyncModal, setShowSyncModal] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const textareaRefs = useRef<Record<string, HTMLTextAreaElement | null>>({});
  const pendingFocusRef = useRef<{ id: string; cursorPos?: 'start' | 'end' } | null>(null);
  const importFdxInputRef = useRef<HTMLInputElement>(null);

  const showSceneNumbers =
    project.screenplayMeta?.showSceneNumbers ?? project.sceneNumbering === 'automatic';

  const showNotice = useCallback((text: string, kind: 'ok' | 'err' = 'ok') => {
    setNotice({ kind, text });
  }, []);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), 3600);
    return () => window.clearTimeout(t);
  }, [notice]);

  // Apply deferred focus after inserting/deleting blocks
  useEffect(() => {
    const req = pendingFocusRef.current;
    if (!req) return;
    const el = textareaRefs.current[req.id];
    if (el) {
      el.focus();
      const pos = req.cursorPos === 'start' ? 0 : el.value.length;
      el.setSelectionRange(pos, pos);
      pendingFocusRef.current = null;
    }
  }, [activeBlocks]);

  // Auto-resize all visible textareas cleanly
  const resizeTextarea = (el: HTMLTextAreaElement | null) => {
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(24, el.scrollHeight)}px`;
  };

  useEffect(() => {
    if (subView !== 'script') return;
    Object.values(textareaRefs.current).forEach(resizeTextarea);
  }, [activeBlocks, subView, showSidebar]);

  const activeBlock = useMemo(
    () => activeBlocks.find((b) => b.id === activeBlockId) || activeBlocks[0],
    [activeBlocks, activeBlockId]
  );

  // Extract scenes & cast list for navigator
  const sceneNavItems = useMemo(() => {
    return activeBlocks
      .filter((b) => b.type === 'scene-heading')
      .map((b) => ({
        id: b.id,
        number: stats.sceneNumbersByBlockId[b.id] || '',
        title: b.text.trim() || 'CHƯA ĐẶT TÊN CẢNH',
      }));
  }, [activeBlocks, stats.sceneNumbersByBlockId]);

  const castItems = useMemo(() => {
    const counts = new Map<string, number>();
    // Seed from Story Bible characters
    project.bibleEntries
      .filter((e) => e.kind === 'character')
      .forEach((e) => {
        const key = e.name.trim().toUpperCase();
        if (key && !counts.has(key)) counts.set(key, 0);
      });
    activeBlocks.forEach((b) => {
      if (b.type === 'character') {
        const key = b.text.replace(/\s*\(.*?\)\s*/g, '').trim().toUpperCase();
        if (key) counts.set(key, (counts.get(key) || 0) + 1);
      }
    });
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [activeBlocks, project.bibleEntries]);

  const knownLocations = useMemo(() => {
    const locs = new Set<string>();
    project.bibleEntries
      .filter((e) => e.kind === 'location')
      .forEach((e) => {
        if (e.name.trim()) locs.add(e.name.trim().toUpperCase());
      });
    activeBlocks.forEach((b) => {
      if (b.type === 'scene-heading') {
        const stripped = b.text
          .replace(
            /^(TRONG\s*\/\s*NGOÀI\s+NHÀ\.|TRONG\s+NHÀ\.|NGOÀI\s+TRỜI\.|NỘI\s*\/\s*NGOẠI\.|NGOẠI\s*\/\s*NỘI\.|NỘI\s+CẢNH\.|NGOẠI\s+CẢNH\.|NỘI\.|NGOẠI\.|INT\.?\s*\/\s*EXT\.?|EXT\.?\s*\/\s*INT\.?|INT\.|EXT\.)\s*/i,
            ''
          )
          .split(' - ')[0]
          .trim()
          .toUpperCase();
        if (stripped) locs.add(stripped);
      }
    });
    return Array.from(locs);
  }, [activeBlocks, project.bibleEntries]);

  const updateBlocks = useCallback(
    (
      updater: (prev: ScreenplayBlock[]) => ScreenplayBlock[],
      recordHistory: boolean | 'debounce' = false
    ) => {
      onUpdateProject(
        (proj) => ({
          ...proj,
          screenplay: updater(proj.screenplay || []),
        }),
        recordHistory
      );
    },
    [onUpdateProject]
  );

  const handleTextChange = (blockId: string, rawValue: string) => {
    updateBlocks(
      (prev) =>
        prev.map((b) => {
          if (b.id !== blockId) return b;
          const meta = SCREENPLAY_ELEMENT_META[b.type];
          return {
            ...b,
            text: meta.uppercase ? rawValue.toUpperCase() : rawValue,
          };
        }),
      'debounce'
    );
  };

  const handleChangeBlockType = (blockId: string, newType: ScreenplayElementType) => {
    const meta = SCREENPLAY_ELEMENT_META[newType];
    updateBlocks((prev) =>
      prev.map((b) => {
        if (b.id !== blockId) return b;
        const nextText = meta.uppercase ? b.text.toUpperCase() : b.text;
        return { ...b, type: newType, text: nextText };
      })
    );
    window.setTimeout(() => textareaRefs.current[blockId]?.focus(), 10);
  };

  const handleInsertBlockAfter = (
    afterId: string | null,
    type: ScreenplayElementType,
    initialText = ''
  ) => {
    const nextBlock = createScreenplayBlock(type, initialText);
    updateBlocks((prev) => {
      if (!afterId) return [...prev, nextBlock];
      const idx = prev.findIndex((b) => b.id === afterId);
      if (idx === -1) return [...prev, nextBlock];
      const copy = [...prev];
      copy.splice(idx + 1, 0, nextBlock);
      return copy;
    });
    setActiveBlockId(nextBlock.id);
    pendingFocusRef.current = { id: nextBlock.id, cursorPos: 'end' };
  };

  const handleDeleteBlock = (blockId: string) => {
    if (activeBlocks.length <= 1) {
      updateBlocks(() => [createScreenplayBlock('action', '')]);
      return;
    }
    const idx = activeBlocks.findIndex((b) => b.id === blockId);
    const prevBlock = activeBlocks[Math.max(0, idx - 1)];
    updateBlocks((prev) => prev.filter((b) => b.id !== blockId));
    if (prevBlock && prevBlock.id !== blockId) {
      setActiveBlockId(prevBlock.id);
      pendingFocusRef.current = { id: prevBlock.id, cursorPos: 'end' };
    }
  };

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLTextAreaElement>,
    block: ScreenplayBlock,
    index: number
  ) => {
    const ta = e.currentTarget;

    // Direct Ctrl/Cmd + 1..8 element shortcut
    if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey) {
      const digit = Number(e.key);
      if (digit >= 1 && digit <= SCREENPLAY_ELEMENT_ORDER.length) {
        e.preventDefault();
        handleChangeBlockType(block.id, SCREENPLAY_ELEMENT_ORDER[digit - 1]);
        return;
      }
    }

    // Tab / Shift+Tab cycles element type
    if (e.key === 'Tab') {
      e.preventDefault();
      const nextType = cycleElementType(block.type, e.shiftKey ? -1 : 1);
      handleChangeBlockType(block.id, nextType);
      return;
    }

    // Enter advances to the next industry-standard element type
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      const selStart = ta.selectionStart ?? block.text.length;
      const selEnd = ta.selectionEnd ?? block.text.length;
      const before = block.text.slice(0, selStart);
      const after = block.text.slice(selEnd);
      const nextType = getNextElementTypeOnEnter(block.type);
      const nextMeta = SCREENPLAY_ELEMENT_META[nextType];
      const newBlock = createScreenplayBlock(
        nextType,
        nextMeta.uppercase ? after.toUpperCase() : after
      );

      updateBlocks((prev) => {
        const copy = [...prev];
        copy[index] = { ...block, text: before };
        copy.splice(index + 1, 0, newBlock);
        return copy;
      });
      setActiveBlockId(newBlock.id);
      pendingFocusRef.current = { id: newBlock.id, cursorPos: 'start' };
      return;
    }

    // Backspace on empty block removes it and focuses previous
    if (e.key === 'Backspace' && block.text.length === 0 && activeBlocks.length > 1) {
      e.preventDefault();
      handleDeleteBlock(block.id);
      return;
    }

    // Navigate up/down smoothly across blocks
    if (e.key === 'ArrowUp' && (ta.selectionStart ?? 0) === 0 && index > 0) {
      e.preventDefault();
      const prev = activeBlocks[index - 1];
      setActiveBlockId(prev.id);
      const prevEl = textareaRefs.current[prev.id];
      if (prevEl) {
        prevEl.focus();
        prevEl.setSelectionRange(prevEl.value.length, prevEl.value.length);
      }
      return;
    }

    if (
      e.key === 'ArrowDown' &&
      (ta.selectionEnd ?? block.text.length) === block.text.length &&
      index < activeBlocks.length - 1
    ) {
      e.preventDefault();
      const next = activeBlocks[index + 1];
      setActiveBlockId(next.id);
      const nextEl = textareaRefs.current[next.id];
      if (nextEl) {
        nextEl.focus();
        nextEl.setSelectionRange(0, 0);
      }
    }
  };

  // Context-aware smart suggestions below the focused block (plain Vietnamese + helpful tooltips)
  const suggestions = useMemo((): ScreenplaySuggestion[] => {
    if (!activeBlock) return [];
    const val = activeBlock.text.toUpperCase();
    if (activeBlock.type === 'scene-heading') {
      if (!val.trim()) return SCENE_PREFIX_SUGGESTIONS;
      const prefixRe = /^(TRONG\/NGOÀI NHÀ\.|TRONG NHÀ\.|NGOÀI TRỜI\.|NỘI\/NGOẠI\.|NỘI CẢNH\.|NGOẠI CẢNH\.|NỘI\.|NGOẠI\.|INT\.?\/EXT\.?|INT\.|EXT\.)/;
      const hasPrefix = prefixRe.test(val);
      if (!hasPrefix) {
        return SCENE_PREFIX_SUGGESTIONS.filter(
          (s) => s.value.startsWith(val) || val.length < 3
        );
      }
      if (!val.includes(' - ')) {
        const afterPrefix = val.replace(prefixRe, '').trimStart();
        if (afterPrefix.length >= 2) {
          const matchingLocs: ScreenplaySuggestion[] = knownLocations
            .filter((l) => l.includes(afterPrefix) && l !== afterPrefix)
            .slice(0, 4)
            .map((l) => ({
              value: `${val.slice(0, val.length - afterPrefix.length)}${l} - `,
              desc: 'Địa điểm đã xuất hiện trước đó',
            }));
          const timeHints: ScreenplaySuggestion[] = TIME_OF_DAY_SUGGESTIONS.slice(0, 5).map(
            (t) => ({
              value: `${val.trimEnd()}${t.value}`,
              desc: t.desc,
            })
          );
          return [...matchingLocs, ...timeHints];
        }
        return knownLocations.slice(0, 6).map((l) => ({
          value: `${val}${l}`,
          desc: 'Địa điểm từ kịch bản hoặc hồ sơ câu chuyện',
        }));
      }
      return [];
    }
    if (activeBlock.type === 'character') {
      if (!val.trim()) {
        return castItems.slice(0, 7).map((c) => ({
          value: c.name,
          desc: 'Nhân vật đã khai báo',
        }));
      }
      const matchedNames: ScreenplaySuggestion[] = castItems
        .map((c) => c.name)
        .filter((n) => n.startsWith(val) && n !== val)
        .slice(0, 4)
        .map((n) => ({ value: n, desc: 'Nhân vật đã có' }));
      const extHints: ScreenplaySuggestion[] =
        val.trim().length > 0 && !val.includes('(')
          ? CHARACTER_EXTENSION_SUGGESTIONS.map((ext) => ({
              value: `${val.trim()} ${ext.value}`,
              desc: ext.desc,
            }))
          : [];
      return [...matchedNames, ...extHints].slice(0, 7);
    }
    if (activeBlock.type === 'transition') {
      if (!val.trim()) return TRANSITION_SUGGESTIONS;
      return TRANSITION_SUGGESTIONS.filter(
        (t) => t.value.startsWith(val) && t.value !== val
      ).slice(0, 5);
    }
    if (activeBlock.type === 'parenthetical' && !val.trim()) {
      return [
        { value: '(thì thầm)', desc: 'Nói rất nhỏ, kín đáo' },
        { value: '(cười khẽ)', desc: 'Vừa nói vừa mỉm cười nhẹ' },
        { value: '(ngập ngừng)', desc: 'Nói chậm rãi, còn do dự' },
        { value: '(nhìn quanh)', desc: 'Đảo mắt quan sát xung quanh' },
        { value: '(nói lớn)', desc: 'Tăng âm lượng, nhấn mạnh' },
        { value: '(giọng vang ngoài màn hình)', desc: 'Nhân vật nói mà máy quay không chiếu vào' },
      ];
    }
    return [];
  }, [activeBlock, castItems, knownLocations]);

  const applySuggestion = (block: ScreenplayBlock, suggestion: string) => {
    handleTextChange(block.id, suggestion);
    window.setTimeout(() => {
      const el = textareaRefs.current[block.id];
      if (el) {
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      }
    }, 10);
  };

  const handleImportFdxFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const raw = String(reader.result || '');
        if (/\.json$/i.test(file.name) || raw.trim().startsWith('{')) {
          const parsedScript = parseScriptText(raw);
          const nextBlocks =
            parsedScript.blocks && parsedScript.blocks.length > 0
              ? parsedScript.blocks
              : buildScreenplayFromProject({
                  ...project,
                  scenes: parsedScript.scenes,
                  shots: parsedScript.shots,
                });

          onUpdateProject((proj) => {
            const seenBible = new Set(
              proj.bibleEntries.map((b) => `${b.kind}:${b.name.trim().toLowerCase()}`)
            );
            const mergedBible = [...proj.bibleEntries];
            for (const item of parsedScript.bibleEntries || []) {
              const k = `${item.kind}:${item.name.trim().toLowerCase()}`;
              if (!seenBible.has(k)) {
                seenBible.add(k);
                mergedBible.push(item);
              }
            }
            return {
              ...proj,
              title: parsedScript.detectedTitle || proj.title,
              info: parsedScript.detectedInfo || proj.info,
              synopsis: parsedScript.detectedSynopsis || proj.synopsis,
              screenplay: nextBlocks,
              bibleEntries: mergedBible,
              scriptDetails: {
                ...proj.scriptDetails,
                scriptTitle: parsedScript.detectedTitle || proj.scriptDetails.scriptTitle,
                authors: parsedScript.metadata?.authors || proj.scriptDetails.authors,
                version: parsedScript.metadata?.version || proj.scriptDetails.version,
                draftDate: parsedScript.metadata?.draftDate || proj.scriptDetails.draftDate,
                contact: parsedScript.metadata?.contact || proj.scriptDetails.contact,
              },
              screenplayMeta: {
                ...proj.screenplayMeta,
                ...(parsedScript.metadata?.subtitle ? { subtitle: parsedScript.metadata.subtitle } : {}),
                ...(parsedScript.metadata?.credit ? { credit: parsedScript.metadata.credit } : {}),
                ...(parsedScript.metadata?.source ? { source: parsedScript.metadata.source } : {}),
                ...(parsedScript.metadata?.copyright ? { copyright: parsedScript.metadata.copyright } : {}),
              },
            };
          }, true);
          setSubView('script');
          setActiveBlockId(nextBlocks[0]?.id || '');
          const kindLabel =
            parsedScript.detectedFormat === 'external-novel-json'
              ? 'tiểu thuyết'
              : 'kịch bản';
          showNotice(
            `Đã nhập ${kindLabel} (${nextBlocks.length} đoạn, ${parsedScript.scenes.length} cảnh) từ "${file.name}"`
          );
          return;
        }

        const parsed = parseScreenplayAuto(raw);
        onUpdateProject(
          (proj) => ({
            ...proj,
            title: parsed.title || proj.title,
            screenplay: parsed.blocks.map((b, i) => {
              if (b.type === 'scene-heading') {
                const scKey = b.sceneNumber || String(i + 1);
                const syn = parsed.sceneSynopses?.[scKey];
                return syn ? { ...b, synopsis: syn } : b;
              }
              return b;
            }),
            scriptDetails: {
              ...proj.scriptDetails,
              scriptTitle: parsed.title || proj.scriptDetails.scriptTitle,
              authors: parsed.authors || proj.scriptDetails.authors,
              version: parsed.version || proj.scriptDetails.version,
              draftDate: parsed.draftDate || proj.scriptDetails.draftDate,
              contact: parsed.contact || proj.scriptDetails.contact,
            },
            screenplayMeta: {
              ...proj.screenplayMeta,
              ...(parsed.subtitle ? { subtitle: parsed.subtitle } : {}),
              ...(parsed.credit ? { credit: parsed.credit } : {}),
              ...(parsed.source ? { source: parsed.source } : {}),
              ...(parsed.copyright ? { copyright: parsed.copyright } : {}),
            },
          }),
          true
        );
        setSubView('script');
        setActiveBlockId(parsed.blocks[0]?.id || '');
        const extra: string[] = [];
        const synCount = parsed.sceneSynopses ? Object.keys(parsed.sceneSynopses).length : 0;
        if (synCount > 0) extra.push(`${synCount} tóm tắt cảnh`);
        if (parsed.directorNotesCount) extra.push(`${parsed.directorNotesCount} ghi chú đạo diễn`);
        const suffix = extra.length > 0 ? ` (${extra.join(', ')})` : '';
        showNotice(`Đã nhập ${parsed.blocks.length} đoạn từ tệp "${file.name}"${suffix}`);
      } catch (err) {
        showNotice(
          err instanceof Error ? err.message : 'Không thể đọc tệp kịch bản này.',
          'err'
        );
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleExportFdx = () => {
    exportFinalDraftFdxFile(project, activeBlocks);
    showNotice('Đã xuất tệp kịch bản chuẩn (.fdx)');
  };

  const handleExportFountain = () => {
    exportScreenplayFountainFile(project, activeBlocks);
    showNotice('Đã xuất tệp văn bản kịch bản (.fountain)');
  };

  const handlePrintPdf = () => {
    setShowExportMenu(false);
    window.setTimeout(() => window.print(), 120);
  };

  const scrollToBlock = (blockId: string) => {
    setSubView('script');
    setActiveBlockId(blockId);
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setShowSidebar(false);
    }
    window.setTimeout(() => {
      const el = textareaRefs.current[blockId];
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.focus();
      }
    }, 30);
  };

  const syncPreview = useMemo(
    () => (showSyncModal ? convertScreenplayToScenesAndShots(activeBlocks) : null),
    [showSyncModal, activeBlocks]
  );

  const activeMeta = activeBlock
    ? SCREENPLAY_ELEMENT_META[activeBlock.type]
    : SCREENPLAY_ELEMENT_META['action'];

  const titleValue = project.scriptDetails?.scriptTitle || project.title || '';

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#111114] overflow-hidden">
      <input
        ref={importFdxInputRef}
        type="file"
        accept=".json,.fdx,.xml,.fountain,.txt"
        className="hidden"
        onChange={handleImportFdxFile}
      />

      {/* TOP SCREENPLAY STUDIO TOOLBAR (2-tier responsive layout for mobile) */}
      <div className="no-print bg-[#141418] border-b-2 border-[#282832] shrink-0">
        {/* Primary action row — fits cleanly on 360px phones */}
        <div className="px-2.5 sm:px-5 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <button
              onClick={() => setShowSidebar((v) => !v)}
              className={`h-8 px-2 sm:px-2.5 border-[1.5px] font-mono text-[11px] font-bold uppercase inline-flex items-center gap-1.5 cursor-pointer transition-colors shrink-0 shadow-[2px_2px_0_#000000] ${
                showSidebar
                  ? 'bg-white text-[#121214] border-white'
                  : 'bg-[#1c1c24] text-white/80 border-[#363644] hover:bg-[#252530] hover:text-white'
              }`}
              title="Ẩn/hiện mục lục cảnh"
            >
              <ListTree className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden md:inline">Mục lục</span>
            </button>

            <div className="flex border-[1.5px] border-[#363644] bg-[#181820] shrink-0 shadow-[2px_2px_0_#000000]">
              <button
                onClick={() => setSubView('script')}
                className={`h-8 px-2 sm:px-2.5 font-mono text-[10px] sm:text-[11px] font-bold uppercase inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                  subView === 'script'
                    ? 'bg-white text-[#121214]'
                    : 'text-white/70 hover:text-white hover:bg-[#252530]'
                }`}
              >
                <FileText className="w-3.5 h-3.5 shrink-0 hidden min-[400px]:inline" />
                Kịch bản
              </button>
              <button
                onClick={() => setSubView('title')}
                className={`h-8 px-2 sm:px-2.5 border-l-[1.5px] border-[#363644] font-mono text-[10px] sm:text-[11px] font-bold uppercase inline-flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                  subView === 'title'
                    ? 'bg-white text-[#121214]'
                    : 'text-white/70 hover:text-white hover:bg-[#252530]'
                }`}
              >
                <BookMarked className="w-3.5 h-3.5 shrink-0 hidden min-[400px]:inline" />
                Trang bìa
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {subView === 'script' && (
              <button
                onClick={() =>
                  onUpdateProject((proj) => ({
                    ...proj,
                    screenplayMeta: {
                      ...proj.screenplayMeta,
                      showSceneNumbers: !showSceneNumbers,
                    },
                  }))
                }
                className={`hidden sm:inline-flex w-8 h-8 border-[1.5px] items-center justify-center cursor-pointer transition-colors shadow-[2px_2px_0_#000000] ${
                  showSceneNumbers
                    ? 'bg-white text-[#121214] border-white'
                    : 'bg-[#1c1c24] text-white/75 border-[#363644] hover:bg-[#252530] hover:text-white'
                }`}
                title="Hiện hoặc ẩn số phân cảnh ở hai bên lề"
              >
                <Hash className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              onClick={() => importFdxInputRef.current?.click()}
              className="hidden sm:inline-flex h-8 px-2.5 border-[1.5px] border-[#363644] bg-[#1c1c24] hover:bg-[#252530] text-white/85 hover:text-white font-mono text-[11px] font-bold uppercase items-center gap-1.5 cursor-pointer shadow-[2px_2px_0_#000000]"
              title="Nhập tệp kịch bản / tiểu thuyết (.json, .fdx, .fountain, .txt)"
            >
              <FileUp className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Nhập tệp</span>
            </button>

            <button
              onClick={() => setShowSyncModal(true)}
              className="btn-ink-outline h-8 px-2 sm:px-2.5 font-mono text-[11px] font-bold uppercase inline-flex items-center gap-1.5 cursor-pointer"
              title="Chuyển kịch bản này sang Bảng phân cảnh để bắt đầu dựng hình"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Bảng phân cảnh</span>
            </button>

            <div className="relative flex">
              <button
                onClick={handleExportFdx}
                className="btn-ink-solid h-8 px-2.5 sm:px-3 font-mono text-[10px] sm:text-[11px] font-bold uppercase inline-flex items-center gap-1 sm:gap-1.5 cursor-pointer whitespace-nowrap"
                title="Xuất kịch bản ra tệp chuẩn (.fdx) mở được bằng phần mềm Final Draft"
              >
                <FileDown className="w-3.5 h-3.5 shrink-0" />
                <span className="sm:hidden">Xuất</span>
                <span className="hidden sm:inline">Xuất kịch bản</span>
              </button>
              <button
                onClick={() => setShowExportMenu((v) => !v)}
                className="ml-1 h-8 px-2 border-[1.5px] border-[#363644] bg-[#1c1c24] hover:bg-[#252530] text-white/85 font-mono text-[11px] font-bold cursor-pointer shadow-[2px_2px_0_#000000]"
                title="Tùy chọn xuất tệp và đồng bộ khác"
              >
                •••
              </button>

              {showExportMenu && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setShowExportMenu(false)}
                  />
                  <div className="absolute right-0 top-10 w-64 max-w-[calc(100vw-24px)] bg-[#181820] border-2 border-[#363644] shadow-[5px_5px_0_#000000] py-1.5 z-50 text-xs">
                    <button
                      onClick={() => {
                        setShowExportMenu(false);
                        importFdxInputRef.current?.click();
                      }}
                      className="sm:hidden w-full flex items-center gap-2.5 px-4 py-2.5 hover:bg-[#252530] text-left text-white/85 cursor-pointer"
                    >
                      <FileUp className="w-4 h-4 text-white/60 shrink-0" />
                      Nhập tệp (.json / .fdx / .fountain)
                    </button>
                    {subView === 'script' && (
                      <button
                        onClick={() => {
                          setShowExportMenu(false);
                          onUpdateProject((proj) => ({
                            ...proj,
                            screenplayMeta: {
                              ...proj.screenplayMeta,
                              showSceneNumbers: !showSceneNumbers,
                            },
                          }));
                        }}
                        className="sm:hidden w-full flex items-center gap-2.5 px-4 py-2.5 hover:bg-[#252530] text-left text-white/85 cursor-pointer"
                      >
                        <Hash className="w-4 h-4 text-white/60 shrink-0" />
                        {showSceneNumbers ? 'Ẩn số phân cảnh' : 'Hiện số phân cảnh'}
                      </button>
                    )}
                    <div className="sm:hidden my-1 h-px bg-[#2e2e38]" />
                    <button
                      onClick={() => {
                        setShowExportMenu(false);
                        handleExportFdx();
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 hover:bg-[#252530] text-left font-bold text-white cursor-pointer"
                    >
                      <FileDown className="w-4 h-4 shrink-0" />
                      Tệp kịch bản chuẩn (.fdx)
                    </button>
                    <button
                      onClick={() => {
                        setShowExportMenu(false);
                        handleExportFountain();
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 hover:bg-[#252530] text-left text-white/85 cursor-pointer"
                    >
                      <Download className="w-4 h-4 text-white/60 shrink-0" />
                      Tệp văn bản kịch bản (.fountain)
                    </button>
                    <button
                      onClick={handlePrintPdf}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 hover:bg-[#252530] text-left text-white/85 cursor-pointer"
                    >
                      <Printer className="w-4 h-4 text-white/60 shrink-0" />
                      In hoặc lưu thành bản in (.pdf)
                    </button>
                    <div className="my-1 h-px bg-[#2e2e38]" />
                    <button
                      onClick={() => {
                        setShowExportMenu(false);
                        const seeded = buildScreenplayFromProject(project);
                        onUpdateProject((proj) => ({ ...proj, screenplay: seeded }), true);
                        setSubView('script');
                        showNotice('Đã lấy lại kịch bản từ Bảng phân cảnh');
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 hover:bg-[#252530] text-left text-white/85 cursor-pointer"
                    >
                      <RefreshCw className="w-4 h-4 text-white/60 shrink-0" />
                      Lấy lại từ Bảng phân cảnh
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Dedicated scrollable element-type strip (touch friendly on phones & tablets) */}
        {subView === 'script' && activeBlock && (
          <div className="border-t border-[#282832] bg-[#181820] px-2.5 sm:px-5 py-1.5 flex items-center gap-1.5 overflow-x-auto studio-scroll">
            <span className="font-mono text-[9px] font-bold uppercase tracking-[0.08em] text-white/40 shrink-0 hidden sm:inline mr-1">
              Loại dòng:
            </span>
            {SCREENPLAY_ELEMENT_ORDER.map((type, idx) => {
              const meta = SCREENPLAY_ELEMENT_META[type];
              const isActive = activeBlock.type === type;
              return (
                <button
                  key={type}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleChangeBlockType(activeBlock.id, type);
                  }}
                  className={`px-2.5 h-8 sm:h-7 border-[1.5px] font-mono text-[10px] font-bold uppercase tracking-[0.04em] cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    isActive
                      ? 'border-white bg-white text-[#121214] shadow-[2px_2px_0_#000000]'
                      : 'border-[#363644] bg-[#1c1c24] text-white/75 hover:border-white/70 hover:text-white'
                  }`}
                  title={`${meta.labelVi}: ${meta.descVi} (Phím tắt: Ctrl + ${idx + 1})`}
                >
                  {meta.shortVi}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* BODY: NAVIGATOR + SCREENPLAY SHEET */}
      <div className="no-print flex-1 flex min-h-0 overflow-hidden relative">
        {/* Mobile drawer backdrop */}
        {showSidebar && (
          <div
            className="md:hidden fixed inset-0 bg-black/70 z-20"
            onClick={() => setShowSidebar(false)}
          />
        )}

        {/* LEFT SCENE & CAST NAVIGATOR (slide-over overlay on mobile, docked on md+) */}
        {showSidebar && (
          <aside className="fixed md:relative inset-y-0 left-0 md:inset-auto w-[82vw] max-w-[272px] md:w-[248px] shrink-0 bg-[#181820] border-r-2 border-[#282832] shadow-[6px_0_0_rgba(0,0,0,0.45)] md:shadow-none flex flex-col min-h-0 z-30">
            <div className="flex md:hidden items-center justify-between px-3 py-2 bg-[#141418] border-b border-[#282832] shrink-0">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-white">
                Mục lục kịch bản
              </span>
              <button
                onClick={() => setShowSidebar(false)}
                className="w-7 h-7 border-[1.5px] border-[#363644] bg-[#1c1c24] text-white inline-flex items-center justify-center cursor-pointer"
                title="Đóng mục lục"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-2 border-b-2 border-[#282832] shrink-0">
              <button
                onClick={() => setSidebarTab('scenes')}
                className={`py-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.08em] cursor-pointer flex items-center justify-center gap-1.5 ${
                  sidebarTab === 'scenes'
                    ? 'bg-white text-[#121214]'
                    : 'bg-[#141418] text-white/65 hover:text-white'
                }`}
              >
                <ListTree className="w-3.5 h-3.5" />
                Cảnh ({sceneNavItems.length})
              </button>
              <button
                onClick={() => setSidebarTab('cast')}
                className={`py-2.5 border-l-2 border-[#282832] font-mono text-[10px] font-bold uppercase tracking-[0.08em] cursor-pointer flex items-center justify-center gap-1.5 ${
                  sidebarTab === 'cast'
                    ? 'bg-white text-[#121214]'
                    : 'bg-[#141418] text-white/65 hover:text-white'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                Nhân vật ({castItems.length})
              </button>
            </div>

            <div className="flex-1 overflow-y-auto studio-scroll p-2.5 space-y-1.5">
              {sidebarTab === 'scenes' ? (
                <>
                  {sceneNavItems.length === 0 ? (
                    <p className="font-mono text-[11px] text-white/45 p-3 text-center">
                      Chưa có tiêu đề cảnh nào.
                    </p>
                  ) : (
                    sceneNavItems.map((sc) => {
                      const isSelected = activeBlock?.id === sc.id;
                      return (
                        <button
                          key={sc.id}
                          onClick={() => scrollToBlock(sc.id)}
                          className={`w-full text-left p-2.5 border transition-colors cursor-pointer flex items-start gap-2 ${
                            isSelected
                              ? 'border-white bg-[#252530] shadow-[2px_2px_0_#000000]'
                              : 'border-transparent hover:border-[#363644] hover:bg-[#1f1f26]'
                          }`}
                        >
                          <span className="font-mono text-[10px] font-bold bg-white text-[#121214] px-1.5 py-0.5 shrink-0 tabular-nums">
                            {sc.number}
                          </span>
                          <span className="font-screenplay text-[11px] font-bold uppercase leading-snug text-white/90 line-clamp-2">
                            {sc.title}
                          </span>
                        </button>
                      );
                    })
                  )}
                  <button
                    onClick={() => {
                      setSubView('script');
                      handleInsertBlockAfter(
                        activeBlocks[activeBlocks.length - 1]?.id || null,
                        'scene-heading',
                        'TRONG NHÀ. '
                      );
                    }}
                    className="w-full mt-2 py-2 border border-dashed border-[#444455] hover:border-white hover:bg-[#252530] font-mono text-[10px] font-bold uppercase text-white/65 hover:text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Thêm cảnh mới
                  </button>
                </>
              ) : (
                <>
                  {castItems.length === 0 ? (
                    <p className="font-mono text-[11px] text-white/45 p-3 text-center">
                      Thêm đoạn Nhân vật hoặc khai báo trong Hồ sơ câu chuyện.
                    </p>
                  ) : (
                    castItems.map((ch) => (
                      <button
                        key={ch.name}
                        onClick={() => {
                          setSubView('script');
                          handleInsertBlockAfter(
                            activeBlock?.id || activeBlocks[activeBlocks.length - 1]?.id || null,
                            'character',
                            ch.name
                          );
                          if (typeof window !== 'undefined' && window.innerWidth < 768) {
                            setShowSidebar(false);
                          }
                        }}
                        className="w-full text-left px-3 py-2 border border-transparent hover:border-[#363644] hover:bg-[#1f1f26] flex items-center justify-between gap-2 cursor-pointer"
                        title="Nhấn để chèn lời thoại cho nhân vật này"
                      >
                        <span className="font-screenplay text-xs font-bold uppercase text-white/90 truncate">
                          {ch.name}
                        </span>
                        <span className="font-mono text-[10px] text-white/50 tabular-nums shrink-0">
                          {ch.count} thoại
                        </span>
                      </button>
                    ))
                  )}
                </>
              )}
            </div>

            <div className="border-t-2 border-[#282832] bg-[#0D0D10] px-3 py-2.5 grid grid-cols-2 gap-y-1 font-mono text-[10px] text-white/60 uppercase">
              <span>Trang: <strong className="text-white tabular-nums">{stats.estimatedPages}</strong></span>
              <span>Phút: <strong className="text-white tabular-nums">~{stats.estimatedMinutes}</strong></span>
              <span>Cảnh: <strong className="text-white tabular-nums">{stats.sceneCount}</strong></span>
              <span>Từ: <strong className="text-white tabular-nums">{stats.wordCount}</strong></span>
            </div>
          </aside>
        )}

        {/* MAIN MANUSCRIPT DESK (dark grid behind pure white US Letter paper sheet) */}
        <div className="flex-1 min-h-0 overflow-y-auto studio-scroll ledger-grid py-3 sm:py-8 px-2 sm:px-8 pb-24 flex flex-col items-center">
          {/* Paper Sheet — forced solid white (#ffffff) with crisp ink text (#111827) immune to dark theme */}
          <div
            className="screenplay-paper-sheet w-full max-w-[816px] shrink-0 bg-[#ffffff] border border-[#e5e7eb] shadow-[0_12px_32px_rgba(0,0,0,0.45)] min-h-[60vh] sm:min-h-[1056px] relative flex flex-col text-[#111827]"
            data-theme="light"
          >
            {subView === 'title' ? (
              /* AUTHENTIC FINAL DRAFT TITLE PAGE */
              <div className="flex-1 px-5 sm:px-[14%] py-10 sm:py-20 flex flex-col justify-between font-screenplay bg-[#ffffff] text-[#111827]">
                <div className="flex-1 flex flex-col items-center justify-center text-center space-y-5 mt-6 sm:mt-16">
                  <div className="w-full">
                    <label className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#111827]/50 mb-2">
                      Tên kịch bản
                    </label>
                    <input
                      type="text"
                      value={titleValue}
                      onChange={(e) =>
                        onUpdateProject((proj) => ({
                          ...proj,
                          scriptDetails: {
                            ...proj.scriptDetails,
                            scriptTitle: e.target.value,
                          },
                        }))
                      }
                      placeholder="TÊN KỊCH BẢN"
                      className="w-full text-center font-screenplay text-2xl sm:text-3xl font-bold uppercase underline decoration-2 underline-offset-8 bg-transparent border-none outline-none focus:bg-[#F7F5F0]/80 py-2"
                    />
                  </div>

                  <div className="w-full max-w-xs pt-4">
                    <input
                      type="text"
                      value={project.screenplayMeta?.credit ?? 'Kịch bản của'}
                      onChange={(e) =>
                        onUpdateProject((proj) => ({
                          ...proj,
                          screenplayMeta: {
                            ...proj.screenplayMeta,
                            credit: e.target.value,
                          },
                        }))
                      }
                      placeholder="Kịch bản của"
                      className="w-full text-center font-screenplay text-sm bg-transparent border-none outline-none focus:bg-[#F7F5F0]/80 py-1 text-[#1B1814]/80"
                    />
                  </div>

                  <div className="w-full max-w-md">
                    <input
                      type="text"
                      value={project.scriptDetails?.authors || ''}
                      onChange={(e) =>
                        onUpdateProject((proj) => ({
                          ...proj,
                          scriptDetails: {
                            ...proj.scriptDetails,
                            authors: e.target.value,
                          },
                        }))
                      }
                      placeholder="Tên tác giả / người viết kịch bản"
                      className="w-full text-center font-screenplay text-base font-bold bg-transparent border-none outline-none focus:bg-[#F7F5F0]/80 py-1"
                    />
                  </div>

                  <div className="w-full max-w-md pt-4">
                    <input
                      type="text"
                      value={project.screenplayMeta?.source || ''}
                      onChange={(e) =>
                        onUpdateProject((proj) => ({
                          ...proj,
                          screenplayMeta: {
                            ...proj.screenplayMeta,
                            source: e.target.value,
                          },
                        }))
                      }
                      placeholder="Dựa trên / nguồn chuyển thể (không bắt buộc)"
                      className="w-full text-center font-screenplay text-xs bg-transparent border-none outline-none focus:bg-[#F7F5F0]/80 py-1 text-[#1B1814]/70"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-6 sm:gap-8 pt-10 sm:pt-20 border-t border-dashed border-[#111827]/20">
                  <div className="space-y-2">
                    <label className="block font-mono text-[9px] uppercase tracking-[0.12em] text-[#111827]/50">
                      Phiên bản & Ngày bản thảo
                    </label>
                    <input
                      type="text"
                      value={project.scriptDetails?.version || ''}
                      onChange={(e) =>
                        onUpdateProject((proj) => ({
                          ...proj,
                          scriptDetails: {
                            ...proj.scriptDetails,
                            version: e.target.value,
                          },
                        }))
                      }
                      placeholder="Bản thảo lần 1"
                      className="w-full font-screenplay text-xs bg-transparent border-none outline-none focus:bg-[#F7F5F0]/80 py-1"
                    />
                    <input
                      type="text"
                      value={project.scriptDetails?.draftDate || ''}
                      onChange={(e) =>
                        onUpdateProject((proj) => ({
                          ...proj,
                          scriptDetails: {
                            ...proj.scriptDetails,
                            draftDate: e.target.value,
                          },
                        }))
                      }
                      placeholder={new Date().toLocaleDateString('vi-VN')}
                      className="w-full font-screenplay text-xs bg-transparent border-none outline-none focus:bg-[#F7F5F0]/80 py-1"
                    />
                  </div>

                  <div className="space-y-2 sm:text-right">
                    <label className="block font-mono text-[9px] uppercase tracking-[0.12em] text-[#111827]/50">
                      Liên hệ & Bản quyền
                    </label>
                    <input
                      type="text"
                      value={project.scriptDetails?.contact || ''}
                      onChange={(e) =>
                        onUpdateProject((proj) => ({
                          ...proj,
                          scriptDetails: {
                            ...proj.scriptDetails,
                            contact: e.target.value,
                          },
                        }))
                      }
                      placeholder="Thư điện tử / Điện thoại / Nhóm sản xuất"
                      className="w-full sm:text-right font-screenplay text-xs bg-transparent border-none outline-none focus:bg-[#F7F5F0]/80 py-1"
                    />
                    <input
                      type="text"
                      value={project.screenplayMeta?.copyright || ''}
                      onChange={(e) =>
                        onUpdateProject((proj) => ({
                          ...proj,
                          screenplayMeta: {
                            ...proj.screenplayMeta,
                            copyright: e.target.value,
                          },
                        }))
                      }
                      placeholder="© 2026 Bản quyền thuộc..."
                      className="w-full sm:text-right font-screenplay text-xs bg-transparent border-none outline-none focus:bg-[#F7F5F0]/80 py-1"
                    />
                  </div>
                </div>
              </div>
            ) : (
              /* AUTHENTIC FINAL DRAFT SCRIPT EDITOR */
              <div className="flex-1 px-4 sm:px-[13%] pt-6 sm:pt-12 pb-20 font-screenplay bg-[#ffffff] text-[#111827] text-[16px] sm:text-[15px] leading-[1.4] sm:leading-[1.35]">
                {/* Running header page 1 */}
                <div className="flex items-center justify-between text-[11px] text-[#111827]/50 mb-6 sm:mb-8 pb-2 border-b border-transparent">
                  <span className="truncate max-w-[70%] uppercase tracking-[0.06em]">
                    {titleValue || 'CHƯA CÓ TIÊU ĐỀ'}
                  </span>
                  <span className="tabular-nums">1.</span>
                </div>

                {/* Screenplay Blocks */}
                <div className="space-y-0">
                  {activeBlocks.map((block, index) => {
                    const meta = SCREENPLAY_ELEMENT_META[block.type];
                    const isActive = activeBlock?.id === block.id;
                    const pageBreakNum = stats.pageBreaksBeforeBlockId[block.id];
                    const scNumber =
                      block.type === 'scene-heading'
                        ? stats.sceneNumbersByBlockId[block.id]
                        : undefined;
                    const spacingClass =
                      index === 0
                        ? 'mt-0'
                        : meta.spaceBeforeLines === 2
                          ? 'mt-7'
                          : meta.spaceBeforeLines === 1
                            ? 'mt-3.5'
                            : 'mt-0.5';

                    return (
                      <React.Fragment key={block.id}>
                        {pageBreakNum && (
                          <div className="my-8 sm:my-10 border-t border-b border-[#e5e7eb] bg-[#f3f4f6] px-4 py-2 flex items-center justify-between text-[11px] text-[#4b5563] select-none">
                            <span className="font-mono text-[9px] uppercase tracking-[0.14em]">
                              Ngắt trang tự động
                            </span>
                            <span className="font-screenplay tabular-nums">{pageBreakNum}.</span>
                          </div>
                        )}

                        <div
                          className={`group relative ${spacingClass} ${
                            isActive ? 'z-10' : ''
                          }`}
                        >
                          {/* Mobile active block helper strip (element badge + touch delete) */}
                          {isActive && (
                            <div className="sm:hidden flex items-center justify-between gap-2 mb-1">
                              <span className="font-mono text-[9px] font-bold uppercase tracking-[0.06em] text-[#B23A22]">
                                {showSceneNumbers && scNumber ? `Cảnh ${scNumber} · ` : ''}
                                {meta.labelVi}
                              </span>
                              {activeBlocks.length > 1 && (
                                <button
                                  type="button"
                                  onMouseDown={(e) => {
                                    e.preventDefault();
                                    handleDeleteBlock(block.id);
                                  }}
                                  className="inline-flex items-center gap-1 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#B23A22] border border-[#B23A22]/40 bg-[#F7F5F0] cursor-pointer"
                                  title="Xóa đoạn này"
                                >
                                  <Trash2 className="w-2.5 h-2.5" />
                                  Xóa
                                </button>
                              )}
                            </div>
                          )}

                          {/* Subtle active vertical accent marker in left margin */}
                          {isActive && (
                            <span
                              className="hidden sm:block absolute -left-5 top-1 bottom-1 w-[3px] bg-[#B23A22]"
                              aria-hidden="true"
                            />
                          )}

                          {/* Scene numbers left & right (Final Draft locked shooting script style) */}
                          {showSceneNumbers && scNumber && (
                            <>
                              <span className="hidden sm:block absolute -left-14 top-0.5 w-10 text-right font-screenplay text-[13px] font-bold text-[#111827]/60 tabular-nums select-none">
                                {scNumber}
                              </span>
                              <span className="hidden sm:block absolute -right-14 top-0.5 w-10 text-left font-screenplay text-[13px] font-bold text-[#111827]/60 tabular-nums select-none">
                                {scNumber}
                              </span>
                            </>
                          )}

                          <div className={meta.indentClass}>
                            <textarea
                              ref={(el) => {
                                textareaRefs.current[block.id] = el;
                                if (el) resizeTextarea(el);
                              }}
                              rows={1}
                              value={block.text}
                              onFocus={() => setActiveBlockId(block.id)}
                              onChange={(e) => {
                                handleTextChange(block.id, e.target.value);
                                resizeTextarea(e.currentTarget);
                              }}
                              onKeyDown={(e) => handleKeyDown(e, block, index)}
                              placeholder={isActive || activeBlocks.length <= 2 ? meta.placeholder : ''}
                              spellCheck={false}
                              className={`w-full resize-none overflow-hidden bg-transparent outline-none focus:bg-[#f3f4f6] rounded-[2px] py-0.5 text-[#111827] placeholder:text-[#111827]/35 placeholder:normal-case placeholder:italic transition-colors ${meta.textClass}`}
                            />
                            {block.type === 'scene-heading' && block.synopsis && (
                              <div className="text-[12px] italic text-[#4b5563] mt-0.5 pl-2 border-l-2 border-[#d1d5db]">
                                {block.synopsis}
                              </div>
                            )}
                          </div>

                          {/* Delete block control on hover (desktop) */}
                          {activeBlocks.length > 1 && (
                            <button
                              onClick={() => handleDeleteBlock(block.id)}
                              className="hidden sm:inline-flex opacity-0 group-hover:opacity-100 focus:opacity-100 absolute -right-8 top-0.5 w-6 h-6 items-center justify-center text-[#111827]/40 hover:text-[#B23A22] cursor-pointer transition-opacity"
                              title="Xóa đoạn này"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {/* Smart inline autocomplete suggestions with beginner explanations */}
                          {isActive && suggestions.length > 0 && (
                            <div
                              className={`${meta.indentClass} mt-1.5 flex flex-wrap gap-1.5`}
                            >
                              {suggestions.map((sug) => (
                                <button
                                  key={sug.value}
                                  type="button"
                                  title={sug.desc}
                                  onMouseDown={(e) => {
                                    e.preventDefault();
                                    applySuggestion(block, sug.value);
                                  }}
                                  className="px-2.5 py-1.5 sm:px-2 sm:py-1 bg-[#F2EFE9] border border-[#1B1814]/30 hover:border-[#1B1814] hover:bg-[#1B1814] hover:text-white font-screenplay text-[11px] uppercase cursor-pointer transition-colors text-left"
                                >
                                  {sug.value}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </React.Fragment>
                    );
                  })}
                </div>

                {/* Quick append bar at end of manuscript */}
                <div className="mt-14 pt-6 border-t border-dashed border-[#d1d5db] flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase">
                  <span className="text-[#4b5563] mr-1">Chèn nhanh:</span>
                  {(['scene-heading', 'action', 'character', 'dialogue', 'transition'] as ScreenplayElementType[]).map(
                    (t) => (
                      <button
                        key={t}
                        onClick={() =>
                          handleInsertBlockAfter(
                            activeBlocks[activeBlocks.length - 1]?.id || null,
                            t
                          )
                        }
                        className="px-2.5 py-1 border border-[#d1d5db] bg-[#f9fafb] hover:border-[#111827] hover:bg-[#f3f4f6] text-[#111827] cursor-pointer inline-flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" />
                        {SCREENPLAY_ELEMENT_META[t].shortVi}
                      </button>
                    )
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* COMPACT BOTTOM WRITER STATUS BAR */}
      <div className="no-print min-h-8 bg-[#0D0D10] border-t-2 border-[#282832] px-3 sm:px-4 py-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 font-mono text-[10px] text-white/60 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-bold text-white uppercase truncate">
            {subView === 'title'
              ? 'Trang bìa kịch bản'
              : `${activeMeta.labelVi}`}
          </span>
          {subView === 'script' && (
            <span className="hidden md:inline text-white/45 truncate">
              {activeMeta.descVi} · Enter: xuống dòng · Tab: đổi loại
            </span>
          )}
        </div>
        <span className="whitespace-nowrap shrink-0 tabular-nums uppercase text-white/75">
          {stats.estimatedPages} trang · khoảng {stats.estimatedMinutes} phút · {stats.sceneCount} cảnh · {stats.wordCount} từ
        </span>
      </div>

      {/* NOTICE TOAST */}
      {notice && (
        <div
          className={`no-print fixed bottom-16 sm:bottom-20 left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-24px)] px-4 py-2 border-2 shadow-[4px_4px_0_#000000] font-mono text-xs font-bold inline-flex items-center gap-2 ${
            notice.kind === 'err'
              ? 'bg-red-950 border-red-400 text-red-100'
              : 'bg-white border-white text-[#121214]'
          }`}
        >
          {notice.kind === 'ok' && <Check className="w-3.5 h-3.5 text-[#121214] shrink-0" />}
          <span className="truncate">{notice.text}</span>
        </div>
      )}

      {/* INLINE CONFIRM MODAL: SYNC TO STORYBOARD */}
      {showSyncModal && syncPreview && (
        <div className="no-print fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#181820] border-2 border-[#363644] shadow-[6px_6px_0_#000000] p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-serif text-2xl text-white leading-tight">
                  Chuyển sang Bảng phân cảnh
                </h2>
                <p className="font-mono text-[11px] uppercase text-white/55 mt-1">
                  Tạo tự động phân cảnh & khung hình từ kịch bản
                </p>
              </div>
              <button
                onClick={() => setShowSyncModal(false)}
                className="w-8 h-8 border-[1.5px] border-[#363644] bg-[#1c1c24] text-white/80 inline-flex items-center justify-center hover:bg-white hover:text-[#121214] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-[#121214] border border-[#363644] p-4 font-mono text-xs space-y-1.5 text-white/85">
              <div>
                • Phát hiện: <strong className="text-white">{syncPreview.scenes.length} phân cảnh</strong> và{' '}
                <strong className="text-white">{syncPreview.shots.length} cảnh quay</strong>
              </div>
              <div className="text-white/55">
                • Bạn có thể nối thêm vào cuối Bảng phân cảnh để giữ nguyên các hình đã dựng, hoặc thay thế toàn bộ.
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                onClick={() => {
                  onSyncToStoryboard(syncPreview, 'append');
                  setShowSyncModal(false);
                }}
                className="flex-1 btn-ink-solid py-2.5 px-4 font-mono text-xs font-bold uppercase cursor-pointer"
              >
                Nối thêm vào cuối
              </button>
              <button
                onClick={() => {
                  onSyncToStoryboard(syncPreview, 'replace');
                  setShowSyncModal(false);
                }}
                className="flex-1 btn-ink-outline py-2.5 px-4 font-mono text-xs font-bold uppercase text-red-400 hover:text-red-300 cursor-pointer"
              >
                Thay thế toàn bộ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CLEAN US LETTER PRINT VIEW */}
      <div className="screenplay-print-only font-screenplay text-[12pt] leading-[1.2] text-black bg-white">
        {/* Title Page */}
        <div className="min-h-[8.5in] flex flex-col justify-between items-center text-center py-12">
          <div />
          <div className="space-y-4">
            <h1 className="text-xl font-bold uppercase underline underline-offset-4">
              {titleValue || 'CHƯA CÓ TIÊU ĐỀ'}
            </h1>
            {project.screenplayMeta?.subtitle && (
              <p className="italic">{project.screenplayMeta.subtitle}</p>
            )}
            {project.scriptDetails?.authors && (
              <>
                <p>{project.screenplayMeta?.credit || 'Kịch bản của'}</p>
                <p className="font-bold">{project.scriptDetails.authors}</p>
              </>
            )}
            {project.screenplayMeta?.source && <p>{project.screenplayMeta.source}</p>}
          </div>
          <div className="w-full flex justify-between text-[10pt] text-left">
            <div>
              {project.scriptDetails?.version && <p>{project.scriptDetails.version}</p>}
              {project.scriptDetails?.draftDate && <p>{project.scriptDetails.draftDate}</p>}
            </div>
            <div className="text-right">
              {project.scriptDetails?.contact && <p>{project.scriptDetails.contact}</p>}
              {project.screenplayMeta?.copyright && <p>{project.screenplayMeta.copyright}</p>}
            </div>
          </div>
        </div>

        {/* Script Pages */}
        <div className="screenplay-page-break">
          {activeBlocks.map((block, idx) => {
            const meta = SCREENPLAY_ELEMENT_META[block.type];
            const text = meta.uppercase ? block.text.toUpperCase() : block.text;
            const mt =
              idx === 0
                ? 'mt-0'
                : meta.spaceBeforeLines === 2
                  ? 'mt-6'
                  : meta.spaceBeforeLines === 1
                    ? 'mt-3'
                    : 'mt-0';
            const scNum =
              showSceneNumbers && block.type === 'scene-heading'
                ? stats.sceneNumbersByBlockId[block.id]
                : undefined;

            return (
              <div
                key={block.id}
                className={`${mt} ${meta.indentClass} ${meta.textClass} relative whitespace-pre-wrap`}
              >
                {scNum && (
                  <span className="absolute -left-10 font-bold">{scNum}</span>
                )}
                {text || '\u00A0'}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
