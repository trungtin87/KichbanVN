export interface StoredAudioTrack {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  data: ArrayBuffer;
  createdAt: number;
}

const DB_NAME = 'inkboard_audio_db';
const DB_VERSION = 1;
const STORE_NAME = 'audio_tracks';

function openAudioDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB not available'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Cannot open audio IndexedDB'));
  });
}

export async function saveAudioTrackFile(id: string, file: File): Promise<StoredAudioTrack> {
  const data = await file.arrayBuffer();
  const track: StoredAudioTrack = {
    id,
    name: file.name,
    mimeType: file.type || 'audio/mpeg',
    size: file.size,
    data,
    createdAt: Date.now(),
  };
  await putAudioTrackRecord(track);
  return track;
}

export async function putAudioTrackRecord(track: StoredAudioTrack): Promise<void> {
  const db = await openAudioDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(track);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Failed to save audio track'));
  });
}

export async function loadAudioTrack(id: string): Promise<StoredAudioTrack | null> {
  if (!id) return null;
  try {
    const db = await openAudioDb();
    return await new Promise<StoredAudioTrack | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve((req.result as StoredAudioTrack) || null);
      req.onerror = () => reject(req.error || new Error('Failed to read audio track'));
    });
  } catch {
    return null;
  }
}

export async function loadAllAudioTracks(): Promise<StoredAudioTrack[]> {
  try {
    const db = await openAudioDb();
    return await new Promise<StoredAudioTrack[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve((req.result as StoredAudioTrack[]) || []);
      req.onerror = () => reject(req.error || new Error('Failed to list audio tracks'));
    });
  } catch {
    return [];
  }
}

export async function replaceAllAudioTracks(tracks: StoredAudioTrack[]): Promise<void> {
  const db = await openAudioDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.clear();
    for (const track of tracks) {
      store.put(track);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Failed to replace audio tracks'));
  });
}

export async function deleteAudioTrack(id: string): Promise<void> {
  if (!id) return;
  try {
    const db = await openAudioDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Failed to delete audio track'));
    });
  } catch {
    // ignore
  }
}

export function trackToBlob(track: StoredAudioTrack): Blob {
  return new Blob([track.data], { type: track.mimeType || 'audio/mpeg' });
}
