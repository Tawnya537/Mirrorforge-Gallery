export type EntryType = 'project' | 'article' | 'idea';
export type EntryStatus = 'active' | 'completed' | 'experiment' | 'published' | 'note';
export type EntryVisibility = 'public' | 'draft';

export interface StudioEntry {
  id: string;
  authorId: string;
  authorName: string;
  entryType: EntryType;
  title: string;
  summary: string;
  content: string;
  category: string;
  status: EntryStatus;
  coverUrl: string;
  demoUrl: string;
  repoUrl: string;
  promptSnippet: string;
  techStack: string[];
  tags: string[];
  readingTime: string;
  visibility: EntryVisibility;
  createdAt: string;
  updatedAt: string;
  source?: 'seed' | 'local' | 'cloud';
}

export interface StudioEntryFormInput {
  entryType: EntryType;
  title: string;
  summary: string;
  content: string;
  category: string;
  status: EntryStatus;
  coverUrl: string;
  demoUrl: string;
  repoUrl: string;
  promptSnippet: string;
  techStack: string[];
  tags: string[];
  readingTime: string;
  visibility: EntryVisibility;
}

/**
 * Volumetric limits synchronized verbatim with firebase-blueprint.json & firestore.rules.
 */
export const ENTRY_LIMITS = {
  authorNameMax: 80,
  titleMax: 140,
  summaryMax: 500,
  contentMax: 20000,
  categoryMax: 60,
  coverUrlMax: 1000,
  demoUrlMax: 500,
  repoUrlMax: 500,
  promptSnippetMax: 2000,
  techStackMax: 10,
  techItemMax: 40,
  tagsMax: 10,
  tagItemMax: 32,
  readingTimeMax: 30,
} as const;

export const ENTRY_STATUS_LABELS: Record<EntryStatus, string> = {
  active: '持续迭代中',
  completed: '已发布',
  experiment: '实验探索',
  published: '已发表',
  note: '灵感归档',
};
