import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildArtworkPayload,
  computeGalleryStats,
  extractComfyWorkflowSummary,
  filterArtworks,
  isAllowedMediaUrl,
  isValidFirestoreId,
  validateArtworkInput,
} from './artworkLogic';
import { SEED_ARTWORKS } from '../data/seedArtworks';
import type { ArtworkFormInput } from '../types/artwork';

function validInput(): ArtworkFormInput {
  return {
    title: '雨夜混凝土光影测试',
    summary: '测试建筑光影与雨滴反光',
    mediaType: 'image',
    mediaUrl: '/src/assets/images/hero_architectural_monolith_1798232948086.jpg',
    posterUrl: '',
    aspectRatio: '16:9',
    category: '建筑影像',
    modelName: 'Flux.1 Dev',
    workflowEngine: 'ComfyUI',
    prompt: 'Minimalist brutalist concrete gallery in heavy twilight rain, 35mm film grain',
    negativePrompt: 'plastic, cartoon',
    parameters: {
      resolution: '1920 x 1080',
      seed: '123456',
      steps: '28',
      cfgScale: '3.5',
      sampler: 'Euler',
    },
    workflowSteps: [
      { order: 1, stage: '底图采样', tool: 'Flux.1 Dev', detail: '28 steps euler' },
    ],
    workflowCode: '{"1": {"class_type": "KSampler", "inputs": {"steps": 28}}}',
    tags: ['建筑', 'ComfyUI', '建筑'],
    visibility: 'public',
    featured: false,
  };
}

test('validateArtworkInput rejects empty required fields without silent fallback', () => {
  const empty: ArtworkFormInput = {
    ...validInput(),
    title: '   ',
    mediaUrl: '',
    prompt: '',
    category: '',
    modelName: '',
    workflowEngine: '',
  };
  const result = validateArtworkInput(empty);
  assert.equal(result.valid, false);
  assert.ok(result.errors.title);
  assert.ok(result.errors.mediaUrl);
  assert.ok(result.errors.prompt);
  assert.ok(result.errors.category);
  assert.ok(result.errors.modelName);
  assert.ok(result.errors.workflowEngine);
});

test('validateArtworkInput rejects raw base64 data URIs to protect Firestore 1MB limit', () => {
  const input = { ...validInput(), mediaUrl: 'data:image/png;base64,iVBORw0KGgo=' };
  const result = validateArtworkInput(input);
  assert.equal(result.valid, false);
  assert.ok(result.errors.mediaUrl);
  assert.equal(isAllowedMediaUrl(input.mediaUrl), false);
});

test('validateArtworkInput accepts valid local-media and https URLs', () => {
  assert.equal(isAllowedMediaUrl('local-media://m_123_abc'), true);
  assert.equal(isAllowedMediaUrl('https://cdn.example.com/reel.mp4'), true);
  assert.equal(validateArtworkInput(validInput()).valid, true);
});

test('buildArtworkPayload deduplicates tags and enforces workflow ordering', () => {
  const payload = buildArtworkPayload(validInput(), 'user_123', '林砚');
  assert.deepEqual(payload.tags, ['建筑', 'ComfyUI']);
  assert.equal(payload.workflowSteps[0].order, 1);
  assert.equal(isValidFirestoreId(payload.authorId), true);
});

test('filterArtworks filters by mediaType, workflow engine, and prompt keywords', () => {
  const onlyVideos = filterArtworks(SEED_ARTWORKS, {
    mediaType: 'video',
    engine: 'all',
    category: 'all',
    search: '',
    onlyMine: false,
  });
  assert.equal(onlyVideos.length, 2);
  assert.ok(onlyVideos.every((w) => w.mediaType === 'video'));

  const comfySearch = filterArtworks(SEED_ARTWORKS, {
    mediaType: 'all',
    engine: 'all',
    category: 'all',
    search: 'IP-Adapter',
    onlyMine: false,
  });
  assert.equal(comfySearch.length, 1);
  assert.equal(comfySearch[0].id, 'work_kinetic_pleated_fashion');
});

test('extractComfyWorkflowSummary parses ComfyUI API JSON and rejects malformed JSON', () => {
  const bad = extractComfyWorkflowSummary('{invalid json');
  assert.equal(bad.valid, false);

  const apiJson = JSON.stringify({
    '1': {
      class_type: 'UNETLoader',
      _meta: { title: 'Load Flux' },
      inputs: { unet_name: 'flux1-dev.safetensors' },
    },
    '2': {
      class_type: 'KSampler',
      _meta: { title: 'Sample Image' },
      inputs: { steps: 28, cfg: 3.5 },
    },
  });
  const parsed = extractComfyWorkflowSummary(apiJson);
  assert.equal(parsed.valid, true);
  assert.equal(parsed.nodeCount, 2);
  assert.equal(parsed.suggestedSteps.length, 2);
  assert.equal(parsed.suggestedSteps[0].stage, 'Load Flux');
  assert.equal(parsed.suggestedSteps[1].tool, 'KSampler');
});

test('computeGalleryStats counts total, images, videos, and workflows accurately', () => {
  const stats = computeGalleryStats(SEED_ARTWORKS);
  assert.equal(stats.total, 6);
  assert.equal(stats.images, 4);
  assert.equal(stats.videos, 2);
  assert.equal(stats.workflows, 6);
});
