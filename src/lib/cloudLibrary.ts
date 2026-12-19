import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type {
  BrandKit,
  BuiltinTemplateCategory,
  CanvasConfig,
  CanvasLayer,
  ImageLayer,
  SavedElement,
  SavedProject,
  SavedProjectMeta,
  Slide,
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

// ---------------------------------------------------------------------------
// Saved Multi-Slide Projects (metadata + slides subcollection + chunked assets)
// ---------------------------------------------------------------------------

const ASSET_INLINE_LIMIT = 90_000;
const ASSET_MAX_CHUNKS = 12;

export async function fetchCloudProjectsMeta(uid: string): Promise<SavedProjectMeta[]> {
  const path = `users/${uid}/projects`;
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(LIST_LIMIT));
    const snap = await getDocs(q);
    const items: SavedProjectMeta[] = snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: String(d.id || docSnap.id),
        title: String(d.title || 'Desain Tanpa Judul'),
        slideCount: Math.max(1, Number(d.slideCount || 1)),
        width: Math.max(200, Number(d.width || 1080)),
        height: Math.max(200, Number(d.height || 1080)),
        thumbnailDataUrl: String(d.thumbnailDataUrl || ''),
        activeSlideId: String(d.activeSlideId || ''),
        createdAt: toMillis(d.createdAt),
        updatedAt: toMillis(d.updatedAt),
        source: 'cloud',
      };
    });
    return items.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  } catch (error) {
    return handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCloudProject(
  uid: string,
  project: SavedProject,
  isExisting = false
): Promise<SavedProjectMeta> {
  const safeId = sanitizeId(project.id, 'prj');
  const path = `users/${uid}/projects/${safeId}`;
  try {
    const parentRef = doc(db, 'users', uid, 'projects', safeId);
    const existingParent = isExisting ? await getDoc(parentRef) : null;
    const existsOnServer = Boolean(existingParent?.exists());

    // Fetch existing slides & assets to delete stale ones
    const slidesPath = `${path}/slides`;
    const assetsPath = `${path}/assets`;
    const [existingSlidesSnap, existingAssetsSnap] = existsOnServer
      ? await Promise.all([
          getDocs(query(collection(db, slidesPath), where('ownerId', '==', uid), limit(40))),
          getDocs(query(collection(db, assetsPath), where('ownerId', '==', uid), limit(200))),
        ])
      : [null, null];

    const assetMap = new Map<string, string>(); // dataUrl -> assetKey
    const newAssetChunks: Array<{ id: string; assetKey: string; index: number; data: string }> = [];
    let assetSeq = 0;

    const preparedSlides = project.slides.slice(0, 30).map((slide, order) => {
      const safeSlideId = sanitizeId(slide.id, `s${order + 1}`);
      const cleanLayers = slide.layers.map((layer) => {
        if (layer.type !== 'image') return deepStripUndefined({ ...layer });
        const img = layer as ImageLayer;
        if (img.src.startsWith('data:') && img.src.length > ASSET_INLINE_LIMIT) {
          let assetKey = assetMap.get(img.src);
          if (!assetKey) {
            assetSeq += 1;
            assetKey = `a-${assetSeq}`;
            assetMap.set(img.src, assetKey);
            const parts: string[] = [];
            for (let off = 0; off < img.src.length; off += CHUNK_SIZE) {
              parts.push(img.src.slice(off, off + CHUNK_SIZE));
            }
            if (parts.length > ASSET_MAX_CHUNKS) {
              throw new Error(`Gambar "${img.name}" terlalu besar untuk disimpan ke cloud.`);
            }
            parts.forEach((data, index) => {
              newAssetChunks.push({
                id: `${assetKey}-${index}`,
                assetKey: assetKey!,
                index,
                data,
              });
            });
          }
          return deepStripUndefined({ ...img, src: `__asset__:${assetKey}` });
        }
        return deepStripUndefined({ ...img });
      });

      const layersJson = JSON.stringify(cleanLayers);
      if (layersJson.length > 540_000) {
        throw new Error(`Slide "${slide.name}" terlalu kompleks untuk disimpan ke cloud.`);
      }

      const canvasMap = {
        width: Math.max(200, Math.min(4096, Math.round(slide.canvas.width))),
        height: Math.max(200, Math.min(4096, Math.round(slide.canvas.height))),
        presetId: String(slide.canvas.presetId || 'custom').slice(0, 64),
        backgroundColor: String(slide.canvas.backgroundColor || '#F4F3EF').slice(0, 32),
        backgroundGradient: {
          enabled: Boolean(slide.canvas.backgroundGradient.enabled),
          from: String(slide.canvas.backgroundGradient.from || '#0F172A').slice(0, 32),
          to: String(slide.canvas.backgroundGradient.to || '#1E293B').slice(0, 32),
          angle: Math.max(0, Math.min(360, Math.round(slide.canvas.backgroundGradient.angle ?? 135))),
        },
      };

      return {
        id: safeSlideId,
        order,
        name: String(slide.name || `Slide ${order + 1}`).slice(0, 80),
        canvas: canvasMap,
        layersJson,
      };
    });

    const thumb = project.thumbnailDataUrl.slice(0, 178_000);
    const cleanTitle = (project.title || 'Desain Tanpa Judul').trim().slice(0, 80) || 'Desain Tanpa Judul';
    const firstSlide = preparedSlides[0];
    const activeSlideId = sanitizeId(project.activeSlideId || firstSlide.id, 's1');

    // Commit parent + slides first
    const metaBatch = writeBatch(db);
    if (existsOnServer) {
      metaBatch.update(parentRef, {
        title: cleanTitle,
        slideCount: preparedSlides.length,
        width: firstSlide.canvas.width,
        height: firstSlide.canvas.height,
        thumbnailDataUrl: thumb,
        activeSlideId,
        updatedAt: serverTimestamp(),
      });
    } else {
      metaBatch.set(parentRef, {
        id: safeId,
        ownerId: uid,
        title: cleanTitle,
        slideCount: preparedSlides.length,
        width: firstSlide.canvas.width,
        height: firstSlide.canvas.height,
        thumbnailDataUrl: thumb,
        activeSlideId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const keepSlideIds = new Set<string>();
    for (const s of preparedSlides) {
      keepSlideIds.add(s.id);
      metaBatch.set(doc(db, 'users', uid, 'projects', safeId, 'slides', s.id), {
        id: s.id,
        ownerId: uid,
        order: s.order,
        name: s.name,
        canvas: s.canvas,
        layersJson: s.layersJson,
        updatedAt: serverTimestamp(),
      });
    }

    if (existingSlidesSnap) {
      existingSlidesSnap.docs.forEach((sd) => {
        if (!keepSlideIds.has(sd.id)) {
          metaBatch.delete(sd.ref);
        }
      });
    }
    await metaBatch.commit();

    // Commit old asset deletes + new asset chunks
    if ((existingAssetsSnap && existingAssetsSnap.docs.length > 0) || newAssetChunks.length > 0) {
      const chunkOps: Array<() => void> = [];
      let currentBatch = writeBatch(db);
      let opCount = 0;

      const flush = async () => {
        if (opCount > 0) {
          await currentBatch.commit();
          currentBatch = writeBatch(db);
          opCount = 0;
        }
      };

      if (existingAssetsSnap) {
        for (const ad of existingAssetsSnap.docs) {
          currentBatch.delete(ad.ref);
          opCount += 1;
          if (opCount >= 400) await flush();
        }
      }

      for (const ch of newAssetChunks) {
        currentBatch.set(doc(db, 'users', uid, 'projects', safeId, 'assets', ch.id), {
          ownerId: uid,
          assetKey: ch.assetKey,
          index: ch.index,
          data: ch.data,
          createdAt: serverTimestamp(),
        });
        opCount += 1;
        if (opCount >= 400) await flush();
      }

      await flush();
      void chunkOps;
    }

    const now = Date.now();
    return {
      id: safeId,
      title: cleanTitle,
      slideCount: preparedSlides.length,
      width: firstSlide.canvas.width,
      height: firstSlide.canvas.height,
      thumbnailDataUrl: thumb,
      activeSlideId,
      createdAt: project.createdAt || now,
      updatedAt: now,
      source: 'cloud',
    };
  } catch (error) {
    return handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadCloudProject(uid: string, projectId: string): Promise<SavedProject | null> {
  const path = `users/${uid}/projects/${projectId}`;
  try {
    const parentSnap = await getDoc(doc(db, 'users', uid, 'projects', projectId));
    if (!parentSnap.exists()) return null;
    const meta = parentSnap.data();

    const [slidesSnap, assetsSnap] = await Promise.all([
      getDocs(query(collection(db, `${path}/slides`), where('ownerId', '==', uid), limit(40))),
      getDocs(query(collection(db, `${path}/assets`), where('ownerId', '==', uid), limit(250))),
    ]);

    // Reassemble chunked assets
    const chunkGroups = new Map<string, Array<{ index: number; data: string }>>();
    assetsSnap.docs.forEach((d) => {
      const data = d.data();
      const key = String(data.assetKey || '');
      if (!key) return;
      const list = chunkGroups.get(key) || [];
      list.push({ index: Number(data.index ?? 0), data: String(data.data ?? '') });
      chunkGroups.set(key, list);
    });
    const assetDataUrls = new Map<string, string>();
    chunkGroups.forEach((parts, key) => {
      parts.sort((a, b) => a.index - b.index);
      assetDataUrls.set(key, parts.map((p) => p.data).join(''));
    });

    const slides: Slide[] = slidesSnap.docs
      .map((sd) => {
        const d = sd.data();
        const rawLayers = JSON.parse(String(d.layersJson || '[]')) as CanvasLayer[];
        const restoredLayers = rawLayers.map((l) => {
          if (l.type === 'image' && typeof l.src === 'string' && l.src.startsWith('__asset__:')) {
            const key = l.src.slice('__asset__:'.length);
            const fullSrc = assetDataUrls.get(key) || '';
            return { ...l, src: fullSrc } as CanvasLayer;
          }
          return l;
        });
        const canvas = d.canvas as CanvasConfig;
        return {
          order: Number(d.order ?? 0),
          slide: {
            id: String(d.id || sd.id),
            name: String(d.name || 'Slide'),
            canvas: {
              ...canvas,
              backgroundGradient: { ...canvas.backgroundGradient },
            },
            layers: restoredLayers,
          } as Slide,
        };
      })
      .sort((a, b) => a.order - b.order)
      .map((entry) => entry.slide);

    if (slides.length === 0) return null;

    return {
      id: String(meta.id || projectId),
      title: String(meta.title || 'Desain Tanpa Judul'),
      slideCount: slides.length,
      width: Number(meta.width || slides[0].canvas.width),
      height: Number(meta.height || slides[0].canvas.height),
      thumbnailDataUrl: String(meta.thumbnailDataUrl || ''),
      activeSlideId: String(meta.activeSlideId || slides[0].id),
      createdAt: toMillis(meta.createdAt),
      updatedAt: toMillis(meta.updatedAt),
      source: 'cloud',
      slides,
    };
  } catch (error) {
    return handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function renameCloudProject(
  uid: string,
  projectId: string,
  title: string
): Promise<void> {
  const path = `users/${uid}/projects/${projectId}`;
  try {
    const cleanTitle = title.trim().slice(0, 80) || 'Desain Tanpa Judul';
    await updateDoc(doc(db, 'users', uid, 'projects', projectId), {
      title: cleanTitle,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    return handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCloudProject(uid: string, projectId: string): Promise<void> {
  const path = `users/${uid}/projects/${projectId}`;
  try {
    const [slidesSnap, assetsSnap] = await Promise.all([
      getDocs(query(collection(db, `${path}/slides`), where('ownerId', '==', uid), limit(40))),
      getDocs(query(collection(db, `${path}/assets`), where('ownerId', '==', uid), limit(250))),
    ]);

    let batch = writeBatch(db);
    let count = 0;
    const flush = async () => {
      if (count > 0) {
        await batch.commit();
        batch = writeBatch(db);
        count = 0;
      }
    };

    for (const d of slidesSnap.docs) {
      batch.delete(d.ref);
      count += 1;
      if (count >= 400) await flush();
    }
    for (const d of assetsSnap.docs) {
      batch.delete(d.ref);
      count += 1;
      if (count >= 400) await flush();
    }
    batch.delete(doc(db, 'users', uid, 'projects', projectId));
    count += 1;
    await flush();
  } catch (error) {
    return handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Brand Kit (single doc at users/{uid}/brandKit/default)
// ---------------------------------------------------------------------------

export async function fetchCloudBrandKit(uid: string): Promise<BrandKit | null> {
  const path = `users/${uid}/brandKit/default`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'brandKit', 'default'));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      brandName: String(d.brandName || ''),
      colors: Array.isArray(d.colors) ? d.colors.map(String).slice(0, 24) : [],
      primaryFont: String(d.primaryFont || 'Plus Jakarta Sans'),
      secondaryFont: String(d.secondaryFont || 'DM Sans'),
      logoSrc: typeof d.logoSrc === 'string' && d.logoSrc.length > 0 ? d.logoSrc : undefined,
      logoWidth: typeof d.logoWidth === 'number' ? d.logoWidth : undefined,
      logoHeight: typeof d.logoHeight === 'number' ? d.logoHeight : undefined,
      updatedAt: toMillis(d.updatedAt),
      source: 'cloud',
    };
  } catch (error) {
    return handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCloudBrandKit(uid: string, kit: BrandKit): Promise<BrandKit> {
  const path = `users/${uid}/brandKit/default`;
  try {
    const logoSrc = (kit.logoSrc || '').slice(0, 238_000);
    const payload: Record<string, unknown> = {
      ownerId: uid,
      brandName: (kit.brandName || '').trim().slice(0, 60),
      colors: kit.colors.slice(0, 24).map((c) => c.slice(0, 32)),
      primaryFont: (kit.primaryFont || 'Plus Jakarta Sans').slice(0, 80),
      secondaryFont: (kit.secondaryFont || 'DM Sans').slice(0, 80),
      logoSrc,
      updatedAt: serverTimestamp(),
    };
    if (typeof kit.logoWidth === 'number' && kit.logoWidth >= 0 && kit.logoWidth <= 4096) {
      payload.logoWidth = Math.round(kit.logoWidth);
    }
    if (typeof kit.logoHeight === 'number' && kit.logoHeight >= 0 && kit.logoHeight <= 4096) {
      payload.logoHeight = Math.round(kit.logoHeight);
    }
    await setDoc(doc(db, 'users', uid, 'brandKit', 'default'), payload);
    return {
      ...kit,
      logoSrc: logoSrc || undefined,
      updatedAt: Date.now(),
      source: 'cloud',
    };
  } catch (error) {
    return handleFirestoreError(error, OperationType.WRITE, path);
  }
}
