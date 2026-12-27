const DB_NAME = 'zaojing_gallery_media_v1';
const STORE_NAME = 'media_blobs';
const LOCAL_PREFIX = 'local-media://';

const objectUrlCache = new Map<string, string>();

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open media store'));
  });
}

export function isLocalMediaUrl(url: string): boolean {
  return typeof url === 'string' && url.startsWith(LOCAL_PREFIX);
}

export async function saveLocalMediaFile(file: File): Promise<{ refUrl: string; previewUrl: string; mimeType: string }> {
  const id = `m_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const refUrl = `${LOCAL_PREFIX}${id}`;
  const db = await openMediaDb();

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(file, id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to store media file'));
  });

  const previewUrl = URL.createObjectURL(file);
  objectUrlCache.set(refUrl, previewUrl);
  return { refUrl, previewUrl, mimeType: file.type };
}

export async function resolveLocalMediaUrl(refUrl: string): Promise<{ url: string; mimeType: string } | null> {
  if (!isLocalMediaUrl(refUrl)) {
    return { url: refUrl, mimeType: '' };
  }

  const cached = objectUrlCache.get(refUrl);
  const id = refUrl.slice(LOCAL_PREFIX.length);

  try {
    const db = await openMediaDb();
    const blob = await new Promise<Blob | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve(req.result as Blob | undefined);
      req.onerror = () => reject(req.error);
    });

    if (!blob) return null;
    if (cached) {
      return { url: cached, mimeType: blob.type };
    }
    const previewUrl = URL.createObjectURL(blob);
    objectUrlCache.set(refUrl, previewUrl);
    return { url: previewUrl, mimeType: blob.type };
  } catch {
    return null;
  }
}

export async function deleteLocalMediaUrl(refUrl: string): Promise<void> {
  if (!isLocalMediaUrl(refUrl)) return;
  const cached = objectUrlCache.get(refUrl);
  if (cached) {
    URL.revokeObjectURL(cached);
    objectUrlCache.delete(refUrl);
  }
  const id = refUrl.slice(LOCAL_PREFIX.length);
  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Best-effort cleanup
  }
}
