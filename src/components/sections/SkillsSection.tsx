import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import {
  PortfolioSectionId,
  SECTION_THEMES,
  SKILL_DOMAINS,
} from '../../data/portfolioData';
import { KineticText3D } from '../KineticText3D';
import { SkillOrb3D } from '../SkillOrb3D';
import PixelCard from '../PixelCard';
import SwarmCursor from '../SwarmCursor';

interface SkillsSectionProps {
  onNavigate: (section: PortfolioSectionId) => void;
}

export const SkillsSection: React.FC<SkillsSectionProps> = ({ onNavigate }) => {
  const theme = SECTION_THEMES.skills;
  const [selectedIdx, setSelectedIdx] = useState(0);
  const selectedDomain = SKILL_DOMAINS[selectedIdx];

  return (
    <div className="relative -mx-6 w-[calc(100%+3rem)] min-h-[600px]">
      <SwarmCursor
        count={800}
        size={2.6}
        spread={90}
        swirl={0.6}
        clickEffect="burst"
        lightMode
        color="#334155"
        accentColor={theme.accentHex}
        className="min-h-[600px]"
      >
        <div className="space-y-4 px-6 pb-6 pt-20 sm:pt-22">
          <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <p className="font-mono-tabular text-xs font-semibold" style={{ color: theme.accentText }}>
                03 · Technical Skills &amp; Core Stack
              </p>
              <KineticText3D
                as="h1"
                text="Full-stack Java engineering, databases & real-time 3D web craft."
                accentWord="Java"
                accentColor={theme.accentHex}
                className="mt-1 font-display text-2xl sm:text-3xl font-semibold leading-[1.1] tracking-tight text-slate-950 max-w-3xl"
              />
            </div>

            <button
              type="button"
              onClick={() => onNavigate('projects')}
              className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-white shadow-sm transition-opacity hover:opacity-92 self-start lg:self-auto whitespace-nowrap shrink-0"
              style={{ backgroundColor: theme.accentHex }}
            >
              <span>See Applied Projects</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* 4 Interactive White PixelCard Skill Domain Boxes */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {SKILL_DOMAINS.map((domain, idx) => {
                const isSelected = selectedIdx === idx;
                return (
                  <motion.div
                    key={domain.index}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
                    className="flex"
                  >
                    <PixelCard
                      onClick={() => setSelectedIdx(idx)}
                      ariaPressed={isSelected}
                      dataSwarmTarget
                      colors={[domain.accentHex, '#94a3b8', '#cbd5e1']}
                      glowColor={isSelected ? domain.accentHex : '#cbd5e1'}
                      shape="square"
                      origin="center"
                      gap={5}
                      pixelSize={2}
                      speed={35}
                      revealDuration={600}
                      spotlight={0.5}
                      glow={0.5}
                      opacity={0.35}
                      fade={0.7}
                      trigger="hover"
                      radius={14}
                      clickPulse
                      intro
                      introDelay={idx * 90}
                      theme="light"
                      className={`w-full h-full bg-white text-left transition-all ${
                        isSelected
                          ? 'ring-1 ring-emerald-500/75 shadow-[0_12px_28px_-12px_rgba(5,150,105,0.2)]'
                          : 'hover:ring-1 hover:ring-slate-300'
                      }`}
                    >
                      <div className="flex h-full w-full flex-col justify-between p-3.5 sm:p-4">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="font-mono-tabular text-[11px] font-semibold"
                              style={{ color: domain.accentHex }}
                            >
                              {domain.index}
                            </span>
                            <span
                              className={`text-[10px] font-medium ${
                                isSelected ? 'text-emerald-700' : 'text-slate-400'
                              }`}
                            >
                              {isSelected ? 'Active Specimen' : 'Inspect'}
                            </span>
                          </div>

                          <h2 className="mt-1 font-display text-base font-semibold text-slate-950">
                            {domain.title}
                          </h2>
                          <p className="mt-1 text-[11px] leading-snug text-slate-600 line-clamp-2">
                            {domain.summary}
                          </p>
                        </div>

                        <ul className="mt-2.5 space-y-1 border-t border-slate-200 pt-2">
                          {domain.items.map((item) => (
                            <li key={item.name} className="text-[11px] truncate">
                              <span className="font-semibold text-slate-900">{item.name}</span>
                              <span className="text-slate-500"> · {item.context}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </PixelCard>
                  </motion.div>
                );
              })}
            </div>

            {/* Interactive 3D Skill Polyhedron Inspector */}
            <div
              data-swarm-target="true"
              className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-4 flex flex-col justify-between space-y-3 shadow-[0_12px_32px_-14px_rgba(15,23,42,0.08)]"
            >
              <div>
                <div
                  className="font-mono-tabular text-[11px] font-semibold"
                  style={{ color: selectedDomain.accentHex }}
                >
                  Interactive 3D Core · Domain {selectedDomain.index}
                </div>
                <h2 className="mt-0.5 font-display text-lg font-semibold text-slate-950">
                  {selectedDomain.title}
                </h2>
                <p className="mt-0.5 text-[11px] leading-snug text-slate-600">
                  Select any domain on the left to inspect its core stack competencies.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 overflow-hidden">
                <SkillOrb3D
                  accentHex={selectedDomain.accentHex}
                  activeDomainIndex={selectedIdx}
                  heightClass="h-44"
                />
              </div>

              <div className="space-y-1.5 border-t border-slate-200 pt-2.5">
                {selectedDomain.items.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-baseline justify-between gap-3 border-b border-slate-100 pb-1 text-[11px]"
                  >
                    <span className="font-semibold text-slate-900 shrink-0">{item.name}</span>
                    <span className="text-right text-slate-500 truncate">{item.context}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      </SwarmCursor>
    </div>
  );
};
