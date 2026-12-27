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
  type DocumentData,
} from 'firebase/firestore';
import { SEED_ARTWORKS } from '../data/seedArtworks';
import type { Artwork, ArtworkFormInput, CreatorProfile } from '../types/artwork';
import { buildArtworkPayload, generateSafeId } from '../utils/artworkLogic';
import { db, handleFirestoreError, OperationType } from './firebase';

const ARTWORKS_COLLECTION = 'artworks';
const CREATORS_COLLECTION = 'creators';
const LOCAL_ARTWORKS_KEY = 'zaojing_local_artworks_v1';
const HIDDEN_SEED_IDS_KEY = 'zaojing_hidden_seeds_v1';

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') {
    return value;
  }
  return new Date().toISOString();
}

function docToArtwork(id: string, data: DocumentData): Artwork {
  return {
    id,
    authorId: String(data.authorId ?? ''),
    authorName: String(data.authorName ?? '独立创作者'),
    title: String(data.title ?? ''),
    summary: String(data.summary ?? ''),
    mediaType: data.mediaType === 'video' ? 'video' : 'image',
    mediaUrl: String(data.mediaUrl ?? ''),
    posterUrl: String(data.posterUrl ?? ''),
    aspectRatio: data.aspectRatio ?? '4:3',
    category: String(data.category ?? '视觉实验'),
    modelName: String(data.modelName ?? ''),
    workflowEngine: String(data.workflowEngine ?? ''),
    prompt: String(data.prompt ?? ''),
    negativePrompt: String(data.negativePrompt ?? ''),
    parameters: (data.parameters && typeof data.parameters === 'object' ? data.parameters : {}) as Artwork['parameters'],
    workflowSteps: Array.isArray(data.workflowSteps) ? data.workflowSteps : [],
    workflowCode: String(data.workflowCode ?? ''),
    tags: Array.isArray(data.tags) ? data.tags : [],
    visibility: data.visibility === 'draft' ? 'draft' : 'public',
    featured: Boolean(data.featured),
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
    source: 'cloud',
  };
}

// --- Local Storage Layer (Instant offline drafts & unauthenticated studio uploads) ---

