import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';

interface StudioLightBackgroundProps {
  accentHex: string;
  accentSoft: string;
}

export const StudioLightBackground: React.FC<StudioLightBackgroundProps> = ({
  accentHex,
  accentSoft,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const el = containerRef.current;
    if (!el || shouldReduceMotion) return;

    let targetX = window.innerWidth * 0.68;
    let targetY = window.innerHeight * 0.24;
    let curX = targetX;
    let curY = targetY;
    let rafId = 0;

    const onPointerMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
    };

    const tick = () => {
      curX += (targetX - curX) * 0.08;
      curY += (targetY - curY) * 0.08;
      el.style.setProperty('--spot-x', `${curX.toFixed(1)}px`);
      el.style.setProperty('--spot-y', `${curY.toFixed(1)}px`);
      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    rafId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      cancelAnimationFrame(rafId);
    };
  }, [shouldReduceMotion]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      style={
        {
          '--spot-x': '68vw',
          '--spot-y': '24vh',
        } as React.CSSProperties
      }
    >
      {/* 1. Primary Overhead Daylight Accent Wash */}
      <div
        className="absolute -top-36 right-[-10%] h-[760px] w-[900px] rounded-full transition-all duration-700"
        style={{
          background: `radial-gradient(circle at 60% 35%, ${accentHex}1A 0%, ${accentSoft} 32%, rgba(248,250,252,0) 72%)`,
        }}
      />

      {/* 2. Subtle Warm Daylight Architectural Beam */}
      <div
        className="absolute -top-20 right-[4%] h-[88vh] w-[52vw] min-w-[360px] origin-top transition-all duration-700 opacity-50"
        style={{
          background: `conic-gradient(from 192deg at 72% 0%, transparent 0deg, ${accentHex}0F 18deg, rgba(255,255,255,0.45) 28deg, transparent 48deg)`,
          maskImage: 'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.45) 55%, rgba(0,0,0,0) 100%)',
          WebkitMaskImage:
            'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.45) 55%, rgba(0,0,0,0) 100%)',
        }}
      />

      {/* 3. Subtle Crisp Architectural Drafting Grid */}
      <div
        className="absolute inset-0 opacity-[0.42]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(15,23,42,0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(15,23,42,0.035) 1px, transparent 1px)',
          backgroundSize: '44px 44px',
          maskImage:
            'radial-gradient(65% 56% at 72% 18%, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.28) 52%, rgba(0,0,0,0) 88%)',
          WebkitMaskImage:
            'radial-gradient(65% 56% at 72% 18%, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.28) 52%, rgba(0,0,0,0) 88%)',
        }}
      />

      {/* 4. Secondary Cool Azure Counter-Tint */}
      <div
        className="absolute -bottom-48 -left-32 h-[560px] w-[560px] rounded-full opacity-55"
        style={{
          background:
            'radial-gradient(circle, rgba(37, 99, 235, 0.08) 0%, rgba(248, 250, 252, 0) 70%)',
        }}
      />

      {/* 5. Interactive Cursor Soft Daylight Fill */}
      {!shouldReduceMotion && (
        <div
          className="absolute inset-0 transition-opacity duration-500"
          style={{
            background: `radial-gradient(460px circle at var(--spot-x) var(--spot-y), ${accentHex}0E 0%, rgba(255,255,255,0.35) 35%, transparent 72%)`,
          }}
        />
      )}
    </div>
  );
};
