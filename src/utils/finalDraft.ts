import { createId } from '../data/presets';
import {
  Project,
  Scene,
  ScreenplayBlock,
  ScreenplayElementType,
  Shot,
  ShotScriptLine,
} from '../types/storyboard';
import { slugify } from './export';

export interface ScreenplayElementMeta {
  type: ScreenplayElementType;
  labelVi: string;
  labelEn: string;
  descVi: string;
  fdxType: string;
  shortVi: string;
  placeholder: string;
  uppercase?: boolean;
  nextOnEnter: ScreenplayElementType;
  /** Approximate characters per line on US Letter Courier 12pt */
  charsPerLine: number;
  /** Extra blank lines before element (Final Draft vertical rhythm) */
  spaceBeforeLines: number;
  /** Tailwind horizontal indentation mimicking Final Draft US Letter margins */
  indentClass: string;
  textClass: string;
}

export const SCREENPLAY_ELEMENT_ORDER: ScreenplayElementType[] = [
  'scene-heading',
  'action',
  'character',
  'parenthetical',
  'dialogue',
  'transition',
  'shot',
  'general',
];

export const SCREENPLAY_ELEMENT_META: Record<ScreenplayElementType, ScreenplayElementMeta> = {
  'scene-heading': {
    type: 'scene-heading',
    labelVi: 'Tiêu đề cảnh',
    labelEn: 'Scene Heading',
    descVi: 'Mở đầu mỗi cảnh: ghi rõ trong nhà hay ngoài trời, địa điểm và thời gian',
    fdxType: 'Scene Heading',
    shortVi: 'Cảnh',
    placeholder: 'TRONG NHÀ. QUÁN CÀ PHÊ - BAN NGÀY',
    uppercase: true,
    nextOnEnter: 'action',
    charsPerLine: 60,
    spaceBeforeLines: 2,
    indentClass: 'pl-0 pr-0',
    textClass: 'font-bold uppercase tracking-[0.01em] text-[#1B1814]',
  },
  action: {
    type: 'action',
    labelVi: 'Hành động',
    labelEn: 'Action',
    descVi: 'Mô tả những gì khán giả nhìn thấy và nghe thấy trên màn ảnh',
    fdxType: 'Action',
    shortVi: 'Hành động',
    placeholder: 'Mô tả hành động, không gian, chi tiết nhìn thấy trên màn ảnh...',
    uppercase: false,
    nextOnEnter: 'action',
    charsPerLine: 60,
    spaceBeforeLines: 1,
    indentClass: 'pl-0 pr-0',
    textClass: 'font-normal text-[#1B1814]',
  },
  character: {
    type: 'character',
    labelVi: 'Nhân vật',
    labelEn: 'Character',
    descVi: 'Tên nhân vật sắp nói (viết in hoa, nằm giữa trang)',
    fdxType: 'Character',
    shortVi: 'Nhân vật',
    placeholder: 'TÊN NHÂN VẬT',
    uppercase: true,
    nextOnEnter: 'dialogue',
    charsPerLine: 36,
    spaceBeforeLines: 1,
    indentClass: 'pl-[14%] pr-[4%] sm:pl-[34%] sm:pr-[8%] print:pl-[34%] print:pr-[8%]',
    textClass: 'font-normal uppercase tracking-[0.02em] text-[#1B1814]',
  },
  parenthetical: {
    type: 'parenthetical',
    labelVi: 'Chỉ dẫn cách nói',
    labelEn: 'Parenthetical',
    descVi: 'Gợi ý ngắn về cảm xúc hoặc cử chỉ khi nhân vật nói',
    fdxType: 'Parenthetical',
    shortVi: 'Chỉ dẫn',
    placeholder: '(thì thầm)',
    uppercase: false,
    nextOnEnter: 'dialogue',
    charsPerLine: 26,
    spaceBeforeLines: 0,
    indentClass: 'pl-[10%] pr-[6%] sm:pl-[25%] sm:pr-[18%] print:pl-[25%] print:pr-[18%]',
    textClass: 'font-normal italic text-[#1B1814]/85',
  },
  dialogue: {
    type: 'dialogue',
    labelVi: 'Lời thoại',
    labelEn: 'Dialogue',
    descVi: 'Câu nói trực tiếp của nhân vật',
    fdxType: 'Dialogue',
    shortVi: 'Thoại',
    placeholder: 'Nhập lời thoại của nhân vật...',
    uppercase: false,
    nextOnEnter: 'action',
    charsPerLine: 35,
    spaceBeforeLines: 0,
    indentClass: 'pl-[6%] pr-[4%] sm:pl-[17%] sm:pr-[17%] print:pl-[17%] print:pr-[17%]',
    textClass: 'font-normal text-[#1B1814]',
  },
  transition: {
    type: 'transition',
    labelVi: 'Chuyển cảnh',
    labelEn: 'Transition',
    descVi: 'Cách chuyển từ cảnh này sang cảnh tiếp theo (căn lề phải)',
    fdxType: 'Transition',
    shortVi: 'Chuyển',
    placeholder: 'CẮT SANG:',
    uppercase: true,
    nextOnEnter: 'scene-heading',
    charsPerLine: 22,
    spaceBeforeLines: 1,
    indentClass: 'pl-[18%] sm:pl-[46%] print:pl-[46%] pr-0 text-right',
    textClass: 'font-normal uppercase text-[#1B1814] text-right',
  },
  shot: {
    type: 'shot',
    labelVi: 'Góc quay nhấn mạnh',
    labelEn: 'Shot',
    descVi: 'Chỉ rõ một chi tiết hoặc góc máy đặc biệt cần chú ý',
    fdxType: 'Shot',
    shortVi: 'Góc máy',
    placeholder: 'CẬN CẢNH - ĐÔI TAY',
    uppercase: true,
    nextOnEnter: 'action',
    charsPerLine: 60,
    spaceBeforeLines: 1,
    indentClass: 'pl-0 pr-0',
    textClass: 'font-bold uppercase text-[#1B1814]',
  },
  general: {
    type: 'general',
    labelVi: 'Ghi chú chung',
    labelEn: 'General',
    descVi: 'Ghi chú tự do hoặc thông tin tham khảo thêm',
    fdxType: 'General',
    shortVi: 'Chung',
    placeholder: 'Nội dung ghi chú...',
    uppercase: false,
    nextOnEnter: 'general',
    charsPerLine: 60,
    spaceBeforeLines: 1,
    indentClass: 'pl-0 pr-0',
    textClass: 'font-normal text-[#1B1814]/80',
  },
};

