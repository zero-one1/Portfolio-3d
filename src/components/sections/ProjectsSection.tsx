import React, { useMemo, useState } from 'react';
import { PROJECTS, ProjectCaseStudy, SECTION_THEMES } from '../../data/portfolioData';
import { KineticText3D } from '../KineticText3D';
import ChromaGrid, { ChromaGridItem } from '../ChromaGrid';

interface ProjectsSectionProps {
  onOpenProject: (project: ProjectCaseStudy) => void;
}

type CategoryFilter =
  | 'All'
  | 'Web Applications'
  | 'Full-Stack & Java'
  | '3D & Interactive'
  | 'Systems & APIs';

const FILTER_OPTIONS: CategoryFilter[] = [
  'All',
  'Web Applications',
  'Full-Stack & Java',
  '3D & Interactive',
  'Systems & APIs',
];

export const ProjectsSection: React.FC<ProjectsSectionProps> = ({ onOpenProject }) => {
  const theme = SECTION_THEMES.projects;
  const [activeFilter, setActiveFilter] = useState<CategoryFilter>('All');

  const filteredProjects = useMemo(() => {
    if (activeFilter === 'All') return PROJECTS;
    return PROJECTS.filter((p) => p.category === activeFilter);
  }, [activeFilter]);

  const chromaItems = useMemo<ChromaGridItem[]>(
    () =>
      filteredProjects.map((project) => ({
        image: project.image,
        alt: `${project.title} preview`,
        title: project.title,
        subtitle: project.subtitle,
        meta: [
          project.category,
          project.year === '—' ? '' : project.year,
          ...project.stack.slice(0, 2),
        ]
          .filter(Boolean)
          .join(' · '),
        actionLabel: 'Details ↗',
        accent: project.accentHex,
        onClick: () => onOpenProject(project),
      })),
    [filteredProjects, onOpenProject],
  );

  return (
    <div className="relative space-y-4 pb-6 pt-20 sm:pt-22">
      {/* Header & Interactive Segmented Filter Bar */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
        <div>
          <p className="font-mono-tabular text-xs font-semibold" style={{ color: theme.accentText }}>
            03 · Selected Builds &amp; Case Studies
          </p>
          <KineticText3D
            as="h1"
            text="Projects spanning Java backends, 3D workspaces & systems."
            accentWord="backends,"
            accentColor={theme.accentHex}
            className="mt-1 font-display text-2xl sm:text-3xl font-semibold leading-[1.1] tracking-tight text-slate-950 max-w-2xl"
          />
        </div>

        <div
          role="group"
          aria-label="Filter projects by engineering category"
          className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-xs self-start lg:self-auto"
        >
          {FILTER_OPTIONS.map((category) => {
            const isActive = activeFilter === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setActiveFilter(category)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  isActive
                    ? 'text-white font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-950 hover:bg-slate-50'
                }`}
                style={isActive ? { backgroundColor: theme.accentHex } : undefined}
              >
                {category}
              </button>
            );
          })}
        </div>
      </section>

      {/* ChromaGrid Interactive Spotlight Project Cards */}
      {filteredProjects.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-xs">
          <p className="text-sm text-slate-500">No projects match this track.</p>
          <button
            type="button"
            onClick={() => setActiveFilter('All')}
            className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-900 hover:border-slate-300"
          >
            Reset Filter
          </button>
        </div>
      ) : (
        <ChromaGrid
          items={chromaItems}
          columns={3}
          minCardWidth={180}
          gap={12}
          radius={260}
          reveal="spotlight"
          aspectRatio="3 / 2"
          cardRadius={22}
          showInfo
          frame={false}
          softness={0.6}
          damping={0.45}
          fadeOut={0.6}
          grayscale={1}
          dim={0.12}
          glow={0.5}
          borderGlow={1}
          theme="light"
        />
      )}
    </div>
  );
};

