import {
  ENTRY_LIMITS,
  type EntryStatus,
  type EntryType,
  type StudioEntry,
  type StudioEntryFormInput,
} from '../types/entry';
import { isAllowedMediaUrl } from './artworkLogic';

export interface EntryValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

const VALID_TYPES: EntryType[] = ['project', 'article', 'idea'];
const VALID_STATUSES: EntryStatus[] = ['active', 'completed', 'experiment', 'published', 'note'];

function clamp(val: string | undefined, max: number): string {
  return (val ?? '').trim().slice(0, max);
}

export function isValidExternalHttpUrl(url: string, maxLen: number): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.length > maxLen) return false;
  return trimmed.startsWith('https://') || trimmed.startsWith('http://');
}

export function estimateReadingTime(content: string): string {
  const trimmed = content.trim();
  if (!trimmed) return '1 分钟阅读';
  // Count CJK ideographs + Latin alphanumeric words (excluding punctuation)
  const cjkCount = (trimmed.match(/[\u4e00-\u9fff]/g) || []).length;
  const latinWords = (trimmed.match(/[A-Za-z0-9]+/g) || []).length;
  const effectiveUnits = cjkCount + latinWords * 1.4;
  const minutes = Math.max(1, Math.ceil(effectiveUnits / 360));
  return `${minutes} 分钟阅读`;
}

export function validateEntryInput(input: StudioEntryFormInput): EntryValidationResult {
  const errors: Record<string, string> = {};

  if (!VALID_TYPES.includes(input.entryType)) {
    errors.entryType = '请选择有效的内容类型';
  }

  const title = input.title.trim();
  if (!title) {
    errors.title =
      input.entryType === 'project'
        ? '请填写项目名称'
        : input.entryType === 'article'
          ? '请填写文章标题'
          : '请填写思路或笔记标题';
  } else if (title.length > ENTRY_LIMITS.titleMax) {
    errors.title = `标题不能超过 ${ENTRY_LIMITS.titleMax} 个字符`;
  }

  if (input.summary.trim().length > ENTRY_LIMITS.summaryMax) {
    errors.summary = `摘要不能超过 ${ENTRY_LIMITS.summaryMax} 个字符`;
  }

  const content = input.content.trim();
  if (!content) {
    errors.content =
      input.entryType === 'project'
        ? '请填写项目背景、实现思路或架构说明'
        : input.entryType === 'article'
          ? '请填写文章正文内容'
          : '请记录你的创作思路、观察或实验笔记';
  } else if (content.length > ENTRY_LIMITS.contentMax) {
    errors.content = `正文内容不能超过 ${ENTRY_LIMITS.contentMax} 个字符`;
  }

  const category = input.category.trim();
  if (!category) {
    errors.category = '请填写主题分类';
  } else if (category.length > ENTRY_LIMITS.categoryMax) {
    errors.category = `分类不能超过 ${ENTRY_LIMITS.categoryMax} 个字符`;
  }

  if (!VALID_STATUSES.includes(input.status)) {
    errors.status = '请选择有效的状态';
  }

  if (input.coverUrl.trim() && !isAllowedMediaUrl(input.coverUrl)) {
    errors.coverUrl = '封面图链接无效（需为 https://、http:// 或本地资源路径）';
  }

  if (!isValidExternalHttpUrl(input.demoUrl, ENTRY_LIMITS.demoUrlMax)) {
    errors.demoUrl = '演示链接需以 https:// 或 http:// 开头';
  }

  if (!isValidExternalHttpUrl(input.repoUrl, ENTRY_LIMITS.repoUrlMax)) {
    errors.repoUrl = '仓库/文档链接需以 https:// 或 http:// 开头';
  }

  if (input.promptSnippet.trim().length > ENTRY_LIMITS.promptSnippetMax) {
    errors.promptSnippet = `提示词片段不能超过 ${ENTRY_LIMITS.promptSnippetMax} 个字符`;
  }

  if (input.techStack.length > ENTRY_LIMITS.techStackMax) {
    errors.techStack = `工具/技术栈最多填写 ${ENTRY_LIMITS.techStackMax} 项`;
  }

  if (input.tags.length > ENTRY_LIMITS.tagsMax) {
    errors.tags = `标签最多填写 ${ENTRY_LIMITS.tagsMax} 个`;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

function dedupeBounded(items: string[], maxCount: number, maxLen: number): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of items) {
    const clean = clamp(raw, maxLen);
    if (clean && !seen.has(clean.toLowerCase())) {
      seen.add(clean.toLowerCase());
      out.push(clean);
      if (out.length >= maxCount) break;
    }
  }
  return out;
}

