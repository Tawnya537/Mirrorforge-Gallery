import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildEntryPayload,
  estimateReadingTime,
  filterEntries,
  parseEditorialBlocks,
  validateEntryInput,
} from './entryLogic';
import { SEED_ENTRIES } from '../data/seedEntries';
import type { StudioEntryFormInput } from '../types/entry';

function sampleArticleInput(): StudioEntryFormInput {
  return {
    entryType: 'article',
    title: '控制光影方向的四个提示词技巧',
    summary: '复盘如何用物理光照词提升图像质感。',
    content: '## 第一步\n明确光源方向与材质表面反射。\n- 漫反射\n- 镜面折射',
    category: '提示词方法论',
    status: 'published',
    coverUrl: '',
    demoUrl: '',
    repoUrl: '',
    promptSnippet: 'raking morning sunlight on honed slate',
    techStack: ['Flux.1 Dev', 'ComfyUI', 'Flux.1 Dev'],
    tags: ['提示词', '光影', '提示词'],
    readingTime: '',
    visibility: 'public',
  };
}

test('validateEntryInput rejects missing required fields and invalid URLs', () => {
  const invalid: StudioEntryFormInput = {
    ...sampleArticleInput(),
    title: '   ',
    content: '',
    category: '',
    demoUrl: 'javascript:alert(1)',
    coverUrl: 'data:image/png;base64,abc',
  };
  const result = validateEntryInput(invalid);
  assert.equal(result.valid, false);
  assert.ok(result.errors.title);
  assert.ok(result.errors.content);
  assert.ok(result.errors.category);
  assert.ok(result.errors.demoUrl);
  assert.ok(result.errors.coverUrl);
});

test('buildEntryPayload deduplicates techStack and tags and auto-computes reading time', () => {
  const payload = buildEntryPayload(sampleArticleInput(), 'uid_1', '林砚');
  assert.deepEqual(payload.techStack, ['Flux.1 Dev', 'ComfyUI']);
  assert.deepEqual(payload.tags, ['提示词', '光影']);
  assert.match(payload.readingTime, /分钟阅读/);
});

test('estimateReadingTime scales with Chinese and English length', () => {
  assert.equal(estimateReadingTime('短文本'), '1 分钟阅读');
  const longText = '光影构图材质与节点工作流研究。'.repeat(120);
  assert.equal(estimateReadingTime(longText), '5 分钟阅读');
});

test('filterEntries separates projects, articles, and ideas accurately', () => {
  const projects = filterEntries(SEED_ENTRIES, { entryType: 'project' });
  const articles = filterEntries(SEED_ENTRIES, { entryType: 'article' });
  const ideas = filterEntries(SEED_ENTRIES, { entryType: 'idea' });
  assert.equal(projects.length, 3);
  assert.equal(articles.length, 3);
  assert.equal(ideas.length, 3);

  const activeProjects = filterEntries(SEED_ENTRIES, {
    entryType: 'project',
    status: 'active',
  });
  assert.equal(activeProjects.length, 1);
  assert.equal(activeProjects[0].id, 'entry_proj_arch_batch');
});

test('parseEditorialBlocks extracts headings, paragraphs, lists, and fenced code blocks safely', () => {
  const raw = `## 标题一
这是一段正文描述。

- 要点 A
- 要点 B

\`\`\`prompt
minimalist concrete light
\`\`\``;
  const blocks = parseEditorialBlocks(raw);
  assert.equal(blocks.length, 4);
  assert.deepEqual(blocks[0], { kind: 'heading', text: '标题一' });
  assert.deepEqual(blocks[1], { kind: 'paragraph', text: '这是一段正文描述。' });
  assert.deepEqual(blocks[2], { kind: 'list', items: ['要点 A', '要点 B'] });
  assert.deepEqual(blocks[3], { kind: 'code', language: 'prompt', text: 'minimalist concrete light' });
});
