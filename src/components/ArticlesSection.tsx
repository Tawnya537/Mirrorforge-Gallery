import { ArrowRight, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { StudioEntry } from '../types/entry';
import { filterEntries } from '../utils/entryLogic';

interface ArticlesSectionProps {
  entries: StudioEntry[];
  onSelectEntry: (entry: StudioEntry) => void;
  onCreateArticle: () => void;
}

export function ArticlesSection({
  entries,
  onSelectEntry,
  onCreateArticle,
}: ArticlesSectionProps) {
  const [categoryFilter, setCategoryFilter] = useState('all');

  const allArticles = useMemo(
    () => filterEntries(entries, { entryType: 'article' }),
    [entries],
  );

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const item of allArticles) {
      if (item.category.trim()) set.add(item.category.trim());
    }
    return Array.from(set).slice(0, 6);
  }, [allArticles]);

  const visibleArticles = useMemo(
    () => filterEntries(entries, { entryType: 'article', category: categoryFilter }),
    [entries, categoryFilter],
  );

  return (
    <section id="articles" className="border-t border-[#E4E6EB] bg-[#FAFAFB] py-16 lg:py-22">
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#E4E6EB]">
          <div>
            <p className="text-xs font-medium text-[#6B7280]">Journal & Methodology · 文章专栏</p>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#111318]">
              创作文章与复盘
            </h2>
            <p className="mt-2.5 text-sm text-[#525866] max-w-[56ch]">
              系统梳理提示词语法、视觉质感拆解、图生视频运镜经验与节点工作流整理方法。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {categories.length > 1 && (
              <div role="group" aria-label="按文章分类筛选" className="flex flex-wrap items-center gap-1.5">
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
                  全部文章
                </button>
                {categories.map((cat) => {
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
            )}

            <button
              type="button"
              onClick={onCreateArticle}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#111318] bg-white border border-[#E4E6EB] hover:border-[#111318] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>撰写文章</span>
            </button>
          </div>
        </div>

        {visibleArticles.length === 0 ? (
          <div className="mt-10 py-14 px-6 bg-white border border-[#E4E6EB] rounded-2xl text-center">
            <p className="text-sm font-medium text-[#111318]">暂无该分类下的文章</p>
            <button
              type="button"
              onClick={onCreateArticle}
              className="mt-4 px-4 py-2 text-xs font-medium text-white bg-[#111318] hover:bg-[#2563EB] rounded-lg cursor-pointer"
            >
              写下第一篇创作文章
            </button>
          </div>
        ) : (
          <div
            data-testid="articles-list"
            className="mt-2 divide-y divide-[#E4E6EB] border-b border-[#E4E6EB]"
          >
            {visibleArticles.map((article, idx) => {
              const dateStr = new Date(article.createdAt).toLocaleDateString('zh-CN', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
              });

              return (
                <article key={article.id}>
                  <button
                    type="button"
                    onClick={() => onSelectEntry(article)}
                    aria-label={`阅读文章：${article.title}`}
                    className="group w-full py-7 text-left grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 items-start hover:bg-white/70 transition-colors cursor-pointer px-2 -mx-2 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
                  >
                    <div className="lg:col-span-3 flex items-baseline gap-3 text-xs text-[#6B7280] tabular-nums">
                      <span className="font-mono text-[#2563EB] font-medium">
                        {String(idx + 1).padStart(2, '0')}.
                      </span>
                      <span>{article.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{dateStr}</span>
                    </div>

                    <div className="lg:col-span-7">
                      <h3 className="font-display text-lg sm:text-xl font-semibold text-[#111318] group-hover:text-[#2563EB] transition-colors leading-snug">
                        {article.title}
                      </h3>
                      <p className="mt-2 text-sm text-[#525866] leading-relaxed line-clamp-2">
                        {article.summary || article.content}
                      </p>
                      {article.tags.length > 0 && (
                        <p className="mt-3 text-xs text-[#6B7280]">
                          {article.tags.join(' · ')}
                        </p>
                      )}
                    </div>

                    <div className="lg:col-span-2 flex lg:flex-col lg:items-end justify-between gap-2 text-xs">
                      <span className="text-[#6B7280] tabular-nums">
                        {article.readingTime || '阅读全文'}
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium text-[#111318] group-hover:text-[#2563EB] whitespace-nowrap shrink-0">
                        <span>阅读全文</span>
                        <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                      </span>
                    </div>
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
