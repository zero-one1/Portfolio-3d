import React from 'react';
import { FileText } from 'lucide-react';
import {
  EDUCATION_QUALIFICATIONS,
  SECTION_THEMES,
  STUDENT_PROFILE,
} from '../../data/portfolioData';
import Folder from '../Folder';
import { KineticText3D } from '../KineticText3D';

interface AboutSectionProps {
  onOpenResume: () => void;
}

export const AboutSection: React.FC<AboutSectionProps> = ({
  onOpenResume,
}) => {
  const theme = SECTION_THEMES.about;
  const educationItems = EDUCATION_QUALIFICATIONS.map((qualification) => ({
    title: qualification.shortLabel,
    description: `${qualification.period} · ${qualification.scoreValue}`,
    content: (
      <article className="education-folder-document">
        <p className="education-folder-document-label">{qualification.shortLabel} · {qualification.status}</p>
        <h3 className="education-folder-document-title">{qualification.degree}</h3>
        <p className="education-folder-document-school">{qualification.institution}</p>
        <p className="education-folder-document-meta">{qualification.boardOrUniversity}</p>
        <p className="education-folder-document-score">
          {qualification.period}<br />
          {qualification.scoreLabel}: {qualification.scoreValue}
        </p>
      </article>
    ),
  }));

  return (
    <div className="relative isolate min-h-[660px] overflow-visible">
      <section className="relative z-10 mx-auto grid min-h-[660px] max-w-[1200px] grid-cols-1 md:grid-cols-[minmax(320px,0.85fr)_minmax(0,1.15fr)]">
        <div className="flex min-h-[440px] flex-col items-center justify-center gap-8 bg-black px-6 py-14 text-white sm:px-10 md:min-h-[660px]">
          <div className="w-full max-w-[340px]">
            <p className="font-mono-tabular text-xs font-semibold uppercase tracking-[0.18em] text-white/55">
              Academic archive
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Education
            </h2>
            <p className="mt-2 text-sm leading-6 text-white/60">
              Open the folder and explore each qualification.
            </p>
          </div>
          <Folder
            label="Education"
            items={educationItems}
            mode="flap"
            variant="solid"
            layout="row"
            color="#3d8bff"
            paperColor="#ffffff"
            tabPosition="right"
            openOn="click"
            size={0.8}
            frost={0.25}
            tilt={0.5}
            speed={1}
            bounce={0.4}
            peek
            intro
            draggable
            zoomOnClick
            theme="dark"
          />
        </div>

        <div className="flex min-h-[580px] items-center bg-white px-6 py-16 sm:px-10 md:min-h-[660px] md:px-14">
          <div className="mx-auto w-full max-w-[660px]">
            <p
              className="font-mono-tabular text-xs font-semibold uppercase tracking-[0.18em]"
              style={{ color: theme.accentHex }}
            >
              About · MCA {STUDENT_PROFILE.graduation}
            </p>
            <KineticText3D
              as="h2"
              text="Building useful software with thoughtful details."
              accentWord="thoughtful"
              accentColor={theme.accentHex}
              className="mt-5 max-w-[900px] font-display text-4xl font-semibold leading-[1.05] tracking-tight text-slate-950 sm:text-6xl"
            />

            <div className="mt-8 max-w-[720px] space-y-4 text-sm leading-7 text-slate-600 sm:text-base">
              {STUDENT_PROFILE.bio.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>

            <p className="mt-7 font-mono-tabular text-xs leading-6 text-slate-500 sm:text-sm">
              Java &amp; Spring Boot <span className="px-2 text-slate-300">/</span>
              React &amp; TypeScript <span className="px-2 text-slate-300">/</span>
              Three.js
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4 text-sm font-medium">
              <button
                type="button"
                onClick={onOpenResume}
                className="inline-flex items-center gap-2 text-slate-700 transition-colors hover:text-slate-950"
              >
                <FileText className="h-4 w-4" style={{ color: theme.accentHex }} />
                Resume
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
