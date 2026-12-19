import type {
  BrandKit,
  SavedElement,
  SavedProject,
  SavedProjectMeta,
  Slide,
  TextTemplate,
} from '../types/editor';

export interface SavedDraft {
  version: 1;
  title: string;
  slides: Slide[];
  activeSlideId: string;
  updatedAt: number;
}

const DB_NAME = 'rupa-studio-local-db';
const DB_VERSION = 4;
const STORE_NAME = 'drafts';
const ELEMENTS_STORE = 'saved-elements';
const TEMPLATES_STORE = 'custom-templates';
const PROJECTS_STORE = 'saved-projects';
const BRAND_KIT_STORE = 'brand-kit';
const ACTIVE_KEY = 'active-draft';
const BRAND_KIT_KEY = 'default';
const FALLBACK_STORAGE_KEY = 'rupa_studio_active_draft_v1';
const FALLBACK_ELEMENTS_KEY = 'rupa_studio_saved_elements_v1';
const FALLBACK_TEMPLATES_KEY = 'rupa_studio_custom_templates_v1';
const FALLBACK_BRAND_KIT_KEY = 'rupa_studio_brand_kit_v1';

function openDraftDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
      if (!db.objectStoreNames.contains(ELEMENTS_STORE)) {
        db.createObjectStore(ELEMENTS_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(TEMPLATES_STORE)) {
        db.createObjectStore(TEMPLATES_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(PROJECTS_STORE)) {
        db.createObjectStore(PROJECTS_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(BRAND_KIT_STORE)) {
        db.createObjectStore(BRAND_KIT_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB'));
  });
}

function isValidDraft(val: unknown): val is SavedDraft {
  if (!val || typeof val !== 'object') return false;
  const d = val as Partial<SavedDraft>;
  return (
    d.version === 1 &&
    typeof d.title === 'string' &&
    Array.isArray(d.slides) &&
    d.slides.length > 0 &&
    typeof d.activeSlideId === 'string'
  );
}

export async function saveDraft(draft: SavedDraft): Promise<void> {
  try {
    const db = await openDraftDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(draft, ACTIVE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    try {
      localStorage.setItem(FALLBACK_STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // Storage quota full or blocked; skip silently.
    }
  }
}

export async function loadDraft(): Promise<SavedDraft | null> {
  try {
    const db = await openDraftDb();
    const record = await new Promise<unknown>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(ACTIVE_KEY);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (isValidDraft(record)) return record;
  } catch {
    // Fallback to localStorage below
  }

  try {
    const raw = localStorage.getItem(FALLBACK_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return isValidDraft(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export async function clearDraft(): Promise<void> {
  try {
    const db = await openDraftDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(ACTIVE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore
  }
  try {
    localStorage.removeItem(FALLBACK_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export async function loadSavedElements(): Promise<SavedElement[]> {
  try {
    const db = await openDraftDb();
    const list = await new Promise<SavedElement[]>((resolve, reject) => {
      const tx = db.transaction(ELEMENTS_STORE, 'readonly');
      const req = tx.objectStore(ELEMENTS_STORE).getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  } catch {
    try {
      const raw = localStorage.getItem(FALLBACK_ELEMENTS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
}

export async function saveElementItem(item: SavedElement): Promise<void> {
  try {
    const db = await openDraftDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(ELEMENTS_STORE, 'readwrite');
      tx.objectStore(ELEMENTS_STORE).put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    try {
      const existing = await loadSavedElements();
      localStorage.setItem(FALLBACK_ELEMENTS_KEY, JSON.stringify([item, ...existing].slice(0, 30)));
    } catch {
      // ignore quota
    }
  }
}

export async function deleteElementItem(id: string): Promise<void> {
  try {
    const db = await openDraftDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(ELEMENTS_STORE, 'readwrite');
      tx.objectStore(ELEMENTS_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    try {
      const existing = await loadSavedElements();
      localStorage.setItem(
        FALLBACK_ELEMENTS_KEY,
        JSON.stringify(existing.filter((x) => x.id !== id))
      );
    } catch {
      // ignore
    }
  }
}

export async function loadCustomTemplates(): Promise<TextTemplate[]> {
  try {
    const db = await openDraftDb();
    const list = await new Promise<TextTemplate[]>((resolve, reject) => {
      const tx = db.transaction(TEMPLATES_STORE, 'readonly');
      const req = tx.objectStore(TEMPLATES_STORE).getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  } catch {
    try {
      const raw = localStorage.getItem(FALLBACK_TEMPLATES_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
}

export async function saveCustomTemplateLocal(template: TextTemplate): Promise<void> {
  try {
    const db = await openDraftDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(TEMPLATES_STORE, 'readwrite');
      tx.objectStore(TEMPLATES_STORE).put(template);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    try {
      const existing = await loadCustomTemplates();
      const deduped = [template, ...existing.filter((x) => x.id !== template.id)].slice(0, 40);
      localStorage.setItem(FALLBACK_TEMPLATES_KEY, JSON.stringify(deduped));
    } catch {
      // ignore quota
    }
  }
}

export async function deleteCustomTemplateLocal(id: string): Promise<void> {
  try {
    const db = await openDraftDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(TEMPLATES_STORE, 'readwrite');
      tx.objectStore(TEMPLATES_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    try {
      const existing = await loadCustomTemplates();
      localStorage.setItem(
        FALLBACK_TEMPLATES_KEY,
        JSON.stringify(existing.filter((x) => x.id !== id))
      );
    } catch {
      // ignore
    }
  }
}

// ---------------------------------------------------------------------------
// Saved Multi-Slide Projects (local IndexedDB)
// ---------------------------------------------------------------------------

export async function loadLocalProjectsMeta(): Promise<SavedProjectMeta[]> {
  try {
    const db = await openDraftDb();
    const list = await new Promise<SavedProject[]>((resolve, reject) => {
      const tx = db.transaction(PROJECTS_STORE, 'readonly');
      const req = tx.objectStore(PROJECTS_STORE).getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return list
      .map(({ slides: _slides, ...meta }) => meta)
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  } catch {
    return [];
  }
}

export async function loadLocalProject(id: string): Promise<SavedProject | null> {
  try {
    const db = await openDraftDb();
    const record = await new Promise<SavedProject | undefined>((resolve, reject) => {
      const tx = db.transaction(PROJECTS_STORE, 'readonly');
      const req = tx.objectStore(PROJECTS_STORE).get(id);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return record || null;
  } catch {
    return null;
  }
}

export async function saveLocalProject(project: SavedProject): Promise<void> {
  try {
    const db = await openDraftDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(PROJECTS_STORE, 'readwrite');
      tx.objectStore(PROJECTS_STORE).put(project);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore quota
  }
}

export async function deleteLocalProject(id: string): Promise<void> {
  try {
    const db = await openDraftDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(PROJECTS_STORE, 'readwrite');
      tx.objectStore(PROJECTS_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore
  }
}

// ---------------------------------------------------------------------------
// Brand Kit (local IndexedDB + localStorage fallback)
// ---------------------------------------------------------------------------

export async function loadLocalBrandKit(): Promise<BrandKit | null> {
  try {
    const db = await openDraftDb();
    const record = await new Promise<BrandKit | undefined>((resolve, reject) => {
      const tx = db.transaction(BRAND_KIT_STORE, 'readonly');
      const req = tx.objectStore(BRAND_KIT_STORE).get(BRAND_KIT_KEY);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (record && typeof record === 'object') return record;
  } catch {
    // fallback
  }

  try {
    const raw = localStorage.getItem(FALLBACK_BRAND_KIT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as BrandKit;
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export async function saveLocalBrandKit(kit: BrandKit): Promise<void> {
  try {
    const db = await openDraftDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(BRAND_KIT_STORE, 'readwrite');
      tx.objectStore(BRAND_KIT_STORE).put(kit, BRAND_KIT_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    try {
      localStorage.setItem(FALLBACK_BRAND_KIT_KEY, JSON.stringify(kit));
    } catch {
      // ignore quota
    }
  }
}