export function loadLocalArtworks(): Artwork[] {
  try {
    const raw = localStorage.getItem(LOCAL_ARTWORKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as Artwork[];
  } catch {
    return [];
  }
}

export function saveLocalArtworks(items: Artwork[]): void {
  try {
    localStorage.setItem(LOCAL_ARTWORKS_KEY, JSON.stringify(items));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function loadHiddenSeedIds(): string[] {
  try {
    const raw = localStorage.getItem(HIDDEN_SEED_IDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as string[]) : [];
  } catch {
    return [];
  }
}

export function saveHiddenSeedIds(ids: string[]): void {
  try {
    localStorage.setItem(HIDDEN_SEED_IDS_KEY, JSON.stringify(ids));
  } catch {
    // Ignore
  }
}

export function createLocalArtwork(input: ArtworkFormInput, authorId = 'local-creator', authorName = '我的画廊'): Artwork {
  const now = new Date().toISOString();
  const payload = buildArtworkPayload(input, authorId, authorName);
  const newItem: Artwork = {
    ...payload,
    id: generateSafeId('local'),
    createdAt: now,
    updatedAt: now,
    source: 'local',
  };
  const current = loadLocalArtworks();
  saveLocalArtworks([newItem, ...current]);
  return newItem;
}

export function updateLocalArtwork(artwork: Artwork, input: ArtworkFormInput): Artwork {
  const now = new Date().toISOString();
  const payload = buildArtworkPayload(input, artwork.authorId, artwork.authorName);
  const updated: Artwork = {
    ...payload,
    id: artwork.id,
    createdAt: artwork.createdAt,
    updatedAt: now,
    source: 'local',
  };

  if (artwork.source === 'seed') {
    // Override seed locally by hiding original seed and storing edited local copy
    const hidden = new Set(loadHiddenSeedIds());
    hidden.add(artwork.id);
    saveHiddenSeedIds(Array.from(hidden));
    const current = loadLocalArtworks().filter((x) => x.id !== artwork.id);
    saveLocalArtworks([updated, ...current]);
    return updated;
  }

  const current = loadLocalArtworks();
  const next = current.map((item) => (item.id === artwork.id ? updated : item));
  saveLocalArtworks(next);
  return updated;
}

export function deleteLocalArtwork(artwork: Artwork): void {
  if (artwork.source === 'seed') {
    const hidden = new Set(loadHiddenSeedIds());
    hidden.add(artwork.id);
    saveHiddenSeedIds(Array.from(hidden));
    return;
  }
  const current = loadLocalArtworks();
  saveLocalArtworks(current.filter((item) => item.id !== artwork.id));
}

export function getVisibleSeedArtworks(): Artwork[] {
  const hidden = new Set(loadHiddenSeedIds());
  return SEED_ARTWORKS.filter((item) => !hidden.has(item.id));
}

// --- Firebase Firestore Cloud Layer ---

export async function fetchPublicCloudArtworks(): Promise<Artwork[]> {
  try {
    const q = query(
      collection(db, ARTWORKS_COLLECTION),
      where('visibility', '==', 'public'),
      limit(50),
    );
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map((d) => docToArtwork(d.id, d.data()))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ARTWORKS_COLLECTION);
  }
}

export async function fetchCreatorCloudArtworks(uid: string): Promise<Artwork[]> {
  try {
    const q = query(
      collection(db, ARTWORKS_COLLECTION),
      where('authorId', '==', uid),
      limit(50),
    );
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map((d) => docToArtwork(d.id, d.data()))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ARTWORKS_COLLECTION);
  }
}

export async function createCloudArtwork(
  input: ArtworkFormInput,
  uid: string,
  displayName: string,
): Promise<Artwork> {
  const id = generateSafeId('art');
  const path = `${ARTWORKS_COLLECTION}/${id}`;
  const payload = buildArtworkPayload(input, uid, displayName);

  try {
    await setDoc(doc(db, ARTWORKS_COLLECTION, id), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const now = new Date().toISOString();
    return {
      ...payload,
      id,
      createdAt: now,
      updatedAt: now,
      source: 'cloud',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCloudArtwork(
  artwork: Artwork,
  input: ArtworkFormInput,
): Promise<Artwork> {
  const path = `${ARTWORKS_COLLECTION}/${artwork.id}`;
  const payload = buildArtworkPayload(input, artwork.authorId, artwork.authorName);

  try {
    await updateDoc(doc(db, ARTWORKS_COLLECTION, artwork.id), {
      title: payload.title,
      summary: payload.summary,
      mediaType: payload.mediaType,
      mediaUrl: payload.mediaUrl,
      posterUrl: payload.posterUrl,
      aspectRatio: payload.aspectRatio,
      category: payload.category,
      modelName: payload.modelName,
      workflowEngine: payload.workflowEngine,
      prompt: payload.prompt,
      negativePrompt: payload.negativePrompt,
      parameters: payload.parameters,
      workflowSteps: payload.workflowSteps,
      workflowCode: payload.workflowCode,
      tags: payload.tags,
      visibility: payload.visibility,
      featured: payload.featured,
      updatedAt: serverTimestamp(),
    });
    return {
      ...payload,
      id: artwork.id,
      createdAt: artwork.createdAt,
      updatedAt: new Date().toISOString(),
      source: 'cloud',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCloudArtwork(artworkId: string): Promise<void> {
  const path = `${ARTWORKS_COLLECTION}/${artworkId}`;
  try {
    await deleteDoc(doc(db, ARTWORKS_COLLECTION, artworkId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchCreatorProfile(uid: string): Promise<CreatorProfile | null> {
  const path = `${CREATORS_COLLECTION}/${uid}`;
  try {
    const snap = await getDoc(doc(db, CREATORS_COLLECTION, uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      uid: String(data.uid ?? uid),
      displayName: String(data.displayName ?? ''),
      tagline: String(data.tagline ?? ''),
      bio: String(data.bio ?? ''),
      specialty: String(data.specialty ?? ''),
      location: String(data.location ?? ''),
      website: String(data.website ?? ''),
      updatedAt: timestampToIso(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCreatorProfile(profile: Omit<CreatorProfile, 'updatedAt'>): Promise<CreatorProfile> {
  const path = `${CREATORS_COLLECTION}/${profile.uid}`;
  try {
    await setDoc(doc(db, CREATORS_COLLECTION, profile.uid), {
      uid: profile.uid,
      displayName: profile.displayName.trim().slice(0, 80),
      tagline: profile.tagline.trim().slice(0, 160),
      bio: profile.bio.trim().slice(0, 1000),
      specialty: profile.specialty.trim().slice(0, 160),
      location: profile.location.trim().slice(0, 80),
      website: profile.website.trim().slice(0, 200),
      updatedAt: serverTimestamp(),
    });
    return {
      ...profile,
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
