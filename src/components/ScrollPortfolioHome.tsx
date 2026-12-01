import React, { useEffect, useRef } from 'react';
import { ArrowDown, ArrowRight, ArrowUpRight, MapPin } from 'lucide-react';
import { STUDENT_PROFILE } from '../data/portfolioData';
import { AboutSection } from './sections/AboutSection';
import DitherVeil from './DitherVeil';
import type { PortfolioSectionId } from '../data/portfolioData';

interface TransitionPixel {
  sourceX: number;
  sourceY: number;
  targetX: number;
  targetY: number;
  burstX: number;
  burstY: number;
  size: number;
  color: string;
}

const TRANSITION_COLORS = ['#F8FAFC', '#CBD5E1', '#D97706', '#A78BFA'];

function smoothstep(edge0: number, edge1: number, value: number) {
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

interface ScrollPortfolioHomeProps {
  onNavigate: (section: PortfolioSectionId) => void;
  onOpenResume: () => void;
  onAboutVisibilityChange: (visible: boolean) => void;
}

export const ScrollPortfolioHome: React.FC<ScrollPortfolioHomeProps> = ({
  onNavigate,
  onOpenResume,
  onAboutVisibilityChange,
}) => {
  const heroRef = useRef<HTMLElement>(null);
  const heroUiRef = useRef<HTMLDivElement>(null);
  const ditherLayerRef = useRef<HTMLDivElement>(null);
  const transitionCanvasRef = useRef<HTMLCanvasElement>(null);
  const aboutRef = useRef<HTMLDivElement>(null);
  const aboutVisibilityRef = useRef(onAboutVisibilityChange);
  aboutVisibilityRef.current = onAboutVisibilityChange;

  useEffect(() => {
    const hero = heroRef.current;
    const heroUi = heroUiRef.current;
    const ditherLayer = ditherLayerRef.current;
    const transitionCanvas = transitionCanvasRef.current;
    const transitionContext = transitionCanvas?.getContext('2d');
    if (!hero || !heroUi || !ditherLayer || !transitionCanvas || !transitionContext) {
      console.error('Unable to initialize the scroll transition canvas.');
      return;
    }

    const context = transitionContext;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const transitionPixels: TransitionPixel[] = [];
    const transitionSize = { width: 0, height: 0, dpr: 1 };

    const resizeTransition = () => {
      transitionSize.width = Math.max(1, window.innerWidth);
      transitionSize.height = Math.max(1, window.innerHeight);
      transitionSize.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      transitionCanvas.width = Math.round(transitionSize.width * transitionSize.dpr);
      transitionCanvas.height = Math.round(transitionSize.height * transitionSize.dpr);

      const mask = document.createElement('canvas');
      mask.width = Math.ceil(transitionSize.width);
      mask.height = Math.ceil(transitionSize.height);
      const maskContext = mask.getContext('2d', { willReadFrequently: true });
      if (!maskContext) {
        console.error('Unable to create the scroll transition text mask.');
        return;
      }

      const { width, height } = transitionSize;
      const fontSize = Math.min(width * 0.15, height * 0.26, 176);
      maskContext.fillStyle = '#FFFFFF';
      maskContext.font = `600 ${fontSize}px "Bricolage Grotesque", system-ui, sans-serif`;
      maskContext.textAlign = 'center';
      maskContext.textBaseline = 'middle';
      maskContext.fillText('ABOUT ME', width / 2, height * 0.52);

      let maskPixels: ImageData;
      try {
        maskPixels = maskContext.getImageData(0, 0, transitionCanvas.width, transitionCanvas.height);
      } catch (error) {
        console.error('Unable to sample the scroll transition text.', error);
        return;
      }

      const step = 4;
      const targets: { x: number; y: number }[] = [];
      for (let y = 0; y < maskPixels.height; y += step) {
        for (let x = 0; x < maskPixels.width; x += step) {
          if (maskPixels.data[(y * maskPixels.width + x) * 4 + 3] > 80) {
            targets.push({ x, y });
          }
        }
      }

      const sampleStep = Math.max(1, Math.ceil(targets.length / 2400));
      transitionPixels.length = 0;
      for (let index = 0; index < targets.length; index += sampleStep) {
        const target = targets[index];
        const angle = Math.random() * Math.PI * 2;
        const radius = Math.sqrt(Math.random());
        transitionPixels.push({
          sourceX: width * 0.28 + Math.cos(angle) * width * 0.22 * radius,
          sourceY: height * 0.55 + Math.sin(angle) * height * 0.42 * radius,
          targetX: target.x,
          targetY: target.y,
          burstX: (Math.random() - 0.5) * width * 0.76,
          burstY: (Math.random() - 0.5) * height * 0.62,
          size: 1.2 + Math.random() * 1.8,
          color: TRANSITION_COLORS[Math.floor(Math.random() * TRANSITION_COLORS.length)],
        });
      }
    };

    const drawTransition = (progress: number) => {
      const { width, height, dpr } = transitionSize;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.clearRect(0, 0, width, height);
      if (prefersReducedMotion || progress <= 0.1 || progress >= 1) return;

      const fadeIn = smoothstep(0.12, 0.38, progress);
      const fadeOut = 1 - smoothstep(0.74, 0.88, progress);
      const opacity = fadeIn * fadeOut;
      context.fillStyle = '#050505';
      context.globalAlpha = opacity;
      context.fillRect(0, 0, width, height);

      const morph = smoothstep(0.14, 0.78, progress);
      const burst = Math.sin(morph * Math.PI);
      context.globalAlpha = opacity;
      for (const pixel of transitionPixels) {
        const x =
          pixel.sourceX +
          (pixel.targetX - pixel.sourceX) * morph +
          pixel.burstX * burst * 0.55;
        const y =
          pixel.sourceY +
          (pixel.targetY - pixel.sourceY) * morph +
          pixel.burstY * burst * 0.55;
        context.fillStyle = pixel.color;
        context.fillRect(x, y, pixel.size, pixel.size);
      }
      context.globalAlpha = 1;
    };

    const updateScroll = () => {
      const scrollY = window.scrollY;
      const maxScroll = Math.max(hero.offsetHeight, 1);
      const scrollProgress = Math.min(1, Math.max(0, scrollY / maxScroll));

      const opacity = Math.max(0, 1 - scrollProgress * 1.9);
      heroUi.style.opacity = String(opacity);
      heroUi.style.transform = `translateY(${-scrollProgress * 36}px)`;
      ditherLayer.style.opacity = String(Math.max(0, 1 - scrollProgress * 1.25));
      drawTransition(scrollProgress);
    };

    resizeTransition();
    window.addEventListener('resize', resizeTransition);
    window.addEventListener('resize', updateScroll);
    window.addEventListener('scroll', updateScroll, { passive: true });
    updateScroll();

    return () => {
      window.removeEventListener('resize', resizeTransition);
      window.removeEventListener('resize', updateScroll);
      window.removeEventListener('scroll', updateScroll);
    };
  }, []);

  useEffect(() => {
    const about = aboutRef.current;
    if (!about) return;

    const observer = new IntersectionObserver(
      ([entry]) => aboutVisibilityRef.current(entry.isIntersecting),
      { threshold: 0.2 },
    );
    observer.observe(about);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="relative isolate min-h-screen overflow-clip bg-white">
      <div ref={ditherLayerRef} className="dither-hero-layer pointer-events-auto fixed inset-y-0 left-0 z-0 h-screen">
        <DitherVeil
          src="/assets/karuna-home-portrait.png"
          pattern="floyd"
          pixelSize={1}
          inkColor="#000000"
          paperColor="#ffffff"
          revealRadius={200}
          softness={0.6}
          linger={1}
          fit="contain"
          imageTopInset={55}
          rimColor="#a78bfa"
          palette="duotone"
          levels={2}
          contrast={1.15}
          brightness={0}
          rim={0}
          reverse={false}
          wander={false}
          clickBurst
        />
      </div>
      <canvas
        ref={transitionCanvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[5] h-screen w-screen"
      />

      <section id="hero-section" ref={heroRef} className="pointer-events-none relative z-10 h-[170vh]" aria-label="Portfolio introduction">
        <div className="sticky top-0 flex h-screen items-center overflow-hidden">
          <div
            ref={heroUiRef}
            className="pointer-events-none mx-auto flex h-full w-full max-w-[1400px] flex-col justify-between px-6 pb-24 pt-20 transition-opacity lg:flex-row lg:items-center lg:px-16 lg:pb-0 lg:pt-12"
          >
            <div className="flex items-center gap-3 self-start rounded-full border border-slate-900/10 bg-white/85 px-3 py-2.5 text-slate-950 shadow-xl backdrop-blur-md lg:mb-10 lg:self-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-900/10 bg-white/80">
                <MapPin className="h-4 w-4 text-indigo-600" />
              </span>
              <div>
                <p className="text-sm font-semibold">{STUDENT_PROFILE.location.split(' · ')[0]}</p>
                <p className="mt-0.5 text-xs text-slate-600">Open to relocation</p>
              </div>
            </div>

            <div className="scroll-home-copy max-w-[440px] self-end text-slate-950 lg:mb-8 lg:self-center">
              <ArrowUpRight className="mb-5 h-5 w-5 text-slate-500" strokeWidth={1.5} />
              <p className="font-mono-tabular text-xs font-medium uppercase tracking-[0.18em] text-indigo-700">
                {STUDENT_PROFILE.degree} · {STUDENT_PROFILE.graduation}
              </p>
              <h1 className="mt-4 font-display text-[clamp(2.6rem,5vw,4.4rem)] font-medium leading-[1.02] tracking-[-0.045em]">
                {STUDENT_PROFILE.name}
                <span className="mt-2 block text-slate-600">Building useful things for the web.</span>
              </h1>
              <p className="mt-5 max-w-[390px] text-sm leading-7 text-slate-600">
                {STUDENT_PROFILE.headlineRole}. I build reliable Java backends and thoughtful, interactive web experiences.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-5">
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-indigo-500 px-5 py-3 text-sm font-semibold text-white shadow-[0_0_30px_rgba(108,114,255,0.35)] transition-colors hover:bg-indigo-400"
                >
                  Let’s talk <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('projects')}
                  className="pointer-events-auto inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 transition-colors hover:text-slate-950"
                >
                  See my work <ArrowUpRight className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => aboutRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                className="pointer-events-auto mt-9 inline-flex items-center gap-2 text-xs font-medium text-slate-600 transition-colors hover:text-slate-950 motion-reduce:animate-none"
              >
                <ArrowDown className="h-3.5 w-3.5 animate-bounce" />
                Scroll to meet me
              </button>
            </div>
          </div>
        </div>
      </section>

      <div
        ref={aboutRef}
        id="about-section"
        className="relative z-[1] scroll-mt-20 bg-white px-0 py-8 text-slate-950 sm:py-10"
      >
        <div className="mx-auto max-w-[1200px] px-6">
          <AboutSection
            onOpenResume={onOpenResume}
          />
        </div>
      </div>
    </div>
  );
};
