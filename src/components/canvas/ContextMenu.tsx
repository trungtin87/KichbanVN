import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';

export interface ContextMenuItem {
  id: string;
  label: string;
  shortcut?: string;
  icon?: React.ReactNode;
  danger?: boolean;
  disabled?: boolean;
  separatorBefore?: boolean;
  onSelect: () => void;
}

interface ContextMenuProps {
  x: number;
  y: number;
  items: ContextMenuItem[];
  onClose: () => void;
}

export const ContextMenu: React.FC<ContextMenuProps> = React.memo(
  ({ x, y, items, onClose }) => {
    const menuRef = useRef<HTMLDivElement>(null);
    const [pos, setPos] = useState<{ left: number; top: number }>({ left: x, top: y });

    useLayoutEffect(() => {
      const el = menuRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const pad = 8;
      const left = Math.min(Math.max(pad, x), Math.max(pad, window.innerWidth - rect.width - pad));
      const top = Math.min(Math.max(pad, y), Math.max(pad, window.innerHeight - rect.height - pad));
      setPos({ left, top });
    }, [x, y, items.length]);

    useEffect(() => {
      const onPointerDown = (e: PointerEvent) => {
        if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
          onClose();
        }
      };
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          onClose();
        }
      };
      const onWindowChange = () => onClose();

      window.addEventListener('pointerdown', onPointerDown, true);
      window.addEventListener('keydown', onKeyDown, true);
      window.addEventListener('resize', onWindowChange);
      window.addEventListener('scroll', onWindowChange, true);
      return () => {
        window.removeEventListener('pointerdown', onPointerDown, true);
        window.removeEventListener('keydown', onKeyDown, true);
        window.removeEventListener('resize', onWindowChange);
        window.removeEventListener('scroll', onWindowChange, true);
      };
    }, [onClose]);

    return (
      <div
        ref={menuRef}
        role="menu"
        style={{ left: pos.left, top: pos.top }}
        onContextMenu={(e) => e.preventDefault()}
        className="fixed z-[120] min-w-[216px] max-w-[280px] py-1 bg-[#16161e] border border-[#3a3a4a] shadow-[6px_6px_0_rgba(0,0,0,0.58)] text-white select-none"
      >
        {items.map((item) => (
          <React.Fragment key={item.id}>
            {item.separatorBefore && <div className="my-1 border-t border-[#2a2a36]" />}
            <button
              type="button"
              role="menuitem"
              disabled={item.disabled}
              onClick={() => {
                if (item.disabled) return;
                onClose();
                item.onSelect();
              }}
              className={`w-full px-3 py-1.5 flex items-center justify-between gap-3 text-left text-[12px] transition-colors ${
                item.disabled
                  ? 'text-white/30 cursor-not-allowed'
                  : item.danger
                    ? 'text-red-400 hover:bg-red-500/18 hover:text-red-300 cursor-pointer'
                    : 'text-white/88 hover:bg-white hover:text-[#121214] cursor-pointer'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                {item.icon && <span className="w-3.5 h-3.5 flex items-center justify-center shrink-0 opacity-85">{item.icon}</span>}
                <span className="truncate">{item.label}</span>
              </span>
              {item.shortcut && (
                <kbd className="font-mono text-[10px] opacity-55 shrink-0 tracking-tight">
                  {item.shortcut}
                </kbd>
              )}
            </button>
          </React.Fragment>
        ))}
      </div>
    );
  }
);
ContextMenu.displayName = 'ContextMenu';
