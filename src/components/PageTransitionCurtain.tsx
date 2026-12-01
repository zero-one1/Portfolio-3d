import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  PORTFOLIO_SECTION_ORDER,
  SECTION_THEMES,
  TransitionStyle,
  ViewId,
} from '../data/portfolioData';

interface PageTransitionCurtainProps {
  transitionKey: number;
  targetView: ViewId;
  transitionStyle: TransitionStyle;
  isTransitioning: boolean;
}

export const PageTransitionCurtain: React.FC<PageTransitionCurtainProps> = ({
  transitionKey,
  targetView,
  transitionStyle,
  isTransitioning,
}) => {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return null;
  }

  const sectionTheme =
    targetView === 'hero'
      ? SECTION_THEMES[PORTFOLIO_SECTION_ORDER[0]]
      : SECTION_THEMES[targetView];

  const accentHex = transitionStyle === 'lamp-bloom' ? '#D97706' : sectionTheme.accentHex;
  const accentText = transitionStyle === 'lamp-bloom' ? '#B45309' : sectionTheme.accentText;
  const accentSoft = transitionStyle === 'lamp-bloom' ? 'rgba(217, 119, 6, 0.2)' : sectionTheme.accentSoft;
  const titleText =
    targetView === 'hero'
      ? 'Studio Desk · Standby'
      : `${sectionTheme.index} · ${sectionTheme.chapterTitle}`;
  const subLabel =
    transitionStyle === 'lamp-bloom'
      ? 'Warm Daylight Illumination · Workspace Active'
      : targetView === 'hero'
        ? 'Returning to Study Studio Desk'
        : sectionTheme.transitionLabel;

  return (
    <AnimatePresence>
      {isTransitioning && (
        <motion.div
          key={transitionKey}
          className="pointer-events-none fixed inset-0 z-50 overflow-hidden perspective-1000"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.24, ease: 'easeOut' } }}
          aria-hidden="true"
        >
          {/* 0. SIGNATURE LAMP-BLOOM — Warm Bright Daylight Aperture Reveal */}
          {transitionStyle === 'lamp-bloom' && (
            <>
              <motion.div
                className="absolute inset-0"
                style={{
                  background:
                    'radial-gradient(circle at 68% 34%, rgba(254, 243, 199, 0.96) 0%, rgba(253, 230, 138, 0.72) 28%, rgba(248, 250, 252, 0.95) 66%, rgba(241, 245, 249, 0.98) 100%)',
                }}
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 0.94, 0.74, 0] }}
                transition={{
                  duration: 0.92,
                  times: [0, 0.34, 0.56, 1],
                  ease: [0.16, 1, 0.3, 1],
                }}
              />

              <motion.div
                className="absolute inset-0 origin-[68%_34%]"
                style={{
                  background:
                    'conic-gradient(from 150deg at 68% 34%, transparent 0deg, rgba(251, 191, 36, 0.38) 28deg, rgba(217, 119, 6, 0.16) 58deg, transparent 96deg)',
                }}
                initial={{ scale: 0.35, opacity: 0, rotate: -14 }}
                animate={{ scale: [0.35, 1.35, 1.85], opacity: [0, 0.9, 0], rotate: [-14, 4, 14] }}
                transition={{
                  duration: 0.9,
                  times: [0, 0.38, 1],
                  ease: [0.16, 1, 0.3, 1],
                }}
              />

              <motion.div
                className="absolute rounded-full"
                style={{
                  left: '68%',
                  top: '34%',
                  width: '150vmax',
                  height: '150vmax',
                  transform: 'translate(-50%, -50%)',
                  background:
                    'radial-gradient(circle, rgba(255, 255, 255, 0.88) 0%, rgba(253, 230, 138, 0.35) 28%, rgba(217, 119, 6, 0.08) 54%, transparent 72%)',
                }}
                initial={{ scale: 0.04, opacity: 0 }}
                animate={{ scale: [0.04, 0.95, 1.45], opacity: [0, 1, 0] }}
                transition={{
                  duration: 0.88,
                  times: [0, 0.36, 1],
                  ease: [0.16, 1, 0.3, 1],
                }}
              />

              <motion.div
                className="absolute rounded-full border preserve-3d"
                style={{
                  left: '68%',
                  top: '34%',
                  width: '92vmax',
                  height: '92vmax',
                  x: '-50%',
                  y: '-50%',
                  borderColor: 'rgba(217, 119, 6, 0.5)',
                  boxShadow: '0 0 60px rgba(217, 119, 6, 0.2)',
                }}
                initial={{ scale: 0.05, rotateX: 38, opacity: 0.95 }}
                animate={{ scale: 1.38, rotateX: 0, opacity: 0 }}
                transition={{ duration: 0.84, ease: [0.16, 1, 0.3, 1] }}
              />
            </>
          )}

          {/* 1. ABOUT — Warm Amber 3D Iris Depth */}
          {transitionStyle === 'iris' && (
            <>
              <motion.div
                className="absolute inset-0 bg-[#F8FAFC]"
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 0.96, 0] }}
                transition={{ duration: 0.56, times: [0, 0.45, 1], ease: [0.16, 1, 0.3, 1] }}
              />
              <motion.div
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 preserve-3d"
                style={{
                  width: '130vmax',
                  height: '130vmax',
                  borderColor: accentHex,
                  boxShadow: `0 0 60px ${accentSoft}`,
                }}
                initial={{ scale: 0.08, rotateX: 55, rotateZ: -30, opacity: 0.95 }}
                animate={{ scale: 1.15, rotateX: 0, rotateZ: 20, opacity: 0 }}
                transition={{ duration: 0.56, ease: [0.16, 1, 0.3, 1] }}
              />
            </>
          )}

          {/* 2. EDUCATION — Cobalt 3D Book-Fold Split */}
          {transitionStyle === 'curtain' && (
            <>
              <motion.div
                className="absolute inset-x-0 top-0 h-1/2 bg-[#F8FAFC] border-b preserve-3d origin-top"
                style={{ borderColor: accentHex }}
                initial={{ y: '-100%', rotateX: -28 }}
                animate={{ y: ['-100%', '0%', '-100%'], rotateX: [-28, 0, -28] }}
                transition={{ duration: 0.58, times: [0, 0.46, 1], ease: [0.22, 1, 0.36, 1] }}
              />
              <motion.div
                className="absolute inset-x-0 bottom-0 h-1/2 bg-[#F1F5F9] border-t preserve-3d origin-bottom"
                style={{ borderColor: accentHex }}
                initial={{ y: '100%', rotateX: 28 }}
                animate={{ y: ['100%', '0%', '100%'], rotateX: [28, 0, 28] }}
                transition={{ duration: 0.58, times: [0, 0.46, 1], ease: [0.22, 1, 0.36, 1] }}
              />
            </>
          )}

          {/* 3. SKILLS — Emerald 3D Louver Matrix Flip */}
          {transitionStyle === 'shutter' && (
            <div className="absolute inset-0 grid grid-cols-5 perspective-1000">
              {[0, 1, 2, 3, 4].map((col) => (
                <motion.div
                  key={col}
                  className="h-full bg-[#F8FAFC] border-r preserve-3d"
                  style={{ borderColor: `${accentHex}38` }}
                  initial={{ rotateY: 90, opacity: 0.9 }}
                  animate={{ rotateY: [90, 0, -90], opacity: [0.9, 1, 0] }}
                  transition={{
                    duration: 0.54,
                    delay: col * 0.032,
                    times: [0, 0.46, 1],
                    ease: [0.16, 1, 0.3, 1],
                  }}
                />
              ))}
            </div>
          )}

          {/* 4. PROJECTS — Electric Violet 3D Diagonal Blade Sweep */}
          {transitionStyle === 'blade' && (
            <motion.div
              className="absolute -inset-y-24 -left-1/4 w-[160vw] bg-[#FFFFFF] border-r-2 preserve-3d shadow-2xl"
              style={{
                borderColor: accentHex,
                transformOrigin: 'center',
              }}
              initial={{ x: '-110%', skewX: -14, rotateY: 18 }}
              animate={{ x: ['-110%', '0%', '115%'], skewX: -14, rotateY: [18, 0, -18] }}
              transition={{ duration: 0.56, times: [0, 0.48, 1], ease: [0.16, 1, 0.3, 1] }}
            />
          )}

          {/* 5. CONTACT — Rose Coral 3D Horizon Portal */}
          {transitionStyle === 'horizon' && (
            <>
              <motion.div
                className="absolute inset-0 bg-[#F8FAFC] preserve-3d"
                initial={{ scaleY: 0.02, rotateX: 35, opacity: 0.95 }}
                animate={{
                  scaleY: [0.02, 1, 0.02],
                  rotateX: [35, 0, -35],
                  opacity: [0.95, 0.98, 0],
                }}
                transition={{ duration: 0.56, times: [0, 0.46, 1], ease: [0.16, 1, 0.3, 1] }}
              />
              <motion.div
                className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2"
                style={{ backgroundColor: accentHex }}
                initial={{ scaleX: 0, opacity: 1 }}
                animate={{ scaleX: [0, 1, 1], opacity: [1, 1, 0] }}
                transition={{ duration: 0.52, ease: [0.16, 1, 0.3, 1] }}
              />
            </>
          )}

          {/* Crisp Centered 3D Chapter Flash Badge */}
          {transitionStyle !== 'lamp-bloom' && (
            <motion.div
              className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 preserve-3d"
              initial={{ opacity: 0, scale: 0.9, y: 16, rotateX: 24 }}
              animate={{
                opacity: [0, 1, 0],
                scale: [0.9, 1, 1.06],
                y: [16, 0, -14],
                rotateX: [24, 0, -20],
              }}
              transition={{
                duration: 0.54,
                times: [0, 0.45, 1],
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              <div
                className="mb-3 h-10 w-10 rounded-xl border-2 bg-white rotate-45 shadow-md"
                style={{
                  borderColor: accentHex,
                  boxShadow: `0 8px 24px ${accentSoft}`,
                }}
              />
              <span
                className="font-mono-tabular text-xs font-semibold tracking-[0.2em] uppercase"
                style={{ color: accentText }}
              >
                {titleText}
              </span>
              <span className="mt-1.5 text-[11px] font-medium text-[#475569]">
                {subLabel}
              </span>
            </motion.div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