export interface ScreenplaySuggestion {
  value: string;
  desc: string;
}

export const SCENE_PREFIX_SUGGESTIONS: ScreenplaySuggestion[] = [
  { value: 'TRONG NHÀ. ', desc: 'Cảnh quay diễn ra bên trong một không gian kín' },
  { value: 'NGOÀI TRỜI. ', desc: 'Cảnh quay diễn ra ở bên ngoài' },
  { value: 'TRONG/NGOÀI NHÀ. ', desc: 'Cảnh diễn ra cả bên trong lẫn bên ngoài' },
  { value: 'NỘI CẢNH. ', desc: 'Cách viết ngắn gọn khác của cảnh trong nhà' },
  { value: 'NGOẠI CẢNH. ', desc: 'Cách viết ngắn gọn khác của cảnh ngoài trời' },
];

export const TIME_OF_DAY_SUGGESTIONS: ScreenplaySuggestion[] = [
  { value: ' - SÁNG', desc: 'Buổi sáng sớm hoặc giữa sáng' },
  { value: ' - TRƯA', desc: 'Buổi trưa, ánh sáng gắt' },
  { value: ' - CHIỀU', desc: 'Buổi chiều' },
  { value: ' - HOÀNG HÔN', desc: 'Lúc mặt trời lặn' },
  { value: ' - TỐI', desc: 'Buổi tối, trời đã sẫm' },
  { value: ' - ĐÊM', desc: 'Đêm khuya' },
  { value: ' - LIÊN TỤC', desc: 'Tiếp nối ngay khoảnh khắc của cảnh trước' },
];

export const TRANSITION_SUGGESTIONS: ScreenplaySuggestion[] = [
  { value: 'CẮT SANG:', desc: 'Chuyển thẳng sang cảnh tiếp theo ngay lập tức' },
  { value: 'CHUYỂN CẢNH ĐỘT NGỘT:', desc: 'Cắt mạnh và bất ngờ để tạo hiệu ứng' },
  { value: 'HÒA HÌNH SANG:', desc: 'Cảnh cũ mờ đi và chồng dần lên cảnh mới' },
  { value: 'TAN DẦN:', desc: 'Chuyển cảnh mềm mại, chậm rãi' },
  { value: 'HIỆN DẦN TỪ ĐEN:', desc: 'Mở đầu từ màn hình đen rồi sáng dần lên' },
  { value: 'MỜ DẦN RA ĐEN.', desc: 'Kết thúc cảnh bằng cách tối dần về màn hình đen' },
];

