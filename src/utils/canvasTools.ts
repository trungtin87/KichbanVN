import { CanvasElement, ShotGuides } from '../types/storyboard';
import { createId } from '../data/presets';
import { cloneSnapshot } from './projectStore';

export type AlignMode = 'left' | 'centerX' | 'right' | 'top' | 'centerY' | 'bottom';
export type DistributeAxis = 'horizontal' | 'vertical';

export interface SelectionBounds {
  x: number;
  y: number;
  width: number;
  height: number;
  right: number;
  bottom: number;
  centerX: number;
  centerY: number;
}

export interface SmartSnapLine {
  orientation: 'x' | 'y';
  pos: number;
  source: 'artboard' | 'thirds' | 'guide' | 'element';
}

export function getSelectionBounds(elements: CanvasElement[]): SelectionBounds | null {
  if (elements.length === 0) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const el of elements) {
    minX = Math.min(minX, el.x);
    minY = Math.min(minY, el.y);
    maxX = Math.max(maxX, el.x + el.width);
    maxY = Math.max(maxY, el.y + el.height);
  }
  const width = Math.max(1, maxX - minX);
  const height = Math.max(1, maxY - minY);
  return {
    x: minX,
    y: minY,
    width,
    height,
    right: maxX,
    bottom: maxY,
    centerX: minX + width / 2,
    centerY: minY + height / 2,
  };
}

export function alignElements(
  allElements: CanvasElement[],
  selectedIds: string[],
  mode: AlignMode,
  canvasWidth: number,
  canvasHeight: number
): CanvasElement[] {
  const idSet = new Set(selectedIds);
  const targets = allElements.filter((el) => idSet.has(el.id) && !el.locked);
  if (targets.length === 0) return allElements;

  // Align relative to artboard if 1 item selected; relative to selection bounds if >= 2 items
  const refBounds: SelectionBounds =
    targets.length === 1
      ? {
          x: 0,
          y: 0,
          width: canvasWidth,
          height: canvasHeight,
          right: canvasWidth,
          bottom: canvasHeight,
          centerX: canvasWidth / 2,
          centerY: canvasHeight / 2,
        }
      : getSelectionBounds(targets)!;

  return allElements.map((el) => {
    if (!idSet.has(el.id) || el.locked) return el;
    let nextX = el.x;
    let nextY = el.y;
    switch (mode) {
      case 'left':
        nextX = refBounds.x;
        break;
      case 'centerX':
        nextX = refBounds.centerX - el.width / 2;
        break;
      case 'right':
        nextX = refBounds.right - el.width;
        break;
      case 'top':
        nextY = refBounds.y;
        break;
      case 'centerY':
        nextY = refBounds.centerY - el.height / 2;
        break;
      case 'bottom':
        nextY = refBounds.bottom - el.height;
        break;
    }
    return { ...el, x: Math.round(nextX), y: Math.round(nextY) };
  });
}

export function distributeElements(
  allElements: CanvasElement[],
  selectedIds: string[],
  axis: DistributeAxis
): CanvasElement[] {
  const idSet = new Set(selectedIds);
  const targets = allElements.filter((el) => idSet.has(el.id) && !el.locked);
  if (targets.length < 3) return allElements;

  const sorted = [...targets].sort((a, b) =>
    axis === 'horizontal'
      ? a.x + a.width / 2 - (b.x + b.width / 2)
      : a.y + a.height / 2 - (b.y + b.height / 2)
  );

  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const totalSpan =
    axis === 'horizontal'
      ? last.x + last.width - first.x
      : last.y + last.height - first.y;
  const totalSizes = sorted.reduce(
    (sum, el) => sum + (axis === 'horizontal' ? el.width : el.height),
    0
  );
  const gap = (totalSpan - totalSizes) / (sorted.length - 1);

  const posMap = new Map<string, number>();
  let cursor = axis === 'horizontal' ? first.x : first.y;
  for (const el of sorted) {
    posMap.set(el.id, Math.round(cursor));
    cursor += (axis === 'horizontal' ? el.width : el.height) + gap;
  }

  return allElements.map((el) => {
    if (!posMap.has(el.id)) return el;
    const p = posMap.get(el.id)!;
    return axis === 'horizontal' ? { ...el, x: p } : { ...el, y: p };
  });
}

