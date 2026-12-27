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
  updateDoc,
  where,
  type DocumentData,
} from 'firebase/firestore';
import { SEED_ENTRIES } from '../data/seedEntries';
import type { StudioEntry, StudioEntryFormInput } from '../types/entry';
import { generateSafeId } from '../utils/artworkLogic';
import { buildEntryPayload } from '../utils/entryLogic';
import { db, handleFirestoreError, OperationType } from './firebase';

const ENTRIES_COLLECTION = 'entries';
const LOCAL_ENTRIES_KEY = 'zaojing_local_entries_v1';
const HIDDEN_SEED_ENTRIES_KEY = 'zaojing_hidden_seed_entries_v1';

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') {
    return value;
  }
  return new Date().toISOString();
}

function docToEntry(id: string, data: DocumentData): StudioEntry {
  const entryType =
    data.entryType === 'project' || data.entryType === 'article' || data.entryType === 'idea'
      ? data.entryType
      : 'idea';

  return {
    id,
    authorId: String(data.authorId ?? ''),
    authorName: String(data.authorName ?? '独立创作者'),
    entryType,
    title: String(data.title ?? ''),
    summary: String(data.summary ?? ''),
    content: String(data.content ?? ''),
    category: String(data.category ?? '创作笔记'),
    status: data.status ?? 'published',
    coverUrl: String(data.coverUrl ?? ''),
    demoUrl: String(data.demoUrl ?? ''),
    repoUrl: String(data.repoUrl ?? ''),
    promptSnippet: String(data.promptSnippet ?? ''),
    techStack: Array.isArray(data.techStack) ? data.techStack : [],
    tags: Array.isArray(data.tags) ? data.tags : [],
    readingTime: String(data.readingTime ?? ''),
    visibility: data.visibility === 'draft' ? 'draft' : 'public',
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
    source: 'cloud',
  };
}

// --- Local Storage Layer ---

export function loadLocalEntries(): StudioEntry[] {
  try {
    const raw = localStorage.getItem(LOCAL_ENTRIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StudioEntry[]) : [];
  } catch {
    return [];
  }
}

export function saveLocalEntries(items: StudioEntry[]): void {
  try {
    localStorage.setItem(LOCAL_ENTRIES_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadHiddenSeedEntryIds(): string[] {
  try {
    const raw = localStorage.getItem(HIDDEN_SEED_ENTRIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as string[]) : [];
  } catch {
    return [];
  }
}

export function saveHiddenSeedEntryIds(ids: string[]): void {
  try {
    localStorage.setItem(HIDDEN_SEED_ENTRIES_KEY, JSON.stringify(ids));
  } catch {
    // Ignore
  }
}

export function getVisibleSeedEntries(): StudioEntry[] {
  const hidden = new Set(loadHiddenSeedEntryIds());
  return SEED_ENTRIES.filter((item) => !hidden.has(item.id));
}

export function createLocalEntry(
  input: StudioEntryFormInput,
  authorId = 'local-creator',
  authorName = '林砚',
): StudioEntry {
  const now = new Date().toISOString();
  const payload = buildEntryPayload(input, authorId, authorName);
  const created: StudioEntry = {
    ...payload,
    id: generateSafeId(`local_${input.entryType}`),
    createdAt: now,
    updatedAt: now,
    source: 'local',
  };
  const current = loadLocalEntries();
  saveLocalEntries([created, ...current]);
  return created;
}

export function updateLocalEntry(entry: StudioEntry, input: StudioEntryFormInput): StudioEntry {
  const now = new Date().toISOString();
  const payload = buildEntryPayload(input, entry.authorId, entry.authorName);
  const updated: StudioEntry = {
    ...payload,
    id: entry.id,
    createdAt: entry.createdAt,
    updatedAt: now,
    source: 'local',
  };

  if (entry.source === 'seed') {
    const hidden = new Set(loadHiddenSeedEntryIds());
    hidden.add(entry.id);
    saveHiddenSeedEntryIds(Array.from(hidden));
    const current = loadLocalEntries().filter((x) => x.id !== entry.id);
    saveLocalEntries([updated, ...current]);
    return updated;
  }

  const current = loadLocalEntries();
  saveLocalEntries(current.map((item) => (item.id === entry.id ? updated : item)));
  return updated;
}

export function deleteLocalEntry(entry: StudioEntry): void {
  if (entry.source === 'seed') {
    const hidden = new Set(loadHiddenSeedEntryIds());
    hidden.add(entry.id);
    saveHiddenSeedEntryIds(Array.from(hidden));
    return;
  }
  const current = loadLocalEntries();
  saveLocalEntries(current.filter((item) => item.id !== entry.id));
}

// --- Firebase Firestore Cloud Layer ---

export async function fetchPublicCloudEntries(): Promise<StudioEntry[]> {
  try {
    const q = query(
      collection(db, ENTRIES_COLLECTION),
      where('visibility', '==', 'public'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => docToEntry(d.id, d.data()))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ENTRIES_COLLECTION);
  }
}

export async function fetchCreatorCloudEntries(uid: string): Promise<StudioEntry[]> {
  try {
    const q = query(
      collection(db, ENTRIES_COLLECTION),
      where('authorId', '==', uid),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => docToEntry(d.id, d.data()))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ENTRIES_COLLECTION);
  }
}

export async function createCloudEntry(
  input: StudioEntryFormInput,
  uid: string,
  displayName: string,
): Promise<StudioEntry> {
  const id = generateSafeId(`ent_${input.entryType}`);
  const path = `${ENTRIES_COLLECTION}/${id}`;
  const payload = buildEntryPayload(input, uid, displayName);

  try {
    await setDoc(doc(db, ENTRIES_COLLECTION, id), {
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

export async function updateCloudEntry(
  entry: StudioEntry,
  input: StudioEntryFormInput,
): Promise<StudioEntry> {
  const path = `${ENTRIES_COLLECTION}/${entry.id}`;
  const payload = buildEntryPayload(input, entry.authorId, entry.authorName);

  try {
    await updateDoc(doc(db, ENTRIES_COLLECTION, entry.id), {
      entryType: payload.entryType,
      title: payload.title,
      summary: payload.summary,
      content: payload.content,
      category: payload.category,
      status: payload.status,
      coverUrl: payload.coverUrl,
      demoUrl: payload.demoUrl,
      repoUrl: payload.repoUrl,
      promptSnippet: payload.promptSnippet,
      techStack: payload.techStack,
      tags: payload.tags,
      readingTime: payload.readingTime,
      visibility: payload.visibility,
      updatedAt: serverTimestamp(),
    });
    return {
      ...payload,
      id: entry.id,
      createdAt: entry.createdAt,
      updatedAt: new Date().toISOString(),
      source: 'cloud',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCloudEntry(entryId: string): Promise<void> {
  const path = `${ENTRIES_COLLECTION}/${entryId}`;
  try {
    await deleteDoc(doc(db, ENTRIES_COLLECTION, entryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
