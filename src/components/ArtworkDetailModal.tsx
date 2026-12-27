import {
  Check,
  Copy,
  CopyPlus,
  Download,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Artwork } from '../types/artwork';
import { MediaRenderer } from './MediaRenderer';

interface ArtworkDetailModalProps {
  artwork: Artwork;
  canManage: boolean;
  onClose: () => void;
  onEdit: (artwork: Artwork) => void;
  onDelete: (artwork: Artwork) => Promise<void>;
  onReuseWorkflow: (artwork: Artwork) => void;
}

const PARAMETER_LABELS: Array<{ key: keyof Artwork['parameters']; label: string }> = [
  { key: 'resolution', label: '分辨率' },
  { key: 'seed', label: '随机种子 (Seed)' },
  { key: 'steps', label: '迭代步数 (Steps)' },
  { key: 'cfgScale', label: '引导系数 (CFG)' },
  { key: 'sampler', label: '采样器 (Sampler)' },
  { key: 'duration', label: '视频时长' },
  { key: 'fps', label: '帧率 (FPS)' },
  { key: 'cameraMotion', label: '运镜控制' },
  { key: 'lora', label: 'LoRA / 风格权重' },
];

export function ArtworkDetailModal({
  artwork,
  canManage,
  onClose,
  onEdit,
  onDelete,
  onReuseWorkflow,
}: ArtworkDetailModalProps) {
  const [activeTab, setActiveTab] = useState<'prompt' | 'workflow'>('prompt');
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  const handleCopy = async (field: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedField(field);
    window.setTimeout(() => {
      setCopiedField((prev) => (prev === field ? null : prev));
    }, 1800);
  };

  const handleDownloadJson = () => {
    const content =
      artwork.workflowCode.trim() ||
      JSON.stringify(
        {
          title: artwork.title,
          model: artwork.modelName,
          engine: artwork.workflowEngine,
          prompt: artwork.prompt,
          negativePrompt: artwork.negativePrompt,
          parameters: artwork.parameters,
          steps: artwork.workflowSteps,
        },
        null,
        2,
      );
    const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${artwork.id}-workflow.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      await onDelete(artwork);
    } finally {
      setDeleting(false);
    }
  };

  const activeParams = PARAMETER_LABELS.filter(
    ({ key }) => Boolean(artwork.parameters?.[key]?.trim()),
  );

  const formattedDate = new Date(artwork.createdAt).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="artwork-detail-title"
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-0 sm:p-5 lg:p-8"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white w-full h-full sm:h-[90vh] lg:h-[min(86vh,760px)] max-w-[1320px] sm:rounded-2xl overflow-hidden flex flex-col lg:grid lg:grid-cols-12 border border-[#E4E6EB] shadow-2xl">
        {/* Left: Unobstructed High-Resolution Media Stage */}
        <div className="lg:col-span-7 bg-[#0B0C0F] relative flex items-center justify-center h-[38vh] sm:h-[42vh] lg:h-full min-h-0 shrink-0 lg:shrink">
          <MediaRenderer
            title={artwork.title}
            mediaType={artwork.mediaType}
            mediaUrl={artwork.mediaUrl}
            posterUrl={artwork.posterUrl}
            durationLabel={artwork.parameters.duration}
            cameraMotion={artwork.parameters.cameraMotion}
            interactiveVideo
            className="w-full h-full"
          />

          {/* Mobile floating close button */}
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭作品详情"
            className="lg:hidden absolute top-3 right-3 w-10 h-10 rounded-lg bg-black/70 text-white flex items-center justify-center hover:bg-black cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Right: Structured Prompt, Parameters & Workflow Inspector */}
        <div className="lg:col-span-5 flex flex-col min-h-0 flex-1 lg:h-full bg-white overflow-hidden">
          {/* Header */}
          <div className="px-6 pt-5 pb-4 border-b border-[#E4E6EB] flex items-start justify-between gap-4 shrink-0">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#6B7280]">
                <span>{artwork.mediaType === 'video' ? '影像作品' : '图像作品'}</span>
                <span aria-hidden="true">·</span>
                <span>{artwork.category}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{formattedDate}</span>
                {artwork.source === 'cloud' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#2563EB]">云端归档</span>
                  </>
                )}
              </div>
              <h2
                id="artwork-detail-title"
                className="mt-1.5 font-display text-xl font-semibold text-[#111318] leading-snug"
              >
                {artwork.title}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="关闭作品详情"
              className="hidden lg:flex w-9 h-9 rounded-lg text-[#525866] hover:text-[#111318] hover:bg-[#F4F5F7] items-center justify-center transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {/* Segmented Inspector Tabs */}
          <div className="px-6 pt-4 pb-3 border-b border-[#ECEEF2] shrink-0">
            <div
              role="tablist"
              aria-label="作品配方标签页"
              className="inline-flex items-center p-1 bg-[#F1F2F6] rounded-lg"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'prompt'}
                onClick={() => setActiveTab('prompt')}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'prompt'
                    ? 'bg-white text-[#111318] shadow-xs'
                    : 'text-[#525866] hover:text-[#111318]'
                }`}
              >
                提示词与参数
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'workflow'}
                onClick={() => setActiveTab('workflow')}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'workflow'
                    ? 'bg-white text-[#111318] shadow-xs'
                    : 'text-[#525866] hover:text-[#111318]'
                }`}
              >
                工作流管线 ({artwork.workflowSteps.length})
              </button>
            </div>
          </div>

          {/* Scrollable Tab Panel Content */}
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
            {activeTab === 'prompt' ? (
              <>
                {artwork.summary && (
                  <p className="text-sm text-[#374151] leading-relaxed">{artwork.summary}</p>
                )}

                {/* Positive Prompt */}
                <div>
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <h3 className="text-xs font-semibold text-[#111318]">正向提示词 (Prompt)</h3>
                    <button
                      type="button"
                      onClick={() => handleCopy('prompt', artwork.prompt)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#2563EB] hover:bg-[#EFF6FF] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copiedField === 'prompt' ? (
                        <>
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>已复制</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>复制提示词</span>
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="p-4 bg-[#F7F8FA] border border-[#E4E6EB] rounded-xl font-mono text-xs text-[#1F2430] whitespace-pre-wrap break-words leading-relaxed">
                    {artwork.prompt}
                  </pre>
                </div>

                {/* Negative Prompt */}
                {artwork.negativePrompt && (
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-2">
                      <h3 className="text-xs font-semibold text-[#525866]">
                        负向提示词 (Negative Prompt)
                      </h3>
                      <button
                        type="button"
                        onClick={() => handleCopy('negative', artwork.negativePrompt)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#525866] hover:text-[#111318] hover:bg-[#F4F5F7] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {copiedField === 'negative' ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                            <span>已复制</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>复制负向词</span>
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="p-3.5 bg-[#FAFAFB] border border-[#ECEEF2] rounded-xl font-mono text-xs text-[#525866] whitespace-pre-wrap break-words leading-relaxed">
                      {artwork.negativePrompt}
                    </pre>
                  </div>
                )}

                {/* Technical Parameters Table */}
                <div>
                  <h3 className="text-xs font-semibold text-[#111318] mb-3">模型与生成参数</h3>
                  <dl className="divide-y divide-[#ECEEF2] border-t border-b border-[#ECEEF2] text-xs">
                    <div className="py-2.5 flex items-baseline justify-between gap-4">
                      <dt className="text-[#6B7280] shrink-0">生成模型</dt>
                      <dd className="font-medium text-[#111318] text-right">{artwork.modelName}</dd>
                    </div>
                    <div className="py-2.5 flex items-baseline justify-between gap-4">
                      <dt className="text-[#6B7280] shrink-0">工作流引擎</dt>
                      <dd className="font-medium text-[#111318] text-right">
                        {artwork.workflowEngine}
                      </dd>
                    </div>
                    <div className="py-2.5 flex items-baseline justify-between gap-4">
                      <dt className="text-[#6B7280] shrink-0">画幅比例</dt>
                      <dd className="font-mono tabular-nums text-[#111318] text-right">
                        {artwork.aspectRatio}
                      </dd>
                    </div>
                    {activeParams.map(({ key, label }) => (
                      <div key={key} className="py-2.5 flex items-baseline justify-between gap-4">
                        <dt className="text-[#6B7280] shrink-0">{label}</dt>
                        <dd className="font-mono tabular-nums text-[#111318] text-right break-all">
                          {artwork.parameters[key]}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>

                {/* Unboxed Tags */}
                {artwork.tags.length > 0 && (
                  <div className="text-xs text-[#6B7280]">
                    <span className="mr-2">关键词：</span>
                    <span>{artwork.tags.join(' · ')}</span>
                  </div>
                )}
              </>
            ) : (
              <>
                {/* Visual Step-by-Step Workflow Pipeline */}
                <div>
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <h3 className="text-xs font-semibold text-[#111318]">
                      制作流程节点 ({artwork.workflowSteps.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => onReuseWorkflow(artwork)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <CopyPlus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>以此流程创建新作品</span>
                    </button>
                  </div>

                  {artwork.workflowSteps.length === 0 ? (
                    <p className="text-sm text-[#6B7280] py-6 text-center bg-[#FAFAFB] rounded-xl border border-[#ECEEF2]">
                      该作品未拆分多阶段节点步骤。
                    </p>
                  ) : (
                    <ol className="space-y-3">
                      {artwork.workflowSteps.map((step) => (
                        <li
                          key={step.order}
                          className="p-4 bg-[#FAFAFB] border border-[#E4E6EB] rounded-xl"
                        >
                          <div className="flex items-baseline justify-between gap-3">
                            <div className="flex items-baseline gap-2.5 min-w-0">
                              <span className="font-mono text-xs font-semibold text-[#2563EB] tabular-nums shrink-0">
                                {String(step.order).padStart(2, '0')}
                              </span>
                              <span className="text-sm font-semibold text-[#111318] truncate">
                                {step.stage}
                              </span>
                            </div>
                            <span className="font-mono text-xs text-[#525866] shrink-0">
                              {step.tool}
                            </span>
                          </div>
                          {step.detail && (
                            <p className="mt-2 pl-6 text-xs text-[#525866] leading-relaxed">
                              {step.detail}
                            </p>
                          )}
                        </li>
                      ))}
                    </ol>
                  )}
                </div>

                {/* Raw ComfyUI / Pipeline JSON Viewer */}
                <div>
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <h3 className="text-xs font-semibold text-[#111318]">
                      工作流配置文件 (JSON)
                    </h3>
                    <div className="flex items-center gap-2">
                      {artwork.workflowCode && (
                        <button
                          type="button"
                          onClick={() => handleCopy('workflowJson', artwork.workflowCode)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#525866] hover:text-[#111318] hover:bg-[#F4F5F7] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {copiedField === 'workflowJson' ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                              <span>已复制</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>复制 JSON</span>
                            </>
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleDownloadJson}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#2563EB] hover:bg-[#EFF6FF] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>下载 .json</span>
                      </button>
                    </div>
                  </div>

                  {artwork.workflowCode ? (
                    <pre className="p-4 bg-[#111318] text-[#E5E7EB] rounded-xl font-mono text-[11px] leading-relaxed overflow-x-auto max-h-64">
                      {artwork.workflowCode}
                    </pre>
                  ) : (
                    <p className="text-xs text-[#6B7280] p-4 bg-[#FAFAFB] border border-[#ECEEF2] rounded-xl">
                      未附带原始 JSON 节点代码；仍可点击上方「下载 .json」导出包含提示词与步骤的完整配方文件。
                    </p>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Footer Action Bar */}
          <div className="px-6 py-4 border-t border-[#E4E6EB] bg-[#FAFAFB] flex items-center justify-between gap-3 shrink-0">
            <span className="text-xs text-[#6B7280] truncate">
              作者：{artwork.authorName}
            </span>

            {canManage ? (
              confirmDelete ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-[#DC2626] font-medium">确认删除？</span>
                  <button
                    type="button"
                    onClick={handleConfirmDelete}
                    disabled={deleting}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded-lg whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    {deleting ? '删除中...' : '确定删除'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-2.5 py-1.5 text-xs font-medium text-[#525866] hover:text-[#111318] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    取消
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onEdit(artwork)}
                    aria-label={`编辑作品「${artwork.title}」`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-[#111318] bg-white border border-[#E4E6EB] hover:border-[#111318] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>编辑作品</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    aria-label={`删除作品「${artwork.title}」`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-[#DC2626] bg-white border border-[#FECACA] hover:bg-[#FEF2F2] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>删除</span>
                  </button>
                </div>
              )
            ) : (
              <button
                type="button"
                onClick={() => onReuseWorkflow(artwork)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-[#2563EB] bg-white border border-[#2563EB]/30 hover:bg-[#EFF6FF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <CopyPlus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>套用工作流上传</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
