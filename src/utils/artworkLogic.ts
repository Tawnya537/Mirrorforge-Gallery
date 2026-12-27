import {
  ARTWORK_LIMITS,
  type AspectRatio,
  type Artwork,
  type ArtworkFormInput,
  type ArtworkParameters,
  type GalleryFilter,
  type WorkflowStep,
} from '../types/artwork';

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

const VALID_ASPECT_RATIOS: AspectRatio[] = ['16:9', '4:3', '3:4', '1:1', '9:16'];

export function isValidFirestoreId(id: string): boolean {
  return (
    typeof id === 'string' &&
    id.length >= 1 &&
    id.length <= ARTWORK_LIMITS.idMaxLength &&
    ARTWORK_LIMITS.idPattern.test(id)
  );
}

export function generateSafeId(prefix = 'work'): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 16) || 'work';
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 8);
  return `${cleanPrefix}_${ts}_${rand}`;
}

export function isAllowedMediaUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > ARTWORK_LIMITS.mediaUrlMax) {
    return false;
  }
  if (trimmed.startsWith('data:')) {
    return false;
  }
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('local-media://')
  );
}

export function validateArtworkInput(input: ArtworkFormInput): ValidationResult {
  const errors: Record<string, string> = {};

  const title = input.title.trim();
  if (!title) {
    errors.title = '请填写作品标题';
  } else if (title.length > ARTWORK_LIMITS.titleMax) {
    errors.title = `标题长度不能超过 ${ARTWORK_LIMITS.titleMax} 个字符`;
  }

  if (input.summary.trim().length > ARTWORK_LIMITS.summaryMax) {
    errors.summary = `作品简介不能超过 ${ARTWORK_LIMITS.summaryMax} 个字符`;
  }

  if (input.mediaType !== 'image' && input.mediaType !== 'video') {
    errors.mediaType = '请选择有效的媒体类型（图片或视频）';
  }

  const mediaUrl = input.mediaUrl.trim();
  if (!mediaUrl) {
    errors.mediaUrl = '请上传本地文件或填写作品图片/视频链接';
  } else if (mediaUrl.startsWith('data:')) {
    errors.mediaUrl = '请使用本地文件上传或常规 URL 链接，不支持超长 Base64 字符串';
  } else if (!isAllowedMediaUrl(mediaUrl)) {
    errors.mediaUrl = '请输入以 https://、http:// 或 / 开头的有效媒体链接（1000 字符以内）';
  }

  const posterUrl = input.posterUrl.trim();
  if (posterUrl && !isAllowedMediaUrl(posterUrl)) {
    errors.posterUrl = '封面图链接无效或超过 1000 字符限制';
  }

  if (!VALID_ASPECT_RATIOS.includes(input.aspectRatio)) {
    errors.aspectRatio = '请选择有效的画幅比例';
  }

  const category = input.category.trim();
  if (!category) {
    errors.category = '请填写作品分类（如：建筑影像、静物摄影）';
  } else if (category.length > ARTWORK_LIMITS.categoryMax) {
    errors.category = `分类不能超过 ${ARTWORK_LIMITS.categoryMax} 个字符`;
  }

  const modelName = input.modelName.trim();
  if (!modelName) {
    errors.modelName = '请填写生成模型（如：Midjourney v6.1、Flux.1 Dev）';
  } else if (modelName.length > ARTWORK_LIMITS.modelNameMax) {
    errors.modelName = `模型名称不能超过 ${ARTWORK_LIMITS.modelNameMax} 个字符`;
  }

  const workflowEngine = input.workflowEngine.trim();
  if (!workflowEngine) {
    errors.workflowEngine = '请填写工作流引擎（如：ComfyUI、Runway）';
  } else if (workflowEngine.length > ARTWORK_LIMITS.workflowEngineMax) {
    errors.workflowEngine = `工作流引擎名称不能超过 ${ARTWORK_LIMITS.workflowEngineMax} 个字符`;
  }

  const prompt = input.prompt.trim();
  if (!prompt) {
    errors.prompt = '请填写正向提示词（Prompt）';
  } else if (prompt.length > ARTWORK_LIMITS.promptMax) {
    errors.prompt = `正向提示词不能超过 ${ARTWORK_LIMITS.promptMax} 个字符`;
  }

  if (input.negativePrompt.trim().length > ARTWORK_LIMITS.negativePromptMax) {
    errors.negativePrompt = `负向提示词不能超过 ${ARTWORK_LIMITS.negativePromptMax} 个字符`;
  }

  if (input.workflowSteps.length > ARTWORK_LIMITS.workflowStepsMax) {
    errors.workflowSteps = `工作流步骤最多支持 ${ARTWORK_LIMITS.workflowStepsMax} 个节点`;
  } else {
    for (let i = 0; i < input.workflowSteps.length; i++) {
      const step = input.workflowSteps[i];
      if (!step.stage.trim() || !step.tool.trim()) {
        errors.workflowSteps = `第 ${i + 1} 个工作流步骤需要填写阶段名称与使用工具`;
        break;
      }
      if (step.stage.trim().length > ARTWORK_LIMITS.stepStageMax) {
        errors.workflowSteps = `第 ${i + 1} 步阶段名称超过 ${ARTWORK_LIMITS.stepStageMax} 字符`;
        break;
      }
      if (step.tool.trim().length > ARTWORK_LIMITS.stepToolMax) {
        errors.workflowSteps = `第 ${i + 1} 步工具名称超过 ${ARTWORK_LIMITS.stepToolMax} 字符`;
        break;
      }
      if (step.detail.trim().length > ARTWORK_LIMITS.stepDetailMax) {
        errors.workflowSteps = `第 ${i + 1} 步节点说明超过 ${ARTWORK_LIMITS.stepDetailMax} 字符`;
        break;
      }
    }
  }

  if (input.workflowCode.trim().length > ARTWORK_LIMITS.workflowCodeMax) {
    errors.workflowCode = `工作流 JSON 代码不能超过 ${ARTWORK_LIMITS.workflowCodeMax} 个字符`;
  }

  if (input.tags.length > ARTWORK_LIMITS.tagsMax) {
    errors.tags = `标签数量最多 ${ARTWORK_LIMITS.tagsMax} 个`;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

function clampString(value: string | undefined, maxLen: number): string {
  return (value ?? '').trim().slice(0, maxLen);
}

export function sanitizeParameters(params: ArtworkParameters): ArtworkParameters {
  const cleaned: ArtworkParameters = {};
  const keys = Object.keys(ARTWORK_LIMITS.paramLimits) as Array<keyof ArtworkParameters>;
  for (const key of keys) {
    const raw = params[key];
    if (typeof raw === 'string' && raw.trim().length > 0) {
      cleaned[key] = clampString(raw, ARTWORK_LIMITS.paramLimits[key]);
    }
  }
  return cleaned;
}

export function sanitizeWorkflowSteps(steps: WorkflowStep[]): WorkflowStep[] {
  return steps
    .filter((step) => step.stage.trim().length > 0 && step.tool.trim().length > 0)
    .slice(0, ARTWORK_LIMITS.workflowStepsMax)
    .map((step, index) => ({
      order: index + 1,
      stage: clampString(step.stage, ARTWORK_LIMITS.stepStageMax),
      tool: clampString(step.tool, ARTWORK_LIMITS.stepToolMax),
      detail: clampString(step.detail, ARTWORK_LIMITS.stepDetailMax),
    }));
}

export function sanitizeTags(tags: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const tag of tags) {
    const clean = clampString(tag, ARTWORK_LIMITS.tagItemMax);
    if (clean && !seen.has(clean.toLowerCase())) {
      seen.add(clean.toLowerCase());
      result.push(clean);
      if (result.length >= ARTWORK_LIMITS.tagsMax) break;
    }
  }
  return result;
}

export function buildArtworkPayload(
  input: ArtworkFormInput,
  authorId: string,
  authorName: string,
): Omit<Artwork, 'id' | 'createdAt' | 'updatedAt' | 'source'> {
  return {
    authorId: clampString(authorId, ARTWORK_LIMITS.idMaxLength),
    authorName: clampString(authorName || '独立创作者', ARTWORK_LIMITS.authorNameMax),
    title: clampString(input.title, ARTWORK_LIMITS.titleMax),
    summary: clampString(input.summary, ARTWORK_LIMITS.summaryMax),
    mediaType: input.mediaType,
    mediaUrl: clampString(input.mediaUrl, ARTWORK_LIMITS.mediaUrlMax),
    posterUrl: clampString(input.posterUrl, ARTWORK_LIMITS.posterUrlMax),
    aspectRatio: input.aspectRatio,
    category: clampString(input.category, ARTWORK_LIMITS.categoryMax),
    modelName: clampString(input.modelName, ARTWORK_LIMITS.modelNameMax),
    workflowEngine: clampString(input.workflowEngine, ARTWORK_LIMITS.workflowEngineMax),
    prompt: clampString(input.prompt, ARTWORK_LIMITS.promptMax),
    negativePrompt: clampString(input.negativePrompt, ARTWORK_LIMITS.negativePromptMax),
    parameters: sanitizeParameters(input.parameters),
    workflowSteps: sanitizeWorkflowSteps(input.workflowSteps),
    workflowCode: clampString(input.workflowCode, ARTWORK_LIMITS.workflowCodeMax),
    tags: sanitizeTags(input.tags),
    visibility: input.visibility,
    featured: Boolean(input.featured),
  };
}

export function filterArtworks(artworks: Artwork[], filter: GalleryFilter): Artwork[] {
  const q = filter.search.trim().toLowerCase();

  return artworks.filter((item) => {
    if (filter.onlyMine && filter.currentUid) {
      if (item.authorId !== filter.currentUid) return false;
    }

    if (filter.mediaType !== 'all' && item.mediaType !== filter.mediaType) {
      return false;
    }

    if (filter.engine && filter.engine !== 'all') {
      const engineLower = item.workflowEngine.toLowerCase();
      const modelLower = item.modelName.toLowerCase();
      const target = filter.engine.toLowerCase();
      if (!engineLower.includes(target) && !modelLower.includes(target)) {
        return false;
      }
    }

    if (filter.category && filter.category !== 'all' && item.category !== filter.category) {
      return false;
    }

    if (q) {
      const searchable = [
        item.title,
        item.summary,
        item.category,
        item.modelName,
        item.workflowEngine,
        item.prompt,
        item.negativePrompt,
        ...item.tags,
        ...item.workflowSteps.map((s) => `${s.stage} ${s.tool} ${s.detail}`),
      ]
        .join(' ')
        .toLowerCase();
      if (!searchable.includes(q)) return false;
    }

    return true;
  });
}

export interface ParsedWorkflowSummary {
  valid: boolean;
  error?: string;
  nodeCount: number;
  suggestedSteps: WorkflowStep[];
  formattedJson?: string;
}

/**
 * Parses ComfyUI API-format or UI-format JSON or custom pipeline JSON
 * into clean structured workflow steps.
 */
export function extractComfyWorkflowSummary(rawJson: string): ParsedWorkflowSummary {
  const trimmed = rawJson.trim();
  if (!trimmed) {
    return { valid: false, error: '请先粘贴或导入工作流 JSON 内容', nodeCount: 0, suggestedSteps: [] };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return { valid: false, error: 'JSON 格式解析失败，请检查括号或引号是否闭合', nodeCount: 0, suggestedSteps: [] };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { valid: false, error: '工作流 JSON 顶层必须是对象结构', nodeCount: 0, suggestedSteps: [] };
  }

  const steps: WorkflowStep[] = [];
  const obj = parsed as Record<string, unknown>;

  // Case 1: ComfyUI UI workflow format { nodes: [{ id, type, title, widgets_values }] }
  if (Array.isArray(obj.nodes)) {
    const nodes = obj.nodes.filter((n): n is Record<string, unknown> => Boolean(n && typeof n === 'object'));
    nodes.slice(0, ARTWORK_LIMITS.workflowStepsMax).forEach((node, idx) => {
      const nodeType = String(node.type || 'CustomNode');
      const nodeTitle = String(node.title || nodeType);
      const widgets = Array.isArray(node.widgets_values)
        ? node.widgets_values
            .filter((v) => typeof v === 'string' || typeof v === 'number')
            .slice(0, 3)
            .join(' · ')
        : '';
      steps.push({
        order: idx + 1,
        stage: clampString(nodeTitle, ARTWORK_LIMITS.stepStageMax),
        tool: clampString(nodeType, ARTWORK_LIMITS.stepToolMax),
        detail: clampString(widgets || `节点 #${String(node.id ?? idx + 1)}`, ARTWORK_LIMITS.stepDetailMax),
      });
    });

    return {
      valid: true,
      nodeCount: nodes.length,
      suggestedSteps: steps,
      formattedJson: JSON.stringify(parsed, null, 2).slice(0, ARTWORK_LIMITS.workflowCodeMax),
    };
  }

  // Case 2: ComfyUI API format { "3": { class_type: "KSampler", inputs: {...} } }
  const apiEntries = Object.entries(obj).filter(
    ([, val]) => Boolean(val && typeof val === 'object' && 'class_type' in (val as Record<string, unknown>)),
  );

  if (apiEntries.length > 0) {
    apiEntries.slice(0, ARTWORK_LIMITS.workflowStepsMax).forEach(([nodeId, rawNode], idx) => {
      const node = rawNode as Record<string, unknown>;
      const classType = String(node.class_type || 'Node');
      const meta = (node._meta as Record<string, unknown> | undefined) || {};
      const title = String(meta.title || classType);
      const inputs = (node.inputs as Record<string, unknown> | undefined) || {};
      const scalarParams = Object.entries(inputs)
        .filter(([, v]) => typeof v === 'string' || typeof v === 'number')
        .slice(0, 4)
        .map(([k, v]) => `${k}: ${String(v).slice(0, 48)}`)
        .join(' · ');

      steps.push({
        order: idx + 1,
        stage: clampString(title, ARTWORK_LIMITS.stepStageMax),
        tool: clampString(classType, ARTWORK_LIMITS.stepToolMax),
        detail: clampString(scalarParams || `API 节点 #${nodeId}`, ARTWORK_LIMITS.stepDetailMax),
      });
    });

    return {
      valid: true,
      nodeCount: apiEntries.length,
      suggestedSteps: steps,
      formattedJson: JSON.stringify(parsed, null, 2).slice(0, ARTWORK_LIMITS.workflowCodeMax),
    };
  }

  // Case 3: Custom pipeline JSON { steps: [{ stage, tool, detail }] }
  if (Array.isArray(obj.steps)) {
    const rawSteps = obj.steps.filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'));
    rawSteps.slice(0, ARTWORK_LIMITS.workflowStepsMax).forEach((s, idx) => {
      steps.push({
        order: idx + 1,
        stage: clampString(String(s.stage || `阶段 ${idx + 1}`), ARTWORK_LIMITS.stepStageMax),
        tool: clampString(String(s.tool || 'Workflow Node'), ARTWORK_LIMITS.stepToolMax),
        detail: clampString(String(s.detail || ''), ARTWORK_LIMITS.stepDetailMax),
      });
    });

    return {
      valid: true,
      nodeCount: rawSteps.length,
      suggestedSteps: steps,
      formattedJson: JSON.stringify(parsed, null, 2).slice(0, ARTWORK_LIMITS.workflowCodeMax),
    };
  }

  return {
    valid: true,
    nodeCount: Object.keys(obj).length,
    suggestedSteps: [],
    formattedJson: JSON.stringify(parsed, null, 2).slice(0, ARTWORK_LIMITS.workflowCodeMax),
  };
}

export interface GalleryStats {
  total: number;
  images: number;
  videos: number;
  workflows: number;
}

export function computeGalleryStats(artworks: Artwork[]): GalleryStats {
  const images = artworks.filter((a) => a.mediaType === 'image').length;
  const videos = artworks.filter((a) => a.mediaType === 'video').length;
  const workflows = artworks.filter((a) => a.workflowSteps.length > 0 || a.workflowCode.trim().length > 0).length;
  return {
    total: artworks.length,
    images,
    videos,
    workflows,
  };
}

export function isDirectVideoFile(url: string): boolean {
  const clean = url.split('?')[0].toLowerCase();
  return (
    clean.endsWith('.mp4') ||
    clean.endsWith('.webm') ||
    clean.endsWith('.mov') ||
    clean.endsWith('.m4v') ||
    clean.endsWith('.ogg')
  );
}