export const CHARACTER_EXTENSION_SUGGESTIONS: ScreenplaySuggestion[] = [
  {
    value: '(LỜI BÌNH / GIỌNG NGOÀI)',
    desc: 'Giọng nhân vật hoặc người kể chuyện không có mặt trong cảnh quay (thay cho viết tắt V.O.)',
  },
  {
    value: '(NÓI TỪ NGOÀI KHUNG HÌNH)',
    desc: 'Nhân vật đang ở ngay trong bối cảnh nhưng máy quay không nhìn thấy (thay cho viết tắt O.S.)',
  },
  {
    value: '(NÓI TỪ PHÍA SAU MÁY QUAY)',
    desc: 'Nhân vật nói từ ngoài tầm ống kính (thay cho viết tắt O.C.)',
  },
  {
    value: '(NÓI TIẾP)',
    desc: 'Nhân vật tiếp tục câu nói sau một đoạn hành động xen giữa (thay cho viết tắt CONT\'D)',
  },
];

export function createScreenplayBlock(
  type: ScreenplayElementType,
  text = '',
  sceneNumber?: string
): ScreenplayBlock {
  return {
    id: createId('sp'),
    type,
    text,
    ...(sceneNumber ? { sceneNumber } : {}),
  };
}

export function getNextElementTypeOnEnter(current: ScreenplayElementType): ScreenplayElementType {
  return SCREENPLAY_ELEMENT_META[current].nextOnEnter;
}

export function cycleElementType(
  current: ScreenplayElementType,
  direction: 1 | -1 = 1
): ScreenplayElementType {
  const idx = SCREENPLAY_ELEMENT_ORDER.indexOf(current);
  const nextIdx = (idx + direction + SCREENPLAY_ELEMENT_ORDER.length) % SCREENPLAY_ELEMENT_ORDER.length;
  return SCREENPLAY_ELEMENT_ORDER[nextIdx];
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function formatParentheticalForExport(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('(') && trimmed.endsWith(')')) return trimmed;
  return `(${trimmed.replace(/^\(|\)$/g, '')})`;
}

/**
 * Initializes Final Draft screenplay blocks from an existing Project's scenes and shots
 * so users opening the Screenplay tab for the first time see their full project script.
 */
export function buildScreenplayFromProject(project: Project): ScreenplayBlock[] {
  const blocks: ScreenplayBlock[] = [];

  if (project.scenes.length === 0 && project.shots.length === 0) {
    return [
      createScreenplayBlock('scene-heading', 'TRONG NHÀ. ĐỊA ĐIỂM - BAN NGÀY', '1'),
      createScreenplayBlock('action', ''),
    ];
  }

  project.scenes.forEach((scene, scIdx) => {
    const rawTitle = (scene.title || `PHÂN CẢNH ${scIdx + 1}`).trim().toUpperCase();
    const headingText = rawTitle || `TRONG NHÀ. CẢNH ${scIdx + 1} - BAN NGÀY`;
    blocks.push(createScreenplayBlock('scene-heading', headingText, String(scIdx + 1)));

    const sceneShots = project.shots.filter((sh) => sh.sceneId === scene.id);
    for (const shot of sceneShots) {
      for (const line of shot.scriptLines) {
        const text = (line.text || '').trim();
        if (!text && !line.speaker) continue;
        if (line.type === 'dialogue') {
          if (line.speaker?.trim()) {
            blocks.push(createScreenplayBlock('character', line.speaker.trim().toUpperCase()));
          }
          blocks.push(createScreenplayBlock('dialogue', text));
        } else if (line.type === 'caption') {
          blocks.push(createScreenplayBlock('action', text));
        } else if (line.type === 'note') {
          blocks.push(createScreenplayBlock('general', text));
        } else {
          blocks.push(createScreenplayBlock('action', text));
        }
      }
    }
  });

  if (blocks.length === 0) {
    blocks.push(createScreenplayBlock('scene-heading', 'TRONG NHÀ. ĐỊA ĐIỂM - BAN NGÀY', '1'));
    blocks.push(createScreenplayBlock('action', ''));
  }

  return blocks;
}

