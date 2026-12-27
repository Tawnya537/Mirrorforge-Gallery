import { Check, Copy, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { StudioEntry, StudioEntryFormInput } from '../types/entry';
import { filterEntries } from '../utils/entryLogic';

interface IdeasSectionProps {
  entries: StudioEntry[];
  onSelectEntry: (entry: StudioEntry) => void;
  onQuickCreateIdea: (input: StudioEntryFormInput) => Promise<void>;
  onOpenFullIdeaEditor: () => void;
}

const IDEA_CATEGORIES = ['视觉灵感', '工作流构想', '提示词片段', '实验复盘'];

export function IdeasSection({
  entries,
  onSelectEntry,
  onQuickCreateIdea,
  onOpenFullIdeaEditor,
}: IdeasSectionProps) {
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [quickTitle, setQuickTitle] = useState('');
  const [quickCategory, setQuickCategory] = useState('视觉灵感');
  const [quickNote, setQuickNote] = useState('');
  const [quickPrompt, setQuickPrompt] = useState('');
  const [quickError, setQuickError] = useState<string | null>(null);
  const [savingQuick, setSavingQuick] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const allIdeas = useMemo(
    () => filterEntries(entries, { entryType: 'idea' }),
    [entries],
  );

  const visibleIdeas = useMemo(
    () => filterEntries(entries, { entryType: 'idea', category: categoryFilter }),
    [entries, categoryFilter],
  );

  const handleQuickSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = quickTitle.trim();
    const body = quickNote.trim() || title;
    if (!title) {
      setQuickError('请先写下这条思路的标题或核心想法');
      return;
    }

    setQuickError(null);
    setSavingQuick(true);
    try {
      await onQuickCreateIdea({
        entryType: 'idea',
        title,
        summary: quickNote.trim().slice(0, 200),
        content: body,
        category: quickCategory,
        status: 'note',
        coverUrl: '',
        demoUrl: '',
        repoUrl: '',
        promptSnippet: quickPrompt.trim(),
        techStack: [],
        tags: [quickCategory],
        readingTime: '1 分钟阅读',
        visibility: 'public',
      });
      setQuickTitle('');
      setQuickNote('');
      setQuickPrompt('');
    } catch (err) {
      setQuickError(err instanceof Error ? err.message : '保存思路失败，请重试');
    } finally {
      setSavingQuick(false);
    }
  };

  const handleCopySpark = async (e: React.MouseEvent, id: string, text: string) => {
    e.stopPropagation();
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
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === id ? null : prev));
    }, 1600);
  };

  return (
    <section id="ideas" className="border-t border-[#E4E6EB] bg-white py-16 lg:py-22">
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#E4E6EB]">
          <div>
            <p className="text-xs font-medium text-[#6B7280]">Creative Notebook · 思路与碎片</p>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#111318]">
              创作思路与灵感笔记
            </h2>
            <p className="mt-2.5 text-sm text-[#525866] max-w-[56ch]">
              随手记录还没来得及做成完整作品的灵感火花、光影观察、工作流构想和提示词片段。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div role="group" aria-label="按灵感分类筛选" className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                aria-pressed={categoryFilter === 'all'}
                className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  categoryFilter === 'all'
                    ? 'border-[#111318] bg-[#111318] text-white'
                    : 'border-[#E4E6EB] bg-white text-[#525866] hover:text-[#111318]'
                }`}
              >
                全部思路 ({allIdeas.length})
              </button>
              {IDEA_CATEGORIES.map((cat) => {
                const active = categoryFilter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    aria-pressed={active}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'border-[#111318] bg-[#111318] text-white'
                        : 'border-[#E4E6EB] bg-white text-[#525866] hover:text-[#111318]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onOpenFullIdeaEditor}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#2563EB] hover:bg-[#EFF6FF] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>完整编辑器</span>
            </button>
          </div>
        </div>

        {/* Fast Inline Capture Bar */}
        <form
          onSubmit={handleQuickSubmit}
          noValidate
          className="mt-8 p-5 sm:p-6 bg-[#FAFAFB] border border-[#E4E6EB] rounded-2xl"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-5">
              <label htmlFor="quick-idea-title" className="block text-xs font-medium text-[#374151] mb-1.5">
                快速记录一条创作思路
              </label>
              <input
                id="quick-idea-title"
                type="text"
                value={quickTitle}
                onChange={(e) => {
                  setQuickTitle(e.target.value);
                  if (quickError) setQuickError(null);
                }}
                placeholder="例如：用双向深度图控制雨夜倒影的建筑透视..."
                className={`w-full px-3.5 py-2 text-sm bg-white border rounded-lg focus:outline-none focus:border-[#2563EB] ${
                  quickError ? 'border-[#DC2626]' : 'border-[#E4E6EB]'
                }`}
              />
              {quickError && <p className="mt-1.5 text-xs text-[#DC2626]">{quickError}</p>}
            </div>

            <div className="lg:col-span-3">
              <label htmlFor="quick-idea-note" className="block text-xs font-medium text-[#374151] mb-1.5">
                补充说明（可选）
              </label>
              <input
                id="quick-idea-note"
                type="text"
                value={quickNote}
                onChange={(e) => setQuickNote(e.target.value)}
                placeholder="实验假设或下一步验证方向"
                className="w-full px-3 py-2 text-sm bg-white border border-[#E4E6EB] rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <div className="lg:col-span-2">
              <label htmlFor="quick-idea-category" className="block text-xs font-medium text-[#374151] mb-1.5">
                思路分类
              </label>
              <select
                id="quick-idea-category"
                value={quickCategory}
                onChange={(e) => setQuickCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#E4E6EB] rounded-lg focus:outline-none focus:border-[#2563EB]"
              >
                {IDEA_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2 lg:pt-6">
              <button
                type="submit"
                disabled={savingQuick}
                className="w-full px-4 py-2 text-sm font-medium text-white bg-[#111318] hover:bg-[#2563EB] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                {savingQuick ? '保存中...' : '记下一条'}
              </button>
            </div>
          </div>

          <div className="mt-3">
            <label htmlFor="quick-idea-prompt" className="sr-only">
              附带提示词片段（可选）
            </label>
            <input
              id="quick-idea-prompt"
              type="text"
              value={quickPrompt}
              onChange={(e) => setQuickPrompt(e.target.value)}
              placeholder="可选：附带一句提示词片段或参数碎片（如 --sref / ControlNet 权重笔记）"
              className="w-full px-3.5 py-2 text-xs font-mono bg-white border border-[#E4E6EB] rounded-lg text-[#374151] placeholder:text-[#858C9B] focus:outline-none focus:border-[#2563EB]"
            />
          </div>
        </form>

        {/* Ideas Grid */}
        {visibleIdeas.length === 0 ? (
          <div className="mt-8 py-12 px-6 bg-[#FAFAFB] border border-[#E4E6EB] rounded-2xl text-center">
            <p className="text-sm text-[#525866]">该分类下还没有记录思路，上方即可快速记下一条。</p>
          </div>
        ) : (
          <div
            data-testid="ideas-grid"
            className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {visibleIdeas.map((idea) => {
              const dateStr = new Date(idea.createdAt).toLocaleDateString('zh-CN', {
                month: '2-digit',
                day: '2-digit',
              });

              return (
                <article
                  key={idea.id}
                  className="bg-[#FAFAFB] border border-[#E4E6EB] hover:border-[#111318]/40 rounded-2xl p-6 flex flex-col justify-between transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3 text-xs text-[#6B7280] tabular-nums">
                      <span>
                        {idea.category} <span aria-hidden="true">·</span> {dateStr}
                      </span>
                      <button
                        type="button"
                        onClick={() => onSelectEntry(idea)}
                        aria-label={`展开思路详情：${idea.title}`}
                        className="text-[#2563EB] hover:text-[#1D4ED8] font-medium whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        展开详情
                      </button>
                    </div>

                    <h3 className="mt-3 font-display text-base font-semibold text-[#111318] leading-snug">
                      <button
                        type="button"
                        onClick={() => onSelectEntry(idea)}
                        className="text-left hover:text-[#2563EB] transition-colors cursor-pointer"
                      >
                        {idea.title}
                      </button>
                    </h3>

                    <p className="mt-2.5 text-sm text-[#525866] leading-relaxed line-clamp-3">
                      {idea.summary || idea.content}
                    </p>
                  </div>

                  {idea.promptSnippet && (
                    <div className="mt-5 pt-4 border-t border-[#E4E6EB]">
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-[11px] font-medium text-[#6B7280]">提示词片段</span>
                        <button
                          type="button"
                          onClick={(e) => handleCopySpark(e, idea.id, idea.promptSnippet)}
                          aria-label={`复制「${idea.title}」的提示词片段`}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer"
                        >
                          {copiedId === idea.id ? (
                            <>
                              <Check className="w-3 h-3" aria-hidden="true" />
                              <span>已复制</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" aria-hidden="true" />
                              <span>复制</span>
                            </>
                          )}
                        </button>
                      </div>
                      <p className="font-mono text-xs text-[#374151] line-clamp-2 leading-relaxed">
                        {idea.promptSnippet}
                      </p>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
