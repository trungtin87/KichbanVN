import JSZip from 'jszip';
import {
  CustomAssetItem,
  CustomLibraryCategory,
  Project,
} from '../types/storyboard';
import {
  loadCustomCategories,
  loadHiddenBuiltInIds,
  loadUploadedAssets,
  saveCustomCategories,
  saveHiddenBuiltInIds,
  saveUploadedAssets,
} from './customAssetStore';
import {
  loadAllAudioTracks,
  replaceAllAudioTracks,
  StoredAudioTrack,
} from './audioAssetStore';
import { saveProjectsToStore } from './projectStore';

interface BackupLibraryPayload {
  customCategories: CustomLibraryCategory[];
  hiddenBuiltInIds: string[];
  uploadedAssets: CustomAssetItem[];
}

interface BackupAudioMetaItem {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  createdAt: number;
  entryPath: string;
}

export interface BackupProgressInfo {
  percent: number;
  status: string;
}

export async function exportWorkspaceBackupZip(
  projects: Project[],
  onProgress?: (info: BackupProgressInfo) => void
): Promise<{
  filename: string;
  projectCount: number;
  assetCount: number;
  audioCount: number;
}> {
  onProgress?.({ percent: 8, status: 'Đang đọc thư viện ảnh & âm thanh cục bộ...' });
  const [uploadedAssets, audioTracks] = await Promise.all([
    loadUploadedAssets(),
    loadAllAudioTracks(),
  ]);
  const customCategories = loadCustomCategories();
  const hiddenBuiltInIds = loadHiddenBuiltInIds();

  const zip = new JSZip();
  onProgress?.({ percent: 24, status: `Đang đóng gói ${projects.length} dự án & ${uploadedAssets.length} ảnh...` });
  zip.file(
    'manifest.json',
    JSON.stringify(
      {
        format: 'phan-canh-vn-workspace-backup',
        version: 1,
        exportedAt: new Date().toISOString(),
        projectCount: projects.length,
        assetCount: uploadedAssets.length,
        audioCount: audioTracks.length,
      },
      null,
      2
    )
  );

  zip.file('projects.json', JSON.stringify(projects));

  const libraryPayload: BackupLibraryPayload = {
    customCategories,
    hiddenBuiltInIds,
    uploadedAssets,
  };
  zip.file('library.json', JSON.stringify(libraryPayload));

  const audioMeta: BackupAudioMetaItem[] = [];
  for (let i = 0; i < audioTracks.length; i++) {
    const track = audioTracks[i];
    const entryPath = `audio/${track.id}`;
    zip.file(entryPath, track.data);
    audioMeta.push({
      id: track.id,
      name: track.name,
      mimeType: track.mimeType,
      size: track.size,
      createdAt: track.createdAt,
      entryPath,
    });
    if (audioTracks.length > 0) {
      onProgress?.({
        percent: 28 + Math.round(((i + 1) / audioTracks.length) * 14),
        status: `Đang đóng gói âm thanh (${i + 1}/${audioTracks.length})...`,
      });
    }
  }
  zip.file('audio-meta.json', JSON.stringify(audioMeta));

  const blob = await zip.generateAsync(
    {
      type: 'blob',
      compression: 'DEFLATE',
      compressionOptions: { level: 5 },
    },
    (meta) => {
      onProgress?.({
        percent: 42 + Math.round((meta.percent / 100) * 56),
        status: `Đang nén bản sao lưu ZIP (${Math.round(meta.percent)}%)...`,
      });
    }
  );

  onProgress?.({ percent: 100, status: 'Hoàn tất sao lưu!' });
  const dateTag = new Date().toISOString().slice(0, 10);
  const filename = `phan-canh-vn-backup-${dateTag}.zip`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 10_000);

  return {
    filename,
    projectCount: projects.length,
    assetCount: uploadedAssets.length,
    audioCount: audioTracks.length,
  };
}

export async function importWorkspaceBackupZip(
  file: File,
  onProgress?: (info: BackupProgressInfo) => void
): Promise<{
  projects: Project[];
  assetCount: number;
  audioCount: number;
}> {
  onProgress?.({ percent: 10, status: 'Đang giải nén tệp sao lưu (.zip)...' });
  const zip = await JSZip.loadAsync(file);

  const projectsFile = zip.file('projects.json');
  if (!projectsFile) {
    throw new Error('Tệp .zip không phải bản sao lưu hợp lệ (thiếu projects.json).');
  }

  onProgress?.({ percent: 30, status: 'Đang đọc danh sách dự án...' });
  const projectsText = await projectsFile.async('text');
  const parsedProjects = JSON.parse(projectsText);
  if (!Array.isArray(parsedProjects) || parsedProjects.length === 0) {
    throw new Error('Không tìm thấy dự án hợp lệ trong tệp sao lưu.');
  }

  const validProjects = parsedProjects.filter(
    (p): p is Project => Boolean(p && typeof p.id === 'string' && Array.isArray(p.shots))
  );
  if (validProjects.length === 0) {
    throw new Error('Dữ liệu dự án trong tệp sao lưu bị lỗi.');
  }

  let assetCount = 0;
  const libraryFile = zip.file('library.json');
  if (libraryFile) {
    onProgress?.({ percent: 50, status: 'Đang khôi phục kho tài sản SVG/ảnh...' });
    try {
      const libText = await libraryFile.async('text');
      const lib = JSON.parse(libText) as Partial<BackupLibraryPayload>;
      if (Array.isArray(lib.customCategories)) {
        saveCustomCategories(lib.customCategories);
      }
      if (Array.isArray(lib.hiddenBuiltInIds)) {
        saveHiddenBuiltInIds(lib.hiddenBuiltInIds);
      }
      if (Array.isArray(lib.uploadedAssets)) {
        await saveUploadedAssets(lib.uploadedAssets);
        assetCount = lib.uploadedAssets.length;
      }
    } catch {
      // keep existing library if library.json malformed
    }
  }

  const audioTracks: StoredAudioTrack[] = [];
  const audioMetaFile = zip.file('audio-meta.json');
  if (audioMetaFile) {
    try {
      const metaText = await audioMetaFile.async('text');
      const metas = JSON.parse(metaText) as BackupAudioMetaItem[];
      if (Array.isArray(metas)) {
        for (let i = 0; i < metas.length; i++) {
          const m = metas[i];
          const bin = zip.file(m.entryPath);
          if (!bin) continue;
          const data = await bin.async('arraybuffer');
          audioTracks.push({
            id: m.id,
            name: m.name,
            mimeType: m.mimeType || 'audio/mpeg',
            size: data.byteLength,
            data,
            createdAt: m.createdAt || Date.now(),
          });
          onProgress?.({
            percent: 65 + Math.round(((i + 1) / Math.max(1, metas.length)) * 18),
            status: `Đang khôi phục tệp âm thanh (${i + 1}/${metas.length})...`,
          });
        }
      }
    } catch {
      // ignore corrupted audio meta
    }
  }

  if (audioTracks.length > 0) {
    onProgress?.({ percent: 86, status: 'Đang lưu tệp âm thanh vào trình duyệt...' });
    await replaceAllAudioTracks(audioTracks);
  }

  onProgress?.({ percent: 94, status: 'Đang lưu dữ liệu dự án vào IndexedDB...' });
  await saveProjectsToStore(validProjects);
  onProgress?.({ percent: 100, status: 'Hoàn tất khôi phục!' });

  return {
    projects: validProjects,
    assetCount,
    audioCount: audioTracks.length,
  };
}
