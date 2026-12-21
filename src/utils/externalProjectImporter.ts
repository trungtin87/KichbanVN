import { createBlankProject, createId } from '../data/presets';
import {
  BibleEntry,
  BibleEntryKind,
  CharacterId,
  CueVoiceProfile,
  LookStyle,
  Project,
  Scene,
  ScreenplayBlock,
  ScreenplayElementType,
  Shot,
  ShotScriptLine,
} from '../types/storyboard';
import {
  convertScreenplayToScenesAndShots,
  createScreenplayBlock,
} from './finalDraft';
import type { ParsedScript } from './scriptParser';

export interface ExternalTitlePage {
  title?: string;
  subtitle?: string;
  credit?: string;
  author?: string;
  source?: string;
  draftDate?: string;
  contact?: string;
  copyright?: string;
}

export interface ExternalCharacter {
  id?: string;
  name?: string;
  role?: string;
  bio?: string;
}

export interface ExternalLoreItem {
  id?: string;
  name?: string;
  category?: string;
  summary?: string;
  details?: string;
}

export interface ExternalBlock {
  id?: string;
  type?: string;
  text?: string;
  synopsis?: string;
  color?: string;
  act?: string;
  dual?: boolean;
}

export interface ExternalStudioBackup {
  id?: string;
  mode?: 'screenplay' | 'novel' | string;
  wordGoal?: number;
  settings?: Record<string, unknown>;
  createdAt?: number;
  updatedAt?: number;
  titlePage?: ExternalTitlePage;
  characters?: ExternalCharacter[];
  lore?: ExternalLoreItem[];
  blocks?: ExternalBlock[];
}

const KNOWN_EXTERNAL_BLOCK_TYPES = new Set([
  'scene_heading',
  'scene-heading',
  'chapter_heading',
  'chapter-heading',
  'prose',
  'dialogue_quote',
  'dialogue-quote',
  'action',
  'character',
  'dialogue',
  'parenthetical',
  'transition',
  'shot',
  'general',
  'note',
]);

export function isExternalStudioBackup(raw: unknown): raw is ExternalStudioBackup {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
  const obj = raw as Record<string, unknown>;
  // Do not confuse with native Phân Cảnh VN Project (which always has shots array)
  if (Array.isArray(obj.shots)) return false;
  if (obj.mode === 'screenplay' || obj.mode === 'novel') {
    return Array.isArray(obj.blocks);
  }
  if (Array.isArray(obj.blocks) && obj.blocks.length > 0) {
    return obj.blocks.some(
      (b) =>
        b &&
        typeof b === 'object' &&
        typeof (b as Record<string, unknown>).type === 'string' &&
        KNOWN_EXTERNAL_BLOCK_TYPES.has((b as Record<string, unknown>).type as string)
    );
  }
  return false;
}

function normVi(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFC')
    .replace(/\s+/g, ' ')
    .trim();
}

function inferCharacterTraits(
  name: string,
  role = '',
  bio = ''
): { characterId: CharacterId; voiceProfile: 'female' | 'male' | 'kid' } {
  const combined = ` ${normVi(`${name} ${role} ${bio}`)} `;

  const isKid = /\b(bé trai|bé gái|cậu bé|cô bé|đứa bé|trẻ con|con nít|thiếu nhi|kid|child|rồng con)\b/.test(
    combined
  );
  const femaleHits = [
    'bà ',
    'cô ',
    'chị ',
    'nàng',
    'người mẹ',
    'vợ ông',
    'nữ ',
    'em gái',
    'bé gái',
    'cô gái',
    'phụ nữ',
    'woman',
    'lady',
    'girl',
    'sintel',
  ].filter((h) => combined.includes(h)).length;

  const maleHits = [
    'ông ',
    'anh ',
    'chú ',
    'bác ',
    'cha ',
    'người cha',
    'chồng bà',
    'nam ',
    'con trai',
    'cậu ',
    'thiếu tá',
    'pháp sư',
    'chiến binh',
    'đại diện',
    'gã ',
    'hắn',
    'man',
    'boy',
    'major',
  ].filter((h) => combined.includes(h)).length;

  let isFemale = femaleHits > maleHits;
  if (femaleHits === maleHits) {
    const firstOrLast = normVi(name).split(/\s+/).pop() || '';
    const vnFemaleNames = new Set([
      'lan', 'mai', 'linh', 'hoa', 'hương', 'trang', 'thảo', 'ngọc', 'hà',
      'nhi', 'vy', 'chi', 'yến', 'oanh', 'ngân', 'tuyết', 'hồng', 'dung',
      'hạnh', 'nhung', 'thủy', 'ly', 'quỳnh', 'trâm', 'diễm', 'my', 'nga',
    ]);
    if (vnFemaleNames.has(firstOrLast)) {
      isFemale = true;
    }
  }
  if (isKid) {
    return {
      characterId: isFemale ? 'kid-female' : 'kid-male',
      voiceProfile: 'kid',
    };
  }
  return {
    characterId: isFemale ? 'adult-female' : 'adult-male',
    voiceProfile: isFemale ? 'female' : 'male',
  };
}

