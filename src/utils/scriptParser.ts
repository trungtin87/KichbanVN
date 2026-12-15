import { LineType, Scene, Shot, ShotScriptLine } from '../types/storyboard';
import { createId } from '../data/presets';

export interface ParsedScript {
  scenes: Scene[];
  shots: Shot[];
  detectedTitle?: string;
}

const SCENE_HEADING_RE =
  /^(INT\.|EXT\.|INT\/EXT\.|NỘI\.|NGOẠI\.|NỘI\/NGOẠI\.|NỘI\s+CẢNH\.|NGOẠI\s+CẢNH\.|TRONG\s+NHÀ\.|NGOÀI\s+TRỜI\.|TRONG\/NGOÀI\s+NHÀ\.|SCENE\s+\d+|PHÂN\s+CẢNH\s+\d+|CẢNH\s+\d+)/i;

const DIALOGUE_RE = /^([A-ZÀ-Ỹ0-9\s]{2,26}):\s*(.+)$/;

/**
 * Parses plain text, Fountain, or basic FDX XML scripts into structured scenes & shots.
 */
export function parseScriptText(raw: string): ParsedScript {
  const cleaned = raw.trim();
  if (!cleaned) {
    const sId = createId('scene');
    return {
      scenes: [{ id: sId, title: 'PHÂN CẢNH 1' }],
      shots: [
        {
          id: createId('shot'),
          sceneId: sId,
          background: '#FFFFFF',
          updatedAt: Date.now(),
          properties: { duration: 3 },
          scriptLines: [{ id: createId('line'), type: 'action', text: '' }],
          elements: [],
        },
      ],
    };
  }

  // Basic FDX XML extraction if user drops a Final Draft file
  let textToParse = cleaned;
  if (cleaned.startsWith('<?xml') || cleaned.includes('<FinalDraft')) {
    const matches = [...cleaned.matchAll(/<Text[^>]*>([\s\S]*?)<\/Text>/gi)];
    textToParse = matches.map((m) => m[1].replace(/<[^>]+>/g, '').trim()).filter(Boolean).join('\n');
  }

  const blocks = textToParse
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  const scenes: Scene[] = [];
  const shots: Shot[] = [];
  let currentScene: Scene | null = null;
  let detectedTitle: string | undefined;

  const ensureScene = (title = 'PHÂN CẢNH 1') => {
    if (!currentScene) {
      currentScene = { id: createId('scene'), title };
      scenes.push(currentScene);
    }
    return currentScene;
  };

  blocks.forEach((block, index) => {
    const lines = block
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    const first = lines[0];

    // Check Fountain title
    if (index === 0 && /^title:\s*/i.test(first)) {
      detectedTitle = first.replace(/^title:\s*/i, '').trim();
      return;
    }

    // Scene heading?
    if (SCENE_HEADING_RE.test(first) || (lines.length > 1 && first.length < 48 && /^[A-ZÀ-Ỹ0-9\s.,-]+$/.test(first))) {
      currentScene = {
        id: createId('scene'),
        title: first.replace(/^#\s*/, '').toUpperCase(),
      };
      scenes.push(currentScene);

      const remaining = lines.slice(1);
      if (remaining.length > 0) {
        const scriptLines: ShotScriptLine[] = remaining.map((ln) => detectLine(ln));
        shots.push(makeShot(currentScene.id, scriptLines));
      }
      return;
    }

    const scene = ensureScene();
    const scriptLines: ShotScriptLine[] = lines.map((ln) => detectLine(ln));
    shots.push(makeShot(scene.id, scriptLines));
  });

  if (scenes.length === 0) {
    const sId = createId('scene');
    scenes.push({ id: sId, title: 'PHÂN CẢNH 1' });
  }
  if (shots.length === 0) {
    shots.push(makeShot(scenes[0].id, [{ id: createId('line'), type: 'action', text: cleaned }]));
  }

  return { scenes, shots, detectedTitle };
}

function detectLine(line: string): ShotScriptLine {
  if (/^\(.*\)$/.test(line) || /^\[.*\]$/.test(line)) {
    return {
      id: createId('line'),
      type: 'note' as LineType,
      text: line,
    };
  }
  if (/^"/.test(line) || /^“/.test(line)) {
    return {
      id: createId('line'),
      type: 'dialogue',
      text: line,
    };
  }
  const dMatch = line.match(DIALOGUE_RE);
  if (dMatch) {
    return {
      id: createId('line'),
      type: 'dialogue',
      speaker: dMatch[1].trim(),
      text: dMatch[2].trim(),
    };
  }
  if (/^♪/.test(line)) {
    return {
      id: createId('line'),
      type: 'lyric',
      text: line,
    };
  }
  return {
    id: createId('line'),
    type: 'action',
    text: line,
  };
}

function makeShot(sceneId: string, scriptLines: ShotScriptLine[]): Shot {
  return {
    id: createId('shot'),
    sceneId,
    background: '#FFFFFF',
    updatedAt: Date.now(),
    properties: {
      duration: 3,
      shotSize: 'Trung cảnh (từ thắt lưng trở lên)',
      cameraAngle: 'Ngang tầm mắt',
    },
    scriptLines,
    elements: [],
  };
}
