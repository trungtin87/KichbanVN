import { BibleEntry, Project, Scene, ScreenplayBlock, Shot } from '../types/storyboard';
import { createId } from '../data/presets';
import {
  convertScreenplayToScenesAndShots,
  isFdxXml,
  ParsedFinalDraftResult,
  parseScreenplayAuto,
} from './finalDraft';
import {
  isExternalStudioBackup,
  isLikelyPlainNovelText,
  parseExternalStudioBackup,
  parsePlainNovelText,
} from './externalProjectImporter';

export type DetectedScriptFormat =
  | 'external-screenplay-json'
  | 'external-novel-json'
  | 'native-project-json'
  | 'fdx'
  | 'fountain'
  | 'novel-text'
  | 'screenplay-text';

export interface ParsedScript {
  scenes: Scene[];
  shots: Shot[];
  detectedTitle?: string;
  detectedSynopsis?: string;
  detectedInfo?: string;
  detectedFormat?: DetectedScriptFormat;
  blocks?: ScreenplayBlock[];
  bibleEntries?: BibleEntry[];
  metadata?: Omit<ParsedFinalDraftResult, 'blocks'>;
}

/**
 * Auto-detects and parses:
 * - External screenwriting/novel app backup `.json` (`mode: "screenplay" | "novel"`)
 * - Native Phân Cảnh VN `.json` project backups
 * - Final Draft `.fdx` XML
 * - Plain-text / Vietnamese dash-dialogue novels (`Phần I`, `Chương 1`, `— ...`)
 * - Fountain / Vietnamese screenplays (`NỘI.`, `NGOẠI.`, `NGOẠI / NỘI.`, etc.)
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

  // 1. JSON formats (external screenwriting/novel backup OR native Phân Cảnh VN project)
  if (cleaned.startsWith('{')) {
    try {
      const jsonObj = JSON.parse(cleaned) as unknown;
      if (isExternalStudioBackup(jsonObj)) {
        return parseExternalStudioBackup(jsonObj);
      }
      if (
        jsonObj &&
        typeof jsonObj === 'object' &&
        Array.isArray((jsonObj as Project).shots) &&
        (jsonObj as Project).shots.length > 0
      ) {
        const proj = jsonObj as Project;
        const sceneIdMap = new Map<string, string>();
        const scenes: Scene[] = (proj.scenes || []).map((sc) => {
          const newId = createId('scene');
          sceneIdMap.set(sc.id, newId);
          return { ...sc, id: newId };
        });
        const fallbackSceneId = scenes[0]?.id || createId('scene');
        if (scenes.length === 0) {
          scenes.push({ id: fallbackSceneId, title: 'PHÂN CẢNH 1' });
        }
        const shots: Shot[] = proj.shots.map((sh) => ({
          ...sh,
          id: createId('shot'),
          sceneId: sceneIdMap.get(sh.sceneId) || fallbackSceneId,
          updatedAt: Date.now(),
        }));
        return {
          scenes,
          shots,
          detectedTitle: proj.title,
          detectedSynopsis: proj.synopsis,
          detectedInfo: proj.info,
          detectedFormat: 'native-project-json',
          blocks: proj.screenplay,
          bibleEntries: proj.bibleEntries,
          metadata: {
            title: proj.scriptDetails?.scriptTitle || proj.title,
            authors: proj.scriptDetails?.authors,
            draftDate: proj.scriptDetails?.draftDate,
            version: proj.scriptDetails?.version,
            contact: proj.scriptDetails?.contact,
            subtitle: proj.screenplayMeta?.subtitle,
            credit: proj.screenplayMeta?.credit,
            source: proj.screenplayMeta?.source,
            copyright: proj.screenplayMeta?.copyright,
          },
        };
      }
    } catch {
      // Not valid JSON, fall through to text parsers
    }
  }

  // 2. Final Draft .fdx XML
  if (isFdxXml(cleaned)) {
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
        detectedFormat: 'fdx',
        blocks,
        metadata,
      };
    } catch {
      // Fallback below
    }
  }

  // 3. Plain-text Vietnamese Novel (chapters / literary prose / dash dialogue)
  if (isLikelyPlainNovelText(cleaned)) {
    return parsePlainNovelText(cleaned);
  }

  // 4. Fountain / Plain-text Vietnamese screenplay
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
      detectedFormat: 'fountain',
      blocks,
      metadata,
    };
  } catch {
    // Graceful fallback if user pasted malformed fragment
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
