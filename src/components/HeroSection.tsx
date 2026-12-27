import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import type { Artwork, CreatorProfile } from '../types/artwork';
import type { GalleryStats } from '../utils/artworkLogic';
import { MediaRenderer } from './MediaRenderer';

export interface StudioCounts {
  projects: number;
  articles: number;
  ideas: number;
}

interface HeroSectionProps {
  featuredArtwork: Artwork | null;
  profile: CreatorProfile;
  stats: GalleryStats;
  studioCounts: StudioCounts;
  onSelectArtwork: (artwork: Artwork) => void;
  onOpenUpload: () => void;
}

export function HeroSection({
  featuredArtwork,
  profile,
  stats,
  studioCounts,
  onSelectArtwork,
  onOpenUpload,
}: HeroSectionProps) {
  const marqueeText =
    '视觉作品 · AI 创作项目 · 提示词工程 · 文章方法论 · 创作思路笔记 · ComfyUI 节点工作流 · ';

  return (
    <section id="top" className="border-b border-[#E4E6EB] bg-[#FAFAFB]">
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 pt-10 pb-12 lg:pt-14 lg:pb-16">
        {/* Split-screen hero with equal height stretch */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Left column: Typographic hierarchy */}
          <div className="lg:col-span-5 flex flex-col justify-between py-2">
            <div>
              <p className="text-xs font-medium tracking-wide text-[#525866] mb-5">
                {profile.displayName} <span aria-hidden="true">·</span> {profile.tagline}
              </p>

              <h1
                className="font-display text-3xl sm:text-5xl lg:text-[46px] font-semibold tracking-tight text-[#111318] leading-[1.18]"
                style={{ textWrap: 'balance' }}
              >
                用作品、项目与文字，
                <br />
                构建个人 AI 创作档案
              </h1>

              <p className="mt-6 text-[15px] sm:text-base text-[#525866] leading-relaxed max-w-[46ch]">
                集结图像与影像作品、AI 工具项目实践、深度方法论文章以及日常灵感思路。每一件视觉作品均公开提示词、参数与可复现工作流。
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <a
                  href="#gallery"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors duration-200 whitespace-nowrap shrink-0"
                >
                  <span>探索创作档案</span>
                  <ArrowDownRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </a>

                <button
                  type="button"
                  onClick={onOpenUpload}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#111318] bg-white border border-[#E4E6EB] hover:border-[#111318] rounded-lg transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>发布新内容</span>
                </button>
              </div>
            </div>

            {/* Quiet featured spotlight note at bottom of left column */}
            {featuredArtwork && (
              <div className="mt-10 pt-6 border-t border-[#E4E6EB]">
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs text-[#6B7280]">
                      主展映作品 <span aria-hidden="true">·</span> {featuredArtwork.category}
                    </p>
                    <p className="mt-1 text-sm font-medium text-[#111318] truncate">
                      {featuredArtwork.title}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectArtwork(featuredArtwork)}
                    className="inline-flex items-center gap-1 text-sm font-medium text-[#2563EB] hover:text-[#1D4ED8] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>查看配方</span>
                    <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right column: Full-height dominant visual focal anchor */}
          <div className="lg:col-span-7">
            {featuredArtwork ? (
              <button
                type="button"
                onClick={() => onSelectArtwork(featuredArtwork)}
                aria-label={`查看主展映作品：${featuredArtwork.title}`}
                className="group relative block w-full h-[320px] sm:h-[420px] lg:h-full lg:min-h-[460px] rounded-2xl overflow-hidden border border-[#E4E6EB] bg-[#111318] text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
              >
                <MediaRenderer
                  title={featuredArtwork.title}
                  mediaType={featuredArtwork.mediaType}
                  mediaUrl={featuredArtwork.mediaUrl}
                  posterUrl={featuredArtwork.posterUrl}
                  durationLabel={featuredArtwork.parameters.duration}
                  className="w-full h-full"
                />
                {/* Measured scrim ensuring WCAG AA legibility over high-res imagery */}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent pt-16 pb-5 px-6">
                  <div className="flex items-end justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-xs text-white/80 font-mono">
                        {featuredArtwork.mediaType === 'video' ? '影像短片' : '静态图像'}
                        <span aria-hidden="true"> · </span>
                        {featuredArtwork.modelName}
                      </p>
                      <p className="mt-1 font-display text-lg sm:text-xl font-medium text-white truncate">
                        {featuredArtwork.title}
                      </p>
                    </div>
                    <span className="text-xs font-medium text-white/90 group-hover:text-white underline underline-offset-4 whitespace-nowrap shrink-0">
                      打开提示词与工作流
                    </span>
                  </div>
                </div>
              </button>
            ) : (
              <div className="w-full h-[360px] lg:h-full rounded-2xl border border-[#E4E6EB] bg-white flex items-center justify-center p-8 text-center">
                <div>
                  <p className="text-base font-medium text-[#111318]">画廊暂未收录展映作品</p>
                  <button
                    type="button"
                    onClick={onOpenUpload}
                    className="mt-4 px-4 py-2 text-sm font-medium text-white bg-[#111318] rounded-lg cursor-pointer"
                  >
                    上传第一件作品
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Full-width 4-column editorial KPI strip below the hero split */}
        <div
          data-testid="hero-kpi-strip"
          className="mt-10 pt-8 border-t border-[#E4E6EB] grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8"
        >
          <a href="#gallery" className="group block">
            <p className="text-xs text-[#6B7280] group-hover:text-[#2563EB] transition-colors">
              视觉作品
            </p>
            <p className="mt-1.5 font-display text-2xl sm:text-3xl font-semibold text-[#111318] tabular-nums">
              {stats.total} <span className="text-sm font-normal text-[#6B7280]">件</span>
            </p>
          </a>
          <a href="#projects" className="group block">
            <p className="text-xs text-[#6B7280] group-hover:text-[#2563EB] transition-colors">
              AI 创作项目
            </p>
            <p className="mt-1.5 font-display text-2xl sm:text-3xl font-semibold text-[#111318] tabular-nums">
              {studioCounts.projects} <span className="text-sm font-normal text-[#6B7280]">个</span>
            </p>
          </a>
          <a href="#articles" className="group block">
            <p className="text-xs text-[#6B7280] group-hover:text-[#2563EB] transition-colors">
              文章与复盘
            </p>
            <p className="mt-1.5 font-display text-2xl sm:text-3xl font-semibold text-[#111318] tabular-nums">
              {studioCounts.articles} <span className="text-sm font-normal text-[#6B7280]">篇</span>
            </p>
          </a>
          <a href="#ideas" className="group block">
            <p className="text-xs text-[#6B7280] group-hover:text-[#2563EB] transition-colors">
              创作思路笔记
            </p>
            <p className="mt-1.5 font-display text-2xl sm:text-3xl font-semibold text-[#111318] tabular-nums">
              {studioCounts.ideas} <span className="text-sm font-normal text-[#6B7280]">条</span>
            </p>
          </a>
        </div>
      </div>

      {/* Subtle editorial marquee ribbon section divider */}
      <div className="border-t border-[#E4E6EB] bg-white py-3 overflow-hidden" aria-hidden="true">
        <div className="animate-gallery-marquee text-xs tracking-wide text-[#6B7280]">
          <span className="pr-2">{marqueeText.repeat(3)}</span>
          <span className="pr-2">{marqueeText.repeat(3)}</span>
        </div>
      </div>
    </section>
  );
}