export function buildEntryPayload(
  input: StudioEntryFormInput,
  authorId: string,
  authorName: string,
): Omit<StudioEntry, 'id' | 'createdAt' | 'updatedAt' | 'source'> {
  const cleanedContent = clamp(input.content, ENTRY_LIMITS.contentMax);
  const autoReadingTime =
    input.readingTime.trim() ||
    (input.entryType === 'article' ? estimateReadingTime(cleanedContent) : '');

  return {
    authorId: clamp(authorId, 128),
    authorName: clamp(authorName || '独立创作者', ENTRY_LIMITS.authorNameMax),
    entryType: input.entryType,
    title: clamp(input.title, ENTRY_LIMITS.titleMax),
    summary: clamp(input.summary, ENTRY_LIMITS.summaryMax),
    content: cleanedContent,
    category: clamp(input.category, ENTRY_LIMITS.categoryMax),
    status: input.status,
    coverUrl: clamp(input.coverUrl, ENTRY_LIMITS.coverUrlMax),
    demoUrl: clamp(input.demoUrl, ENTRY_LIMITS.demoUrlMax),
    repoUrl: clamp(input.repoUrl, ENTRY_LIMITS.repoUrlMax),
    promptSnippet: clamp(input.promptSnippet, ENTRY_LIMITS.promptSnippetMax),
    techStack: dedupeBounded(input.techStack, ENTRY_LIMITS.techStackMax, ENTRY_LIMITS.techItemMax),
    tags: dedupeBounded(input.tags, ENTRY_LIMITS.tagsMax, ENTRY_LIMITS.tagItemMax),
    readingTime: clamp(autoReadingTime, ENTRY_LIMITS.readingTimeMax),
    visibility: input.visibility,
  };
}

export interface EntryFilter {
  entryType: EntryType;
  status?: string;
  category?: string;
  search?: string;
}

export function filterEntries(entries: StudioEntry[], filter: EntryFilter): StudioEntry[] {
  const q = (filter.search ?? '').trim().toLowerCase();

  return entries.filter((entry) => {
    if (entry.entryType !== filter.entryType) return false;
    if (filter.status && filter.status !== 'all' && entry.status !== filter.status) {
      return false;
    }
    if (filter.category && filter.category !== 'all' && entry.category !== filter.category) {
      return false;
    }
    if (q) {
      const hay = [
        entry.title,
        entry.summary,
        entry.content,
        entry.category,
        entry.promptSnippet,
        ...entry.techStack,
        ...entry.tags,
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export type EditorialBlock =
  | { kind: 'heading'; text: string }
  | { kind: 'code'; language: string; text: string }
  | { kind: 'list'; items: string[] }
  | { kind: 'paragraph'; text: string };

/**
 * Lightweight, XSS-safe structured reader parser for articles, project notes, and ideas.
 * Renders pure React elements without dangerouslySetInnerHTML.
 */
export function parseEditorialBlocks(raw: string): EditorialBlock[] {
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  const blocks: EditorialBlock[] = [];

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code / prompt block
    if (trimmed.startsWith('```')) {
      const language = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push({ kind: 'code', language, text: codeLines.join('\n') });
      continue;
    }

    // Heading (## or ###)
    if (trimmed.startsWith('##')) {
      const text = trimmed.replace(/^#+\s*/, '').trim();
      if (text) blocks.push({ kind: 'heading', text });
      i++;
      continue;
    }

    // Bullet list (- or *)
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ''));
        i++;
      }
      blocks.push({ kind: 'list', items });
      continue;
    }

    // Paragraph (join consecutive plain text lines until blank line or structural marker)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('```') &&
      !lines[i].trim().startsWith('##') &&
      !/^[-*•]\s+/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    if (paraLines.length > 0) {
      blocks.push({ kind: 'paragraph', text: paraLines.join(' ') });
    }
  }

  return blocks;
}