/**
 * Estimates US Letter screenplay page count (Final Draft ~55 lines/page),
 * plus which block IDs begin a new page for inline visual page-break markers.
 */
export interface ScreenplayStats {
  sceneCount: number;
  characterCount: number;
  dialogueBlocks: number;
  wordCount: number;
  totalLines: number;
  estimatedPages: number;
  estimatedMinutes: number;
  pageBreaksBeforeBlockId: Record<string, number>;
  sceneNumbersByBlockId: Record<string, string>;
}

const LINES_PER_PAGE = 54;

function countWrappedLines(text: string, charsPerLine: number): number {
  const clean = text.trim();
  if (!clean) return 1;
  const paragraphs = clean.split('\n');
  let lines = 0;
  for (const p of paragraphs) {
    if (!p.trim()) {
      lines += 1;
      continue;
    }
    lines += Math.max(1, Math.ceil(p.length / charsPerLine));
  }
  return lines;
}

export function computeScreenplayStats(blocks: ScreenplayBlock[]): ScreenplayStats {
  let sceneCount = 0;
  let dialogueBlocks = 0;
  let wordCount = 0;
  let totalLines = 0;
  let currentLineOnPage = 0;
  let currentPage = 1;

  const charSet = new Set<string>();
  const pageBreaksBeforeBlockId: Record<string, number> = {};
  const sceneNumbersByBlockId: Record<string, string> = {};

  blocks.forEach((block, index) => {
    const meta = SCREENPLAY_ELEMENT_META[block.type];
    const trimmed = block.text.trim();

    if (block.type === 'scene-heading') {
      sceneCount += 1;
      sceneNumbersByBlockId[block.id] = block.sceneNumber?.trim() || String(sceneCount);
    }
    if (block.type === 'character' && trimmed) {
      charSet.add(trimmed.replace(/\s*\(.*?\)\s*/g, '').trim().toUpperCase());
    }
    if (block.type === 'dialogue') {
      dialogueBlocks += 1;
    }
    if (trimmed) {
      wordCount += trimmed.split(/\s+/).length;
    }

    const spaceBefore = index === 0 ? 0 : meta.spaceBeforeLines;
    const blockLines = countWrappedLines(block.text, meta.charsPerLine);
    const needed = spaceBefore + blockLines;

    if (currentLineOnPage > 0 && currentLineOnPage + needed > LINES_PER_PAGE) {
      currentPage += 1;
      pageBreaksBeforeBlockId[block.id] = currentPage;
      currentLineOnPage = blockLines;
    } else {
      currentLineOnPage += needed;
    }

    totalLines += needed;
  });

  const estimatedPages = Math.max(1, currentPage);
  return {
    sceneCount,
    characterCount: charSet.size,
    dialogueBlocks,
    wordCount,
    totalLines,
    estimatedPages,
    estimatedMinutes: estimatedPages,
    pageBreaksBeforeBlockId,
    sceneNumbersByBlockId,
  };
}

/**
 * Generates authentic Final Draft v4 `.fdx` XML content including Title Page,
 * Paragraph Types, Scene Numbers, and proper escaping for UTF-8 Vietnamese text.
 */
