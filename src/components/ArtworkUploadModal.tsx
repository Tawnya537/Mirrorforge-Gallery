import {
  FileCode2,
  Film,
  Image as ImageIcon,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { isLocalMediaUrl, saveLocalMediaFile } from '../lib/mediaStore';
import type {
  AspectRatio,
  Artwork,
  ArtworkFormInput,
  MediaType,
  Visibility,
  WorkflowStep,
} from '../types/artwork';
import type { EntryType } from '../types/entry';
import {
  extractComfyWorkflowSummary,
  validateArtworkInput,
} from '../utils/artworkLogic';
import { MediaRenderer } from './MediaRenderer';

interface ArtworkUploadModalProps {
  editingArtwork: Artwork | null;
  templateArtwork: Artwork | null;
  isSignedIn: boolean;
  onClose: () => void;
  onSwitchToEntry?: (type: EntryType) => void;
  onSubmit: (input: ArtworkFormInput, editingTarget: Artwork | null) => Promise<void>;
}

const SAMPLE_COVERS = [
  {
    label: '海岸混凝土馆',
    url: '/src/assets/images/hero_architectural_monolith_1798232948086.jpg',
    ratio: '16:9' as AspectRatio,
  },
  {
    label: '青瓷尤加利',
    url: '/src/assets/images/work_porcelain_botanical_1798232948936.jpg',
    ratio: '3:4' as AspectRatio,
  },
  {
    label: '光学玻璃山水',
    url: '/src/assets/images/work_ink_glass_topography_1798232947807.jpg',
    ratio: '4:3' as AspectRatio,
  },
  {
    label: '高架观光电车',
    url: '/src/assets/images/work_viaduct_tram_film_1798232948621.jpg',
    ratio: '16:9' as AspectRatio,
  },
];

function createInitialForm(
  editingArtwork: Artwork | null,
  templateArtwork: Artwork | null,
): ArtworkFormInput {
  if (editingArtwork) {
    return {
      title: editingArtwork.title,
      summary: editingArtwork.summary,
      mediaType: editingArtwork.mediaType,
      mediaUrl: editingArtwork.mediaUrl,
      posterUrl: editingArtwork.posterUrl,
      aspectRatio: editingArtwork.aspectRatio,
      category: editingArtwork.category,
      modelName: editingArtwork.modelName,
      workflowEngine: editingArtwork.workflowEngine,
      prompt: editingArtwork.prompt,
      negativePrompt: editingArtwork.negativePrompt,
      parameters: { ...editingArtwork.parameters },
      workflowSteps: editingArtwork.workflowSteps.map((s) => ({ ...s })),
      workflowCode: editingArtwork.workflowCode,
      tags: [...editingArtwork.tags],
      visibility: editingArtwork.visibility,
      featured: editingArtwork.featured,
    };
  }

  if (templateArtwork) {
    return {
      title: '',
      summary: '',
      mediaType: templateArtwork.mediaType,
      mediaUrl: '',
      posterUrl: '',
      aspectRatio: templateArtwork.aspectRatio,
      category: templateArtwork.category,
      modelName: templateArtwork.modelName,
      workflowEngine: templateArtwork.workflowEngine,
      prompt: '',
      negativePrompt: templateArtwork.negativePrompt,
      parameters: { ...templateArtwork.parameters, seed: '' },
      workflowSteps: templateArtwork.workflowSteps.map((s) => ({ ...s })),
      workflowCode: templateArtwork.workflowCode,
      tags: [...templateArtwork.tags],
      visibility: 'public',
      featured: false,
    };
  }

  return {
    title: '',
    summary: '',
    mediaType: 'image',
    mediaUrl: '',
    posterUrl: '',
    aspectRatio: '4:3',
    category: '建筑影像',
    modelName: 'Flux.1 Dev',
    workflowEngine: 'ComfyUI',
    prompt: '',
    negativePrompt: '',
    parameters: {
      resolution: '1536 × 2048',
      seed: '',
      steps: '28',
      cfgScale: '3.5',
      sampler: 'Euler',
      duration: '',
      fps: '',
      cameraMotion: '',
      lora: '',
    },
    workflowSteps: [
      {
        order: 1,
        stage: '底图生成',
        tool: 'Flux.1 Dev',
        detail: '',
      },
    ],
    workflowCode: '',
    tags: [],
    visibility: 'public',
    featured: false,
  };
}

export function ArtworkUploadModal({
  editingArtwork,
  templateArtwork,
  isSignedIn,
  onClose,
  onSwitchToEntry,
  onSubmit,
}: ArtworkUploadModalProps) {
  const [form, setForm] = useState<ArtworkFormInput>(() =>
    createInitialForm(editingArtwork, templateArtwork),
  );
  const [tagsInput, setTagsInput] = useState(() =>
    createInitialForm(editingArtwork, templateArtwork).tags.join(', '),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [jsonFeedback, setJsonFeedback] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const formBodyRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  const updateField = <K extends keyof ArtworkFormInput>(key: K, value: ArtworkFormInput[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const updateParam = (key: keyof ArtworkFormInput['parameters'], value: string) => {
    setForm((prev) => ({
      ...prev,
      parameters: { ...prev.parameters, [key]: value },
    }));
  };

  const handleLocalFileChange = async (file: File | undefined) => {
    if (!file) return;
    setUploadingMedia(true);
    setSubmitError(null);
    try {
      const detectedType: MediaType = file.type.startsWith('video/') ? 'video' : 'image';
      const { refUrl } = await saveLocalMediaFile(file);
      setForm((prev) => ({
        ...prev,
        mediaType: detectedType,
        mediaUrl: refUrl,
      }));
      setErrors((prev) => {
        const next = { ...prev };
        delete next.mediaUrl;
        return next;
      });
    } catch {
      setSubmitError('本地文件读取失败，请改用外部图片或视频链接。');
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleJsonFileUpload = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      updateField('workflowCode', text.slice(0, 16000));
      const summary = extractComfyWorkflowSummary(text);
      if (summary.valid) {
        setJsonFeedback(
          summary.suggestedSteps.length > 0
            ? `已导入 JSON（检测到 ${summary.nodeCount} 个节点），点击「解析为步骤」可自动生成流程卡片。`
            : `已导入有效 JSON（${summary.nodeCount} 项配置）。`,
        );
      } else {
        setJsonFeedback(summary.error || 'JSON 格式校验失败');
      }
    } catch {
      setJsonFeedback('无法读取该 JSON 文件');
    }
  };

  const handleParseWorkflowJson = () => {
    const summary = extractComfyWorkflowSummary(form.workflowCode);
    if (!summary.valid) {
      setJsonFeedback(summary.error || 'JSON 格式不正确');
      return;
    }
    if (summary.formattedJson) {
      updateField('workflowCode', summary.formattedJson);
    }
    if (summary.suggestedSteps.length > 0) {
      updateField('workflowSteps', summary.suggestedSteps);
      setJsonFeedback(
        `解析成功：已自动提取 ${summary.suggestedSteps.length} 个工作流节点步骤。`,
      );
    } else {
      setJsonFeedback('JSON 格式有效，但未检测到标准 ComfyUI 节点结构，可手动添加步骤。');
    }
  };

  const addWorkflowStep = () => {
    if (form.workflowSteps.length >= 12) return;
    const nextOrder = form.workflowSteps.length + 1;
    updateField('workflowSteps', [
      ...form.workflowSteps,
      { order: nextOrder, stage: '', tool: '', detail: '' },
    ]);
  };

  const updateWorkflowStep = (index: number, patch: Partial<WorkflowStep>) => {
    const next = form.workflowSteps.map((step, idx) =>
      idx === index ? { ...step, ...patch, order: idx + 1 } : step,
    );
    updateField('workflowSteps', next);
  };

  const removeWorkflowStep = (index: number) => {
    const next = form.workflowSteps
      .filter((_, idx) => idx !== index)
      .map((step, idx) => ({ ...step, order: idx + 1 }));
    updateField('workflowSteps', next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const parsedTags = tagsInput
      .split(/[,，、\s]+/)
      .map((t) => t.trim())
      .filter(Boolean);

    const candidate: ArtworkFormInput = {
      ...form,
      tags: parsedTags,
    };

    const result = validateArtworkInput(candidate);
    if (!result.valid) {
      setErrors(result.errors);
      formBodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(candidate, editingArtwork);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : '保存作品失败，请重试');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-0 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white w-full h-full sm:h-[90vh] sm:max-h-[840px] max-w-[960px] sm:rounded-2xl overflow-hidden flex flex-col border border-[#E4E6EB] shadow-2xl">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-[#E4E6EB] flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 id="upload-modal-title" className="font-display text-lg font-semibold text-[#111318]">
              {editingArtwork
                ? '编辑作品与工作流'
                : templateArtwork
                  ? `基于「${templateArtwork.title}」工作流上传新作品`
                  : '创作发布台'}
            </h2>
            <p className="text-xs text-[#6B7280] mt-0.5">
              {isSignedIn
                ? '已连接云端档案库，保存后将同步至你的 Firebase 站点'
                : '当前为本地创作模式，保存后将持久化于本机浏览器（登录 Google 可同步云端）'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭上传窗口"
            className="w-9 h-9 rounded-lg text-[#525866] hover:text-[#111318] hover:bg-[#F4F5F7] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Unified Content Type Switcher (only when creating fresh content) */}
        {!editingArtwork && !templateArtwork && onSwitchToEntry && (
          <div className="px-6 py-3 border-b border-[#ECEEF2] bg-[#FAFAFB] flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div
              role="group"
              aria-label="选择发布内容类型"
              className="inline-flex items-center p-1 bg-[#ECEEF2] rounded-lg"
            >
              <button
                type="button"
                aria-pressed={true}
                className="px-3 py-1.5 text-xs font-medium bg-white text-[#111318] shadow-xs rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                视觉作品
              </button>
              <button
                type="button"
                onClick={() => onSwitchToEntry('project')}
                className="px-3 py-1.5 text-xs font-medium text-[#525866] hover:text-[#111318] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                AI 项目
              </button>
              <button
                type="button"
                onClick={() => onSwitchToEntry('article')}
                className="px-3 py-1.5 text-xs font-medium text-[#525866] hover:text-[#111318] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                文章专栏
              </button>
              <button
                type="button"
                onClick={() => onSwitchToEntry('idea')}
                className="px-3 py-1.5 text-xs font-medium text-[#525866] hover:text-[#111318] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                创作思路
              </button>
            </div>
            <span className="text-xs text-[#6B7280]">图片 / 视频 + 提示词 + 工作流 JSON</span>
          </div>
        )}

        {/* Scrollable Form Body */}
        <form
          id="artwork-upload-form"
          ref={formBodyRef}
          onSubmit={handleSubmit}
          noValidate
          className="flex-1 overflow-y-auto px-6 py-6 space-y-8"
        >
          {submitError && (
            <div role="alert" className="p-3.5 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-xs text-[#B91C1C]">
              {submitError}
            </div>
          )}

          {/* Section 1: Media Upload & Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* Media source column */}
            <div className="md:col-span-5 space-y-3">
              <span className="block text-xs font-semibold text-[#111318]">作品类型与媒体文件</span>

              <div role="group" aria-label="选择作品媒体类型" className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => updateField('mediaType', 'image')}
                  aria-pressed={form.mediaType === 'image'}
                  className={`flex items-center justify-center gap-2 py-2 px-3 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                    form.mediaType === 'image'
                      ? 'border-[#111318] bg-[#111318] text-white'
                      : 'border-[#E4E6EB] text-[#525866] hover:text-[#111318]'
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>图片作品</span>
                </button>
                <button
                  type="button"
                  onClick={() => updateField('mediaType', 'video')}
                  aria-pressed={form.mediaType === 'video'}
                  className={`flex items-center justify-center gap-2 py-2 px-3 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                    form.mediaType === 'video'
                      ? 'border-[#111318] bg-[#111318] text-white'
                      : 'border-[#E4E6EB] text-[#525866] hover:text-[#111318]'
                  }`}
                >
                  <Film className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>视频作品</span>
                </button>
              </div>

              {/* Preview Box */}
              <div className="aspect-[4/3] w-full rounded-xl overflow-hidden border border-[#E4E6EB] bg-[#F4F5F7]">
                {form.mediaUrl ? (
                  <MediaRenderer
                    title={form.title || '作品预览'}
                    mediaType={form.mediaType}
                    mediaUrl={form.mediaUrl}
                    posterUrl={form.posterUrl}
                    className="w-full h-full"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center text-[#6B7280]">
                    <Upload className="w-6 h-6 mb-2 text-[#9CA3AF]" aria-hidden="true" />
                    <p className="text-xs font-medium text-[#374151]">上传本地图片/视频，或填写外部链接</p>
                    <p className="text-[11px] text-[#858C9B] mt-1">支持 JPG、PNG、WebP、MP4、WebM</p>
                  </div>
                )}
              </div>

              {/* Local File Picker Button */}
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,video/mp4,video/webm,video/quicktime"
                  onChange={(e) => handleLocalFileChange(e.target.files?.[0])}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingMedia}
                  className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-medium text-[#111318] bg-[#F4F5F7] hover:bg-[#E4E6EB] rounded-lg transition-colors cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{uploadingMedia ? '正在读取本地文件...' : '从电脑选择图片或视频文件'}</span>
                </button>
                {isLocalMediaUrl(form.mediaUrl) && (
                  <p className="mt-1.5 text-[11px] text-[#2563EB]">
                    本地文件已存入浏览器本地媒体库；如需跨设备公开展示，可在下方替换为外部 URL。
                  </p>
                )}
              </div>

              {/* Direct Media URL */}
              <div>
                <label htmlFor="upload-media-url" className="block text-xs font-medium text-[#374151] mb-1">
                  媒体链接 URL <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  id="upload-media-url"
                  type="text"
                  value={form.mediaUrl}
                  onChange={(e) => updateField('mediaUrl', e.target.value)}
                  placeholder="https://... 或通过上方选择本地文件"
                  className={`w-full px-3 py-2 text-xs font-mono border rounded-lg focus:outline-none focus:border-[#2563EB] ${
                    errors.mediaUrl ? 'border-[#DC2626]' : 'border-[#E4E6EB]'
                  }`}
                />
                {errors.mediaUrl && (
                  <p className="mt-1 text-xs text-[#DC2626]">{errors.mediaUrl}</p>
                )}
              </div>

              {/* Quick sample cover selector */}
              <div>
                <span className="block text-[11px] text-[#6B7280] mb-1.5">或快速选用示例展图测试：</span>
                <div className="flex flex-wrap gap-1.5">
                  {SAMPLE_COVERS.map((sample) => (
                    <button
                      key={sample.url}
                      type="button"
                      onClick={() => {
                        updateField('mediaUrl', sample.url);
                        updateField('aspectRatio', sample.ratio);
                      }}
                      className="px-2 py-1 text-[11px] text-[#525866] bg-[#FAFAFB] border border-[#E4E6EB] hover:border-[#111318] hover:text-[#111318] rounded-md transition-colors cursor-pointer"
                    >
                      {sample.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Metadata fields column */}
            <div className="md:col-span-7 space-y-4">
              <div>
                <label htmlFor="upload-title" className="block text-xs font-medium text-[#374151] mb-1">
                  作品标题 <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  id="upload-title"
                  type="text"
                  value={form.title}
                  onChange={(e) => updateField('title', e.target.value)}
                  placeholder="例如：雨夜混凝土美术馆光影测试"
                  className={`w-full px-3.5 py-2 text-sm border rounded-lg focus:outline-none focus:border-[#2563EB] ${
                    errors.title ? 'border-[#DC2626]' : 'border-[#E4E6EB]'
                  }`}
                />
                {errors.title && <p className="mt-1 text-xs text-[#DC2626]">{errors.title}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="upload-category" className="block text-xs font-medium text-[#374151] mb-1">
                    作品分类 <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    id="upload-category"
                    type="text"
                    value={form.category}
                    onChange={(e) => updateField('category', e.target.value)}
                    placeholder="建筑影像 / 静物摄影 / 实验短片"
                    className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:border-[#2563EB] ${
                      errors.category ? 'border-[#DC2626]' : 'border-[#E4E6EB]'
                    }`}
                  />
                  {errors.category && (
                    <p className="mt-1 text-xs text-[#DC2626]">{errors.category}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="upload-aspect" className="block text-xs font-medium text-[#374151] mb-1">
                    展示画幅比例
                  </label>
                  <select
                    id="upload-aspect"
                    value={form.aspectRatio}
                    onChange={(e) => updateField('aspectRatio', e.target.value as AspectRatio)}
                    className="w-full px-3 py-2 text-sm border border-[#E4E6EB] rounded-lg bg-white focus:outline-none focus:border-[#2563EB]"
                  >
                    <option value="16:9">16:9 宽银幕横版</option>
                    <option value="4:3">4:3 画册经典横版</option>
                    <option value="3:4">3:4 杂志竖版</option>
                    <option value="1:1">1:1 方形画幅</option>
                    <option value="9:16">9:16 竖屏影像</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="upload-model" className="block text-xs font-medium text-[#374151] mb-1">
                    生成模型 <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    id="upload-model"
                    type="text"
                    value={form.modelName}
                    onChange={(e) => updateField('modelName', e.target.value)}
                    placeholder="例如：Flux.1 Dev / Midjourney v6.1 / Kling 1.6"
                    className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:border-[#2563EB] ${
                      errors.modelName ? 'border-[#DC2626]' : 'border-[#E4E6EB]'
                    }`}
                  />
                  {errors.modelName && (
                    <p className="mt-1 text-xs text-[#DC2626]">{errors.modelName}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="upload-engine" className="block text-xs font-medium text-[#374151] mb-1">
                    工作流引擎 / 平台 <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    id="upload-engine"
                    type="text"
                    value={form.workflowEngine}
                    onChange={(e) => updateField('workflowEngine', e.target.value)}
                    placeholder="例如：ComfyUI / Runway / Midjourney + Kling"
                    className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:border-[#2563EB] ${
                      errors.workflowEngine ? 'border-[#DC2626]' : 'border-[#E4E6EB]'
                    }`}
                  />
                  {errors.workflowEngine && (
                    <p className="mt-1 text-xs text-[#DC2626]">{errors.workflowEngine}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="upload-summary" className="block text-xs font-medium text-[#374151] mb-1">
                  创作构思与策展笔记
                </label>
                <textarea
                  id="upload-summary"
                  rows={2}
                  value={form.summary}
                  onChange={(e) => updateField('summary', e.target.value)}
                  placeholder="简要说明构图思路、光影调试或工作流关键亮点..."
                  className="w-full px-3 py-2 text-sm border border-[#E4E6EB] rounded-lg focus:outline-none focus:border-[#2563EB]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="upload-tags" className="block text-xs font-medium text-[#374151] mb-1">
                    关键词标签（逗号分隔）
                  </label>
                  <input
                    id="upload-tags"
                    type="text"
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                    placeholder="ComfyUI, 光影, 建筑, LoRA"
                    className="w-full px-3 py-2 text-sm border border-[#E4E6EB] rounded-lg focus:outline-none focus:border-[#2563EB]"
                  />
                </div>

                <div>
                  <label htmlFor="upload-visibility" className="block text-xs font-medium text-[#374151] mb-1">
                    可见范围
                  </label>
                  <select
                    id="upload-visibility"
                    value={form.visibility}
                    onChange={(e) => updateField('visibility', e.target.value as Visibility)}
                    className="w-full px-3 py-2 text-sm border border-[#E4E6EB] rounded-lg bg-white focus:outline-none focus:border-[#2563EB]"
                  >
                    <option value="public">公开展示（所有访客可见）</option>
                    <option value="draft">私人草稿（仅自己可见）</option>
                  </select>
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-[#374151] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => updateField('featured', e.target.checked)}
                  className="rounded border-[#C5C9D3] accent-[#2563EB]"
                />
                <span>设为首页主展映作品</span>
              </label>
            </div>
          </div>

          {/* Section 2: Prompts & Technical Parameters */}
          <div className="pt-6 border-t border-[#E4E6EB] space-y-4">
            <h3 className="font-display text-sm font-semibold text-[#111318]">
              01. 提示词与生成参数
            </h3>

            <div>
              <label htmlFor="upload-prompt" className="block text-xs font-medium text-[#374151] mb-1">
                正向提示词 (Prompt) <span className="text-[#DC2626]">*</span>
              </label>
              <textarea
                id="upload-prompt"
                rows={4}
                value={form.prompt}
                onChange={(e) => updateField('prompt', e.target.value)}
                placeholder="输入完整的正向提示词（支持中英文及参数后缀如 --ar 16:9 --stylize 200）"
                className={`w-full px-3.5 py-2.5 text-xs font-mono border rounded-xl focus:outline-none focus:border-[#2563EB] leading-relaxed ${
                  errors.prompt ? 'border-[#DC2626]' : 'border-[#E4E6EB]'
                }`}
              />
              {errors.prompt && <p className="mt-1 text-xs text-[#DC2626]">{errors.prompt}</p>}
            </div>

            <div>
              <label htmlFor="upload-neg-prompt" className="block text-xs font-medium text-[#374151] mb-1">
                负向提示词 (Negative Prompt)
              </label>
              <textarea
                id="upload-neg-prompt"
                rows={2}
                value={form.negativePrompt}
                onChange={(e) => updateField('negativePrompt', e.target.value)}
                placeholder="可选：输入排除词，例如 plastic look, blurry, extra fingers..."
                className="w-full px-3.5 py-2 text-xs font-mono border border-[#E4E6EB] rounded-xl focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              <div>
                <label htmlFor="param-resolution" className="block text-[11px] text-[#6B7280] mb-1">
                  分辨率
                </label>
                <input
                  id="param-resolution"
                  type="text"
                  value={form.parameters.resolution || ''}
                  onChange={(e) => updateParam('resolution', e.target.value)}
                  placeholder="1920 × 1080"
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-[#E4E6EB] rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="param-seed" className="block text-[11px] text-[#6B7280] mb-1">
                  Seed 种子
                </label>
                <input
                  id="param-seed"
                  type="text"
                  value={form.parameters.seed || ''}
                  onChange={(e) => updateParam('seed', e.target.value)}
                  placeholder="418290341"
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-[#E4E6EB] rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="param-steps" className="block text-[11px] text-[#6B7280] mb-1">
                  Steps 步数
                </label>
                <input
                  id="param-steps"
                  type="text"
                  value={form.parameters.steps || ''}
                  onChange={(e) => updateParam('steps', e.target.value)}
                  placeholder="28"
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-[#E4E6EB] rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="param-cfg" className="block text-[11px] text-[#6B7280] mb-1">
                  CFG 系数
                </label>
                <input
                  id="param-cfg"
                  type="text"
                  value={form.parameters.cfgScale || ''}
                  onChange={(e) => updateParam('cfgScale', e.target.value)}
                  placeholder="3.5"
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-[#E4E6EB] rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="param-sampler" className="block text-[11px] text-[#6B7280] mb-1">
                  采样器
                </label>
                <input
                  id="param-sampler"
                  type="text"
                  value={form.parameters.sampler || ''}
                  onChange={(e) => updateParam('sampler', e.target.value)}
                  placeholder="Euler / Simple"
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-[#E4E6EB] rounded-lg"
                />
              </div>
              {form.mediaType === 'video' && (
                <>
                  <div>
                    <label htmlFor="param-duration" className="block text-[11px] text-[#6B7280] mb-1">
                      视频时长
                    </label>
                    <input
                      id="param-duration"
                      type="text"
                      value={form.parameters.duration || ''}
                      onChange={(e) => updateParam('duration', e.target.value)}
                      placeholder="8.0s"
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-[#E4E6EB] rounded-lg"
                    />
                  </div>
                  <div>
                    <label htmlFor="param-fps" className="block text-[11px] text-[#6B7280] mb-1">
                      帧率 (FPS)
                    </label>
                    <input
                      id="param-fps"
                      type="text"
                      value={form.parameters.fps || ''}
                      onChange={(e) => updateParam('fps', e.target.value)}
                      placeholder="24 fps"
                      className="w-full px-2.5 py-1.5 text-xs font-mono border border-[#E4E6EB] rounded-lg"
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-3">
                    <label htmlFor="param-camera" className="block text-[11px] text-[#6B7280] mb-1">
                      镜头运动 (Camera Motion)
                    </label>
                    <input
                      id="param-camera"
                      type="text"
                      value={form.parameters.cameraMotion || ''}
                      onChange={(e) => updateParam('cameraMotion', e.target.value)}
                      placeholder="缓慢推镜 + 右侧平移"
                      className="w-full px-2.5 py-1.5 text-xs border border-[#E4E6EB] rounded-lg"
                    />
                  </div>
                </>
              )}
              <div className="col-span-2 sm:col-span-3 lg:col-span-5">
                <label htmlFor="param-lora" className="block text-[11px] text-[#6B7280] mb-1">
                  LoRA / 风格参考权重（可选）
                </label>
                <input
                  id="param-lora"
                  type="text"
                  value={form.parameters.lora || ''}
                  onChange={(e) => updateParam('lora', e.target.value)}
                  placeholder="例如：ArchConcrete_v2 (0.45), DetailDaemon (0.3)"
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-[#E4E6EB] rounded-lg"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Interactive Workflow Pipeline Builder & JSON Importer */}
          <div className="pt-6 border-t border-[#E4E6EB] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-sm font-semibold text-[#111318]">
                  02. 工作流步骤与节点 JSON
                </h3>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  可逐阶段填写创作管线，或直接导入 ComfyUI 工作流 `.json` 自动提取节点步骤。
                </p>
              </div>
              <button
                type="button"
                onClick={addWorkflowStep}
                disabled={form.workflowSteps.length >= 12}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#111318] bg-[#F4F5F7] hover:bg-[#E4E6EB] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>添加步骤</span>
              </button>
            </div>

            {errors.workflowSteps && (
              <p className="text-xs text-[#DC2626]">{errors.workflowSteps}</p>
            )}

            <div className="space-y-3">
              {form.workflowSteps.map((step, idx) => (
                <div
                  key={idx}
                  className="p-3.5 bg-[#FAFAFB] border border-[#E4E6EB] rounded-xl grid grid-cols-1 sm:grid-cols-12 gap-3 items-start"
                >
                  <div className="sm:col-span-3">
                    <label
                      htmlFor={`step-stage-${idx}`}
                      className="block text-[11px] text-[#6B7280] mb-1"
                    >
                      步骤 {String(idx + 1).padStart(2, '0')} 阶段名
                    </label>
                    <input
                      id={`step-stage-${idx}`}
                      type="text"
                      value={step.stage}
                      onChange={(e) => updateWorkflowStep(idx, { stage: e.target.value })}
                      placeholder="例如：骨架姿态约束"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#E4E6EB] rounded-lg"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label
                      htmlFor={`step-tool-${idx}`}
                      className="block text-[11px] text-[#6B7280] mb-1"
                    >
                      工具 / 节点名
                    </label>
                    <input
                      id={`step-tool-${idx}`}
                      type="text"
                      value={step.tool}
                      onChange={(e) => updateWorkflowStep(idx, { tool: e.target.value })}
                      placeholder="例如：ControlNet Depth"
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-[#E4E6EB] rounded-lg"
                    />
                  </div>
                  <div className="sm:col-span-5">
                    <label
                      htmlFor={`step-detail-${idx}`}
                      className="block text-[11px] text-[#6B7280] mb-1"
                    >
                      参数说明
                    </label>
                    <input
                      id={`step-detail-${idx}`}
                      type="text"
                      value={step.detail}
                      onChange={(e) => updateWorkflowStep(idx, { detail: e.target.value })}
                      placeholder="权重 0.65，锁定透视结构"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#E4E6EB] rounded-lg"
                    />
                  </div>
                  <div className="sm:col-span-1 flex sm:justify-end sm:pt-5">
                    <button
                      type="button"
                      onClick={() => removeWorkflowStep(idx)}
                      aria-label={`移除第 ${idx + 1} 个工作流步骤`}
                      className="p-1.5 text-[#858C9B] hover:text-[#DC2626] rounded-md cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Workflow JSON Paste / File Importer */}
            <div className="pt-2">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <label htmlFor="upload-workflow-json" className="text-xs font-medium text-[#374151]">
                  原始工作流 JSON（支持 ComfyUI API / Workflow 导出文件）
                </label>
                <div className="flex items-center gap-2">
                  <input
                    ref={jsonInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={(e) => handleJsonFileUpload(e.target.files?.[0])}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => jsonInputRef.current?.click()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#525866] bg-[#F4F5F7] hover:bg-[#E4E6EB] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <FileCode2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>导入 .json 文件</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleParseWorkflowJson}
                    className="px-2.5 py-1 text-xs font-medium text-[#2563EB] border border-[#2563EB]/30 hover:bg-[#EFF6FF] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    解析为步骤
                  </button>
                </div>
              </div>
              <textarea
                id="upload-workflow-json"
                rows={4}
                value={form.workflowCode}
                onChange={(e) => updateField('workflowCode', e.target.value)}
                placeholder='{"3": {"class_type": "KSampler", "inputs": {"steps": 28, "cfg": 3.5}}}'
                className="w-full px-3.5 py-2.5 text-xs font-mono bg-[#FAFAFB] border border-[#E4E6EB] rounded-xl focus:outline-none focus:border-[#2563EB]"
              />
              {jsonFeedback && (
                <p className="mt-1.5 text-xs text-[#2563EB]">{jsonFeedback}</p>
              )}
              {errors.workflowCode && (
                <p className="mt-1.5 text-xs text-[#DC2626]">{errors.workflowCode}</p>
              )}
            </div>
          </div>

        </form>

        {/* Modal Pinned Footer Actions */}
        <div className="px-6 py-4 border-t border-[#E4E6EB] bg-[#FAFAFB] flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0 text-xs">
            {Object.keys(errors).length > 0 ? (
              <span role="status" className="text-[#DC2626] font-medium">
                有 {Object.keys(errors).length} 项必填信息需要完善，请查看标红字段
              </span>
            ) : (
              <span className="text-[#6B7280]">带 * 为必填项，支持图片与视频作品</span>
            )}
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#525866] hover:text-[#111318] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              取消
            </button>
            <button
              type="submit"
              form="artwork-upload-form"
              disabled={submitting}
              className="px-5 py-2 text-sm font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              {submitting ? '正在保存...' : editingArtwork ? '保存修改' : '发布至画廊'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
