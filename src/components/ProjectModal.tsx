import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { ProjectCaseStudy } from '../data/portfolioData';
import { ResilientImage } from './ResilientImage';

interface ProjectModalProps {
  project: ProjectCaseStudy | null;
  onClose: () => void;
  onStep: (direction: -1 | 1) => void;
  onInquire: () => void;
}

export const ProjectModal: React.FC<ProjectModalProps> = ({
  project,
  onClose,
  onStep,
  onInquire,
}) => {
  useEffect(() => {
    if (!project) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onStep(1);
      if (e.key === 'ArrowLeft') onStep(-1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [project, onClose, onStep]);

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          key={project.id}
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 backdrop-blur-sm p-4 sm:p-8"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-slate-200 bg-white/95 backdrop-blur-sm px-6 py-4">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <span className="text-slate-700">{project.category}</span>
                {project.year !== '—' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">{project.year}</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span>{project.client}</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close project details"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-950 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100">
              <ResilientImage
                src={project.image}
                alt={`${project.title} showcase`}
                titleFallback={project.title}
                accentHex={project.accentHex}
                className="h-full w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white via-white/30 to-transparent"
              />
            </div>

            <div className="p-6 sm:p-8 space-y-8">
              <div>
                <h2
                  id="project-modal-title"
                  className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-950"
                >
                  {project.title}
                </h2>
                <p className="mt-2 text-base text-slate-600">{project.subtitle}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 border-y border-slate-200 py-5">
                <div>
                  <div className="text-xs font-medium text-slate-500">Role</div>
                  <div className="mt-1 text-sm font-semibold text-slate-900">{project.role}</div>
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-500">Technologies</div>
                  <div className="mt-1 text-sm font-semibold text-slate-900">
                    {project.stack.length ? project.stack.join(' · ') : 'Not specified'}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-500">Outcome</div>
                  <div
                    className="mt-1 text-sm font-semibold"
                    style={{ color: project.accentHex }}
                  >
                    {project.outcome}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">01. Context &amp; Challenge</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{project.challenge}</p>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">02. System Architecture</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{project.architecture}</p>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">03. Outcome &amp; Impact</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{project.impact}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-6">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onStep(-1)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-700 hover:border-slate-300 hover:text-slate-950 transition-colors"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Previous</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onStep(1)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-700 hover:border-slate-300 hover:text-slate-950 transition-colors"
                  >
                    <span>Next</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onInquire();
                  }}
                  className="rounded-lg bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 transition-colors"
                >
                  Ask About This Project
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
