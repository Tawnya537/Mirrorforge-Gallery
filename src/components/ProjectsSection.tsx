import { ArrowUpRight, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ENTRY_STATUS_LABELS, type StudioEntry } from '../types/entry';
import { filterEntries } from '../utils/entryLogic';
import { MediaRenderer } from './MediaRenderer';

interface ProjectsSectionProps {
  entries: StudioEntry[];
  onSelectEntry: (entry: StudioEntry) => void;
  onCreateProject: () => void;
}

const STATUS_FILTERS: Array<{ value: string; label: string }> = [
  { value: 'all', label: '全部项目' },
  { value: 'active', label: '持续迭代中' },
  { value: 'completed', label: '已发布' },
  { value: 'experiment', label: '实验探索' },
];

export function ProjectsSection({
  entries,
  onSelectEntry,
  onCreateProject,
}: ProjectsSectionProps) {
  const [statusFilter, setStatusFilter] = useState('all');

  const allProjects = useMemo(
    () => filterEntries(entries, { entryType: 'project' }),
    [entries],
  );

  const visibleProjects = useMemo(
    () => filterEntries(entries, { entryType: 'project', status: statusFilter }),
    [entries, statusFilter],
  );

  return (
    <section id="projects" className="border-t border-[#E4E6EB] bg-white py-16 lg:py-22">
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#E4E6EB]">
          <div>
            <p className="text-xs font-medium text-[#6B7280]">AI Lab & Projects · 项目实践</p>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#111318]">
              AI 创作项目
            </h2>
            <p className="mt-2.5 text-sm text-[#525866] max-w-[56ch]">
              记录围绕生成式视觉开发的自动化工作流工具、LoRA 材质实验与影像分镜系统。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              role="group"
              aria-label="按项目状态筛选"
              className="inline-flex items-center p-1 bg-[#F1F2F6] rounded-lg"
            >
              {STATUS_FILTERS.map((opt) => {
                const active = statusFilter === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setStatusFilter(opt.value)}
                    aria-pressed={active}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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

            <button
              type="button"
              onClick={onCreateProject}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#111318] border border-[#E4E6EB] hover:border-[#111318] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>新建项目</span>
            </button>
          </div>
        </div>

        {visibleProjects.length === 0 ? (
          <div className="mt-10 py-14 px-6 bg-[#FAFAFB] border border-[#E4E6EB] rounded-2xl text-center">
            <p className="text-sm font-medium text-[#111318]">
              {allProjects.length === 0 ? '暂未添加 AI 项目' : '当前状态下暂无项目'}
            </p>
            <div className="mt-4 flex items-center justify-center gap-3">
              {statusFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setStatusFilter('all')}
                  className="px-3.5 py-1.5 text-xs font-medium text-[#111318] bg-white border border-[#E4E6EB] rounded-lg cursor-pointer"
                >
                  查看全部项目
                </button>
              )}
              <button
                type="button"
                onClick={onCreateProject}
                className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#111318] hover:bg-[#2563EB] rounded-lg cursor-pointer"
              >
                发布新项目
              </button>
            </div>
          </div>
        ) : (
          <div
            data-testid="projects-grid"
            className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
          >
            {visibleProjects.map((project, idx) => (
              <article key={project.id} className="flex flex-col">
                <button
                  type="button"
                  onClick={() => onSelectEntry(project)}
                  aria-label={`查看项目详情：${project.title}`}
                  className="group flex flex-col flex-1 text-left bg-[#FAFAFB] border border-[#E4E6EB] hover:border-[#111318]/40 rounded-2xl overflow-hidden transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2563EB]"
                >
                  {project.coverUrl && (
                    <div className="aspect-[16/9] w-full overflow-hidden border-b border-[#E4E6EB] bg-[#EEF0F4]">
                      <MediaRenderer
                        title={project.title}
                        mediaType="image"
                        mediaUrl={project.coverUrl}
                      />
                    </div>
                  )}

                  <div className="p-6 flex flex-col flex-1">
                    {/* Unboxed editorial metadata */}
                    <div className="flex items-center justify-between gap-3 text-xs text-[#6B7280]">
                      <div className="flex items-center gap-2 min-w-0 truncate">
                        <span className="font-mono tabular-nums">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{project.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#2563EB] font-medium">
                          {ENTRY_STATUS_LABELS[project.status] || project.status}
                        </span>
                      </div>
                      <ArrowUpRight
                        className="w-4 h-4 text-[#858C9B] group-hover:text-[#2563EB] shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        aria-hidden="true"
                      />
                    </div>

                    <h3 className="mt-3 font-display text-lg font-semibold text-[#111318] group-hover:text-[#2563EB] transition-colors leading-snug">
                      {project.title}
                    </h3>

                    <p className="mt-2.5 text-sm text-[#525866] leading-relaxed line-clamp-3 flex-1">
                      {project.summary || project.content}
                    </p>

                    <div className="mt-5 pt-4 border-t border-[#E4E6EB] flex items-center justify-between gap-3 text-xs text-[#6B7280]">
                      <span className="font-mono truncate">
                        {project.techStack.length > 0
                          ? project.techStack.join(' / ')
                          : project.authorName}
                      </span>
                      <span className="whitespace-nowrap shrink-0 text-[#111318] font-medium">
                        查看详情
                      </span>
                    </div>
                  </div>
                </button>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
