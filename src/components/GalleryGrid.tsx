import { ArrowUpRight, Search, X } from 'lucide-react';
import type { Artwork, GalleryFilter, MediaType } from '../types/artwork';
import { MediaRenderer } from './MediaRenderer';

interface GalleryGridProps {
  artworks: Artwork[];
  totalCount: number;
  filter: GalleryFilter;
  engines: string[];
  isSignedIn: boolean;
  onFilterChange: (next: GalleryFilter) => void;
  onSelectArtwork: (artwork: Artwork) => void;
  onOpenUpload: () => void;
}

const ASPECT_CLASSES: Record<Artwork['aspectRatio'], string> = {
  '16:9': 'aspect-[16/9]',
  '4:3': 'aspect-[4/3]',
  '3:4': 'aspect-[3/4]',
  '1:1': 'aspect-square',
  '9:16': 'aspect-[9/16]',
};

export function GalleryGrid({
  artworks,
  totalCount,
  filter,
  engines,
  isSignedIn,
  onFilterChange,
  onSelectArtwork,
  onOpenUpload,
}: GalleryGridProps) {
  const mediaOptions: Array<{ value: 'all' | MediaType; label: string }> = [
    { value: 'all', label: '全部作品' },
    { value: 'image', label: '图像' },
    { value: 'video', label: '影像' },
  ];

  const handleReset = () => {
    onFilterChange({
      mediaType: 'all',
      engine: 'all',
      category: 'all',
      search: '',
      onlyMine: false,
      currentUid: filter.currentUid,
    });
  };

  return (
    <section id="gallery" className="max-w-[1360px] mx-auto px-5 sm:px-8 py-14 lg:py-20">
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#E4E6EB]">
        <div>
          <p className="text-xs font-medium text-[#6B7280]">Curated Archive · 作品索引</p>
          <h2 className="mt-2 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#111318]">
            展映画廊
          </h2>
        </div>

        <p className="text-sm text-[#525866] tabular-nums">
          当前展示 <span className="font-medium text-[#111318]">{artworks.length}</span> / {totalCount} 件作品
        </p>
      </div>

      {/* Filter & Search Toolbar (below fold, single-line accessible controls) */}
      <div className="mt-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          {/* Media type segmented control */}
          <div
            role="group"
            aria-label="按媒体类型筛选"
            className="inline-flex items-center p-1 bg-[#F1F2F6] rounded-lg"
          >
            {mediaOptions.map((opt) => {
              const active = filter.mediaType === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onFilterChange({ ...filter, mediaType: opt.value })}
                  aria-pressed={active}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-[#111318] shadow-xs'
                      : 'text-[#525866] hover:text-[#111318]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Workflow engine filter buttons */}
          <div
            role="group"
            aria-label="按工作流引擎筛选"
            className="flex items-center gap-1.5 overflow-x-auto max-w-full py-0.5"
          >
            <button
              type="button"
              onClick={() => onFilterChange({ ...filter, engine: 'all' })}
              aria-pressed={filter.engine === 'all'}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter.engine === 'all'
                  ? 'border-[#111318] bg-[#111318] text-white'
                  : 'border-[#E4E6EB] bg-white text-[#525866] hover:text-[#111318] hover:border-[#C5C9D3]'
              }`}
            >
              全部引擎
            </button>
            {engines.map((eng) => {
              const active = filter.engine === eng;
              return (
                <button
                  key={eng}
                  type="button"
                  onClick={() => onFilterChange({ ...filter, engine: eng })}
                  aria-pressed={active}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-[#111318] bg-[#111318] text-white'
                      : 'border-[#E4E6EB] bg-white text-[#525866] hover:text-[#111318] hover:border-[#C5C9D3]'
                  }`}
                >
                  {eng}
                </button>
              );
            })}
          </div>

          {isSignedIn && (
            <button
              type="button"
              onClick={() => onFilterChange({ ...filter, onlyMine: !filter.onlyMine })}
              aria-pressed={filter.onlyMine}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter.onlyMine
                  ? 'border-[#2563EB] bg-[#2563EB] text-white'
                  : 'border-[#E4E6EB] bg-white text-[#525866] hover:text-[#111318]'
              }`}
            >
              仅看我的云端作品
            </button>
          )}
        </div>

        {/* Accessible Search Input */}
        <div className="relative w-full lg:w-80">
          <label htmlFor="gallery-search" className="sr-only">
            搜索作品标题、提示词或工作流
          </label>
          <Search
            className="w-4 h-4 text-[#858C9B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="gallery-search"
            type="search"
            value={filter.search}
            onChange={(e) => onFilterChange({ ...filter, search: e.target.value })}
            placeholder="搜索标题、提示词、模型或节点..."
            className="w-full pl-10 pr-9 py-2 text-sm bg-white border border-[#E4E6EB] rounded-lg text-[#111318] placeholder:text-[#858C9B] focus:outline-none focus:border-[#2563EB] transition-colors"
          />
          {filter.search && (
            <button
              type="button"
              onClick={() => onFilterChange({ ...filter, search: '' })}
              aria-label="清空搜索关键词"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#6B7280] hover:text-[#111318] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Gallery Editorial Grid */}
      {artworks.length === 0 ? (
        <div className="mt-12 bg-white border border-[#E4E6EB] rounded-2xl py-16 px-6 text-center">
          <p className="font-display text-lg font-medium text-[#111318]">
            未找到符合当前筛选条件的作品
          </p>
          <p className="mt-2 text-sm text-[#6B7280]">
            可以尝试切换媒体类型、清空搜索关键词，或直接上传一件新作品。
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-2 text-sm font-medium text-[#111318] bg-[#F1F2F6] hover:bg-[#E4E6EB] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              重置筛选条件
            </button>
            <button
              type="button"
              onClick={onOpenUpload}
              className="px-4 py-2 text-sm font-medium text-white bg-[#111318] hover:bg-[#2563EB] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              上传新作品
            </button>
          </div>
        </div>
      ) : (
        <div
          data-testid="gallery-grid"
          className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-11"
        >
          {artworks.map((artwork, index) => {
            const isHeroWide = index === 0 && artwork.aspectRatio === '16:9' && artworks.length >= 4;
            return (
              <article
                key={artwork.id}
                className={isHeroWide ? 'md:col-span-2 flex flex-col' : 'flex flex-col'}
              >
                <button
                  type="button"
                  onClick={() => onSelectArtwork(artwork)}
                  aria-label={`查看作品详情：${artwork.title}`}
                  className="group block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2563EB] rounded-2xl cursor-pointer"
                >
                  {/* Framed Media Container */}
                  <div
                    className={`w-full rounded-2xl overflow-hidden border border-[#E4E6EB] bg-[#EEF0F4] ${
                      isHeroWide ? 'aspect-[16/9]' : ASPECT_CLASSES[artwork.aspectRatio] || 'aspect-[4/3]'
                    }`}
                  >
                    <MediaRenderer
                      title={artwork.title}
                      mediaType={artwork.mediaType}
                      mediaUrl={artwork.mediaUrl}
                      posterUrl={artwork.posterUrl}
                      durationLabel={artwork.parameters.duration}
                    />
                  </div>

                  {/* Clean unboxed editorial metadata (Zero Pills) */}
                  <div className="mt-4 flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <h3 className="font-display text-lg font-semibold text-[#111318] group-hover:text-[#2563EB] transition-colors truncate">
                        {artwork.title}
                      </h3>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B7280]">
                        <span>{artwork.mediaType === 'video' ? '影像' : '图像'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{artwork.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#374151]">{artwork.workflowEngine}</span>
                        {artwork.visibility === 'draft' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#B45309] font-medium">私人草稿</span>
                          </>
                        )}
                      </div>
                    </div>

                    <ArrowUpRight
                      className="w-4 h-4 text-[#858C9B] group-hover:text-[#2563EB] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0 mt-1"
                      aria-hidden="true"
                    />
                  </div>

                  {/* Concise prompt preview snippet */}
                  <p className="mt-2.5 text-xs font-mono text-[#525866] line-clamp-2 leading-relaxed">
                    {artwork.prompt}
                  </p>

                  {/* Workflow & parameter summary line */}
                  <div className="mt-3 pt-3 border-t border-[#ECEEF2] flex items-center justify-between gap-3 text-xs text-[#6B7280] tabular-nums">
                    <span className="truncate">{artwork.modelName}</span>
                    <span className="whitespace-nowrap shrink-0">
                      {artwork.workflowSteps.length > 0
                        ? `${artwork.workflowSteps.length} 步工作流`
                        : '单阶段提示词'}
                    </span>
                  </div>
                </button>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
