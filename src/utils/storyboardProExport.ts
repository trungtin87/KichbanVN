import JSZip from 'jszip';
import { Project, Scene, Shot } from '../types/storyboard';
import { buildShotSvgString } from './vectorExport';
import { slugify } from './export';

const FPS = 24;

interface IndexedPanel {
  shot: Shot;
  globalIndex: number;
  scene: Scene;
  sceneNum: number;
  panelNum: number;
  sceneCode: string; // e.g. SC001
  panelCode: string; // e.g. P001
  baseName: string;  // e.g. SC001_P001
  durationSec: number;
  frames: number;
  startFrame: number;
  endFrame: number;
  actionText: string;
  dialogueText: string;
  notesText: string;
}

function xmlEsc(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function csvCell(value: string | number): string {
  const s = String(value ?? '');
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function pad3(n: number): string {
  return String(Math.max(1, n)).padStart(3, '0');
}

function pad2(n: number): string {
  return String(Math.max(0, n)).padStart(2, '0');
}

function framesToTimecode(totalFrames: number, fps = FPS): string {
  const safe = Math.max(0, Math.round(totalFrames));
  const ff = safe % fps;
  const totalSec = Math.floor(safe / fps);
  const ss = totalSec % 60;
  const totalMin = Math.floor(totalSec / 60);
  const mm = totalMin % 60;
  const hh = Math.floor(totalMin / 60);
  return `${pad2(hh)}:${pad2(mm)}:${pad2(ss)}:${pad2(ff)}`;
}

function buildIndexedPanels(project: Project): IndexedPanel[] {
  const sceneMap = new Map<string, { scene: Scene; num: number; panelCount: number }>();
  project.scenes.forEach((scene, idx) => {
    sceneMap.set(scene.id, { scene, num: idx + 1, panelCount: 0 });
  });

  const panels: IndexedPanel[] = [];
  let cursorFrame = 0;

  project.shots.forEach((shot, globalIndex) => {
    let entry = sceneMap.get(shot.sceneId);
    if (!entry) {
      const nextNum = sceneMap.size + 1;
      entry = {
        scene: { id: shot.sceneId || `scene-${nextNum}`, title: `Cảnh ${nextNum}` },
        num: nextNum,
        panelCount: 0,
      };
      sceneMap.set(entry.scene.id, entry);
    }

    entry.panelCount += 1;
    const sceneCode = `SC${pad3(entry.num)}`;
    const panelCode = `P${pad3(entry.panelCount)}`;
    const durationSec = Math.max(0.5, Number(shot.properties?.duration) || 3);
    const frames = Math.max(1, Math.round(durationSec * FPS));
    const startFrame = cursorFrame;
    const endFrame = cursorFrame + frames;
    cursorFrame = endFrame;

    const actionLines: string[] = [];
    const dialogueLines: string[] = [];
    const noteLines: string[] = [];

    for (const line of shot.scriptLines || []) {
      const t = (line.text || '').trim();
      if (!t) continue;
      if (line.type === 'dialogue') {
        dialogueLines.push(line.speaker?.trim() ? `${line.speaker.trim()}: ${t}` : t);
      } else if (line.type === 'note') {
        noteLines.push(t);
      } else if (line.type === 'lyric') {
        dialogueLines.push(`[Lời hát] ${t}`);
      } else {
        actionLines.push(t);
      }
    }
    if (shot.properties?.notes?.trim()) {
      noteLines.push(shot.properties.notes.trim());
    }

    panels.push({
      shot,
      globalIndex,
      scene: entry.scene,
      sceneNum: entry.num,
      panelNum: entry.panelCount,
      sceneCode,
      panelCode,
      baseName: `${sceneCode}_${panelCode}`,
      durationSec,
      frames,
      startFrame,
      endFrame,
      actionText: actionLines.join('\n'),
      dialogueText: dialogueLines.join('\n'),
      notesText: noteLines.join('\n'),
    });
  });

  return panels;
}

async function svgStringToPngBlob(
  svgMarkup: string,
  width: number,
  height: number
): Promise<Blob> {
  const svgBlob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = (err) => reject(err);
      el.src = url;
    });

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Không thể khởi tạo canvas xuất PNG.');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const pngBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/png')
    );
    if (!pngBlob) throw new Error('Không thể tạo file PNG.');
    return pngBlob;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function buildCaptionsCsv(panels: IndexedPanel[]): string {
  const header = [
    'Scene',
    'Panel',
    'Scene Title',
    'Duration (s)',
    'Frames (24fps)',
    'Timecode In',
    'Timecode Out',
    'Shot Size',
    'Camera Angle',
    'Camera Movement',
    'Action Notes',
    'Dialogue',
    'Notes',
    'Image File',
    'Vector File',
  ];
  const rows = panels.map((p) => [
    p.sceneCode,
    p.panelCode,
    p.scene.title,
    p.durationSec.toFixed(2),
    p.frames,
    framesToTimecode(p.startFrame),
    framesToTimecode(p.endFrame),
    p.shot.properties?.shotSize || '',
    p.shot.properties?.cameraAngle || '',
    p.shot.properties?.movement || '',
    p.actionText,
    p.dialogueText,
    p.notesText,
    `panels/${p.baseName}.png`,
    `vectors/${p.baseName}.svg`,
  ]);
  // UTF-8 BOM ensures Excel & Storyboard Pro display Vietnamese diacritics properly
  return '\uFEFF' + [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
}

function buildFinalDraftFdx(project: Project, panels: IndexedPanel[]): string {
  const paragraphs: string[] = [];
  let lastSceneId = '';

  for (const p of panels) {
    if (p.scene.id !== lastSceneId) {
      lastSceneId = p.scene.id;
      paragraphs.push(
        `    <Paragraph Type="Scene Heading">\n      <Text>${xmlEsc(`${p.sceneCode} - ${p.scene.title}`)}</Text>\n    </Paragraph>`
      );
    }

    const shotMeta = [
      p.panelCode,
      p.shot.properties?.shotSize,
      p.shot.properties?.cameraAngle,
      p.shot.properties?.movement,
      `${p.durationSec.toFixed(1)}s`,
    ]
      .filter(Boolean)
      .join(' | ');

    paragraphs.push(
      `    <Paragraph Type="General">\n      <Text>${xmlEsc(`[${shotMeta}]`)}</Text>\n    </Paragraph>`
    );

    for (const line of p.shot.scriptLines || []) {
      const t = (line.text || '').trim();
      if (!t) continue;
      if (line.type === 'dialogue') {
        const speaker = (line.speaker || 'NHÂN VẬT').trim().toUpperCase();
        paragraphs.push(
          `    <Paragraph Type="Character">\n      <Text>${xmlEsc(speaker)}</Text>\n    </Paragraph>`
        );
        paragraphs.push(
          `    <Paragraph Type="Dialogue">\n      <Text>${xmlEsc(t)}</Text>\n    </Paragraph>`
        );
      } else if (line.type === 'note') {
        paragraphs.push(
          `    <Paragraph Type="General">\n      <Text>${xmlEsc(`Ghi chú: ${t}`)}</Text>\n    </Paragraph>`
        );
      } else {
        paragraphs.push(
          `    <Paragraph Type="Action">\n      <Text>${xmlEsc(t)}</Text>\n    </Paragraph>`
        );
      }
    }
  }

  return `<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<FinalDraft DocumentType="Script" Template="No" Version="4">
  <Content>
${paragraphs.join('\n')}
  </Content>
  <TitlePage>
    <Content>
      <Paragraph Type="Title">
        <Text>${xmlEsc(project.scriptDetails?.scriptTitle || project.title)}</Text>
      </Paragraph>
      <Paragraph Type="Authors">
        <Text>${xmlEsc(project.scriptDetails?.authors || '')}</Text>
      </Paragraph>
    </Content>
  </TitlePage>
</FinalDraft>
`;
}

function buildFinalCutXmlV5(project: Project, panels: IndexedPanel[]): string {
  const totalFrames = panels.reduce((acc, p) => acc + p.frames, 0);
  const w = project.canvasWidth;
  const h = project.canvasHeight;

  const clipItems = panels.map((p, idx) => {
    const comment = [p.actionText, p.dialogueText].filter(Boolean).join(' / ').slice(0, 240);
    return `          <clipitem id="clipitem-${idx + 1}">
            <name>${xmlEsc(p.baseName)}</name>
            <enabled>TRUE</enabled>
            <duration>${p.frames}</duration>
            <rate>
              <timebase>${FPS}</timebase>
              <ntsc>FALSE</ntsc>
            </rate>
            <start>${p.startFrame}</start>
            <end>${p.endFrame}</end>
            <in>0</in>
            <out>${p.frames}</out>
            <file id="file-${idx + 1}">
              <name>${xmlEsc(`${p.baseName}.png`)}</name>
              <pathurl>${xmlEsc(`panels/${p.baseName}.png`)}</pathurl>
              <rate>
                <timebase>${FPS}</timebase>
                <ntsc>FALSE</ntsc>
              </rate>
              <duration>${p.frames}</duration>
              <media>
                <video>
                  <samplecharacteristics>
                    <width>${w}</width>
                    <height>${h}</height>
                  </samplecharacteristics>
                </video>
              </media>
            </file>${
              comment
                ? `
            <marker>
              <name>${xmlEsc(p.panelCode)}</name>
              <comment>${xmlEsc(comment)}</comment>
              <in>0</in>
              <out>-1</out>
            </marker>`
                : ''
            }
          </clipitem>`;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE xmeml>
<xmeml version="5">
  <sequence id="seq-1">
    <name>${xmlEsc(project.title || 'Phân Cảnh VN Storyboard')}</name>
    <duration>${totalFrames}</duration>
    <rate>
      <timebase>${FPS}</timebase>
      <ntsc>FALSE</ntsc>
    </rate>
    <media>
      <video>
        <format>
          <samplecharacteristics>
            <rate>
              <timebase>${FPS}</timebase>
              <ntsc>FALSE</ntsc>
            </rate>
            <width>${w}</width>
            <height>${h}</height>
            <anamorphic>FALSE</anamorphic>
            <pixelaspectratio>square</pixelaspectratio>
            <fielddominance>none</fielddominance>
          </samplecharacteristics>
        </format>
        <track>
${clipItems.join('\n')}
        </track>
      </video>
    </media>
  </sequence>
</xmeml>
`;
}

function buildStoryboardProScript(project: Project, panels: IndexedPanel[]): string {
  const payload = panels.map((p) => ({
    sceneCode: p.sceneCode,
    sceneTitle: p.scene.title,
    panelCode: p.panelCode,
    baseName: p.baseName,
    file: `${p.baseName}.png`,
    frames: p.frames,
    slug: [
      p.shot.properties?.shotSize,
      p.shot.properties?.cameraAngle,
      p.shot.properties?.movement,
    ]
      .filter(Boolean)
      .join(' | '),
    action: p.actionText,
    dialogue: p.dialogueText,
    notes: p.notesText,
  }));

  // Strict ES5 JavaScript for Toon Boom Storyboard Pro's embedded QtScript engine
  return `/*
 * Phan Canh VN -> Toon Boom Storyboard Pro Auto-Importer (ES5 QtScript)
 * Du an: ${project.title.replace(/\*\//g, '')}
 *
 * CACH CHAY:
 * 1. Giai nen toan bo file .zip vao 1 thu muc tren may.
 * 2. Mo Toon Boom Storyboard Pro -> tao du an moi (${project.canvasWidth}x${project.canvasHeight}, ${FPS} fps).
 * 3. Vao menu: Windows > Script Editor.
 * 4. Bam File > Import Script... -> chon file "import_to_storyboard_pro.js" nay.
 *    (Hoac dan toan bo noi dung file vao Script Editor).
 * 5. Chon ham "importPhanCanhVNProject" -> bam nut Run (hinh tam giac).
 * 6. Chon thu muc vua giai nen (thu muc chua thu muc con "panels/").
 */

var INKBOARD_META = ${JSON.stringify({
    title: project.title,
    width: project.canvasWidth,
    height: project.canvasHeight,
    fps: FPS,
  })};

var INKBOARD_PANELS = ${JSON.stringify(payload, null, 2)};

function _findPanelImage(baseDir, fileName) {
  var clean = String(baseDir || "").replace(/\\\\/g, "/").replace(/\\/+$/, "");
  var candidates = [
    clean + "/panels/" + fileName,
    clean + "/" + fileName
  ];
  for (var i = 0; i < candidates.length; i++) {
    try {
      var f = new QFile(candidates[i]);
      if (f.exists()) {
        return candidates[i];
      }
    } catch (e) {
      return candidates[0];
    }
  }
  return candidates[0];
}

function _safeSetCaption(cm, fieldName, panelId, text) {
  if (!text) return;
  try {
    cm.setPanelCaptionText(fieldName, panelId, String(text));
  } catch (e) {
    // Field name may differ in older Storyboard Pro templates
  }
}

function importPhanCanhVNProject() {
  var folder = "";
  try {
    folder = FileDialog.getExistingDirectory(
      "",
      "Chon thu muc da giai nen (co thu muc con panels/)"
    );
  } catch (e) {
    MessageBox.critical("Khong mo duoc hop thoai chon thu muc: " + e);
    return;
  }

  if (!folder) {
    MessageLog.trace("[Phan Canh VN] Da huy chon thu muc.");
    return;
  }

  var sb = new StoryboardManager();
  var lm = new LayerManager();
  var cm = new CaptionManager();

  var createdPanels = 0;
  var importedImages = 0;
  var failedImages = [];
  var lastSceneCode = "";
  var currentSceneId = "";
  var useFirstScenePanel = false;

  for (var i = 0; i < INKBOARD_PANELS.length; i++) {
    var item = INKBOARD_PANELS[i];
    var panelId = "";

    // Create a new Scene when sceneCode changes
    if (item.sceneCode !== lastSceneCode) {
      lastSceneCode = item.sceneCode;
      useFirstScenePanel = true;
      try {
        currentSceneId = sb.appendScene(item.sceneCode);
      } catch (e1) {
        currentSceneId = "";
      }

      if (currentSceneId) {
        try {
          var count = sb.numberOfPanelsInScene(currentSceneId);
          if (count > 0) {
            panelId = sb.panelInScene(currentSceneId, 0);
            useFirstScenePanel = false;
          }
        } catch (e2) {
          panelId = "";
        }
      }
    }

    // Append panel if this scene already has its first panel filled
    if (!panelId) {
      try {
        panelId = sb.appendPanel(item.panelCode);
      } catch (e3) {
        try {
          panelId = sb.appendPanel();
        } catch (e4) {
          panelId = "";
        }
      }
    }

    if (!panelId) {
      failedImages.push(item.baseName + " (khong tao duoc panel)");
      continue;
    }

    createdPanels++;

    // Set duration in frames
    try {
      sb.setPanelDuration(panelId, item.frames);
    } catch (eDur) {
      MessageLog.trace("[Phan Canh VN] Bo qua thoi luong cho " + item.baseName + ": " + eDur);
    }

    // Import panel PNG as a layer
    var imgPath = _findPanelImage(folder, item.file);
    var ok = false;
    try {
      ok = lm.importImageAsLayer(panelId, imgPath, "Flat");
    } catch (eImg1) {
      ok = false;
    }
    if (!ok) {
      try {
        ok = lm.importImageAsLayer(panelId, imgPath);
      } catch (eImg2) {
        ok = false;
      }
    }

    if (ok) {
      importedImages++;
    } else {
      failedImages.push(item.baseName + " (" + imgPath + ")");
    }

    // Populate caption fields
    var actionCombined = item.action || "";
    if (item.notes) {
      actionCombined = actionCombined ? (actionCombined + "\\n[Ghi chu] " + item.notes) : item.notes;
    }
    _safeSetCaption(cm, "Action Notes", panelId, actionCombined);
    _safeSetCaption(cm, "Dialogue", panelId, item.dialogue);
    _safeSetCaption(cm, "Slugging", panelId, item.slug);
  }

  var summary =
    "Da nhap xong tu Phan Canh VN!\\n" +
    "- Tong panel tao moi: " + createdPanels + " / " + INKBOARD_PANELS.length + "\\n" +
    "- Anh da chen thanh cong: " + importedImages + " / " + INKBOARD_PANELS.length;

  if (failedImages.length > 0) {
    summary += "\\n\\nCac panel chua chen duoc anh:\\n- " + failedImages.slice(0, 10).join("\\n- ");
  }

  MessageLog.trace("[Phan Canh VN] " + summary);
  try {
    MessageBox.information(summary);
  } catch (eMsg) {
    // ignore if headless
  }
}

// Tu dong chay neu nguoi dung bam Run truc tiep
importPhanCanhVNProject();
`;
}

function buildReadme(project: Project, slug: string, panels: IndexedPanel[]): string {
  return `GÓI XUẤT CHUẨN TOON BOOM STORYBOARD PRO
Dự án: ${project.title}
Kích thước khung: ${project.canvasWidth} x ${project.canvasHeight} px
Tổng số panel: ${panels.length} (${FPS} fps)
================================================================

CÁCH 1 (KHUYÊN DÙNG - TỰ ĐỘNG BẰNG SCRIPT, TRÁNH LỖI NHẬP TAY):
1. Giải nén TOÀN BỘ file .zip vào 1 thư mục (không để tên thư mục quá dài/có ký tự đặc biệt).
2. Mở Toon Boom Storyboard Pro -> tạo dự án trống cùng tỉ lệ (${project.canvasWidth}x${project.canvasHeight}, ${FPS} fps).
3. Mở: Windows > Script Editor.
4. Vào menu File > Import Script... -> chọn file "import_to_storyboard_pro.js".
   (Hoặc copy toàn bộ nội dung file .js dán trực tiếp vào khung Script Editor).
5. Bấm Run (nút tam giác) -> nếu có danh sách hàm, chọn "importPhanCanhVNProject".
6. Khi hộp thoại hiện ra, chọn thư mục bạn vừa giải nén (thư mục có chứa "panels/").
-> Script sẽ TỰ ĐỘNG tạo Scene, Panel, đặt thời lượng frame, chèn ảnh PNG và điền Action / Dialogue / Slugging!
-> Sau đó chỉ cần bấm File > Save để lưu thẳng thành file .sboard gốc.

LƯU Ý VỀ FILE .SBOARD:
- Định dạng .sboard là định dạng đóng độc quyền của Toon Boom (không có chuẩn mở),
  nên ứng dụng web không thể tự xuất thẳng file .sboard.
  Chạy script chính hãng bên trong Storyboard Pro là cách chuẩn & sạch lỗi nhất.

CÁC FILE PHỤ KÈM THEO (dùng khi cần chỉnh sửa ngoài):
- panels/SCxxx_Pxxx.png  : Ảnh từng cảnh độ phân giải gốc (có thể kéo thả thủ công hoặc Images as Scenes).
- vectors/SCxxx_Pxxx.svg : Vector nhiều lớp mở bằng Adobe Illustrator / Inkscape.
- ${slug}_script.fdx     : Kịch bản chuẩn Final Draft v4 (File > New From Final Draft Script).
- ${slug}_captions.csv   : Bảng dữ liệu UTF-8 (BOM) mở bằng Excel / Google Sheets.
- ${slug}_animatic.xml   : Timeline FCP XML v5 (24fps) cho Premiere Pro / DaVinci Resolve.
`;
}

export async function exportStoryboardProPackage(
  project: Project,
  onProgress?: (current: number, total: number, label: string, percent?: number) => void
): Promise<void> {
  const slug = slugify(project.title || 'phan-canh-vn');
  const panels = buildIndexedPanels(project);
  const zip = new JSZip();
  const panelsFolder = zip.folder('panels');
  const vectorsFolder = zip.folder('vectors');
  const dataUrlCache = new Map<string, string>();

  for (let i = 0; i < panels.length; i++) {
    const p = panels[i];
    const pct = Math.round(((i + 1) / Math.max(1, panels.length)) * 78);
    onProgress?.(i + 1, panels.length, `Đang xuất ${p.baseName}...`, pct);
    const svgMarkup = await buildShotSvgString(
      project,
      p.shot,
      p.globalIndex,
      undefined,
      undefined,
      dataUrlCache
    );
    vectorsFolder?.file(`${p.baseName}.svg`, svgMarkup);
    try {
      const pngBlob = await svgStringToPngBlob(
        svgMarkup,
        project.canvasWidth,
        project.canvasHeight
      );
      panelsFolder?.file(`${p.baseName}.png`, pngBlob);
    } catch {
      // If a browser blocks an external image inside SVG->Canvas, keep SVG & metadata intact
    }
    await new Promise<void>((r) => window.setTimeout(r, 0));
  }

  onProgress?.(panels.length, panels.length, 'Đang đóng gói Script, XML, FDX, CSV...', 82);
  zip.file('import_to_storyboard_pro.js', buildStoryboardProScript(project, panels));
  zip.file(`${slug}_captions.csv`, buildCaptionsCsv(panels));
  zip.file(`${slug}_script.fdx`, buildFinalDraftFdx(project, panels));
  zip.file(`${slug}_animatic.xml`, buildFinalCutXmlV5(project, panels));
  zip.file('HUONG-DAN-NHAP-STORYBOARD-PRO.txt', buildReadme(project, slug, panels));

  const zipBlob = await zip.generateAsync(
    { type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 5 } },
    (meta) => {
      const pct = 82 + Math.round((meta.percent / 100) * 18);
      onProgress?.(
        panels.length,
        panels.length,
        `Đang nén tệp ZIP (${Math.round(meta.percent)}%)...`,
        Math.min(99, pct)
      );
    }
  );
  const url = URL.createObjectURL(zipBlob);
  try {
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug}_storyboard-pro.zip`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }
}
