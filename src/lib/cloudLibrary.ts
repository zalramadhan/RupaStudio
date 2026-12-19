import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import type {
  BuiltinTemplateCategory,
  SavedElement,
  TextTemplate,
  TextTemplateLayerSpec,
} from '../types/editor';
import { db, handleFirestoreError, OperationType } from './firebase';

const INLINE_THRESHOLD = 240_000;
const CHUNK_SIZE = 220_000;
const MAX_CHUNKS = 8;
const LIST_LIMIT = 60;

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

function sanitizeId(raw: string, prefix: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
  if (cleaned.length > 0) return cleaned;
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function deepStripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => deepStripUndefined(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = deepStripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

function inferMimeType(el: SavedElement): 'image/png' | 'image/jpeg' | 'image/webp' {
  if (el.mimeType === 'image/png' || el.mimeType === 'image/jpeg' || el.mimeType === 'image/webp') {
    return el.mimeType;
  }
  if (el.src.startsWith('data:image/webp')) return 'image/webp';
  if (el.src.startsWith('data:image/jpeg') || el.src.startsWith('data:image/jpg')) {
    return 'image/jpeg';
  }
  return 'image/png';
}

// ---------------------------------------------------------------------------
// Custom Text Templates
// ---------------------------------------------------------------------------

export async function fetchCloudTemplates(uid: string): Promise<TextTemplate[]> {
  const path = `users/${uid}/templates`;
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(LIST_LIMIT)
    );
    const snap = await getDocs(q);
    const items: TextTemplate[] = snap.docs.map((docSnap) => {
      const data = docSnap.data();
      const tpl: TextTemplate = {
        id: String(data.id || docSnap.id),
        name: String(data.name || 'Template Kustom'),
        category: (data.category as BuiltinTemplateCategory) || 'Editorial & Poster',
        description: String(data.description || ''),
        previewBg: String(data.previewBg || '#131713'),
        previewAccent: String(data.previewAccent || '#84CC16'),
        fonts: Array.isArray(data.fonts) ? data.fonts.map(String) : [],
        layers: Array.isArray(data.layers) ? (data.layers as TextTemplateLayerSpec[]) : [],
        isCustom: true,
        source: 'cloud',
        createdAt: toMillis(data.createdAt),
      };
      if (typeof data.suggestedCanvasBg === 'string' && data.suggestedCanvasBg.length > 0) {
        tpl.suggestedCanvasBg = data.suggestedCanvasBg;
      }
      if (data.suggestedGradient && typeof data.suggestedGradient === 'object') {
        const g = data.suggestedGradient as Record<string, unknown>;
        tpl.suggestedGradient = {
          enabled: Boolean(g.enabled),
          from: String(g.from || '#0F172A'),
          to: String(g.to || '#1E293B'),
          angle: Number(g.angle ?? 135),
        };
      }
      return tpl;
    });
    return items.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  } catch (error) {
    return handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCloudTemplate(
  uid: string,
  template: TextTemplate
): Promise<TextTemplate> {
  const safeId = sanitizeId(template.id, 'tpl');
  const path = `users/${uid}/templates/${safeId}`;
  try {
    const cleanLayers = deepStripUndefined(template.layers.slice(0, 40));
    const cleanFonts = template.fonts.slice(0, 10).map((f) => f.slice(0, 80));

    const payload: Record<string, unknown> = {
      id: safeId,
      ownerId: uid,
      name: (template.name || 'Template Kustom').trim().slice(0, 60) || 'Template Kustom',
      category: template.category,
      description: (template.description || '').trim().slice(0, 140),
      previewBg: (template.previewBg || '#131713').slice(0, 32),
      previewAccent: (template.previewAccent || '#84CC16').slice(0, 32),
      fonts: cleanFonts,
      layers: cleanLayers,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    if (template.suggestedCanvasBg && template.suggestedCanvasBg.length <= 32) {
      payload.suggestedCanvasBg = template.suggestedCanvasBg;
    }

    if (template.suggestedGradient) {
      payload.suggestedGradient = {
        enabled: Boolean(template.suggestedGradient.enabled),
        from: (template.suggestedGradient.from || '#0F172A').slice(0, 32),
        to: (template.suggestedGradient.to || '#1E293B').slice(0, 32),
        angle: Math.max(0, Math.min(360, Math.round(template.suggestedGradient.angle ?? 135))),
      };
    }

    await setDoc(doc(db, 'users', uid, 'templates', safeId), payload);
    return {
      ...template,
      id: safeId,
      isCustom: true,
      source: 'cloud',
      createdAt: template.createdAt || Date.now(),
    };
  } catch (error) {
    return handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteCloudTemplate(uid: string, templateId: string): Promise<void> {
  const path = `users/${uid}/templates/${templateId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'templates', templateId));
  } catch (error) {
    return handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Saved Reusable JPG/PNG/WebP Elements (inline or chunked for Firestore 1MB cap)
// ---------------------------------------------------------------------------

export async function fetchCloudElements(uid: string): Promise<SavedElement[]> {
  const path = `users/${uid}/elements`;
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(LIST_LIMIT)
    );
    const snap = await getDocs(q);
    const results = await Promise.all(
      snap.docs.map(async (docSnap): Promise<SavedElement | null> => {
        const data = docSnap.data();
        const elementId = String(data.id || docSnap.id);
        let src = '';

        if (data.isChunked === true) {
          const chunksPath = `users/${uid}/elements/${elementId}/chunks`;
          try {
            const cq = query(
              collection(db, chunksPath),
              where('ownerId', '==', uid),
              limit(MAX_CHUNKS)
            );
            const cSnap = await getDocs(cq);
            const parts = cSnap.docs
              .map((cd) => ({
                index: Number(cd.data().index ?? 0),
                data: String(cd.data().data ?? ''),
              }))
              .sort((a, b) => a.index - b.index);
            src = parts.map((p) => p.data).join('');
          } catch (chunkErr) {
            handleFirestoreError(chunkErr, OperationType.LIST, chunksPath);
          }
        } else {
          src = String(data.inlineSrc || '');
        }

        if (!src) return null;

        return {
          id: elementId,
          name: String(data.name || 'Elemen'),
          src,
          mimeType: (data.mimeType as SavedElement['mimeType']) || 'image/png',
          naturalWidth: Math.max(1, Number(data.naturalWidth || 100)),
          naturalHeight: Math.max(1, Number(data.naturalHeight || 100)),
          createdAt: toMillis(data.createdAt),
          source: 'cloud',
        };
      })
    );

    return results
      .filter((item): item is SavedElement => item !== null)
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  } catch (error) {
    return handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCloudElement(
  uid: string,
  el: SavedElement
): Promise<SavedElement> {
  const safeId = sanitizeId(el.id, 'el');
  const path = `users/${uid}/elements/${safeId}`;
  const mimeType = inferMimeType(el);
  const srcLen = el.src.length;

  try {
    const parentRef = doc(db, 'users', uid, 'elements', safeId);
    const naturalWidth = Math.max(1, Math.min(4096, Math.round(el.naturalWidth || 100)));
    const naturalHeight = Math.max(1, Math.min(4096, Math.round(el.naturalHeight || 100)));
    const cleanName = (el.name || 'Elemen').trim().slice(0, 80) || 'Elemen';

    if (srcLen <= INLINE_THRESHOLD) {
      await setDoc(parentRef, {
        id: safeId,
        ownerId: uid,
        name: cleanName,
        mimeType,
        naturalWidth,
        naturalHeight,
        isChunked: false,
        chunkCount: 0,
        inlineSrc: el.src,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const chunks: string[] = [];
      for (let offset = 0; offset < srcLen; offset += CHUNK_SIZE) {
        chunks.push(el.src.slice(offset, offset + CHUNK_SIZE));
      }
      if (chunks.length > MAX_CHUNKS) {
        throw new Error('Ukuran elemen melebihi batas penyimpanan cloud.');
      }

      const batch = writeBatch(db);
      batch.set(parentRef, {
        id: safeId,
        ownerId: uid,
        name: cleanName,
        mimeType,
        naturalWidth,
        naturalHeight,
        isChunked: true,
        chunkCount: chunks.length,
        inlineSrc: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      chunks.forEach((chunkData, index) => {
        const chunkRef = doc(db, 'users', uid, 'elements', safeId, 'chunks', `c-${index}`);
        batch.set(chunkRef, {
          ownerId: uid,
          index,
          data: chunkData,
          createdAt: serverTimestamp(),
        });
      });
      await batch.commit();
    }

    return {
      ...el,
      id: safeId,
      mimeType,
      source: 'cloud',
    };
  } catch (error) {
    return handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCloudElement(uid: string, elementId: string): Promise<void> {
  const path = `users/${uid}/elements/${elementId}`;
  try {
    const chunksPath = `users/${uid}/elements/${elementId}/chunks`;
    const cq = query(
      collection(db, chunksPath),
      where('ownerId', '==', uid),
      limit(MAX_CHUNKS + 2)
    );
    const cSnap = await getDocs(cq);

    const batch = writeBatch(db);
    cSnap.docs.forEach((cd) => {
      batch.delete(cd.ref);
    });
    batch.delete(doc(db, 'users', uid, 'elements', elementId));
    await batch.commit();
  } catch (error) {
    return handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// One-time Local -> Cloud Migration Helper
// ---------------------------------------------------------------------------

export async function migrateLocalAssetsToCloud(
  uid: string,
  localElements: SavedElement[],
  localTemplates: TextTemplate[],
  existingCloudElementIds: Set<string>,
  existingCloudTemplateIds: Set<string>
): Promise<{ migratedElements: number; migratedTemplates: number }> {
  let migratedElements = 0;
  let migratedTemplates = 0;

  for (const el of localElements) {
    if (existingCloudElementIds.has(el.id)) continue;
    if (el.src.length > CHUNK_SIZE * MAX_CHUNKS) continue;
    try {
      await saveCloudElement(uid, el);
      migratedElements += 1;
    } catch {
      // Skip failing individual item so migration keeps moving
    }
  }

  for (const tpl of localTemplates) {
    if (existingCloudTemplateIds.has(tpl.id)) continue;
    if (!tpl.layers || tpl.layers.length === 0) continue;
    try {
      await saveCloudTemplate(uid, tpl);
      migratedTemplates += 1;
    } catch {
      // Skip failing individual item
    }
  }

  return { migratedElements, migratedTemplates };
}
