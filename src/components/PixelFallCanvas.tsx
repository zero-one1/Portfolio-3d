import React, { useEffect, useRef } from 'react';

interface PixelParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  sway: number;
  color: string;
  column: number;
}

const COLORS = ['#D97706', '#F59E0B', '#64748B', '#A78BFA'];
const CELL_SIZE = 6;
const MAX_PARTICLES = 420;

export const PixelFallCanvas: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!container || !canvas || !context) {
      console.error('Unable to initialize the About pixel particle canvas.');
      return;
    }
    const canvasContext = context;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const dimensions = { width: 0, height: 0, dpr: 1 };
    const falling: PixelParticle[] = [];
    const settled: PixelParticle[] = [];
    let pileHeights = new Uint16Array(0);
    let isVisible = false;
    let hasEntered = false;
    let frameId = 0;
    let lastFrameTime = 0;
    let spawnAccumulator = 0;
    let isDisposed = false;

    const scheduleFrame = () => {
      if (!frameId && isVisible && !isDisposed) {
        frameId = window.requestAnimationFrame(drawFrame);
      }
    };

    const releaseSettledParticle = () => {
      if (!pileHeights.length) return false;
      const start = Math.floor(Math.random() * pileHeights.length);
      for (let offset = 0; offset < pileHeights.length; offset += 1) {
        const column = (start + offset) % pileHeights.length;
        if (!pileHeights[column]) continue;
        for (let index = settled.length - 1; index >= 0; index -= 1) {
          if (settled[index].column === column) {
            settled.splice(index, 1);
            pileHeights[column] -= 1;
            return true;
          }
        }
      }
      return false;
    };

    const spawnParticle = () => {
      const { width } = dimensions;
      if (!width) return;
      if (falling.length + settled.length >= MAX_PARTICLES && !releaseSettledParticle()) return;
      const stream = Math.floor(Math.random() * 3);
      const streamCenter = width * (0.2 + stream * 0.3);
      const size = 2 + Math.floor(Math.random() * 3);
      falling.push({
        x: streamCenter + (Math.random() - 0.5) * width * 0.08,
        y: -size,
        vx: (Math.random() - 0.5) * 24,
        vy: 24 + Math.random() * 32,
        size,
        sway: Math.random() * Math.PI * 2,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        column: -1,
      });
    };

    function drawFrame(now: number) {
      frameId = 0;
      if (isDisposed || !isVisible || !dimensions.width || !dimensions.height) return;

      const delta = Math.min(0.04, Math.max(0.001, (now - (lastFrameTime || now)) / 1000));
      lastFrameTime = now;
      const { width, height, dpr } = dimensions;

      if (falling.length + settled.length < MAX_PARTICLES) {
        spawnAccumulator += delta * 42;
        while (spawnAccumulator >= 1) {
          spawnParticle();
          spawnAccumulator -= 1;
        }
      }

      canvasContext.setTransform(dpr, 0, 0, dpr, 0, 0);
      canvasContext.clearRect(0, 0, width, height);
      for (const particle of settled) {
        canvasContext.fillStyle = particle.color;
        canvasContext.fillRect(particle.x, particle.y, particle.size, particle.size);
      }

      for (let index = falling.length - 1; index >= 0; index -= 1) {
        const particle = falling[index];
        particle.vy += 210 * delta;
        particle.x +=
          particle.vx * delta +
          Math.sin(now / 310 + particle.sway) * 12 * delta;
        particle.y += particle.vy * delta;

        const column = Math.max(
          0,
          Math.min(pileHeights.length - 1, Math.floor(particle.x / CELL_SIZE)),
        );
        const landingY = height - 3 - pileHeights[column] * CELL_SIZE;
        if (particle.y + particle.size >= landingY) {
          particle.y = landingY - particle.size;
          particle.column = column;
          pileHeights[column] += 1;
          settled.push(particle);
          falling.splice(index, 1);
        } else {
          canvasContext.fillStyle = particle.color;
          canvasContext.fillRect(particle.x, particle.y, particle.size, particle.size);
        }
      }

      scheduleFrame();
    }

    const resizeObserver = new ResizeObserver(() => {
      const bounds = container.getBoundingClientRect();
      dimensions.width = Math.max(1, bounds.width);
      dimensions.height = Math.max(1, bounds.height);
      dimensions.dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(dimensions.width * dimensions.dpr);
      canvas.height = Math.round(dimensions.height * dimensions.dpr);
      pileHeights = new Uint16Array(Math.ceil(dimensions.width / CELL_SIZE));
      falling.length = 0;
      settled.length = 0;
      scheduleFrame();
    });

    const intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        const entering = entry.isIntersecting && !isVisible;
        isVisible = entry.isIntersecting;
        if (isVisible) {
          if (entering && hasEntered) {
            falling.length = 0;
            settled.length = 0;
            pileHeights.fill(0);
            spawnAccumulator = 12;
            lastFrameTime = 0;
          }
          if (!hasEntered) {
            spawnAccumulator = 12;
            hasEntered = true;
          }
          scheduleFrame();
        }
      },
      { threshold: 0.05 },
    );

    resizeObserver.observe(container);
    intersectionObserver.observe(container);
    return () => {
      isDisposed = true;
      window.cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
    };
  }, []);

  return (
    <div ref={containerRef} className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
};
