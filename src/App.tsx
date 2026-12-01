import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import {
  PORTFOLIO_SECTION_ORDER,
  PROJECTS,
  PortfolioSectionId,
  ProjectCaseStudy,
  SECTION_THEMES,
  STUDENT_PROFILE,
  TransitionStyle,
  ViewId,
} from './data/portfolioData';
import { PortfolioHeader } from './components/PortfolioHeader';
import { ScrollPortfolioHome } from './components/ScrollPortfolioHome';
import { PageTransitionCurtain } from './components/PageTransitionCurtain';
import { StudioLightBackground } from './components/StudioLightBackground';
import { SkillsSection } from './components/sections/SkillsSection';
import { ProjectsSection } from './components/sections/ProjectsSection';
import { ContactSection } from './components/sections/ContactSection';
import { AboutSection } from './components/sections/AboutSection';
import { ProjectModal } from './components/ProjectModal';
import { ResumeModal } from './components/ResumeModal';

export default function App() {
  const shouldReduceMotion = useReducedMotion();

  const [activeView, setActiveView] = useState<ViewId>('hero');
  const [heroStage, setHeroStage] = useState<'idle' | 'full-about'>('idle');
  const [targetTransitionView, setTargetTransitionView] = useState<ViewId>('about');
  const [transitionStyle, setTransitionStyle] = useState<TransitionStyle>('lamp-bloom');
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [transitionKey, setTransitionKey] = useState(0);

  const [selectedProject, setSelectedProject] = useState<ProjectCaseStudy | null>(null);
  const [resumeOpen, setResumeOpen] = useState(false);

  const swapTimerRef = useRef<number | null>(null);
  const endTimerRef = useRef<number | null>(null);
  const isTransitioningRef = useRef(false);
  const pendingAboutScrollRef = useRef(false);
  const navigateWithTransition = useCallback(
    (nextView: ViewId, forcedStyle?: TransitionStyle) => {
      if (isTransitioningRef.current) return;

      if (nextView === 'about' && activeView === 'hero') {
        setHeroStage('full-about');
        document.getElementById('about-section')?.scrollIntoView({
          behavior: shouldReduceMotion ? 'auto' : 'smooth',
          block: 'start',
        });
        return;
      }

      const scrollToAboutAfterMount = nextView === 'about';
      const targetView: ViewId = scrollToAboutAfterMount ? 'hero' : nextView;

      if (nextView === 'hero' && activeView === 'hero') {
        if (heroStage === 'idle' && window.scrollY < 2) return;
        setHeroStage('idle');
        window.scrollTo({ top: 0, behavior: shouldReduceMotion ? 'auto' : 'smooth' });
        return;
      }
      if (nextView === activeView && !scrollToAboutAfterMount) return;

      if (swapTimerRef.current) window.clearTimeout(swapTimerRef.current);
      if (endTimerRef.current) window.clearTimeout(endTimerRef.current);
      pendingAboutScrollRef.current = scrollToAboutAfterMount;

      const resolvedStyle: TransitionStyle =
        forcedStyle ??
        (targetView === 'hero' ? 'iris' : SECTION_THEMES[targetView].transitionStyle);

      if (shouldReduceMotion) {
        if (targetView === 'hero') {
          setHeroStage(scrollToAboutAfterMount ? 'full-about' : 'idle');
        }
        setActiveView(targetView);
        window.scrollTo({ top: 0 });
        isTransitioningRef.current = false;
        return;
      }

      const isLampBloom = resolvedStyle === 'lamp-bloom';
      const swapDelay = isLampBloom ? 340 : 250;
      const totalDuration = isLampBloom ? 940 : 580;

      isTransitioningRef.current = true;
      setTargetTransitionView(targetView);
      setTransitionStyle(resolvedStyle);
      setTransitionKey((key) => key + 1);
      setIsTransitioning(true);

      swapTimerRef.current = window.setTimeout(() => {
        if (targetView === 'hero') {
          setHeroStage(scrollToAboutAfterMount ? 'full-about' : 'idle');
        }
        setActiveView(targetView);
        window.scrollTo({ top: 0 });
      }, swapDelay);

      endTimerRef.current = window.setTimeout(() => {
        setIsTransitioning(false);
        isTransitioningRef.current = false;
      }, totalDuration);
    },
    [activeView, heroStage, shouldReduceMotion],
  );

  useEffect(() => {
    if (activeView !== 'hero' || !pendingAboutScrollRef.current) return;

    pendingAboutScrollRef.current = false;
    const frameId = window.requestAnimationFrame(() => {
      document.getElementById('about-section')?.scrollIntoView({
        behavior: shouldReduceMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [activeView, shouldReduceMotion]);

  useEffect(() => {
    let touchStartY: number | null = null;

    const sectionForScroll = (direction: -1 | 1): ViewId | null => {
      if (isTransitioningRef.current) return null;

      const atTop = window.scrollY <= 4;
      const atBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 4;

      if (activeView === 'hero') {
        return direction > 0 && atBottom ? 'skills' : null;
      }

      const sectionIndex = PORTFOLIO_SECTION_ORDER.indexOf(
        activeView as PortfolioSectionId,
      );
      if (direction > 0 && atBottom) {
        return PORTFOLIO_SECTION_ORDER[sectionIndex + 1] ?? null;
      }
      if (direction < 0 && atTop) {
        return sectionIndex > 0
          ? PORTFOLIO_SECTION_ORDER[sectionIndex - 1]
          : 'hero';
      }
      return null;
    };

    const isInNestedScroller = (target: EventTarget | null, direction: -1 | 1) => {
      if (!(target instanceof Element)) return false;
      if (target.closest('[role="dialog"], input, select, textarea, [contenteditable="true"]')) {
        return true;
      }

      const scroller = target.closest<HTMLElement>(
        '[data-scrollable], .overflow-y-auto, .overflow-y-scroll',
      );
      if (!scroller || scroller.scrollHeight <= scroller.clientHeight + 1) return false;
      return direction > 0
        ? scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 1
        : scroller.scrollTop > 1;
    };

    const transitionAtBoundary = (direction: -1 | 1) => {
      if (isTransitioningRef.current) return false;
      const nextView = sectionForScroll(direction);
      if (!nextView) return false;
      navigateWithTransition(nextView);
      return true;
    };

    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) < 8) return;
      const direction: -1 | 1 = event.deltaY > 0 ? 1 : -1;
      if (isInNestedScroller(event.target, direction)) return;
      if (transitionAtBoundary(direction)) event.preventDefault();
    };

    const onTouchStart = (event: TouchEvent) => {
      touchStartY = event.touches[0]?.clientY ?? null;
    };

    const onTouchEnd = (event: TouchEvent) => {
      const endY = event.changedTouches[0]?.clientY;
      if (touchStartY === null || endY === undefined) return;
      const delta = touchStartY - endY;
      touchStartY = null;
      if (Math.abs(delta) > 48) {
        const direction: -1 | 1 = delta > 0 ? 1 : -1;
        if (!isInNestedScroller(event.target, direction)) {
          transitionAtBoundary(direction);
        }
      }
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, [activeView, navigateWithTransition]);

  const handleStepProject = useCallback(
    (direction: -1 | 1) => {
      if (!selectedProject) return;
      const idx = PROJECTS.findIndex((p) => p.id === selectedProject.id);
      if (idx === -1) return;
      const nextIdx = (idx + direction + PROJECTS.length) % PROJECTS.length;
      setSelectedProject(PROJECTS[nextIdx]);
    },
    [selectedProject],
  );

  const activeAccentHex =
    activeView === 'hero' ? '#D97706' : SECTION_THEMES[activeView].accentHex;
  const activeAccentSoft =
    activeView === 'hero'
      ? 'rgba(217, 119, 6, 0.12)'
      : SECTION_THEMES[activeView].accentSoft;

  return (
    <div
      className="relative min-h-screen flex flex-col text-[#0F172A]"
      style={{
        background:
          'radial-gradient(ellipse 115% 70% at 50% -8%, #FFFFFF 0%, #F8FAFC 52%, #EEF2F7 100%)',
      }}
    >
      {/* Illuminated Bright Studio Light Source Background Layer on Portfolio Pages */}
      {activeView !== 'hero' && (
        <StudioLightBackground
          accentHex={activeAccentHex}
          accentSoft={activeAccentSoft}
        />
      )}

      {/* Persistent page navigation and resume action. */}
      <PortfolioHeader
        activeView={activeView === 'hero' && heroStage === 'full-about' ? 'about' : activeView}
        dark={activeView === 'hero' && heroStage !== 'full-about'}
        onNavigate={navigateWithTransition}
        onOpenResume={() => setResumeOpen(true)}
      />

      {/* Main Content Stage */}
      <main className={`relative z-10 ${activeView !== 'hero' ? 'flex-1 flex flex-col justify-between' : ''}`}>
        {activeView === 'hero' ? (
          <ScrollPortfolioHome
            onNavigate={(section) => navigateWithTransition(section)}
            onOpenResume={() => setResumeOpen(true)}
            onAboutVisibilityChange={(visible) => setHeroStage(visible ? 'full-about' : 'idle')}
          />
        ) : (
          <div className="mx-auto flex-1 w-full max-w-[1200px] px-6 flex flex-col justify-between">
            {activeView === 'about' && (
              <AboutSection onOpenResume={() => setResumeOpen(true)} />
            )}
            {activeView === 'skills' && (
              <SkillsSection onNavigate={(section) => navigateWithTransition(section)} />
            )}
            {activeView === 'projects' && (
              <ProjectsSection onOpenProject={setSelectedProject} />
            )}
            {activeView === 'contact' && (
              <ContactSection onOpenResume={() => setResumeOpen(true)} />
            )}
          </div>
        )}
      </main>

      {activeView !== 'hero' && (
        <footer className="relative z-10 border-t border-slate-200 bg-white/85 py-2.5 backdrop-blur-sm shrink-0">
          <div className="mx-auto max-w-[1200px] px-6 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-500">
            <span>
              © {new Date().getFullYear()} {STUDENT_PROFILE.name} · {STUDENT_PROFILE.degree}
            </span>
            <div className="flex items-center gap-5">
              <a
                href={`mailto:${STUDENT_PROFILE.email}`}
                className="hover:text-slate-950 transition-colors"
              >
                {STUDENT_PROFILE.email}
              </a>
              <button
                type="button"
                onClick={() => setResumeOpen(true)}
                className="font-medium text-slate-700 hover:text-slate-950 transition-colors"
              >
                Resume CV
              </button>
            </div>
          </div>
        </footer>
      )}

      <PageTransitionCurtain
        transitionKey={transitionKey}
        targetView={targetTransitionView}
        transitionStyle={transitionStyle}
        isTransitioning={isTransitioning}
      />

      {/* Project Case Study Modal */}
      <ProjectModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
        onStep={handleStepProject}
        onInquire={() => navigateWithTransition('contact')}
      />

      {/* Printable Resume Modal */}
      <ResumeModal
        open={resumeOpen}
        onClose={() => setResumeOpen(false)}
        accentHex={activeAccentHex}
      />
    </div>
  );
}
