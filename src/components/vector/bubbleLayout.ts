import { BubbleKind } from '../../types/storyboard';

export interface BubbleSafeBox {
  left: number;   // 0..1 fraction from left edge
  right: number;  // 0..1 fraction from right edge
  top: number;    // 0..1 fraction from top edge
  bottom: number; // 0..1 fraction from bottom edge
}

/**
 * Exact safe inner text rectangle for each speech/thought bubble SVG shape,
 * computed directly from the body path coordinates in ElementRenderer.tsx so
 * text always sits centered inside the bubble body without touching borders or tails.
 */
export function getBubbleSafeBox(kind: BubbleKind): BubbleSafeBox {
  switch (kind) {
    case 'speech-rect':
      // Body x: 6..194 (3%..97%), y: 12..90 (10%..75%) in 200×120
      return { left: 0.09, right: 0.09, top: 0.145, bottom: 0.295 };
    case 'speech-oval':
      // Inscribed safe rect inside ellipse cx=100, cy=52.5, rx=92, ry=42.5 in 200×120
      return { left: 0.17, right: 0.17, top: 0.205, bottom: 0.325 };
    case 'thought':
      // Cloud inner lobes in 200×126
      return { left: 0.19, right: 0.19, top: 0.185, bottom: 0.325 };
    case 'shout':
    default:
      // Inner burst vertices in 200×120
      return { left: 0.22, right: 0.22, top: 0.245, bottom: 0.275 };
  }
}

export function getBubbleInnerMetrics(
  kind: BubbleKind,
  width: number,
  height: number
): {
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
  box: BubbleSafeBox;
} {
  const box = getBubbleSafeBox(kind);
  const x = width * box.left;
  const y = height * box.top;
  const w = Math.max(24, width * (1 - box.left - box.right));
  const h = Math.max(18, height * (1 - box.top - box.bottom));
  return {
    x,
    y,
    w,
    h,
    cx: x + w / 2,
    cy: y + h / 2,
    box,
  };
}

/**
 * Pure-JS word wrapper (supports Vietnamese spaces, explicit newlines, and long unbroken words).
 */
export function wrapBubbleText(text: string, maxCharsPerLine: number): string[] {
  const safeMax = Math.max(4, maxCharsPerLine);
  const paragraphs = (text || '').split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      lines.push('');
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = '';

    for (const rawWord of words) {
      let word = rawWord;
      // Break extremely long words that cannot fit on a single line
      while (word.length > safeMax) {
        if (current) {
          lines.push(current);
          current = '';
        }
        lines.push(word.slice(0, safeMax));
        word = word.slice(safeMax);
      }
      if (!word) continue;

      const candidate = current ? `${current} ${word}` : word;
      if (candidate.length <= safeMax) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }

  return lines.length > 0 ? lines : [''];
}

/**
 * Pure-JS estimate for SVG export & initial SSR/fallback sizing so text never overflows
 * the bubble safe box even outside the DOM.
 */
export function fitBubbleTextLines(
  text: string,
  kind: BubbleKind,
  width: number,
  height: number,
  preferredFontSize: number
): { fontSize: number; lines: string[]; lineHeight: number; cx: number; cy: number } {
  const { w, h, cx, cy } = getBubbleInnerMetrics(kind, width, height);
  const maxFs = Math.max(10, Math.min(120, preferredFontSize || 24));
  const minFs = 8;
  const lineRatio = 1.24;
  // Slightly conservative average char width for Vietnamese diacritics + bold weight
  const charWidthRatio = 0.61;

  for (let fs = Math.floor(maxFs); fs >= minFs; fs -= 1) {
    const maxChars = Math.max(3, Math.floor(w / (fs * charWidthRatio)));
    const lines = wrapBubbleText(text, maxChars);
    const totalH = lines.length * fs * lineRatio;
    if (totalH <= h * 0.96) {
      return { fontSize: fs, lines, lineHeight: fs * lineRatio, cx, cy };
    }
  }

  const maxChars = Math.max(3, Math.floor(w / (minFs * charWidthRatio)));
  return {
    fontSize: minFs,
    lines: wrapBubbleText(text, maxChars),
    lineHeight: minFs * lineRatio,
    cx,
    cy,
  };
}
