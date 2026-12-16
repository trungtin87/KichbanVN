import { Scene, ScreenplayBlock, Shot } from '../types/storyboard';
import { createId } from '../data/presets';
import {
  convertScreenplayToScenesAndShots,
  ParsedFinalDraftResult,
  parseScreenplayAuto,
} from './finalDraft';

export interface ParsedScript {
  scenes: Scene[];
  shots: Shot[];
  detectedTitle?: string;
  blocks?: ScreenplayBlock[];
  metadata?: Omit<ParsedFinalDraftResult, 'blocks'>;
}

/**
 * Parses Final Draft (.fdx XML), Fountain (.fountain with Vietnamese keys,
 * `= synopsis`, `[[director notes]]`, `> transitions`), or plain-text scripts
 * into unified screenplay blocks plus storyboard scenes & shots.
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

  try {
    const parsed = parseScreenplayAuto(cleaned);
    const { scenes, shots } = convertScreenplayToScenesAndShots(
      parsed.blocks,
      parsed.sceneSynopses
    );
    const { blocks, ...metadata } = parsed;
    return {
      scenes,
      shots,
      detectedTitle: parsed.title,
      blocks,
      metadata,
    };
  } catch {
    // Graceful fallback if user pasted malformed XML fragment
    const sId = createId('scene');
    return {
      scenes: [{ id: sId, title: 'PHÂN CẢNH 1' }],
      shots: [
        {
          id: createId('shot'),
          sceneId: sId,
          background: '#FFFFFF',
          updatedAt: Date.now(),
          properties: {
            duration: 3,
            shotSize: 'Trung cảnh (từ thắt lưng trở lên)',
            cameraAngle: 'Ngang tầm mắt',
          },
          scriptLines: [{ id: createId('line'), type: 'action', text: cleaned }],
          elements: [],
        },
      ],
    };
  }
}