export function buildFinalDraftFdxXml(project: Project, blocks: ScreenplayBlock[]): string {
  const stats = computeScreenplayStats(blocks);
  const details = project.scriptDetails || {
    scriptTitle: project.title,
    authors: '',
    contact: '',
    draftDate: '',
    version: '',
  };
  const meta = project.screenplayMeta || {};
  const includeSceneNumbers = meta.showSceneNumbers ?? project.sceneNumbering === 'automatic';

  const paragraphXml = blocks
    .map((block) => {
      const info = SCREENPLAY_ELEMENT_META[block.type];
      let text = block.text;
      if (info.uppercase) {
        text = text.toUpperCase();
      } else if (block.type === 'parenthetical' && text.trim()) {
        text = formatParentheticalForExport(text);
      }

      const attrs: string[] = [`Type="${info.fdxType}"`];
      if (block.type === 'scene-heading' && includeSceneNumbers) {
        const scNum = stats.sceneNumbersByBlockId[block.id];
        if (scNum) {
          attrs.push(`Number="${escapeXml(scNum)}"`);
        }
      }

      return `    <Paragraph ${attrs.join(' ')}>\n      <Text>${escapeXml(text)}</Text>\n    </Paragraph>`;
    })
    .join('\n');

  const title = details.scriptTitle?.trim() || project.title || 'Chưa có tiêu đề';
  const credit = meta.credit?.trim() || 'Kịch bản của';
  const authors = details.authors?.trim() || '';
  const source = meta.source?.trim() || '';
  const draftDate = details.draftDate?.trim() || new Date().toLocaleDateString('vi-VN');
  const version = details.version?.trim() || '';
  const contact = details.contact?.trim() || '';
  const copyright = meta.copyright?.trim() || '';

  const titlePageParagraphs: string[] = [
    `      <Paragraph Alignment="Center" FirstIndent="0.00" Leading="Regular" LeftIndent="1.00" RightIndent="7.50" SpaceBefore="288" Spacing="1" StartsNewPage="No">\n        <Text Style="Bold+Underline">${escapeXml(title.toUpperCase())}</Text>\n      </Paragraph>`,
  ];
  if (authors) {
    titlePageParagraphs.push(
      `      <Paragraph Alignment="Center" FirstIndent="0.00" Leading="Regular" LeftIndent="1.00" RightIndent="7.50" SpaceBefore="24" Spacing="1" StartsNewPage="No">\n        <Text>${escapeXml(credit)}</Text>\n      </Paragraph>`
    );
    titlePageParagraphs.push(
      `      <Paragraph Alignment="Center" FirstIndent="0.00" Leading="Regular" LeftIndent="1.00" RightIndent="7.50" SpaceBefore="12" Spacing="1" StartsNewPage="No">\n        <Text>${escapeXml(authors)}</Text>\n      </Paragraph>`
    );
  }
  if (source) {
    titlePageParagraphs.push(
      `      <Paragraph Alignment="Center" FirstIndent="0.00" Leading="Regular" LeftIndent="1.00" RightIndent="7.50" SpaceBefore="24" Spacing="1" StartsNewPage="No">\n        <Text>${escapeXml(source)}</Text>\n      </Paragraph>`
    );
  }
  if (version || draftDate) {
    const line = [version, draftDate].filter(Boolean).join(' · ');
    titlePageParagraphs.push(
      `      <Paragraph Alignment="Left" FirstIndent="0.00" Leading="Regular" LeftIndent="1.00" RightIndent="7.50" SpaceBefore="192" Spacing="1" StartsNewPage="No">\n        <Text>${escapeXml(line)}</Text>\n      </Paragraph>`
    );
  }
  if (contact) {
    titlePageParagraphs.push(
      `      <Paragraph Alignment="Left" FirstIndent="0.00" Leading="Regular" LeftIndent="1.00" RightIndent="7.50" SpaceBefore="12" Spacing="1" StartsNewPage="No">\n        <Text>${escapeXml(contact)}</Text>\n      </Paragraph>`
    );
  }
  if (copyright) {
    titlePageParagraphs.push(
      `      <Paragraph Alignment="Left" FirstIndent="0.00" Leading="Regular" LeftIndent="1.00" RightIndent="7.50" SpaceBefore="12" Spacing="1" StartsNewPage="No">\n        <Text>${escapeXml(copyright)}</Text>\n      </Paragraph>`
    );
  }

  return `<?xml version="1.0" encoding="UTF-8" standalone="no" ?>
<FinalDraft DocumentType="Script" Template="No" Version="4">
  <Content>
${paragraphXml}
  </Content>
  <TitlePage>
    <HeaderAndFooter FooterFirstPage="No" FooterVisible="No" HeaderFirstPage="No" HeaderVisible="No" StartingPage="1">
      <Header><Paragraph><Text></Text></Paragraph></Header>
      <Footer><Paragraph><Text></Text></Paragraph></Footer>
    </HeaderAndFooter>
    <Content>
${titlePageParagraphs.join('\n')}
    </Content>
  </TitlePage>
  <HeaderAndFooter FooterFirstPage="No" FooterVisible="No" HeaderFirstPage="No" HeaderVisible="Yes" StartingPage="1">
    <Header>
      <Paragraph Alignment="Right">
        <Text><DynamicLabel Type="Page #"/>.</Text>
      </Paragraph>
    </Header>
    <Footer>
      <Paragraph><Text></Text></Paragraph>
    </Footer>
  </HeaderAndFooter>
  <PageLayout BackgroundColor="#FFFFFFFF" BottomMargin="72" BreakDialogueAndActionAtSentences="Yes" DocumentLeading="Normal" FooterMargin="36" ForegroundColor="#00000000" HeaderMargin="36" InvisiblesColor="#80808080" TopMargin="72" UsesSmartQuotes="Yes">
    <PageSize Height="11.00" Width="8.50"/>
    <AutoCastList AddParentheses="Yes" AutomaticallyGenerate="Yes" CastListElement="Cast List"/>
  </PageLayout>
</FinalDraft>
`;
}

