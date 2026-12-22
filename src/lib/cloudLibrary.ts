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
  CustomTextEffectPreset,
  GrainEffect,
  GraphicPreset,
  GraphicPresetCategory,
  ImageBlurConfig,
  ImageLayer,
  SavedElement,
  SavedProject,
  SavedProjectMeta,
  Slide,
  TextEffect3D,
  TextTemplate,
  TextTemplateLayerSpec,
} from '../types/editor';
import { db, handleFirestoreError, OperationType } from './firebase';
import type { FontPairingItem } from './fontPairings';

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
        name: String(data.name || 'Custom Template'),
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
      name: (template.name || 'Custom Template').trim().slice(0, 60) || 'Custom Template',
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
          name: String(data.name || 'Element'),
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
    const cleanName = (el.name || 'Element').trim().slice(0, 80) || 'Element';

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
        throw new Error('Element size exceeds cloud storage limit.');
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
        title: String(d.title || 'Untitled Design'),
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
              throw new Error(`Image "${img.name}" is too large to save to the cloud.`);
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
        throw new Error(`Slide "${slide.name}" is too complex to save to the cloud.`);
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
    const cleanTitle = (project.title || 'Untitled Design').trim().slice(0, 80) || 'Untitled Design';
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
      title: String(meta.title || 'Untitled Design'),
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
    const cleanTitle = title.trim().slice(0, 80) || 'Untitled Design';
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

// ---------------------------------------------------------------------------
// Public Admin Catalog (Read: Anyone incl. guests | Write: Verified Admin)
// ---------------------------------------------------------------------------

