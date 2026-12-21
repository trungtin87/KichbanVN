import { Project } from '../types/storyboard';
import { createSintelOfficialProject } from '../data/sintelPreset';

export const LEGACY_PROJECTS_KEY = 'inkboard_projects_v4';
const DB_NAME = 'inkboard_projects_db';
const DB_VERSION = 1;
const PROJECTS_STORE = 'projects';
const META_STORE = 'meta';
const OFFICIAL_SAMPLE_MIGRATION_KEY = 'official_template_sintel_v1';
const LEGACY_DEMO_ID = 'proj_demo_cafe';

export function cloneSnapshot<T>(value: T): T {
  if (typeof structuredClone === 'function') {
    try {
      return structuredClone(value);
    } catch {
      // Fallback for edge cases
    }
  }
  return JSON.parse(JSON.stringify(value)) as T;
}

export function migrateLegacyDemoInList(list: Project[]): {
  projects: Project[];
  changed: boolean;
} {
  const hasOfficial = list.some((p) => p.id === 'proj_sintel_official');
  const hasLegacyDemo = list.some((p) => p.id === LEGACY_DEMO_ID);
  if (hasOfficial) {
    return { projects: list, changed: false };
  }
  const sintel = createSintelOfficialProject();
  if (hasLegacyDemo) {
    const remaining = list.filter((p) => p.id !== LEGACY_DEMO_ID);
    return { projects: [sintel, ...remaining], changed: true };
  }
  return { projects: [sintel, ...list], changed: true };
}

export function readLegacyLocalProjects(): Project[] {
  try {
    const raw = localStorage.getItem(LEGACY_PROJECTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.filter((p) => p && typeof p.id === 'string' && Array.isArray(p.shots));
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

function openProjectsDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB not available'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(PROJECTS_STORE)) {
        db.createObjectStore(PROJECTS_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(META_STORE)) {
        db.createObjectStore(META_STORE, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Cannot open projects IndexedDB'));
  });
}

async function markSintelMigrationDone(db?: IDBDatabase): Promise<void> {
  try {
    localStorage.setItem(OFFICIAL_SAMPLE_MIGRATION_KEY, '1');
  } catch {
    // ignore
  }
  if (!db) return;
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([META_STORE], 'readwrite');
      tx.objectStore(META_STORE).put({
        key: OFFICIAL_SAMPLE_MIGRATION_KEY,
        value: true,
        updatedAt: Date.now(),
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export async function saveProjectsToStore(projects: Project[]): Promise<void> {
  try {
    const db = await openProjectsDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([PROJECTS_STORE, META_STORE], 'readwrite');
      const pStore = tx.objectStore(PROJECTS_STORE);
      const mStore = tx.objectStore(META_STORE);

      pStore.clear();
      for (const proj of projects) {
        pStore.put(proj);
      }
      mStore.put({
        key: 'order',
        ids: projects.map((p) => p.id),
        updatedAt: Date.now(),
      });
      mStore.put({
        key: OFFICIAL_SAMPLE_MIGRATION_KEY,
        value: true,
        updatedAt: Date.now(),
      });

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Failed to write projects'));
    });
    try {
      localStorage.setItem(OFFICIAL_SAMPLE_MIGRATION_KEY, '1');
    } catch {
      // ignore
    }
  } catch {
    // Fallback to localStorage only if IndexedDB fails
    try {
      localStorage.setItem(LEGACY_PROJECTS_KEY, JSON.stringify(projects));
      localStorage.setItem(OFFICIAL_SAMPLE_MIGRATION_KEY, '1');
    } catch {
      // ignore quota error
    }
  }
}

export async function loadProjectsFromStore(): Promise<Project[] | null> {
  try {
    const db = await openProjectsDb();
    const { items, orderIds, sintelMigrated } = await new Promise<{
      items: Project[];
      orderIds: string[] | null;
      sintelMigrated: boolean;
    }>((resolve, reject) => {
      const tx = db.transaction([PROJECTS_STORE, META_STORE], 'readonly');
      const pStore = tx.objectStore(PROJECTS_STORE);
      const mStore = tx.objectStore(META_STORE);

      const getAllReq = pStore.getAll();
      const getOrderReq = mStore.get('order');
      const getMigReq = mStore.get(OFFICIAL_SAMPLE_MIGRATION_KEY);

      tx.oncomplete = () => {
        const rawItems = (getAllReq.result as Project[]) || [];
        const orderMeta = getOrderReq.result as { ids?: string[] } | undefined;
        const migMeta = getMigReq.result as { value?: boolean } | undefined;
        resolve({
          items: rawItems.filter((p) => p && typeof p.id === 'string' && Array.isArray(p.shots)),
          orderIds: Array.isArray(orderMeta?.ids) ? orderMeta!.ids : null,
          sintelMigrated: Boolean(migMeta?.value),
        });
      };
      tx.onerror = () => reject(tx.error || new Error('Failed to read projects'));
    });

    if (items.length > 0) {
      if (orderIds && orderIds.length > 0) {
        const rank = new Map(orderIds.map((id, idx) => [id, idx]));
        items.sort((a, b) => {
          const ra = rank.has(a.id) ? rank.get(a.id)! : Number.MAX_SAFE_INTEGER;
          const rb = rank.has(b.id) ? rank.get(b.id)! : Number.MAX_SAFE_INTEGER;
          if (ra !== rb) return ra - rb;
          return (b.updatedAt || 0) - (a.updatedAt || 0);
        });
      } else {
        items.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      }

      if (!sintelMigrated) {
        const migrated = migrateLegacyDemoInList(items);
        if (migrated.changed) {
          await saveProjectsToStore(migrated.projects);
          return migrated.projects;
        }
        await markSintelMigrationDone(db);
      }
      return items;
    }

    // One-time seamless migration from legacy localStorage
    const legacy = readLegacyLocalProjects();
    if (legacy.length > 0) {
      const finalLegacy = sintelMigrated ? legacy : migrateLegacyDemoInList(legacy).projects;
      await saveProjectsToStore(finalLegacy);
      try {
        localStorage.removeItem(LEGACY_PROJECTS_KEY);
      } catch {
        // ignore
      }
      return finalLegacy;
    }

    return null;
  } catch {
    const legacy = readLegacyLocalProjects();
    if (legacy.length === 0) return null;
    const alreadyMigrated = (() => {
      try {
        return localStorage.getItem(OFFICIAL_SAMPLE_MIGRATION_KEY) === '1';
      } catch {
        return false;
      }
    })();
    if (alreadyMigrated) return legacy;
    return migrateLegacyDemoInList(legacy).projects;
  }
}
