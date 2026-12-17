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

export async function exportWorkspaceBackupZip(projects: Project[]): Promise<{
  filename: string;
  projectCount: number;
  assetCount: number;
  audioCount: number;
}> {
  const [uploadedAssets, audioTracks] = await Promise.all([
    loadUploadedAssets(),
    loadAllAudioTracks(),
  ]);
  const customCategories = loadCustomCategories();
  const hiddenBuiltInIds = loadHiddenBuiltInIds();

  const zip = new JSZip();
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

  zip.file('projects.json', JSON.stringify(projects, null, 2));

  const libraryPayload: BackupLibraryPayload = {
    customCategories,
    hiddenBuiltInIds,
    uploadedAssets,
  };
  zip.file('library.json', JSON.stringify(libraryPayload, null, 2));

  const audioMeta: BackupAudioMetaItem[] = [];
  for (const track of audioTracks) {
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
  }
  zip.file('audio-meta.json', JSON.stringify(audioMeta, null, 2));

  const blob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  const dateTag = new Date().toISOString().slice(0, 10);
  const filename = `phan-canh-vn-backup-${dateTag}.zip`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 2500);

  return {
    filename,
    projectCount: projects.length,
    assetCount: uploadedAssets.length,
    audioCount: audioTracks.length,
  };
}

export async function importWorkspaceBackupZip(file: File): Promise<{
  projects: Project[];
  assetCount: number;
  audioCount: number;
}> {
  const zip = await JSZip.loadAsync(file);

  const projectsFile = zip.file('projects.json');
  if (!projectsFile) {
    throw new Error('Tệp .zip không phải bản sao lưu hợp lệ (thiếu projects.json).');
  }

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
        for (const m of metas) {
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
        }
      }
    } catch {
      // ignore corrupted audio meta
    }
  }

  if (audioTracks.length > 0) {
    await replaceAllAudioTracks(audioTracks);
  }

  await saveProjectsToStore(validProjects);

  return {
    projects: validProjects,
    assetCount,
    audioCount: audioTracks.length,
  };
}
