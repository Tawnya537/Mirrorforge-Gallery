import { ArrowRight, CopyPlus } from 'lucide-react';
import type { Artwork } from '../types/artwork';

interface WorkflowLibrarySectionProps {
  artworks: Artwork[];
  onSelectArtwork: (artwork: Artwork) => void;
  onReuseWorkflow: (artwork: Artwork) => void;
}

export function WorkflowLibrarySection({
  artworks,
  onSelectArtwork,
  onReuseWorkflow,
}: WorkflowLibrarySectionProps) {
  const workflowWorks = artworks.filter((item) => item.workflowSteps.length > 0).slice(0, 4);

  if (workflowWorks.length === 0) {
    return null;
  }

  return (
    <section
      id="workflows"
      className="border-t border-[#E4E6EB] bg-white py-16 lg:py-24"
    >
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#6B7280]">Workflow Blueprints · 管线归档</p>
          <h2 className="mt-2 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#111318]">
            可复现的创作工作流
          </h2>
          <p className="mt-3 text-sm sm:text-[15px] text-[#525866] leading-relaxed">
            记录从构图草图、ControlNet 约束、LoRA 材质注入到图生视频运镜的完整节点步骤。点击任意工作流即可查看 JSON 配置，或一键套用为新作品模板。
          </p>
        </div>

        <div className="mt-10 divide-y divide-[#E4E6EB] border-t border-b border-[#E4E6EB]">
          {workflowWorks.map((work, idx) => {
            const indexNum = String(idx + 1).padStart(2, '0');
            return (
              <div
                key={work.id}
                className="py-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
              >
                {/* Editorial numbered heading */}
                <div className="lg:col-span-4">
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono text-xs text-[#6B7280] tabular-nums">
                      {indexNum}.
                    </span>
                    <h3 className="font-display text-lg font-semibold text-[#111318]">
                      {work.title}
                    </h3>
                  </div>
                  <p className="mt-2 pl-7 text-xs text-[#6B7280]">
                    {work.workflowEngine} <span aria-hidden="true">·</span> {work.modelName}{' '}
                    <span aria-hidden="true">·</span> {work.workflowSteps.length} 个阶段
                  </p>
                </div>

                {/* Horizontal pipeline chain */}
                <div className="lg:col-span-5">
                  <ol className="space-y-2.5">
                    {work.workflowSteps.slice(0, 4).map((step) => (
                      <li
                        key={`${work.id}-${step.order}`}
                        className="flex items-baseline gap-3 text-sm"
                      >
                        <span className="font-mono text-xs text-[#2563EB] tabular-nums shrink-0">
                          {String(step.order).padStart(2, '0')}
                        </span>
                        <div className="min-w-0">
                          <span className="font-medium text-[#111318]">{step.stage}</span>
                          <span className="mx-2 text-[#9CA3AF]" aria-hidden="true">
                            /
                          </span>
                          <span className="font-mono text-xs text-[#525866]">{step.tool}</span>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>

                {/* Clean actions */}
                <div className="lg:col-span-3 flex flex-wrap lg:justify-end items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onSelectArtwork(work)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#111318] bg-[#F4F5F7] hover:bg-[#E4E6EB] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>查看节点详情</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onReuseWorkflow(work)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#2563EB] border border-[#2563EB]/30 hover:bg-[#2563EB]/5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <CopyPlus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>套用模板</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