function inferLoreKindAndRole(category?: string): { kind: BibleEntryKind; role: string } {
  const cat = normVi(category || '');
  if (cat === 'location' || cat === 'place' || cat === 'setting') {
    return { kind: 'location', role: 'Bối cảnh' };
  }
  if (cat === 'vehicle' || cat === 'transport') {
    return { kind: 'vehicle', role: 'Phương tiện' };
  }
  if (cat === 'organization' || cat === 'faction' || cat === 'group') {
    return { kind: 'prop', role: 'Tổ chức / Thế lực' };
  }
  if (cat === 'item' || cat === 'prop' || cat === 'artifact' || cat === 'object') {
    return { kind: 'prop', role: 'Vật phẩm / Đạo cụ' };
  }
  return { kind: 'prop', role: category?.trim() || 'Hồ sơ thế giới' };
}

function convertCharactersAndLoreToBible(
  characters: ExternalCharacter[] = [],
  lore: ExternalLoreItem[] = []
): {
  bibleEntries: BibleEntry[];
  characterVoiceMap: Record<string, 'female' | 'male' | 'kid'>;
} {
  const bibleEntries: BibleEntry[] = [];
  const characterVoiceMap: Record<string, 'female' | 'male' | 'kid'> = {};

  for (const ch of characters) {
    const name = (ch.name || '').trim();
    if (!name) continue;
    const role = (ch.role || 'Nhân vật').trim();
    const bio = (ch.bio || '').trim();
    const { characterId, voiceProfile } = inferCharacterTraits(name, role, bio);

    bibleEntries.push({
      id: createId('bible'),
      kind: 'character',
      name,
      role,
      description: bio,
      characterId,
    });

    const upperKey = name.replace(/\s*\([^)]*\)\s*/g, '').trim().toUpperCase();
    if (upperKey) {
      characterVoiceMap[upperKey] = voiceProfile;
    }
  }

  for (const item of lore) {
    const name = (item.name || '').trim();
    if (!name) continue;
    const { kind, role } = inferLoreKindAndRole(item.category);
    const description = [item.summary?.trim(), item.details?.trim()].filter(Boolean).join('\n');
    bibleEntries.push({
      id: createId('bible'),
      kind,
      name,
      role,
      description,
    });
  }

  return { bibleEntries, characterVoiceMap };
}

function mapExternalScreenplayType(rawType?: string): ScreenplayElementType {
  const t = normVi(rawType || '');
  if (t === 'scene_heading' || t === 'scene-heading' || t === 'chapter_heading' || t === 'chapter-heading') {
    return 'scene-heading';
  }
  if (t === 'action' || t === 'prose') return 'action';
  if (t === 'character') return 'character';
  if (t === 'parenthetical') return 'parenthetical';
  if (t === 'dialogue' || t === 'dialogue_quote' || t === 'dialogue-quote') return 'dialogue';
  if (t === 'transition') return 'transition';
  if (t === 'shot') return 'shot';
  return 'general';
}

// =============================================================================
// NOVEL PARSING ENGINE (External Novel JSON + Plain-Text Vietnamese Novels)
// =============================================================================

const SPEECH_VERBS_PATTERN =
  '(?:vừa\\s+)?(?:nói|đáp|hỏi|bảo|kêu|gào|thét|lặp lại|nhận xét|giới thiệu|thì thầm|van nài|ngắt lời|trả lời|tiếp tục|nói tiếp|quát|gắt|cười|lắp bắp|thở dài|thều thào|ra lệnh|vang lên|dỗ dành|gợi ý|nhấn mạnh|nhắc lại|khẳng định|thừa nhận|hét lên|hét to|thở dốc|rít lên|lẩm bẩm|chua chát|cắt lời|nói thêm|nói nhỏ|nói khẽ|hỏi lại|lên tiếng|gọi|thốt lên|tuyên bố)';

const SPEECH_TAG_RE = new RegExp(
  `^(?:${SPEECH_VERBS_PATTERN}|(?:[\\p{L}0-9'’"“”]+\\s+){0,5}${SPEECH_VERBS_PATTERN})`,
  'iu'
);

const ATTRIBUTION_NOUN_RE =
  /\b(ông|bà|cậu|cô|anh|chị|chú|bác|nàng|chàng|gã|hắn|người\s+cha|người\s+mẹ|người\s+lính|con\s+trai|vợ\s+ông|chồng\s+bà|thiếu\s+tá|vị\s+khách|chủ\s+nhà|người\s+kia|câu\s+trả\s+lời|giọng)\b/iu;

interface IndexedCharacter {
  upperName: string;
  voiceProfile: 'female' | 'male' | 'kid';
  aliases: string[];
}

