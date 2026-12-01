import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Printer, X } from 'lucide-react';
import {
  EDUCATION_QUALIFICATIONS,
  EXPERIENCE,
  PROJECTS,
  SKILL_DOMAINS,
  STUDENT_PROFILE,
} from '../data/portfolioData';

interface ResumeModalProps {
  open: boolean;
  onClose: () => void;
  accentHex: string;
}

export const ResumeModal: React.FC<ResumeModalProps> = ({ open, onClose, accentHex }) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="resume-modal-title"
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
            className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-slate-200 bg-white/95 backdrop-blur-sm px-6 py-4">
              <div className="text-xs font-medium text-slate-500">
                Curriculum Vitae · {STUDENT_PROFILE.graduation}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:border-slate-300 hover:bg-slate-100 transition-colors"
                >
                  <Printer className="h-3.5 w-3.5" style={{ color: accentHex }} />
                  <span>Print / Save PDF</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close resume modal"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-950 transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="p-6 sm:p-8 space-y-8">
              <div className="border-b border-slate-200 pb-6">
                <h2
                  id="resume-modal-title"
                  className="font-display text-2xl sm:text-3xl font-semibold text-slate-950"
                >
                  {STUDENT_PROFILE.name}
                </h2>
                <p className="mt-1 text-sm text-slate-700">
                  {STUDENT_PROFILE.degree} · {STUDENT_PROFILE.university}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span>{STUDENT_PROFILE.location}</span>
                  <span aria-hidden="true">·</span>
                  <span>{STUDENT_PROFILE.email}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular font-semibold" style={{ color: accentHex }}>
                    CGPA {STUDENT_PROFILE.gpa}
                  </span>
                </div>
              </div>

              <div>
                <h3 className="font-mono-tabular text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Education
                </h3>
                <div className="mt-3 space-y-3">
                  {EDUCATION_QUALIFICATIONS.map((qual) => (
                    <div key={qual.id}>
                      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                        <div className="text-sm font-semibold text-slate-900">
                          {qual.degree} —{' '}
                          <span className="font-normal text-slate-600">{qual.institution}</span>
                        </div>
                        <div className="font-mono-tabular text-xs text-slate-600">
                          {qual.period} · {qual.scoreValue}
                        </div>
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {qual.boardOrUniversity} · {qual.stream}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-3 text-xs leading-relaxed text-slate-600">
                  Relevant Coursework: {STUDENT_PROFILE.coursework.join(' · ')}
                </div>
              </div>

              <div className="border-t border-slate-200 pt-6">
                <h3 className="font-mono-tabular text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Experience &amp; Internships
                </h3>
                <div className="mt-4 space-y-5">
                  {EXPERIENCE.map((item) => (
                    <div key={item.period}>
                      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                        <div className="text-sm font-semibold text-slate-900">
                          {item.role} ·{' '}
                          <span className="font-normal text-slate-600">{item.company}</span>
                        </div>
                        <div className="font-mono-tabular text-xs text-slate-500">
                          {item.period}
                        </div>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.summary}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-slate-200 pt-6">
                <h3 className="font-mono-tabular text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Selected Technical Projects
                </h3>
                <div className="mt-4 space-y-4">
                  {PROJECTS.slice(0, 4).map((p) => (
                    <div key={p.id}>
                      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                        <div className="text-sm font-semibold text-slate-900">
                          {p.title}{' '}
                          <span className="font-normal text-xs text-slate-500">
                            ({p.stack.join(', ')})
                          </span>
                        </div>
                        <div className="font-mono-tabular text-xs text-slate-500">{p.year}</div>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">{p.outcome}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-slate-200 pt-6">
                <h3 className="font-mono-tabular text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Technical Skills
                </h3>
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {SKILL_DOMAINS.map((d) => (
                    <div key={d.index} className="text-xs">
                      <span className="font-semibold text-slate-900">{d.title}: </span>
                      <span className="text-slate-600">
                        {d.items.map((item) => item.name).join(' · ')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