function clampNum(value: unknown, min: number, max: number, fallback: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function clampColor(value: unknown, fallback: string): string {
  const s = typeof value === 'string' ? value.trim() : '';
  if (s.length >= 4 && s.length <= 32) return s;
  return fallback;
}

function parseTemplateDoc(docId: string, data: Record<string, unknown>, source: 'cloud' | 'global'): TextTemplate {
  const tpl: TextTemplate = {
    id: String(data.id || docId),
    name: String(data.name || 'Custom Template'),
    category: (data.category as BuiltinTemplateCategory) || 'Editorial & Poster',
    description: String(data.description || ''),
    previewBg: String(data.previewBg || '#131713'),
    previewAccent: String(data.previewAccent || '#84CC16'),
    fonts: Array.isArray(data.fonts) ? data.fonts.map(String) : [],
    layers: Array.isArray(data.layers) ? (data.layers as TextTemplateLayerSpec[]) : [],
    isCustom: true,
    source,
    isGlobal: source === 'global',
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
}

function buildTemplatePayload(uid: string, safeId: string, template: TextTemplate): Record<string, unknown> {
  const cleanLayers = deepStripUndefined(template.layers.slice(0, 40));
  const cleanFonts = template.fonts.slice(0, 10).map((f) => String(f || '').slice(0, 80));

  const payload: Record<string, unknown> = {
    id: safeId,
    ownerId: uid,
    name: (template.name || 'Custom Template').trim().slice(0, 60) || 'Custom Template',
    category: template.category,
    description: (template.description || '').trim().slice(0, 140),
    previewBg: clampColor(template.previewBg, '#131713'),
    previewAccent: clampColor(template.previewAccent, '#84CC16'),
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
      from: clampColor(template.suggestedGradient.from, '#0F172A'),
      to: clampColor(template.suggestedGradient.to, '#1E293B'),
      angle: Math.round(clampNum(template.suggestedGradient.angle, 0, 360, 135)),
    };
  }

  return payload;
}

export async function fetchPublicTemplates(): Promise<TextTemplate[]> {
  const path = 'publicTemplates';
  try {
    const q = query(collection(db, path), where('ownerId', '>', ''), limit(LIST_LIMIT));
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => parseTemplateDoc(docSnap.id, docSnap.data(), 'global'))
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  } catch (error) {
    return handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function savePublicTemplate(
  uid: string,
  template: TextTemplate
): Promise<TextTemplate> {
  const safeId = sanitizeId(template.id, 'tpl');
  const path = `publicTemplates/${safeId}`;
  try {
    const payload = buildTemplatePayload(uid, safeId, template);
    await setDoc(doc(db, 'publicTemplates', safeId), payload);
    return {
      ...template,
      id: safeId,
      isCustom: true,
      isGlobal: true,
      source: 'global',
      createdAt: template.createdAt || Date.now(),
    };
  } catch (error) {
    return handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deletePublicTemplate(templateId: string): Promise<void> {
  const path = `publicTemplates/${templateId}`;
  try {
    await deleteDoc(doc(db, 'publicTemplates', templateId));
  } catch (error) {
    return handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchPublicElements(): Promise<SavedElement[]> {
  const path = 'publicElements';
  try {
    const q = query(collection(db, path), where('ownerId', '>', ''), limit(LIST_LIMIT));
    const snap = await getDocs(q);
    const results = await Promise.all(
      snap.docs.map(async (docSnap): Promise<SavedElement | null> => {
        const data = docSnap.data();
        const elementId = String(data.id || docSnap.id);
        let src = '';

        if (data.isChunked === true) {
          const chunksPath = `publicElements/${elementId}/chunks`;
          try {
            const cq = query(
              collection(db, chunksPath),
              where('ownerId', '>', ''),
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
          name: String(data.name || 'Element'),
          src,
          mimeType: (data.mimeType as SavedElement['mimeType']) || 'image/png',
          naturalWidth: Math.max(1, Number(data.naturalWidth || 100)),
          naturalHeight: Math.max(1, Number(data.naturalHeight || 100)),
          createdAt: toMillis(data.createdAt),
          source: 'global',
          isGlobal: true,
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

export async function savePublicElement(
  uid: string,
  el: SavedElement
): Promise<SavedElement> {
  const safeId = sanitizeId(el.id, 'el');
  const path = `publicElements/${safeId}`;
  const mimeType = inferMimeType(el);
  const srcLen = el.src.length;

  try {
    const parentRef = doc(db, 'publicElements', safeId);
    const naturalWidth = Math.max(1, Math.min(4096, Math.round(el.naturalWidth || 100)));
    const naturalHeight = Math.max(1, Math.min(4096, Math.round(el.naturalHeight || 100)));
    const cleanName = (el.name || 'Element').trim().slice(0, 80) || 'Element';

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
        throw new Error('Element size exceeds cloud storage limit.');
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
        const chunkRef = doc(db, 'publicElements', safeId, 'chunks', `c-${index}`);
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
      source: 'global',
      isGlobal: true,
    };
  } catch (error) {
    return handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deletePublicElement(elementId: string): Promise<void> {
  const path = `publicElements/${elementId}`;
  try {
    const chunksPath = `publicElements/${elementId}/chunks`;
    const cq = query(
      collection(db, chunksPath),
      where('ownerId', '>', ''),
      limit(MAX_CHUNKS + 2)
    );
    const cSnap = await getDocs(cq);

    const batch = writeBatch(db);
    cSnap.docs.forEach((cd) => {
      batch.delete(cd.ref);
    });
    batch.delete(doc(db, 'publicElements', elementId));
    await batch.commit();
  } catch (error) {
    return handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function sanitizeEffect3D(fx: TextEffect3D): Record<string, unknown> {
  const out: Record<string, unknown> = {
    enabled: Boolean(fx.enabled),
    depth: clampNum(fx.depth, 0, 60, 0),
    angle: clampNum(fx.angle, 0, 360, 45),
    extrudeColor: clampColor(fx.extrudeColor, '#18181B'),
    outerStrokeWidth: clampNum(fx.outerStrokeWidth, 0, 32, 0),
    outerStrokeColor: clampColor(fx.outerStrokeColor, '#000000'),
    hollow: Boolean(fx.hollow),
    neonEnabled: Boolean(fx.neonEnabled),
    neonColor: clampColor(fx.neonColor, '#A3E635'),
    neonBlur: clampNum(fx.neonBlur, 0, 60, 12),
  };
  if (typeof fx.presetId === 'string' && fx.presetId.length > 0) {
    out.presetId = fx.presetId.slice(0, 32);
  }
  if (typeof fx.extrudeEndColor === 'string' && fx.extrudeEndColor.length <= 32) {
    out.extrudeEndColor = fx.extrudeEndColor;
  }
  return out;
}

function sanitizeGrainEffect(g: GrainEffect): Record<string, unknown> {
  const out: Record<string, unknown> = {
    enabled: Boolean(g.enabled),
    intensity: clampNum(g.intensity, 0, 100, 0),
    size: clampNum(g.size, 0.1, 16, 1.5),
    density: clampNum(g.density, 0, 100, 50),
    seed: Number.isFinite(Number(g.seed)) ? Number(g.seed) : 42,
    invert: Boolean(g.invert),
  };
  if (g.mode === 'dissolve' || g.mode === 'soft' || g.mode === 'halftone') {
    out.mode = g.mode;
  }
  if (g.softness !== undefined) {
    out.softness = clampNum(g.softness, 0, 100, 0);
  }
  if (g.duotoneEnabled !== undefined) {
    out.duotoneEnabled = Boolean(g.duotoneEnabled);
  }
  if (typeof g.shadowColor === 'string' && g.shadowColor.length <= 32) {
    out.shadowColor = g.shadowColor;
  }
  if (typeof g.highlightColor === 'string' && g.highlightColor.length <= 32) {
    out.highlightColor = g.highlightColor;
  }
  return out;
}

function sanitizeBlurConfig(b: ImageBlurConfig): Record<string, unknown> {
  const validModes = ['none', 'gaussian', 'field', 'motion', 'radial', 'tilt-shift'] as const;
  const mode = validModes.includes(b.mode) ? b.mode : 'none';
  const out: Record<string, unknown> = {
    mode,
    amount: clampNum(b.amount, 0, 50, 0),
    angle: clampNum(b.angle, -360, 360, 0),
    centerX: Number.isFinite(Number(b.centerX)) ? Number(b.centerX) : 0.5,
    centerY: Number.isFinite(Number(b.centerY)) ? Number(b.centerY) : 0.5,
    radialStyle: b.radialStyle === 'spin' ? 'spin' : 'zoom',
    focusPos: Number.isFinite(Number(b.focusPos)) ? Number(b.focusPos) : 0.5,
    focusWidth: Number.isFinite(Number(b.focusWidth)) ? Number(b.focusWidth) : 0.25,
    feather: Number.isFinite(Number(b.feather)) ? Number(b.feather) : 0.2,
    pins: Array.isArray(b.pins) ? deepStripUndefined(b.pins.slice(0, 20)) : [],
  };
  if (Array.isArray(b.stack)) {
    out.stack = deepStripUndefined(b.stack.slice(0, 12));
  }
  return out;
}

export async function fetchPublicTextPresets(): Promise<CustomTextEffectPreset[]> {
  const path = 'publicTextPresets';
  try {
    const q = query(collection(db, path), where('ownerId', '>', ''), limit(LIST_LIMIT));
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap): CustomTextEffectPreset => {
        const d = docSnap.data();
        const preset: CustomTextEffectPreset = {
          id: String(d.id || docSnap.id),
          name: String(d.name || 'Custom Style'),
          previewText: String(d.previewText || 'STYLE'),
          createdAt: toMillis(d.createdAt),
          fontFamily: String(d.fontFamily || 'Plus Jakarta Sans'),
          fontWeight: Number(d.fontWeight || 700),
          fill: String(d.fill || '#FFFFFF'),
          stroke: String(d.stroke || '#000000'),
          strokeWidth: Number(d.strokeWidth || 0),
          isGlobal: true,
          source: 'global',
        };
        if (d.fillGradient && typeof d.fillGradient === 'object') {
          const g = d.fillGradient as Record<string, unknown>;
          preset.fillGradient = {
            enabled: Boolean(g.enabled),
            from: String(g.from || '#84CC16'),
            to: String(g.to || '#22D3EE'),
            angle: Number(g.angle ?? 90),
          };
        }
        if (d.effect3d && typeof d.effect3d === 'object') {
          preset.effect3d = d.effect3d as TextEffect3D;
        }
        if (typeof d.shadowEnabled === 'boolean') preset.shadowEnabled = d.shadowEnabled;
        if (typeof d.shadowColor === 'string') preset.shadowColor = d.shadowColor;
        if (typeof d.shadowBlur === 'number') preset.shadowBlur = d.shadowBlur;
        if (typeof d.shadowOffsetX === 'number') preset.shadowOffsetX = d.shadowOffsetX;
        if (typeof d.shadowOffsetY === 'number') preset.shadowOffsetY = d.shadowOffsetY;
        if (d.blurConfig && typeof d.blurConfig === 'object') {
          preset.blurConfig = d.blurConfig as ImageBlurConfig;
        }
        if (d.grainEffect && typeof d.grainEffect === 'object') {
          preset.grainEffect = d.grainEffect as GrainEffect;
        }
        return preset;
      })
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  } catch (error) {
    return handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function savePublicTextPreset(
  uid: string,
  preset: CustomTextEffectPreset
): Promise<CustomTextEffectPreset> {
  const safeId = sanitizeId(preset.id, 'fx');
  const path = `publicTextPresets/${safeId}`;
  try {
    const payload: Record<string, unknown> = {
      id: safeId,
      ownerId: uid,
      name: (preset.name || 'Custom Style').trim().slice(0, 60) || 'Custom Style',
      previewText: (preset.previewText || 'STYLE').trim().slice(0, 24) || 'STYLE',
      fontFamily: (preset.fontFamily || 'Plus Jakarta Sans').trim().slice(0, 80) || 'Plus Jakarta Sans',
      fontWeight: clampNum(preset.fontWeight, 100, 900, 700),
      fill: clampColor(preset.fill, '#FFFFFF'),
      stroke: clampColor(preset.stroke, '#000000'),
      strokeWidth: clampNum(preset.strokeWidth, 0, 40, 0),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    if (preset.fillGradient) {
      payload.fillGradient = {
        enabled: Boolean(preset.fillGradient.enabled),
        from: clampColor(preset.fillGradient.from, '#84CC16'),
        to: clampColor(preset.fillGradient.to, '#22D3EE'),
        angle: Math.round(clampNum(preset.fillGradient.angle, 0, 360, 90)),
      };
    }
    if (preset.effect3d) {
      payload.effect3d = sanitizeEffect3D(preset.effect3d);
    }
    if (typeof preset.shadowEnabled === 'boolean') {
      payload.shadowEnabled = preset.shadowEnabled;
    }
    if (typeof preset.shadowColor === 'string' && preset.shadowColor.length <= 32) {
      payload.shadowColor = preset.shadowColor;
    }
    if (preset.shadowBlur !== undefined) {
      payload.shadowBlur = clampNum(preset.shadowBlur, 0, 120, 0);
    }
    if (preset.shadowOffsetX !== undefined) {
      payload.shadowOffsetX = clampNum(preset.shadowOffsetX, -120, 120, 0);
    }
    if (preset.shadowOffsetY !== undefined) {
      payload.shadowOffsetY = clampNum(preset.shadowOffsetY, -120, 120, 0);
    }
    if (preset.blurConfig) {
      payload.blurConfig = sanitizeBlurConfig(preset.blurConfig);
    }
    if (preset.grainEffect) {
      payload.grainEffect = sanitizeGrainEffect(preset.grainEffect);
    }

    await setDoc(doc(db, 'publicTextPresets', safeId), payload);
    return {
      ...preset,
      id: safeId,
      isGlobal: true,
      source: 'global',
      createdAt: preset.createdAt || Date.now(),
    };
  } catch (error) {
    return handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deletePublicTextPreset(presetId: string): Promise<void> {
  const path = `publicTextPresets/${presetId}`;
  try {
    await deleteDoc(doc(db, 'publicTextPresets', presetId));
  } catch (error) {
    return handleFirestoreError(error, OperationType.DELETE, path);
  }
}

const VALID_PAIRING_CATEGORIES = ['Editorial', 'Modern', 'Bold', 'Minimal', 'Playful'] as const;

export async function fetchPublicFontPairings(): Promise<FontPairingItem[]> {
  const path = 'publicFontPairings';
  try {
    const q = query(collection(db, path), where('ownerId', '>', ''), limit(LIST_LIMIT));
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap): FontPairingItem => {
        const d = docSnap.data();
        const cat = VALID_PAIRING_CATEGORIES.includes(
          d.category as (typeof VALID_PAIRING_CATEGORIES)[number]
        )
          ? (d.category as FontPairingItem['category'])
          : 'Modern';
        const transform =
          d.headingTransform === 'uppercase' || d.headingTransform === 'lowercase'
            ? d.headingTransform
            : 'none';
        return {
          id: String(d.id || docSnap.id),
          name: String(d.name || 'Custom Pairing'),
          category: cat,
          headingFont: String(d.headingFont || 'Playfair Display'),
          headingWeight: Number(d.headingWeight || 700),
          headingItalic: Boolean(d.headingItalic),
          bodyFont: String(d.bodyFont || 'DM Sans'),
          bodyWeight: Number(d.bodyWeight || 400),
          headingSample: String(d.headingSample || 'Headline Sample'),
          bodySample: String(d.bodySample || 'Supporting body text sample.'),
          description: String(d.description || ''),
          headingLetterSpacing:
            typeof d.headingLetterSpacing === 'number' ? d.headingLetterSpacing : 0,
          headingLineHeight: typeof d.headingLineHeight === 'number' ? d.headingLineHeight : 1.08,
          bodyLineHeight: typeof d.bodyLineHeight === 'number' ? d.bodyLineHeight : 1.5,
          headingTransform: transform,
          isCustom: true,
          isGlobal: true,
          source: 'global',
          createdAt: toMillis(d.createdAt),
        };
      })
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  } catch (error) {
    return handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function savePublicFontPairing(
  uid: string,
  pairing: FontPairingItem
): Promise<FontPairingItem> {
  const safeId = sanitizeId(pairing.id, 'fp');
  const path = `publicFontPairings/${safeId}`;
  try {
    const category = VALID_PAIRING_CATEGORIES.includes(pairing.category)
      ? pairing.category
      : 'Modern';
    const headingTransform =
      pairing.headingTransform === 'uppercase' || pairing.headingTransform === 'lowercase'
        ? pairing.headingTransform
        : 'none';

    const payload: Record<string, unknown> = {
      id: safeId,
      ownerId: uid,
      name: (pairing.name || 'Custom Pairing').trim().slice(0, 60) || 'Custom Pairing',
      category,
      headingFont:
        (pairing.headingFont || 'Playfair Display').trim().slice(0, 80) || 'Playfair Display',
      headingWeight: clampNum(pairing.headingWeight, 100, 900, 700),
      headingItalic: Boolean(pairing.headingItalic),
      bodyFont: (pairing.bodyFont || 'DM Sans').trim().slice(0, 80) || 'DM Sans',
      bodyWeight: clampNum(pairing.bodyWeight, 100, 900, 400),
      headingSample:
        (pairing.headingSample || 'Headline Sample').trim().slice(0, 60) || 'Headline Sample',
      bodySample:
        (pairing.bodySample || 'Supporting body text sample.').trim().slice(0, 160) ||
        'Supporting body text sample.',
      description: (pairing.description || '').trim().slice(0, 140),
      headingLetterSpacing: clampNum(pairing.headingLetterSpacing ?? 0, -20, 40, 0),
      headingLineHeight: clampNum(pairing.headingLineHeight ?? 1.08, 0.7, 2.5, 1.08),
      bodyLineHeight: clampNum(pairing.bodyLineHeight ?? 1.5, 0.8, 2.8, 1.5),
      headingTransform,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(doc(db, 'publicFontPairings', safeId), payload);
    return {
      ...pairing,
      id: safeId,
      category,
      headingTransform,
      isCustom: true,
      isGlobal: true,
      source: 'global',
      createdAt: pairing.createdAt || Date.now(),
    };
  } catch (error) {
    return handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deletePublicFontPairing(pairingId: string): Promise<void> {
  const path = `publicFontPairings/${pairingId}`;
  try {
    await deleteDoc(doc(db, 'publicFontPairings', pairingId));
  } catch (error) {
    return handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function migrateAdminAssetsToPublic(
  uid: string,
  adminTemplates: TextTemplate[],
  adminElements: SavedElement[],
  adminTextPresets: CustomTextEffectPreset[],
  existingPublicTemplateIds: Set<string>,
  existingPublicElementIds: Set<string>,
  existingPublicPresetIds: Set<string>,
  adminFontPairings: FontPairingItem[] = [],
  existingPublicPairingIds: Set<string> = new Set()
): Promise<{ templates: number; elements: number; presets: number; pairings: number }> {
  let templates = 0;
  let elements = 0;
  let presets = 0;
  let pairings = 0;

  for (const tpl of adminTemplates) {
    if (tpl.isGlobal || existingPublicTemplateIds.has(tpl.id)) continue;
    if (!tpl.layers || tpl.layers.length === 0) continue;
    try {
      await savePublicTemplate(uid, tpl);
      existingPublicTemplateIds.add(tpl.id);
      templates += 1;
    } catch {
      // Keep migrating remaining items if one fails
    }
  }

  for (const el of adminElements) {
    if (el.isGlobal || existingPublicElementIds.has(el.id)) continue;
    if (!el.src || el.src.length > CHUNK_SIZE * MAX_CHUNKS) continue;
    try {
      await savePublicElement(uid, el);
      existingPublicElementIds.add(el.id);
      elements += 1;
    } catch {
      // Keep migrating remaining items if one fails
    }
  }

  for (const preset of adminTextPresets) {
    if (preset.isGlobal || existingPublicPresetIds.has(preset.id)) continue;
    try {
      await savePublicTextPreset(uid, preset);
      existingPublicPresetIds.add(preset.id);
      presets += 1;
    } catch {
      // Keep migrating remaining items if one fails
    }
  }

  for (const pair of adminFontPairings) {
    if (pair.isGlobal || existingPublicPairingIds.has(pair.id)) continue;
    try {
      await savePublicFontPairing(uid, pair);
      existingPublicPairingIds.add(pair.id);
      pairings += 1;
    } catch {
      // Keep migrating remaining items if one fails
    }
  }

  return { templates, elements, presets, pairings };
}

// ---------------------------------------------------------------------------
// Private User Graphic Presets (Element + Text Bundles)
// ---------------------------------------------------------------------------

export async function fetchCloudGraphicPresets(uid: string): Promise<GraphicPreset[]> {
  const path = `users/${uid}/graphicPresets`;
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(LIST_LIMIT)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const d = docSnap.data();
        const item: GraphicPreset = {
          id: String(d.id || docSnap.id),
          ownerId: String(d.ownerId || uid),
          name: String(d.name || 'Graphic Preset'),
          category: (d.category as GraphicPresetCategory) || 'Custom',
          layersJson: String(d.layersJson || '[]'),
          layerCount: Math.max(1, Number(d.layerCount ?? 1)),
          fonts: Array.isArray(d.fonts) ? d.fonts.map(String).slice(0, 10) : [],
          width: Math.max(1, Number(d.width ?? 200)),
          height: Math.max(1, Number(d.height ?? 100)),
          previewBg: String(d.previewBg || '#131713'),
          createdAt: toMillis(d.createdAt),
          updatedAt: toMillis(d.updatedAt),
          source: 'cloud',
        };
        if (typeof d.previewText === 'string' && d.previewText.length > 0) {
          item.previewText = d.previewText;
        }
        if (typeof d.previewAccent === 'string' && d.previewAccent.length > 0) {
          item.previewAccent = d.previewAccent;
        }
        return item;
      })
      .sort((a, b) => b.createdAt - a.createdAt);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveCloudGraphicPreset(
  uid: string,
  preset: GraphicPreset
): Promise<GraphicPreset> {
  const id = sanitizeId(preset.id, 'grp');
  const path = `users/${uid}/graphicPresets/${id}`;
  const validCategories: GraphicPresetCategory[] = [
    'Badges',
    'Cards',
    'Labels',
    'Stickers',
    'Headers',
    'Custom',
  ];
  const category = validCategories.includes(preset.category) ? preset.category : 'Custom';
  const payload: Record<string, unknown> = {
    id,
    ownerId: uid,
    name: preset.name.trim().slice(0, 60) || 'Graphic Preset',
    category,
    layersJson: preset.layersJson.slice(0, 250000),
    layerCount: Math.max(1, Math.min(40, Math.round(preset.layerCount))),
    fonts: preset.fonts.map((f) => f.slice(0, 80)).slice(0, 10),
    width: Math.max(1, Math.min(8192, Math.round(preset.width))),
    height: Math.max(1, Math.min(8192, Math.round(preset.height))),
    previewBg: (preset.previewBg || '#131713').slice(0, 32),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (preset.previewText) payload.previewText = preset.previewText.slice(0, 40);
  if (preset.previewAccent) payload.previewAccent = preset.previewAccent.slice(0, 32);

  try {
    await setDoc(doc(db, path), payload);
    return {
      ...preset,
      id,
      ownerId: uid,
      category,
      source: 'cloud',
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteCloudGraphicPreset(
  uid: string,
  presetId: string
): Promise<void> {
  const id = sanitizeId(presetId, 'grp');
  const path = `users/${uid}/graphicPresets/${id}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

