import {
  Check,
  Copy,
  ExternalLink,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { ENTRY_STATUS_LABELS, type StudioEntry } from '../types/entry';
import { parseEditorialBlocks } from '../utils/entryLogic';
import { MediaRenderer } from './MediaRenderer';

interface EntryDetailModalProps {
  entry: StudioEntry;
  canManage: boolean;
  onClose: () => void;
  onEdit: (entry: StudioEntry) => void;
  onDelete: (entry: StudioEntry) => Promise<void>;
}

const TYPE_LABEL: Record<StudioEntry['entryType'], string> = {
  project: 'AI 创作项目',
  article: '文章专栏',
  idea: '创作思路',
};

export function EntryDetailModal({
  entry,
  canManage,
  onClose,
  onEdit,
  onDelete,
}: EntryDetailModalProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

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

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 1800);
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      await onDelete(entry);
    } finally {
      setDeleting(false);
    }
  };

  const blocks = parseEditorialBlocks(entry.content);
  const dateStr = new Date(entry.createdAt).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="entry-detail-title"
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-0 sm:p-5 lg:p-8"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white w-full h-full sm:h-[90vh] sm:max-h-[820px] max-w-[860px] sm:rounded-2xl overflow-hidden flex flex-col border border-[#E4E6EB] shadow-2xl">
        {/* Pinned Header */}
        <div className="px-6 py-4 border-b border-[#E4E6EB] flex items-center justify-between gap-4 shrink-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#6B7280] tabular-nums">
            <span className="font-medium text-[#2563EB]">{TYPE_LABEL[entry.entryType]}</span>
            <span aria-hidden="true">·</span>
            <span>{entry.category}</span>
            <span aria-hidden="true">·</span>
            <span>{ENTRY_STATUS_LABELS[entry.status] || entry.status}</span>
            {entry.readingTime && (
              <>
                <span aria-hidden="true">·</span>
                <span>{entry.readingTime}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>{dateStr}</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="关闭内容阅读器"
            className="w-9 h-9 rounded-lg text-[#525866] hover:text-[#111318] hover:bg-[#F4F5F7] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Editorial Body */}
        <div className="flex-1 overflow-y-auto px-6 sm:px-10 py-7 space-y-6">
          <div>
            <h2
              id="entry-detail-title"
              className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#111318] leading-snug"
              style={{ textWrap: 'balance' }}
            >
              {entry.title}
            </h2>
            {entry.summary && (
              <p className="mt-3 text-base text-[#525866] leading-relaxed">{entry.summary}</p>
            )}
          </div>

          {/* Optional Cover Image */}
          {entry.coverUrl && (
            <div className="aspect-[16/9] w-full rounded-xl overflow-hidden border border-[#E4E6EB] bg-[#EEF0F4]">
              <MediaRenderer title={entry.title} mediaType="image" mediaUrl={entry.coverUrl} />
            </div>
          )}

          {/* Project Links & Tech Stack */}
          {(entry.techStack.length > 0 || entry.demoUrl || entry.repoUrl) && (
            <div className="py-4 border-t border-b border-[#ECEEF2] flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
              {entry.techStack.length > 0 && (
                <div className="text-[#525866]">
                  <span className="text-[#6B7280] mr-2">工具与模型：</span>
                  <span className="font-mono text-[#111318]">{entry.techStack.join(' · ')}</span>
                </div>
              )}

              {(entry.demoUrl || entry.repoUrl) && (
                <div className="flex items-center gap-4 shrink-0">
                  {entry.demoUrl && (
                    <a
                      href={entry.demoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[#2563EB] hover:underline"
                    >
                      <span>在线演示</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  )}
                  {entry.repoUrl && (
                    <a
                      href={entry.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[#111318] hover:text-[#2563EB] hover:underline"
                    >
                      <span>项目源码 / 文档</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Structured Editorial Content */}
          <div className="space-y-4 max-w-[68ch]">
            {blocks.map((block, idx) => {
              if (block.kind === 'heading') {
                return (
                  <h3
                    key={idx}
                    className="pt-3 font-display text-lg font-semibold text-[#111318] tracking-tight"
                  >
                    {block.text}
                  </h3>
                );
              }
              if (block.kind === 'list') {
                return (
                  <ul key={idx} className="space-y-2 pl-5 list-disc text-[15px] text-[#374151] leading-relaxed">
                    {block.items.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                );
              }
              if (block.kind === 'code') {
                const blockKey = `code-${idx}`;
                return (
                  <div key={idx} className="rounded-xl border border-[#E4E6EB] overflow-hidden bg-[#F7F8FA]">
                    <div className="px-4 py-2 border-b border-[#E4E6EB] flex items-center justify-between text-[11px] text-[#6B7280]">
                      <span className="font-mono">{block.language || 'snippet'}</span>
                      <button
                        type="button"
                        onClick={() => handleCopy(blockKey, block.text)}
                        className="inline-flex items-center gap-1 font-medium text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer"
                      >
                        {copiedKey === blockKey ? (
                          <>
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>已复制</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>复制代码/提示词</span>
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="p-4 font-mono text-xs text-[#1F2430] whitespace-pre-wrap break-words leading-relaxed overflow-x-auto">
                      {block.text}
                    </pre>
                  </div>
                );
              }
              return (
                <p key={idx} className="text-[15px] text-[#374151] leading-[1.75]">
                  {block.text}
                </p>
              );
            })}
          </div>

          {/* Reusable Prompt Snippet Block */}
          {entry.promptSnippet && (
            <div className="pt-4 border-t border-[#ECEEF2]">
              <div className="flex items-center justify-between gap-3 mb-2">
                <h3 className="text-xs font-semibold text-[#111318]">附带提示词片段</h3>
                <button
                  type="button"
                  onClick={() => handleCopy('snippet', entry.promptSnippet)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#2563EB] hover:bg-[#EFF6FF] rounded-md transition-colors cursor-pointer"
                >
                  {copiedKey === 'snippet' ? (
                    <>
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>已复制</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>复制片段</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-4 bg-[#F7F8FA] border border-[#E4E6EB] rounded-xl font-mono text-xs text-[#1F2430] whitespace-pre-wrap break-words leading-relaxed">
                {entry.promptSnippet}
              </pre>
            </div>
          )}

          {entry.tags.length > 0 && (
            <p className="text-xs text-[#6B7280] pt-2">
              标签：{entry.tags.join(' · ')}
            </p>
          )}
        </div>

        {/* Pinned Footer */}
        <div className="px-6 py-4 border-t border-[#E4E6EB] bg-[#FAFAFB] flex items-center justify-between gap-3 shrink-0">
          <span className="text-xs text-[#6B7280] truncate">
            作者：{entry.authorName}
            {entry.source === 'cloud' ? ' · 云端归档' : ''}
          </span>

          {canManage &&
            (confirmDelete ? (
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
                  onClick={() => onEdit(entry)}
                  aria-label={`编辑「${entry.title}」`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-[#111318] bg-white border border-[#E4E6EB] hover:border-[#111318] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>编辑</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  aria-label={`删除「${entry.title}」`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-[#DC2626] bg-white border border-[#FECACA] hover:bg-[#FEF2F2] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>删除</span>
                </button>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
