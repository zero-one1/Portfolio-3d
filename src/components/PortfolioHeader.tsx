import React, { useState } from 'react';
import { FileText, Menu, X } from 'lucide-react';
import {
  PORTFOLIO_SECTION_ORDER,
  PortfolioSectionId,
  SECTION_THEMES,
  STUDENT_PROFILE,
  ViewId,
} from '../data/portfolioData';

interface PortfolioHeaderProps {
  activeView: ViewId;
  onNavigate: (view: ViewId) => void;
  onOpenResume: () => void;
  dark?: boolean;
}

export const PortfolioHeader: React.FC<PortfolioHeaderProps> = ({
  activeView,
  onNavigate,
  onOpenResume,
  dark = false,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeAccent =
    activeView === 'hero' ? '#D97706' : SECTION_THEMES[activeView].accentHex;

  const handleNav = (view: ViewId) => {
    setMobileOpen(false);
    onNavigate(view);
  };

  return (
    <header
      className={`fixed top-0 inset-x-0 z-40 border-b backdrop-blur-md ${
        dark ? 'border-white/10 bg-slate-950/75' : 'border-slate-200/85 bg-white/92'
      }`}
    >
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-8 px-6 py-2.5">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('hero')}
          className={`font-display text-lg font-semibold tracking-tight transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 ${
            dark
              ? 'text-white hover:text-amber-300 focus-visible:outline-white'
              : 'text-slate-900 hover:text-[#B45309] focus-visible:outline-slate-900'
          }`}
        >
          {STUDENT_PROFILE.name}
        </button>

        {/* Zone 2: 5 Clean Single-Line Navigation Links */}
        <nav aria-label="Primary Portfolio Navigation" className="hidden md:flex items-center gap-7">
          {PORTFOLIO_SECTION_ORDER.map((sectionId: PortfolioSectionId) => {
            const theme = SECTION_THEMES[sectionId];
            const isActive = activeView === sectionId;
            return (
              <button
                key={sectionId}
                type="button"
                onClick={() => handleNav(sectionId)}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-slate-900 ${
                  isActive
                    ? dark
                      ? 'text-white font-semibold'
                      : 'text-slate-950 font-semibold'
                    : dark
                      ? 'text-slate-300 hover:text-white'
                      : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                {theme.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full"
                    style={{ backgroundColor: theme.accentHex }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenResume}
            className={`hidden sm:inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 ${
              dark
                ? 'border-white/15 bg-white/5 text-white hover:border-white/30 hover:bg-white/10 focus-visible:outline-white'
                : 'border-slate-200 bg-slate-50 text-slate-900 hover:border-slate-300 hover:bg-slate-100 focus-visible:outline-slate-900'
            }`}
          >
            <FileText className="h-3.5 w-3.5" style={{ color: activeAccent }} />
            <span>Resume CV</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className={`inline-flex md:hidden items-center justify-center rounded-lg border p-2 ${
              dark
                ? 'border-white/15 bg-white/5 text-white'
                : 'border-slate-200 bg-slate-50 text-slate-900'
            }`}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile Portfolio Navigation"
          className={`md:hidden border-t px-6 py-4 shadow-lg ${
            dark ? 'border-white/10 bg-slate-950' : 'border-slate-200 bg-white'
          }`}
        >
          <div className="flex flex-col gap-1.5">
            {PORTFOLIO_SECTION_ORDER.map((sectionId) => {
              const theme = SECTION_THEMES[sectionId];
              const isActive = activeView === sectionId;
              return (
                <button
                  key={sectionId}
                  type="button"
                  onClick={() => handleNav(sectionId)}
                  className={`rounded-lg px-3 py-2 text-left text-sm font-medium ${
                    isActive
                      ? dark
                        ? 'bg-white/10 text-white font-semibold'
                        : 'bg-slate-100 text-slate-950 font-semibold'
                      : dark
                        ? 'text-slate-300 hover:text-white'
                        : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  {theme.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenResume();
              }}
              className="mt-2 inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white"
            >
              <FileText className="h-4 w-4" style={{ color: '#FBBF24' }} />
              <span>Resume CV</span>
            </button>
          </div>
        </nav>
      )}
    </header>
  );
};