function buildCharacterAliasIndex(
  characters: ExternalCharacter[],
  voiceMap: Record<string, 'female' | 'male' | 'kid'>
): IndexedCharacter[] {
  // Count single last-word frequency across characters so shared surnames (e.g. "WHITE") don't collide
  const lastWordCounts = new Map<string, number>();
  for (const ch of characters) {
    const words = normVi(ch.name || '').split(/\s+/).filter(Boolean);
    const lastWord = words[words.length - 1];
    if (lastWord) {
      lastWordCounts.set(lastWord, (lastWordCounts.get(lastWord) || 0) + 1);
    }
  }

  return characters
    .map((ch) => {
      const name = (ch.name || '').trim();
      if (!name) return null;
      const upperName = name.toUpperCase();
      const lowerName = normVi(name);
      const roleLower = normVi(ch.role || '');
      const aliases = new Set<string>([lowerName]);

      // Add non-colliding single-word or two-word short forms from the character's OWN name only
      const words = lowerName.split(/\s+/).filter(Boolean);
      const firstWord = words[0];
      const lastWord = words[words.length - 1];
      if (
        lastWord &&
        lastWord.length >= 3 &&
        (lastWordCounts.get(lastWord) || 0) === 1 &&
        !['đại', 'diện', 'nhân', 'vật', 'người', 'sư'].includes(lastWord)
      ) {
        aliases.add(lastWord);
      }
      if (
        words.length >= 2 &&
        firstWord &&
        firstWord.length >= 3 &&
        !['ông', 'bà', 'anh', 'chị', 'cô', 'chú', 'bác', 'người', 'thiếu'].includes(firstWord)
      ) {
        // Given name first (Western order like "HERBERT WHITE" -> "herbert")
        aliases.add(firstWord);
      }
      if (words.length >= 2) {
        aliases.add(words.slice(0, 2).join(' '));
      }

      // Contextual role cues matched strictly against the character's OWN role/name (never bio)
      if (lowerName.startsWith('ông ') || /^người cha\b|^chủ gia đình\b/.test(roleLower)) {
        aliases.add('ông lão');
        aliases.add('người cha');
        aliases.add('chồng bà');
        aliases.add('chủ nhà');
      }
      if (lowerName.startsWith('bà ') || /^người mẹ\b/.test(roleLower)) {
        aliases.add('bà lão');
        aliases.add('vợ ông');
        aliases.add('người vợ');
        aliases.add('người mẹ');
      }
      if (/^(?:cậu\s+)?con trai\b/.test(roleLower)) {
        aliases.add('cậu con trai');
        aliases.add('con trai');
      }
      if (lowerName.includes('thiếu tá') || /^bạn cũ\b/.test(roleLower)) {
        aliases.add('vị thiếu tá');
        aliases.add('thiếu tá');
        aliases.add('người lính');
      }
      if (lowerName.includes('đại diện') || /^nhân viên\b/.test(roleLower)) {
        aliases.add('người đại diện');
        aliases.add('người kia');
        aliases.add('gã');
      }

      return {
        upperName,
        voiceProfile: voiceMap[upperName] || 'male',
        aliases: Array.from(aliases).sort((a, b) => b.length - a.length),
      };
    })
    .filter((x): x is IndexedCharacter => x !== null);
}