export function computeSmartSnap(params: {
  x: number;
  y: number;
  width: number;
  height: number;
  canvasWidth: number;
  canvasHeight: number;
  otherElements: CanvasElement[];
  guides?: ShotGuides;
  threshold: number;
  includeThirds?: boolean;
}): {
  x: number;
  y: number;
  snapLines: SmartSnapLine[];
} {
  const {
    x,
    y,
    width,
    height,
    canvasWidth,
    canvasHeight,
    otherElements,
    guides,
    threshold,
    includeThirds = true,
  } = params;

  const xCandidates: { pos: number; source: SmartSnapLine['source'] }[] = [
    { pos: 0, source: 'artboard' },
    { pos: canvasWidth / 2, source: 'artboard' },
    { pos: canvasWidth, source: 'artboard' },
  ];
  const yCandidates: { pos: number; source: SmartSnapLine['source'] }[] = [
    { pos: 0, source: 'artboard' },
    { pos: canvasHeight / 2, source: 'artboard' },
    { pos: canvasHeight, source: 'artboard' },
  ];

  if (includeThirds) {
    xCandidates.push(
      { pos: canvasWidth / 3, source: 'thirds' },
      { pos: (canvasWidth * 2) / 3, source: 'thirds' }
    );
    yCandidates.push(
      { pos: canvasHeight / 3, source: 'thirds' },
      { pos: (canvasHeight * 2) / 3, source: 'thirds' }
    );
  }

  if (guides) {
    for (const gx of guides.x) xCandidates.push({ pos: gx, source: 'guide' });
    for (const gy of guides.y) yCandidates.push({ pos: gy, source: 'guide' });
  }

  for (const el of otherElements) {
    if (el.hidden) continue;
    const isBg = el.type === 'template' || (el.type === 'image' && el.isBackground);
    if (isBg) continue;
    xCandidates.push(
      { pos: el.x, source: 'element' },
      { pos: el.x + el.width / 2, source: 'element' },
      { pos: el.x + el.width, source: 'element' }
    );
    yCandidates.push(
      { pos: el.y, source: 'element' },
      { pos: el.y + el.height / 2, source: 'element' },
      { pos: el.y + el.height, source: 'element' }
    );
  }

  const dragEdgesX = [
    { val: x, offset: 0 },
    { val: x + width / 2, offset: width / 2 },
    { val: x + width, offset: width },
  ];
  const dragEdgesY = [
    { val: y, offset: 0 },
    { val: y + height / 2, offset: height / 2 },
    { val: y + height, offset: height },
  ];

  let bestDx = threshold + 1;
  let snappedX = x;
  let bestSnapX: SmartSnapLine | null = null;

  for (const edge of dragEdgesX) {
    for (const cand of xCandidates) {
      const dist = Math.abs(edge.val - cand.pos);
      if (dist < bestDx) {
        bestDx = dist;
        snappedX = cand.pos - edge.offset;
        bestSnapX = { orientation: 'x', pos: cand.pos, source: cand.source };
      }
    }
  }

  let bestDy = threshold + 1;
  let snappedY = y;
  let bestSnapY: SmartSnapLine | null = null;

  for (const edge of dragEdgesY) {
    for (const cand of yCandidates) {
      const dist = Math.abs(edge.val - cand.pos);
      if (dist < bestDy) {
        bestDy = dist;
        snappedY = cand.pos - edge.offset;
        bestSnapY = { orientation: 'y', pos: cand.pos, source: cand.source };
      }
    }
  }

  const snapLines: SmartSnapLine[] = [];
  if (bestSnapX) snapLines.push(bestSnapX);
  if (bestSnapY) snapLines.push(bestSnapY);

  return { x: snappedX, y: snappedY, snapLines };
}

export function expandSelectionWithGroups(
  allElements: CanvasElement[],
  ids: string[]
): string[] {
  const idSet = new Set(ids);
  const groupIds = new Set<string>();
  for (const el of allElements) {
    if (idSet.has(el.id) && el.groupId) {
      groupIds.add(el.groupId);
    }
  }
  if (groupIds.size === 0) return ids;
  for (const el of allElements) {
    if (el.groupId && groupIds.has(el.groupId) && !el.hidden && !el.locked) {
      idSet.add(el.id);
    }
  }
  return Array.from(idSet);
}

const CLIPBOARD_KEY = 'inkboard_element_clipboard_v1';
let memoryClipboard: { sourceShotId: string; elements: CanvasElement[] } | null = null;

export function copyElementsToClipboard(
  elements: CanvasElement[],
  sourceShotId: string
): number {
  if (elements.length === 0) return 0;
  const payload = {
    sourceShotId,
    elements: cloneSnapshot(elements),
  };
  memoryClipboard = payload;
  try {
    localStorage.setItem(CLIPBOARD_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage limits
  }
  return elements.length;
}

export function hasClipboardElements(): boolean {
  if (memoryClipboard && memoryClipboard.elements.length > 0) return true;
  try {
    const raw = localStorage.getItem(CLIPBOARD_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed?.elements) && parsed.elements.length > 0;
  } catch {
    return false;
  }
}

export function instantiatePastedElements(targetShotId: string): CanvasElement[] {
  let payload = memoryClipboard;
  if (!payload) {
    try {
      const raw = localStorage.getItem(CLIPBOARD_KEY);
      if (raw) payload = JSON.parse(raw);
    } catch {
      payload = null;
    }
  }
  if (!payload || !Array.isArray(payload.elements) || payload.elements.length === 0) {
    return [];
  }

  const sameShot = payload.sourceShotId === targetShotId;
  const offset = sameShot ? 28 : 0;
  const groupRemap = new Map<string, string>();

  return payload.elements.map((orig) => {
    const cloned = cloneSnapshot(orig);
    let nextGroupId = cloned.groupId;
    if (cloned.groupId) {
      if (!groupRemap.has(cloned.groupId)) {
        groupRemap.set(cloned.groupId, createId('grp'));
      }
      nextGroupId = groupRemap.get(cloned.groupId);
    }
    return {
      ...cloned,
      id: createId(cloned.type),
      groupId: nextGroupId,
      x: Math.round(cloned.x + offset),
      y: Math.round(cloned.y + offset),
      locked: false,
    };
  });
}
