import { Upload, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { saveLocalMediaFile } from '../lib/mediaStore';
import type {
  EntryStatus,
  EntryType,
  EntryVisibility,
  StudioEntry,
  StudioEntryFormInput,
} from '../types/entry';
import { estimateReadingTime, validateEntryInput } from '../utils/entryLogic';

interface EntryEditorModalProps {
  initialType: EntryType;
  editingEntry: StudioEntry | null;
  isSignedIn: boolean;
  onClose: () => void;
  onSwitchToArtwork?: () => void;
  onSubmit: (input: StudioEntryFormInput, editingTarget: StudioEntry | null) => Promise<void>;
}

const DEFAULT_CATEGORY_BY_TYPE: Record<EntryType, string> = {
  project: '开源管线',
  article: '提示词方法论',
  idea: '视觉灵感',
};

const DEFAULT_STATUS_BY_TYPE: Record<EntryType, EntryStatus> = {
  project: 'active',
  article: 'published',
  idea: 'note',
};

function createInitialState(
  initialType: EntryType,
  editingEntry: StudioEntry | null,
): StudioEntryFormInput {
  if (editingEntry) {
    return {
      entryType: editingEntry.entryType,
      title: editingEntry.title,
      summary: editingEntry.summary,
      content: editingEntry.content,
      category: editingEntry.category,
      status: editingEntry.status,
      coverUrl: editingEntry.coverUrl,
      demoUrl: editingEntry.demoUrl,
      repoUrl: editingEntry.repoUrl,
      promptSnippet: editingEntry.promptSnippet,
      techStack: [...editingEntry.techStack],
      tags: [...editingEntry.tags],
      readingTime: editingEntry.readingTime,
      visibility: editingEntry.visibility,
    };
  }

  return {
    entryType: initialType,
    title: '',
    summary: '',
    content: '',
    category: DEFAULT_CATEGORY_BY_TYPE[initialType],
    status: DEFAULT_STATUS_BY_TYPE[initialType],
    coverUrl: '',
    demoUrl: '',
    repoUrl: '',
    promptSnippet: '',
    techStack: [],
    tags: [],
    readingTime: '',
    visibility: 'public',
  };
}

export function EntryEditorModal({
  initialType,
  editingEntry,
  isSignedIn,
  onClose,
  onSwitchToArtwork,
  onSubmit,
}: EntryEditorModalProps) {
  const [form, setForm] = useState<StudioEntryFormInput>(() =>
    createInitialState(initialType, editingEntry),
  );
  const [techInput, setTechInput] = useState(() =>
    createInitialState(initialType, editingEntry).techStack.join(', '),
  );
  const [tagsInput, setTagsInput] = useState(() =>
    createInitialState(initialType, editingEntry).tags.join(', '),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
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

  const handleTypeChange = (nextType: EntryType) => {
    setForm((prev) => ({
      ...prev,
      entryType: nextType,
      category: DEFAULT_CATEGORY_BY_TYPE[nextType],
      status: DEFAULT_STATUS_BY_TYPE[nextType],
    }));
    setErrors({});
  };

  const updateField = <K extends keyof StudioEntryFormInput>(
    key: K,
    value: StudioEntryFormInput[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleCoverUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadingCover(true);
    try {
      const { refUrl } = await saveLocalMediaFile(file);
      updateField('coverUrl', refUrl);
    } catch {
      setSubmitError('封面图读取失败，请改用外部图片链接。');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const parsedTech = techInput
      .split(/[,，、]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const parsedTags = tagsInput
      .split(/[,，、\s]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const candidate: StudioEntryFormInput = {
      ...form,
      techStack: parsedTech,
      tags: parsedTags,
    };

    const result = validateEntryInput(candidate);
    if (!result.valid) {
      setErrors(result.errors);
      formBodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(candidate, editingEntry);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : '保存失败，请重试');
    } finally {
      setSubmitting(false);
    }
  };

  const estimatedTime = estimateReadingTime(form.content);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="entry-editor-title"
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-0 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white w-full h-full sm:h-[90vh] sm:max-h-[840px] max-w-[880px] sm:rounded-2xl overflow-hidden flex flex-col border border-[#E4E6EB] shadow-2xl">
        {/* Pinned Header */}
        <div className="px-6 py-4 border-b border-[#E4E6EB] flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 id="entry-editor-title" className="font-display text-lg font-semibold text-[#111318]">
              {editingEntry ? '编辑创作内容' : '创作发布台'}
            </h2>
            <p className="text-xs text-[#6B7280] mt-0.5">
              {isSignedIn
                ? '已登录云端，发布后将实时同步至你的个人站点'
                : '当前为本地创作模式，内容持久化保存在当前浏览器'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭发布台"
            className="w-9 h-9 rounded-lg text-[#525866] hover:text-[#111318] hover:bg-[#F4F5F7] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Unified Content Type Switcher (only when creating new content) */}
        {!editingEntry && (
          <div className="px-6 py-3 border-b border-[#ECEEF2] bg-[#FAFAFB] flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div role="group" aria-label="选择发布内容类型" className="inline-flex items-center p-1 bg-[#ECEEF2] rounded-lg">
              {onSwitchToArtwork && (
                <button
                  type="button"
                  onClick={onSwitchToArtwork}
                  className="px-3 py-1.5 text-xs font-medium text-[#525866] hover:text-[#111318] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  视觉作品
                </button>
              )}
              {(
                [
                  { type: 'project', label: 'AI 项目' },
                  { type: 'article', label: '文章专栏' },
                  { type: 'idea', label: '创作思路' },
                ] as const
              ).map((item) => {
                const active = form.entryType === item.type;
                return (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => handleTypeChange(item.type)}
                    aria-pressed={active}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-white text-[#111318] shadow-xs'
                        : 'text-[#525866] hover:text-[#111318]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
            <span className="text-xs text-[#6B7280] tabular-nums">
              {form.entryType === 'article' ? `预计 ${estimatedTime}` : '支持 ## 小标题、列表与代码块'}
            </span>
          </div>
        )}

        {/* Scrollable Form */}
        <form
          id="studio-entry-form"
          ref={formBodyRef}
          onSubmit={handleSubmit}
          noValidate
          className="flex-1 overflow-y-auto px-6 py-6 space-y-5"
        >
          {submitError && (
            <div role="alert" className="p-3.5 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-xs text-[#B91C1C]">
              {submitError}
            </div>
          )}

          <div>
            <label htmlFor="entry-title" className="block text-xs font-medium text-[#374151] mb-1">
              {form.entryType === 'project'
                ? '项目名称'
                : form.entryType === 'article'
                  ? '文章标题'
                  : '思路标题'}{' '}
              <span className="text-[#DC2626]">*</span>
            </label>
            <input
              id="entry-title"
              type="text"
              value={form.title}
              onChange={(e) => updateField('title', e.target.value)}
              placeholder={
                form.entryType === 'project'
                  ? '例如：ComfyUI 多时段建筑光影批处理工作流'
                  : form.entryType === 'article'
                    ? '例如：去 AI 塑料感指南：用物理光照词重写提示词'
                    : '例如：先出黑白明暗素描稿，再二阶段上色的双通道管线'
              }
              className={`w-full px-3.5 py-2 text-sm border rounded-lg focus:outline-none focus:border-[#2563EB] ${
                errors.title ? 'border-[#DC2626]' : 'border-[#E4E6EB]'
              }`}
            />
            {errors.title && <p className="mt-1 text-xs text-[#DC2626]">{errors.title}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="entry-category" className="block text-xs font-medium text-[#374151] mb-1">
                主题分类 <span className="text-[#DC2626]">*</span>
              </label>
              <input
                id="entry-category"
                type="text"
                value={form.category}
                onChange={(e) => updateField('category', e.target.value)}
                placeholder="开源管线 / 提示词方法论 / 视觉灵感"
                className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:border-[#2563EB] ${
                  errors.category ? 'border-[#DC2626]' : 'border-[#E4E6EB]'
                }`}
              />
              {errors.category && <p className="mt-1 text-xs text-[#DC2626]">{errors.category}</p>}
            </div>

            <div>
              <label htmlFor="entry-status" className="block text-xs font-medium text-[#374151] mb-1">
                当前状态
              </label>
              <select
                id="entry-status"
                value={form.status}
                onChange={(e) => updateField('status', e.target.value as EntryStatus)}
                className="w-full px-3 py-2 text-sm border border-[#E4E6EB] rounded-lg bg-white focus:outline-none focus:border-[#2563EB]"
              >
                {form.entryType === 'project' ? (
                  <>
                    <option value="active">持续迭代中</option>
                    <option value="completed">已发布</option>
                    <option value="experiment">实验探索</option>
                  </>
                ) : form.entryType === 'article' ? (
                  <>
                    <option value="published">已发表</option>
                    <option value="active">持续更新</option>
                  </>
                ) : (
                  <>
                    <option value="note">灵感归档</option>
                    <option value="experiment">待实验验证</option>
                  </>
                )}
              </select>
            </div>

            <div>
              <label htmlFor="entry-visibility" className="block text-xs font-medium text-[#374151] mb-1">
                可见范围
              </label>
              <select
                id="entry-visibility"
                value={form.visibility}
                onChange={(e) => updateField('visibility', e.target.value as EntryVisibility)}
                className="w-full px-3 py-2 text-sm border border-[#E4E6EB] rounded-lg bg-white focus:outline-none focus:border-[#2563EB]"
              >
                <option value="public">公开展示</option>
                <option value="draft">私人草稿</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="entry-summary" className="block text-xs font-medium text-[#374151] mb-1">
              导语 / 简短摘要
            </label>
            <input
              id="entry-summary"
              type="text"
              value={form.summary}
              onChange={(e) => updateField('summary', e.target.value)}
              placeholder="一句话概括核心亮点，将展示在首页列表卡片中"
              className="w-full px-3.5 py-2 text-sm border border-[#E4E6EB] rounded-lg focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <div>
            <label htmlFor="entry-content" className="block text-xs font-medium text-[#374151] mb-1">
              {form.entryType === 'project'
                ? '项目介绍、工作流设计与成果复盘'
                : form.entryType === 'article'
                  ? '文章正文（支持 ## 小标题、- 列表与 ``` 代码块）'
                  : '详细想法与实验笔记'}{' '}
              <span className="text-[#DC2626]">*</span>
            </label>
            <textarea
              id="entry-content"
              rows={8}
              value={form.content}
              onChange={(e) => updateField('content', e.target.value)}
              placeholder={`## 核心思路\n在这里写下完整的内容、步骤拆解或复盘思考...\n\n- 要点一\n- 要点二`}
              className={`w-full px-3.5 py-2.5 text-sm border rounded-xl focus:outline-none focus:border-[#2563EB] leading-relaxed ${
                errors.content ? 'border-[#DC2626]' : 'border-[#E4E6EB]'
              }`}
            />
            {errors.content && <p className="mt-1 text-xs text-[#DC2626]">{errors.content}</p>}
          </div>

          {/* Project-specific links & cover */}
          {form.entryType === 'project' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="entry-demo-url" className="block text-xs font-medium text-[#374151] mb-1">
                  在线演示链接（可选）
                </label>
                <input
                  id="entry-demo-url"
                  type="url"
                  value={form.demoUrl}
                  onChange={(e) => updateField('demoUrl', e.target.value)}
                  placeholder="https://..."
                  className={`w-full px-3 py-2 text-xs font-mono border rounded-lg focus:outline-none focus:border-[#2563EB] ${
                    errors.demoUrl ? 'border-[#DC2626]' : 'border-[#E4E6EB]'
                  }`}
                />
                {errors.demoUrl && <p className="mt-1 text-xs text-[#DC2626]">{errors.demoUrl}</p>}
              </div>

              <div>
                <label htmlFor="entry-repo-url" className="block text-xs font-medium text-[#374151] mb-1">
                  GitHub / 文档链接（可选）
                </label>
                <input
                  id="entry-repo-url"
                  type="url"
                  value={form.repoUrl}
                  onChange={(e) => updateField('repoUrl', e.target.value)}
                  placeholder="https://github.com/..."
                  className={`w-full px-3 py-2 text-xs font-mono border rounded-lg focus:outline-none focus:border-[#2563EB] ${
                    errors.repoUrl ? 'border-[#DC2626]' : 'border-[#E4E6EB]'
                  }`}
                />
                {errors.repoUrl && <p className="mt-1 text-xs text-[#DC2626]">{errors.repoUrl}</p>}
              </div>
            </div>
          )}

          {/* Optional Cover Image for Projects & Articles */}
          {form.entryType !== 'idea' && (
            <div>
              <label htmlFor="entry-cover-url" className="block text-xs font-medium text-[#374151] mb-1">
                封面配图链接（可选）
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="entry-cover-url"
                  type="text"
                  value={form.coverUrl}
                  onChange={(e) => updateField('coverUrl', e.target.value)}
                  placeholder="https://... 或点击右侧上传本地封面图"
                  className={`flex-1 px-3 py-2 text-xs font-mono border rounded-lg focus:outline-none focus:border-[#2563EB] ${
                    errors.coverUrl ? 'border-[#DC2626]' : 'border-[#E4E6EB]'
                  }`}
                />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleCoverUpload(e.target.files?.[0])}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingCover}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#111318] bg-[#F4F5F7] hover:bg-[#E4E6EB] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{uploadingCover ? '读取中...' : '本地选图'}</span>
                </button>
              </div>
              {errors.coverUrl && <p className="mt-1 text-xs text-[#DC2626]">{errors.coverUrl}</p>}
            </div>
          )}

          {/* Optional Reusable Prompt Snippet */}
          <div>
            <label htmlFor="entry-prompt-snippet" className="block text-xs font-medium text-[#374151] mb-1">
              附带可复制提示词 / 参数片段（可选）
            </label>
            <textarea
              id="entry-prompt-snippet"
              rows={2}
              value={form.promptSnippet}
              onChange={(e) => updateField('promptSnippet', e.target.value)}
              placeholder="可选：贴入一句核心提示词模板或关键参数，读者可一键复制"
              className="w-full px-3.5 py-2 text-xs font-mono bg-[#FAFAFB] border border-[#E4E6EB] rounded-xl focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="entry-tech-stack" className="block text-xs font-medium text-[#374151] mb-1">
                涉及模型 / 工具栈（逗号分隔）
              </label>
              <input
                id="entry-tech-stack"
                type="text"
                value={techInput}
                onChange={(e) => setTechInput(e.target.value)}
                placeholder="ComfyUI, Flux.1 Dev, Kling 1.6, Python"
                className="w-full px-3 py-2 text-xs font-mono border border-[#E4E6EB] rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label htmlFor="entry-tags" className="block text-xs font-medium text-[#374151] mb-1">
                关键词标签（逗号分隔）
              </label>
              <input
                id="entry-tags"
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="提示词工程, 影像实验, 方法论"
                className="w-full px-3 py-2 text-xs border border-[#E4E6EB] rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
            </div>
          </div>
        </form>

        {/* Pinned Footer */}
        <div className="px-6 py-4 border-t border-[#E4E6EB] bg-[#FAFAFB] flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0 text-xs">
            {Object.keys(errors).length > 0 ? (
              <span role="status" className="text-[#DC2626] font-medium">
                有 {Object.keys(errors).length} 项必填信息需要完善，请查看标红字段
              </span>
            ) : (
              <span className="text-[#6B7280]">带 * 为必填项，发布后立即展示在对应栏目</span>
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
              form="studio-entry-form"
              disabled={submitting}
              className="px-5 py-2 text-sm font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              {submitting ? '正在保存...' : editingEntry ? '保存修改' : '立即发布'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