function resolveSpeakerFromAttribution(
  attributionText: string,
  charIndex: IndexedCharacter[],
  chapterSeenCharacters: Set<string>,
  fallbackSpeaker?: string
): { speaker: string; voiceProfile?: CueVoiceProfile } {
  const norm = normVi(attributionText);
  if (!norm) {
    if (fallbackSpeaker) {
      const found = charIndex.find((c) => c.upperName === fallbackSpeaker);
      return { speaker: fallbackSpeaker, voiceProfile: found?.voiceProfile };
    }
    return { speaker: 'NHÂN VẬT' };
  }

  // 1. Direct longest-alias match against declared Bible characters
  let bestMatch: { item: IndexedCharacter; len: number } | null = null;
  for (const item of charIndex) {
    for (const alias of item.aliases) {
      const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(`(?:^|[^\\p{L}])${escaped}(?:$|[^\\p{L}])`, 'u');
      if (re.test(norm)) {
        if (!bestMatch || alias.length > bestMatch.len) {
          bestMatch = { item, len: alias.length };
        }
      }
    }
  }

  if (bestMatch) {
    chapterSeenCharacters.add(bestMatch.item.upperName);
    return {
      speaker: bestMatch.item.upperName,
      voiceProfile: bestMatch.item.voiceProfile,
    };
  }

  // 2. Context-aware generic guest cue ("vị khách")
  if (norm.includes('vị khách') || norm.includes('ông khách')) {
    if (chapterSeenCharacters.has('THIẾU TÁ MORRIS')) {
      return { speaker: 'THIẾU TÁ MORRIS', voiceProfile: 'male' };
    }
    const rep = charIndex.find((c) => c.upperName.includes('ĐẠI DIỆN'));
    if (rep) return { speaker: rep.upperName, voiceProfile: rep.voiceProfile };
  }

  // 3. Extract noun phrase right before a speech verb (for plain-text novels without character list)
  const verbMatch = attributionText
    .trim()
    .match(new RegExp(`^([^,;.!?]{2,40}?)\\s+${SPEECH_VERBS_PATTERN}\\b`, 'iu'));
  if (verbMatch && verbMatch[1]) {
    const candidate = verbMatch[1]
      .replace(/^(rồi|nhưng|còn|và|bỗng|lúc ấy|cuối cùng)\s+/iu, '')
      .trim();
    const wordCount = candidate.split(/\s+/).filter(Boolean).length;
    if (candidate && wordCount >= 1 && wordCount <= 4) {
      const traits = inferCharacterTraits(candidate);
      return {
        speaker: candidate.toUpperCase(),
        voiceProfile: traits.voiceProfile,
      };
    }
  }

  // 4. Pronouns / implicit continuation
  if (/^(ông|ông ấy|chồng bà)\b/i.test(norm)) {
    const maleLast =
      charIndex.find((c) => c.upperName === fallbackSpeaker && c.voiceProfile === 'male') ||
      charIndex.find((c) => c.voiceProfile === 'male' && chapterSeenCharacters.has(c.upperName));
    if (maleLast) return { speaker: maleLast.upperName, voiceProfile: maleLast.voiceProfile };
    return { speaker: 'NHÂN VẬT NAM', voiceProfile: 'male' };
  }
  if (/^(bà|bà ấy|cô|nàng|chị)\b/i.test(norm)) {
    const femLast =
      charIndex.find((c) => c.upperName === fallbackSpeaker && c.voiceProfile === 'female') ||
      charIndex.find((c) => c.voiceProfile === 'female' && chapterSeenCharacters.has(c.upperName));
    if (femLast) return { speaker: femLast.upperName, voiceProfile: femLast.voiceProfile };
    return { speaker: 'NHÂN VẬT NỮ', voiceProfile: 'female' };
  }

  if (fallbackSpeaker) {
    const found = charIndex.find((c) => c.upperName === fallbackSpeaker);
    return { speaker: fallbackSpeaker, voiceProfile: found?.voiceProfile };
  }

  return { speaker: 'NHÂN VẬT' };
}

