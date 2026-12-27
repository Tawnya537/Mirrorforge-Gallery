import { Plus } from 'lucide-react';

interface NavbarProps {
  onOpenUpload: () => void;
}

export function Navbar({ onOpenUpload }: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 bg-[#FAFAFB]/92 backdrop-blur-md border-b border-[#E4E6EB]">
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element brand wordmark */}
        <a
          href="#top"
          className="font-display text-lg font-semibold tracking-tight text-[#111318] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2563EB]"
        >
          造境画廊
        </a>

        {/* Zone 2: 5 clean single-line text navigation links */}
        <nav
          aria-label="主导航"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#525866]"
        >
          <a
            href="#gallery"
            className="hover:text-[#111318] underline-offset-8 hover:underline transition-colors whitespace-nowrap shrink-0"
          >
            视觉作品
          </a>
          <a
            href="#projects"
            className="hover:text-[#111318] underline-offset-8 hover:underline transition-colors whitespace-nowrap shrink-0"
          >
            AI 项目
          </a>
          <a
            href="#articles"
            className="hover:text-[#111318] underline-offset-8 hover:underline transition-colors whitespace-nowrap shrink-0"
          >
            文章专栏
          </a>
          <a
            href="#ideas"
            className="hover:text-[#111318] underline-offset-8 hover:underline transition-colors whitespace-nowrap shrink-0"
          >
            创作思路
          </a>
          <a
            href="#workflows"
            className="hover:text-[#111318] underline-offset-8 hover:underline transition-colors whitespace-nowrap shrink-0"
          >
            工作流
          </a>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenUpload}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#111318] hover:bg-[#2563EB] rounded-lg transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>发布内容</span>
          </button>
        </div>
      </div>
    </header>
  );
}
