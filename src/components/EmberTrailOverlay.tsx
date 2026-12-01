import React, { useCallback, useEffect, useRef } from 'react';

interface EmberSlot {
  active: boolean;
  x: number;
  y: number;
  tailX: number;
  tailY: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
  phase: number;
  warmth: number; // 0..1 blend between bright filament cream & deep lamp amber
}

const POOL_SIZE = 240;

function createGlowSprite(size: number, innerHex: string, midHex: string, outerRgba: string): HTMLCanvasElement {
  const sprite = document.createElement('canvas');
  sprite.width = size;
  sprite.height = size;
  const ctx = sprite.getContext('2d');
  if (!ctx) return sprite;

  const half = size * 0.5;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, innerHex);
  grad.addColorStop(0.28, midHex);
  grad.addColorStop(0.65, outerRgba);
  grad.addColorStop(1, 'rgba(124, 58, 237, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return sprite;
}

export interface EmberTrailController {
  registerCard: (id: string, el: HTMLElement | null) => void;
}

interface EmberTrailOverlayProps {
  onControllerReady: (controller: EmberTrailController) => void;
  filterKey: string;
}

export const EmberTrailOverlay: React.FC<EmberTrailOverlayProps> = ({
  onControllerReady,
  filterKey,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cardsRef = useRef<Map<string, HTMLElement>>(new Map());
  const enteredSetRef = useRef<Set<string>>(new Set());
  const observerRef = useRef<IntersectionObserver | null>(null);
  const poolRef = useRef<EmberSlot[]>(
    Array.from({ length: POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      tailX: 0,
      tailY: 0,
      vx: 0,
      vy: 0,
      radius: 2,
      life: 0,
      maxLife: 1,
      phase: 0,
      warmth: 0.5,
    }))
  );
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number>(0);
  const lastScrollYRef = useRef<number>(typeof window !== 'undefined' ? window.scrollY : 0);
  const scrollVelocityRef = useRef<number>(0);
  const spritesRef = useRef<{ core: HTMLCanvasElement; amber: HTMLCanvasElement } | null>(null);
  const reducedMotionRef = useRef<boolean>(false);

  const ensureLoop = useCallback(() => {
    if (reducedMotionRef.current || rafRef.current !== null) return;
    lastFrameRef.current = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameRef.current) / 1000));
      lastFrameRef.current = now;

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      const sprites = spritesRef.current;

      if (!canvas || !ctx || !sprites) {
        rafRef.current = null;
        return;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = window.innerWidth;
      const height = window.innerHeight;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'source-over';

      // Decay scroll inertia gently
      scrollVelocityRef.current *= Math.pow(0.04, dt);
      const scrollNudge = Math.max(-180, Math.min(180, scrollVelocityRef.current)) * 0.28;

      const pool = poolRef.current;
      let activeCount = 0;

      for (let i = 0; i < POOL_SIZE; i++) {
        const p = pool[i];
        if (!p.active) continue;

        p.life += dt;
        if (p.life >= p.maxLife) {
          p.active = false;
          continue;
        }

        activeCount++;
        const progress = p.life / p.maxLife;

        // Smooth fade-in then long ember fade-out
        const fadeIn = Math.min(1, progress / 0.14);
        const fadeOut = Math.pow(1 - progress, 1.65);
        const twinkle = 0.78 + 0.22 * Math.sin(now * 0.007 + p.phase * 12);
        const alpha = fadeIn * fadeOut * twinkle * 0.72;

        p.tailX = p.x;
        p.tailY = p.y;

        // Gentle organic rising drift + horizontal curl + scroll trail coupling
        const curlX = Math.sin(p.life * 2.8 + p.phase * 6.283) * 14;
        p.x += (p.vx + curlX) * dt;
        p.y += (p.vy - scrollNudge) * dt;
        p.vy -= 12 * dt; // subtle thermal lift

        // Tapered ember streak
        const dx = p.x - p.tailX;
        const dy = p.y - p.tailY;
        const streakLen = Math.hypot(dx, dy);
        if (streakLen > 0.25) {
          const tx = p.x - dx * 2.4;
          const ty = p.y - dy * 2.4;
          const grad = ctx.createLinearGradient(tx, ty, p.x, p.y);
          grad.addColorStop(0, 'rgba(124, 58, 237, 0)');
          grad.addColorStop(
            1,
            p.warmth > 0.55
              ? `rgba(124, 58, 237, ${(alpha * 0.45).toFixed(3)})`
              : `rgba(217, 119, 6, ${(alpha * 0.4).toFixed(3)})`
          );
          ctx.strokeStyle = grad;
          ctx.lineWidth = Math.max(0.8, p.radius * 0.45);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        }

        // Soft glowing ember sprite
        const sprite = p.warmth > 0.55 ? sprites.core : sprites.amber;
        const drawSize = p.radius * (3.6 + (1 - progress) * 1.4);
        ctx.globalAlpha = alpha;
        ctx.drawImage(sprite, p.x - drawSize * 0.5, p.y - drawSize * 0.5, drawSize, drawSize);
      }

      ctx.restore();

      if (activeCount > 0) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(step);
  }, []);

  const spawnEmbersFromRect = useCallback(
    (rect: DOMRect, count: number, scrollBiasY = 0) => {
      if (reducedMotionRef.current) return;
      if (rect.width <= 0 || rect.height <= 0) return;

      const pool = poolRef.current;
      let spawned = 0;

      for (let i = 0; i < POOL_SIZE && spawned < count; i++) {
        const slot = pool[i];
        if (slot.active) continue;

        // Distribute embers gracefully along the card's perimeter & top/corner glow rim
        const edgeChoice = Math.random();
        let sx = rect.left;
        let sy = rect.top;

        if (edgeChoice < 0.52) {
          // Top edge rim (feels like rising heat from warm card rim)
          sx = rect.left + Math.random() * rect.width;
          sy = rect.top + (Math.random() - 0.5) * 10;
        } else if (edgeChoice < 0.78) {
          // Left & right upper edges
          sx = Math.random() < 0.5 ? rect.left + Math.random() * 8 : rect.right - Math.random() * 8;
          sy = rect.top + Math.random() * (rect.height * 0.75);
        } else {
          // Soft bottom corners as card slides upward on scroll
          sx = rect.left + Math.random() * rect.width;
          sy = rect.bottom - Math.random() * 14;
        }

        const dirSign = sx < rect.left + rect.width * 0.5 ? -1 : 1;
        slot.active = true;
        slot.x = sx;
        slot.y = sy;
        slot.tailX = sx;
        slot.tailY = sy;
        slot.vx = dirSign * (4 + Math.random() * 14) + (Math.random() - 0.5) * 12;
        slot.vy = -(22 + Math.random() * 34) - Math.min(28, Math.abs(scrollBiasY) * 0.15);
        slot.radius = 1.6 + Math.random() * 2.4;
        slot.life = 0;
        slot.maxLife = 0.85 + Math.random() * 0.95;
        slot.phase = Math.random();
        slot.warmth = Math.random();
        spawned++;
      }

      if (spawned > 0) {
        ensureLoop();
      }
    },
    [ensureLoop]
  );

  // Initialize canvas sizing, sprites, intersection observer, and scroll listener
  useEffect(() => {
    reducedMotionRef.current =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotionRef.current) return;

    spritesRef.current = {
      core: createGlowSprite(40, 'rgba(109, 40, 217, 0.78)', 'rgba(124, 58, 237, 0.42)', 'rgba(124, 58, 237, 0.12)'),
      amber: createGlowSprite(40, 'rgba(217, 119, 6, 0.72)', 'rgba(245, 158, 11, 0.38)', 'rgba(217, 119, 6, 0.1)'),
    };

    const resizeCanvas = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = (entry.target as HTMLElement).dataset.emberId;
          if (!id) continue;

          if (entry.isIntersecting) {
            if (!enteredSetRef.current.has(id)) {
              enteredSetRef.current.add(id);
              spawnEmbersFromRect(entry.boundingClientRect, 18, scrollVelocityRef.current);
            }
          } else {
            // Allow re-emitting a soft burst if the card scrolls completely out and re-enters later
            enteredSetRef.current.delete(id);
          }
        }
      },
      { threshold: 0.16 }
    );

    observerRef.current = observer;
    cardsRef.current.forEach((el) => observer.observe(el));

    // Scroll trail wake: shed delicate embers from visible cards while scrolling
    let lastWakeEmit = 0;
    const handleScroll = () => {
      const currentY = window.scrollY;
      const deltaY = currentY - lastScrollYRef.current;
      lastScrollYRef.current = currentY;
      scrollVelocityRef.current = deltaY * 6;

      const now = performance.now();
      if (Math.abs(deltaY) < 2 || now - lastWakeEmit < 55) return;
      lastWakeEmit = now;

      const vh = window.innerHeight;
      cardsRef.current.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.bottom > 40 && rect.top < vh - 40) {
          spawnEmbersFromRect(rect, 2, deltaY);
        }
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      window.removeEventListener('scroll', handleScroll);
      observer.disconnect();
      observerRef.current = null;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [spawnEmbersFromRect]);

  // Reset emitted tracking when category filter changes so newly arranged cards shimmer smoothly
  useEffect(() => {
    enteredSetRef.current.clear();
    const timer = window.setTimeout(() => {
      const vh = window.innerHeight;
      cardsRef.current.forEach((el, id) => {
        const rect = el.getBoundingClientRect();
        if (rect.bottom > 0 && rect.top < vh) {
          enteredSetRef.current.add(id);
          spawnEmbersFromRect(rect, 12, 0);
        }
      });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [filterKey, spawnEmbersFromRect]);

  const registerCard = useCallback((id: string, el: HTMLElement | null) => {
    const prev = cardsRef.current.get(id) ?? null;
    if (prev === el) return;

    if (prev && observerRef.current) {
      observerRef.current.unobserve(prev);
    }

    if (el) {
      el.dataset.emberId = id;
      cardsRef.current.set(id, el);
      if (observerRef.current) {
        observerRef.current.observe(el);
      }
    } else {
      cardsRef.current.delete(id);
      enteredSetRef.current.delete(id);
    }
  }, []);

  useEffect(() => {
    onControllerReady({ registerCard });
  }, [onControllerReady, registerCard]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20 h-full w-full"
    />
  );
};