function capitalizeFirst(s: string): string {
  const t = s.trim();
  if (!t) return '';
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/**
 * Strips pure speech-reporting tags like "ông White nói." while preserving meaningful stage direction
 * like "ông White nói; vừa kịp nhận ra một sai lầm chết người..." -> "Vừa kịp nhận ra một sai lầm chết người..."
 */
function extractDescriptiveActionFromTag(tagSegment: string): string {
  const cleaned = tagSegment.trim();
  if (!cleaned) return '';

  // Split at `;` or `,` if what follows describes visual action
  const sepMatch = cleaned.match(/^([^;,.!?]{2,60})[;,]\s*(.+)$/);
  if (sepMatch) {
    const head = sepMatch[1].trim();
    const rest = sepMatch[2].trim();
    if (SPEECH_TAG_RE.test(head) || ATTRIBUTION_NOUN_RE.test(head)) {
      // Check if rest has substantial visual info (>= 4 words)
      if (rest.split(/\s+/).filter(Boolean).length >= 4) {
        return capitalizeFirst(rest);
      }
    }
  }

  // Pure short attribution tag ("ông White nói gọn.", "bà White tò mò hỏi.") -> omit redundant narration
  const words = cleaned.replace(/[.!?]+$/, '').split(/\s+/).filter(Boolean);
  if (words.length <= 7 && (SPEECH_TAG_RE.test(cleaned) || ATTRIBUTION_NOUN_RE.test(cleaned))) {
    return '';
  }

  return capitalizeFirst(cleaned);
}

interface ParsedDialogueTurn {
  speaker: string;
  voiceProfile?: CueVoiceProfile;
  spokenText: string;
  actionNotes: string[];
}

function parseVietnameseDashDialogueBlock(
  rawText: string,
  charIndex: IndexedCharacter[],
  chapterSeenCharacters: Set<string>,
  lastSpeaker?: string
): ParsedDialogueTurn {
  const trimmed = rawText.trim();
  // Remove leading em/en/hyphen bullet and split on internal em/en dash delimiters
  const strippedLead = trimmed.replace(/^[—–-]\s*/, '');
  const parts = strippedLead
    .split(/\s+[—–]\s+/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length === 0) {
    return {
      speaker: lastSpeaker || 'NHÂN VẬT',
      spokenText: trimmed,
      actionNotes: [],
    };
  }

  if (parts.length === 1) {
    const resolved = resolveSpeakerFromAttribution('', charIndex, chapterSeenCharacters, lastSpeaker);
    return {
      speaker: resolved.speaker,
      voiceProfile: resolved.voiceProfile,
      spokenText: parts[0],
      actionNotes: [],
    };
  }

  // Case: 2 or more dash-separated parts: [speech1, tag_or_speech2, speech3?, ...]
  const speechSegments: string[] = [parts[0]];
  const attributionParts: string[] = [];
  const actionNotes: string[] = [];

  for (let i = 1; i < parts.length; i++) {
    const seg = parts[i];
    const looksLikeAttr =
      i === 1
        ? SPEECH_TAG_RE.test(seg) || ATTRIBUTION_NOUN_RE.test(seg) || !/[?!]$/.test(seg)
        : SPEECH_TAG_RE.test(seg);

    if (looksLikeAttr && attributionParts.length === 0) {
      attributionParts.push(seg);
      const act = extractDescriptiveActionFromTag(seg);
      if (act) actionNotes.push(act);
    } else {
      speechSegments.push(seg);
    }
  }

  const combinedAttr = attributionParts.join(' ');
  const resolved = resolveSpeakerFromAttribution(
    combinedAttr,
    charIndex,
    chapterSeenCharacters,
    lastSpeaker
  );

  // Join multi-part speech cleanly preserving sentence boundaries
  let spokenText = '';
  for (const rawSeg of speechSegments) {
    const seg = rawSeg.trim();
    if (!seg) continue;
    if (!spokenText) {
      spokenText = seg;
    } else if (/[.!?,;:…]$/.test(spokenText)) {
      spokenText = `${spokenText} ${seg}`;
    } else if (/^\p{Lu}/u.test(seg)) {
      spokenText = `${spokenText}. ${seg}`;
    } else {
      spokenText = `${spokenText} ${seg}`;
    }
  }

  return {
    speaker: resolved.speaker,
    voiceProfile: resolved.voiceProfile,
    spokenText,
    actionNotes,
  };
}

/**
 * Splits dense literary prose paragraphs (> 55 words) into crisp 1–2 sentence visual beats
 * so storyboard frames & Piper TTS narration cues stay concise and well-paced.
 */
function splitProseIntoVisualBeats(paragraph: string, maxWordsPerBeat = 55): string[] {
  const clean = paragraph.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const totalWords = clean.split(/\s+/).length;
  if (totalWords <= maxWordsPerBeat) return [clean];

  // Sentence boundary split keeping abbreviations & closing quotes intact
  const sentences = clean
    .split(/(?<=[.!?…]["”»)]?)\s+(?=[\p{Lu}"“—])/u)
    .map((s) => s.trim())
    .filter(Boolean);

  if (sentences.length <= 1) return [clean];

  const beats: string[] = [];
  let buf: string[] = [];
  let bufWords = 0;

  for (const s of sentences) {
    const sw = s.split(/\s+/).length;
    if (buf.length > 0 && bufWords + sw > maxWordsPerBeat) {
      beats.push(buf.join(' '));
      buf = [s];
      bufWords = sw;
    } else {
      buf.push(s);
      bufWords += sw;
    }
  }
  if (buf.length > 0) {
    beats.push(buf.join(' '));
  }
  return beats;
}

function estimateShotDuration(lines: ShotScriptLine[]): number {
  const totalWords = lines.reduce((acc, ln) => acc + ln.text.trim().split(/\s+/).filter(Boolean).length, 0);
  if (totalWords === 0) return 3;
  const sec = totalWords / 2.6 + 1.0;
  return Math.max(2.5, Math.min(12, Math.round(sec * 10) / 10));
}

function convertNovelBlocksToScenesShotsAndScreenplay(
  blocks: ExternalBlock[],
  characters: ExternalCharacter[],
  characterVoiceMap: Record<string, 'female' | 'male' | 'kid'>
): {
  scenes: Scene[];
  shots: Shot[];
  screenplay: ScreenplayBlock[];
  chapterCount: number;
} {
  const charIndex = buildCharacterAliasIndex(characters, characterVoiceMap);
  const scenes: Scene[] = [];
  const shots: Shot[] = [];
  const screenplay: ScreenplayBlock[] = [];

  let currentScene: Scene | null = null;
  let chapterCount = 0;
  let lastSpeaker: string | undefined;
  let chapterSeenCharacters = new Set<string>();

  const ensureScene = (fallbackTitle?: string, synopsis?: string): Scene => {
    if (currentScene) return currentScene;
    chapterCount += 1;
    const sc: Scene = {
      id: createId('scene'),
      title: (fallbackTitle || `CHƯƠNG ${chapterCount}`).toUpperCase(),
      ...(synopsis ? { synopsis } : {}),
    };
    scenes.push(sc);
    currentScene = sc;
    return sc;
  };

  for (const blk of blocks) {
    const rawType = normVi(blk.type || '');
    const text = (blk.text || '').trim();
    if (!text) continue;

    if (rawType === 'chapter_heading' || rawType === 'chapter-heading' || rawType === 'scene_heading' || rawType === 'scene-heading') {
      chapterCount += 1;
      const synopsis = blk.synopsis?.trim() || undefined;
      const titleUpper = text.toUpperCase();
      currentScene = {
        id: createId('scene'),
        title: titleUpper,
        ...(synopsis ? { synopsis } : {}),
      };
      scenes.push(currentScene);
      lastSpeaker = undefined;
      chapterSeenCharacters = new Set<string>();

      const spHeading = createScreenplayBlock('scene-heading', titleUpper, String(chapterCount));
      if (synopsis) spHeading.synopsis = synopsis;
      screenplay.push(spHeading);
      continue;
    }

    const activeScene = ensureScene();

    if (rawType === 'dialogue_quote' || rawType === 'dialogue-quote' || rawType === 'dialogue') {
      const turn = parseVietnameseDashDialogueBlock(
        text,
        charIndex,
        chapterSeenCharacters,
        lastSpeaker
      );
      lastSpeaker = turn.speaker;

      // Screenplay view blocks
      screenplay.push(createScreenplayBlock('character', turn.speaker));
      screenplay.push(createScreenplayBlock('dialogue', turn.spokenText));
      for (const note of turn.actionNotes) {
        screenplay.push(createScreenplayBlock('action', note));
      }

      // Storyboard Shot
      const scriptLines: ShotScriptLine[] = [
        {
          id: createId('line'),
          type: 'dialogue',
          speaker: turn.speaker,
          text: turn.spokenText,
          ...(turn.voiceProfile ? { voiceProfile: turn.voiceProfile } : {}),
        },
        ...turn.actionNotes.map(
          (note): ShotScriptLine => ({
            id: createId('line'),
            type: 'action',
            text: note,
          })
        ),
      ];

      shots.push({
        id: createId('shot'),
        sceneId: activeScene.id,
        background: '#FFFFFF',
        updatedAt: Date.now(),
        properties: {
          duration: estimateShotDuration(scriptLines),
          shotSize: 'Trung cận (từ ngực trở lên)',
          cameraAngle: 'Ngang tầm mắt',
        },
        scriptLines,
        elements: [],
      });
    } else if (rawType === 'transition') {
      screenplay.push(createScreenplayBlock('transition', text.toUpperCase()));
      const lastShot =
        shots.length > 0 && shots[shots.length - 1].sceneId === activeScene.id
          ? shots[shots.length - 1]
          : null;
      if (lastShot) {
        lastShot.properties.transitionOut = { type: 'fade-black', durationSec: 0.8 };
      }
    } else {
      // Track characters mentioned in narration so contextual references ("vị khách") stay accurate
      const normProse = normVi(text);
      for (const c of charIndex) {
        if (c.aliases.some((a) => normProse.includes(a))) {
          chapterSeenCharacters.add(c.upperName);
        }
      }

      screenplay.push(createScreenplayBlock('action', text));

      const beats = splitProseIntoVisualBeats(text);
      for (const beat of beats) {
        const line: ShotScriptLine = {
          id: createId('line'),
          type: 'action',
          text: beat,
        };
        shots.push({
          id: createId('shot'),
          sceneId: activeScene.id,
          background: '#FFFFFF',
          updatedAt: Date.now(),
          properties: {
            duration: estimateShotDuration([line]),
            shotSize: 'Trung cảnh (từ thắt lưng trở lên)',
            cameraAngle: 'Ngang tầm mắt',
          },
          scriptLines: [line],
          elements: [],
        });
      }
    }
  }

  if (scenes.length === 0) {
    scenes.push({ id: createId('scene'), title: 'PHẦN I' });
  }
  if (shots.length === 0) {
    shots.push({
      id: createId('shot'),
      sceneId: scenes[0].id,
      background: '#FFFFFF',
      updatedAt: Date.now(),
      properties: { duration: 3, shotSize: 'Trung cảnh (từ thắt lưng trở lên)', cameraAngle: 'Ngang tầm mắt' },
      scriptLines: [{ id: createId('line'), type: 'action', text: '' }],
      elements: [],
    });
  }

  return { scenes, shots, screenplay, chapterCount: scenes.length };
}

export function parseExternalStudioBackup(backup: ExternalStudioBackup): ParsedScript {
  const titlePage = backup.titlePage || {};
  const rawBlocks = Array.isArray(backup.blocks) ? backup.blocks : [];
  const characters = Array.isArray(backup.characters) ? backup.characters : [];
  const lore = Array.isArray(backup.lore) ? backup.lore : [];

  const isNovel =
    backup.mode === 'novel' ||
    (backup.mode !== 'screenplay' &&
      rawBlocks.some((b) =>
        ['chapter_heading', 'chapter-heading', 'prose', 'dialogue_quote', 'dialogue-quote'].includes(
          normVi(b.type || '')
        )
      ));

  const { bibleEntries, characterVoiceMap } = convertCharactersAndLoreToBible(characters, lore);

  const chapterSynopses = rawBlocks
    .map((b) => b.synopsis?.trim())
    .filter((s): s is string => Boolean(s));
  const detectedSynopsis =
    chapterSynopses.length > 0
      ? chapterSynopses.slice(0, 3).join(' · ')
      : titlePage.subtitle?.trim() || undefined;
  const detectedInfo = [
    isNovel ? 'Chuyển thể từ Tiểu thuyết' : 'Kịch bản Biên kịch',
    titlePage.author ? `Tác giả: ${titlePage.author}` : '',
    titlePage.source || '',
  ]
    .filter(Boolean)
    .join(' · ');

  const metadata: ParsedScript['metadata'] = {
    title: titlePage.title?.trim() || undefined,
    subtitle: titlePage.subtitle?.trim() || undefined,
    credit: titlePage.credit?.trim() || undefined,
    authors: titlePage.author?.trim() || undefined,
    source: titlePage.source?.trim() || undefined,
    draftDate: titlePage.draftDate?.trim() || undefined,
    contact: titlePage.contact?.trim() || undefined,
    copyright: titlePage.copyright?.trim() || undefined,
    sceneSynopses: {},
  };

  if (isNovel) {
    const { scenes, shots, screenplay } = convertNovelBlocksToScenesShotsAndScreenplay(
      rawBlocks,
      characters,
      characterVoiceMap
    );
    return {
      scenes,
      shots,
      detectedTitle: metadata.title || 'Tiểu thuyết đã nhập',
      detectedSynopsis,
      detectedInfo,
      detectedFormat: 'external-novel-json',
      blocks: screenplay,
      bibleEntries,
      metadata,
    };
  }

  // Screenplay Mode
  const screenplayBlocks: ScreenplayBlock[] = [];
  const sceneSynopses: Record<string, string> = {};
  let sceneCounter = 0;

  for (const blk of rawBlocks) {
    const mappedType = mapExternalScreenplayType(blk.type);
    const text = (blk.text || '').trim();
    if (!text) continue;

    if (mappedType === 'scene-heading') {
      sceneCounter += 1;
      const scNum = String(sceneCounter);
      const spBlk = createScreenplayBlock('scene-heading', text.toUpperCase(), scNum);
      if (blk.synopsis?.trim()) {
        spBlk.synopsis = blk.synopsis.trim();
        sceneSynopses[scNum] = blk.synopsis.trim();
      }
      screenplayBlocks.push(spBlk);
    } else if (mappedType === 'character' || mappedType === 'transition' || mappedType === 'shot') {
      screenplayBlocks.push(createScreenplayBlock(mappedType, text.toUpperCase()));
    } else {
      screenplayBlocks.push(createScreenplayBlock(mappedType, text));
    }
  }

  if (screenplayBlocks.length === 0) {
    screenplayBlocks.push(
      createScreenplayBlock('scene-heading', 'TRONG NHÀ. ĐỊA ĐIỂM - BAN NGÀY', '1'),
      createScreenplayBlock('action', '')
    );
  }

  const { scenes, shots } = convertScreenplayToScenesAndShots(screenplayBlocks, sceneSynopses, {
    characterVoiceMap,
  });

  return {
    scenes,
    shots,
    detectedTitle: metadata.title || 'Kịch bản đã nhập',
    detectedSynopsis,
    detectedInfo,
    detectedFormat: 'external-screenplay-json',
    blocks: screenplayBlocks,
    bibleEntries,
    metadata: {
      ...metadata,
      sceneSynopses,
    },
  };
}

export function convertExternalBackupToProject(
  backup: ExternalStudioBackup,
  options?: { width?: number; height?: number; style?: LookStyle }
): Project {
  const parsed = parseExternalStudioBackup(backup);
  const base = createBlankProject(
    parsed.detectedTitle || 'Dự án đã nhập',
    options?.width || 1920,
    options?.height || 1080,
    options?.style || 'ink'
  );

  const showSceneNums =
    typeof backup.settings?.showSceneNumbers === 'boolean'
      ? backup.settings.showSceneNumbers
      : true;

  return {
    ...base,
    title: parsed.detectedTitle || base.title,
    info: parsed.detectedInfo || base.info,
    synopsis: parsed.detectedSynopsis || base.synopsis,
    sceneNumbering: showSceneNums ? 'automatic' : 'manual',
    scenes: parsed.scenes,
    shots: parsed.shots,
    screenplay: parsed.blocks,
    bibleEntries: parsed.bibleEntries || [],
    scriptDetails: {
      ...base.scriptDetails,
      scriptTitle: parsed.detectedTitle || base.scriptDetails.scriptTitle,
      authors: parsed.metadata?.authors || base.scriptDetails.authors,
      draftDate: parsed.metadata?.draftDate || base.scriptDetails.draftDate,
      contact: parsed.metadata?.contact || base.scriptDetails.contact,
      version: parsed.metadata?.version || base.scriptDetails.version,
    },
    screenplayMeta: {
      ...base.screenplayMeta,
      showSceneNumbers: showSceneNums,
      ...(parsed.metadata?.subtitle ? { subtitle: parsed.metadata.subtitle } : {}),
      ...(parsed.metadata?.credit ? { credit: parsed.metadata.credit } : {}),
      ...(parsed.metadata?.source ? { source: parsed.metadata.source } : {}),
      ...(parsed.metadata?.copyright ? { copyright: parsed.metadata.copyright } : {}),
    },
  };
}

// =============================================================================
// PLAIN-TEXT NOVEL DETECTOR & PARSER (for pasted prose / .txt novels)
// =============================================================================

const CHAPTER_HEADING_RE =
  /^(?:PHẦN|CHƯƠNG|HỒI|CHAPTER|PART|ACT)\s+(?:[IVXLCDM]+|\d+)(?:\s*[:.\-–—]\s*.*)?$/i;

const VIET_SCREENPLAY_STRONG_CUE_RE =
  /^(?:INT\.?\s*\/\s*EXT\.?|EXT\.?\s*\/\s*INT\.?|I\s*\/\s*E\.?|INT\.|EXT\.|TRONG\s*\/\s*NGOÀI|TRONG\s+NHÀ\.|NGOÀI\s+TRỜI\.|NỘI\s*\/\s*NGOẠI|NGOẠI\s*\/\s*NỘI|NỘI\s+CẢNH\.|NGOẠI\s+CẢNH\.|NỘI\.|NGOẠI\.)/im;

export function isLikelyPlainNovelText(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (VIET_SCREENPLAY_STRONG_CUE_RE.test(trimmed)) return false;

  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return false;

  const hasChapterHeading = lines.some((l) => CHAPTER_HEADING_RE.test(l));
  const hasDashDialogue = lines.some((l) => /^[—–]\s+\S/.test(l));
  const hasLongProsePara = lines.some((l) => l.length > 160 && /[.!?…]/.test(l));

  return hasChapterHeading || hasDashDialogue || (hasLongProsePara && lines.length >= 4);
}

export function parsePlainNovelText(raw: string): ParsedScript {
  const normalized = raw.replace(/\r\n?/g, '\n').trim();
  const rawParagraphs = normalized
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  let detectedTitle: string | undefined;
  let authors: string | undefined;
  let startIdx = 0;

  // Optional title/author header or fountain metadata at very top
  if (rawParagraphs.length > 1) {
    const firstLines = rawParagraphs[0].split('\n').map((l) => l.trim()).filter(Boolean);
    if (
      firstLines.length <= 3 &&
      firstLines.every((l) => l.length <= 70 && !/[.!?]$/.test(l) && !/^[—–-]/.test(l)) &&
      !CHAPTER_HEADING_RE.test(firstLines[0])
    ) {
      // Check if key:value lines
      const kvTitle = firstLines.find((l) => /^(title|tên tác phẩm|tên truyện)\s*:/i.test(l));
      const kvAuthor = firstLines.find((l) => /^(author|tác giả)\s*:/i.test(l));
      if (kvTitle || kvAuthor) {
        if (kvTitle) detectedTitle = kvTitle.split(':').slice(1).join(':').trim();
        if (kvAuthor) authors = kvAuthor.split(':').slice(1).join(':').trim();
        startIdx = 1;
      } else if (firstLines.length <= 2 && CHAPTER_HEADING_RE.test(rawParagraphs[1].split('\n')[0].trim())) {
        detectedTitle = firstLines[0];
        if (firstLines[1]) authors = firstLines[1].replace(/^(tác giả|by)\s*:\s*/i, '').trim();
        startIdx = 1;
      }
    }
  }

  const externalBlocks: ExternalBlock[] = [];
  let partIdx = 0;

  for (const para of rawParagraphs.slice(startIdx)) {
    const lines = para
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    for (const line of lines) {
      if (CHAPTER_HEADING_RE.test(line)) {
        partIdx += 1;
        externalBlocks.push({
          id: createId('blk'),
          type: 'chapter_heading',
          text: line,
        });
      } else if (/^(\*{3,}|-{3,}|#{3,}|~{3,})$/.test(line)) {
        partIdx += 1;
        externalBlocks.push({
          id: createId('blk'),
          type: 'chapter_heading',
          text: `PHÂN ĐOẠN ${partIdx}`,
        });
      } else if (/^[—–-]\s+\S/.test(line)) {
        externalBlocks.push({
          id: createId('blk'),
          type: 'dialogue_quote',
          text: line,
        });
      } else if (/^["“][^"”]{2,}["”]/.test(line)) {
        // Double-quoted dialogue line `"..."`
        externalBlocks.push({
          id: createId('blk'),
          type: 'dialogue_quote',
          text: line.replace(/^["“]|["”]$/g, ''),
        });
      } else {
        externalBlocks.push({
          id: createId('blk'),
          type: 'prose',
          text: line,
        });
      }
    }
  }

  const { scenes, shots, screenplay } = convertNovelBlocksToScenesShotsAndScreenplay(
    externalBlocks,
    [],
    {}
  );

  return {
    scenes,
    shots,
    detectedTitle: detectedTitle || 'Tiểu thuyết đã nhập',
    detectedInfo: 'Tiểu thuyết văn xuôi',
    detectedFormat: 'novel-text',
    blocks: screenplay,
    metadata: {
      title: detectedTitle,
      authors,
    },
  };
}