export function exportFinalDraftFdxFile(project: Project, blocks: ScreenplayBlock[]): void {
  const xml = buildFinalDraftFdxXml(project, blocks);
  const blob = new Blob([xml], { type: 'application/xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const title = project.scriptDetails?.scriptTitle || project.title || 'kich-ban';
  link.href = url;
  link.download = `${slugify(title)}.fdx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Generates clean Fountain `.fountain` plain text export compatible with
 * Final Draft, Highland, Fade In, Slugline, and Beat.
 */
export function exportScreenplayFountainFile(project: Project, blocks: ScreenplayBlock[]): void {
  const details = project.scriptDetails;
  const meta = project.screenplayMeta || {};
  const header: string[] = [];

  const title = details?.scriptTitle?.trim() || project.title;
  if (title) header.push(`Title: ${title}`);
  if (meta.credit?.trim()) header.push(`Credit: ${meta.credit.trim()}`);
  if (details?.authors?.trim()) header.push(`Author: ${details.authors.trim()}`);
  if (meta.source?.trim()) header.push(`Source: ${meta.source.trim()}`);
  if (details?.draftDate?.trim()) header.push(`Draft date: ${details.draftDate.trim()}`);
  if (details?.contact?.trim()) header.push(`Contact: ${details.contact.trim()}`);
  if (meta.copyright?.trim()) header.push(`Copyright: ${meta.copyright.trim()}`);

  const lines: string[] = [];
  if (header.length > 0) {
    lines.push(header.join('\n'), '');
  }

  for (const block of blocks) {
    const t = block.text.trim();
    if (!t) continue;
    switch (block.type) {
      case 'scene-heading': {
        const up = t.toUpperCase();
        const isStandard = /^(INT|EXT|INT\.?\/EXT|EST|I\/E)\b/.test(up);
        const scSuffix = block.sceneNumber ? ` #${block.sceneNumber}#` : '';
        lines.push(`${isStandard ? '' : '.'}${up}${scSuffix}`, '');
        break;
      }
      case 'action':
        lines.push(t, '');
        break;
      case 'character': {
        const up = t.toUpperCase();
        lines.push(up.startsWith('@') ? up : `@${up}`);
        break;
      }
      case 'parenthetical':
        lines.push(formatParentheticalForExport(t));
        break;
      case 'dialogue':
        lines.push(t, '');
        break;
      case 'transition':
        lines.push(`> ${t.toUpperCase()}`, '');
        break;
      case 'shot':
        lines.push(`!${t.toUpperCase()}`, '');
        break;
      default:
        lines.push(t, '');
    }
  }

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${slugify(title || 'kich-ban')}.fountain`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function mapFdxType(rawType: string | null): ScreenplayElementType {
  const norm = (rawType || '').trim().toLowerCase();
  if (norm === 'scene heading') return 'scene-heading';
  if (norm === 'action') return 'action';
  if (norm === 'character') return 'character';
  if (norm === 'parenthetical') return 'parenthetical';
  if (norm === 'dialogue') return 'dialogue';
  if (norm === 'transition') return 'transition';
  if (norm === 'shot') return 'shot';
  return 'general';
}

export interface ParsedFinalDraftResult {
  blocks: ScreenplayBlock[];
  title?: string;
  credit?: string;
  authors?: string;
  source?: string;
  draftDate?: string;
  contact?: string;
  copyright?: string;
}

/**
 * Parses a genuine Final Draft `.fdx` XML file using DOMParser, preserving exact paragraph types,
 * scene numbers, and title page fields.
 */
export function parseFinalDraftFdx(xmlString: string): ParsedFinalDraftResult {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlString, 'application/xml');
  const parseErr = doc.querySelector('parsererror');
  if (parseErr) {
    throw new Error('Tệp .fdx không đúng định dạng XML của Final Draft.');
  }

  const blocks: ScreenplayBlock[] = [];
  const contentEl = doc.querySelector('FinalDraft > Content') || doc.querySelector('Content');
  if (contentEl) {
    const paragraphs = Array.from(contentEl.children).filter((el) => el.tagName === 'Paragraph');
    for (const p of paragraphs) {
      const fdxType = mapFdxType(p.getAttribute('Type'));
      const sceneNumber = p.getAttribute('Number') || undefined;
      const textNodes = Array.from(p.querySelectorAll('Text'));
      const text = textNodes.map((n) => n.textContent || '').join('');
      blocks.push(createScreenplayBlock(fdxType, text, sceneNumber));
    }
  }

  // Extract TitlePage hints if present
  const titlePageEl = doc.querySelector('FinalDraft > TitlePage > Content');
  let title: string | undefined;
  let authors: string | undefined;
  let credit: string | undefined;
  if (titlePageEl) {
    const tLines = Array.from(titlePageEl.children)
      .filter((el) => el.tagName === 'Paragraph')
      .map((p) =>
        Array.from(p.querySelectorAll('Text'))
          .map((n) => n.textContent || '')
          .join('')
          .trim()
      )
      .filter(Boolean);

    if (tLines.length > 0) title = tLines[0];
    if (tLines.length > 1 && /by|viết bởi|kịch bản/i.test(tLines[1])) {
      credit = tLines[1];
      if (tLines.length > 2) authors = tLines[2];
    }
  }

  if (blocks.length === 0) {
    blocks.push(createScreenplayBlock('scene-heading', 'TRONG NHÀ. ĐỊA ĐIỂM - BAN NGÀY', '1'));
    blocks.push(createScreenplayBlock('action', ''));
  }

  return { blocks, title, credit, authors };
}

/**
 * Converts a Final Draft screenplay into Storyboard scenes and shots so users can
 * immediately start boarding scenes on the InkBoard canvas.
 */
export function convertScreenplayToScenesAndShots(blocks: ScreenplayBlock[]): {
  scenes: Scene[];
  shots: Shot[];
} {
  const scenes: Scene[] = [];
  const shots: Shot[] = [];

  let currentScene: Scene | null = null;
  let currentSpeaker = '';
  let pendingLines: ShotScriptLine[] = [];

  const flushShot = () => {
    if (!currentScene) {
      currentScene = { id: createId('scene'), title: 'PHÂN CẢNH 1' };
      scenes.push(currentScene);
    }
    if (pendingLines.length === 0) return;
    shots.push({
      id: createId('shot'),
      sceneId: currentScene.id,
      background: '#FFFFFF',
      updatedAt: Date.now(),
      properties: {
        duration: Math.max(2, Math.min(8, Math.round(pendingLines.length * 1.8))),
        shotSize: 'Trung cảnh (từ thắt lưng trở lên)',
        cameraAngle: 'Ngang tầm mắt',
      },
      scriptLines: pendingLines,
      elements: [],
    });
    pendingLines = [];
  };

  for (const block of blocks) {
    const text = block.text.trim();
    if (!text) continue;

    if (block.type === 'scene-heading') {
      flushShot();
      currentSpeaker = '';
      currentScene = {
        id: createId('scene'),
        title: text.toUpperCase(),
      };
      scenes.push(currentScene);
    } else if (block.type === 'action' || block.type === 'shot') {
      flushShot();
      currentSpeaker = '';
      pendingLines.push({
        id: createId('line'),
        type: 'action',
        text,
      });
      flushShot();
    } else if (block.type === 'character') {
      currentSpeaker = text.toUpperCase();
    } else if (block.type === 'parenthetical') {
      pendingLines.push({
        id: createId('line'),
        type: 'note',
        text: formatParentheticalForExport(text),
      });
    } else if (block.type === 'dialogue') {
      pendingLines.push({
        id: createId('line'),
        type: 'dialogue',
        speaker: currentSpeaker || 'NHÂN VẬT',
        text,
      });
      flushShot();
    } else if (block.type === 'transition') {
      pendingLines.push({
        id: createId('line'),
        type: 'caption',
        text: text.toUpperCase(),
      });
      flushShot();
    } else {
      pendingLines.push({
        id: createId('line'),
        type: 'note',
        text,
      });
    }
  }

  flushShot();

  if (scenes.length === 0) {
    scenes.push({ id: createId('scene'), title: 'PHÂN CẢNH 1' });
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

  return { scenes, shots };
}
