import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Grid2x2, RotateCcw } from 'lucide-react';

interface PixelPortraitProps {
  src: string;
  alt: string;
  accentHex?: string;
  className?: string;
}

interface GridCellCache {
  cols: number;
  rows: number;
  cellSize: number;
  colors: Uint8ClampedArray;
  seeds: Float32Array;
  ripple: Float32Array;
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [245, 166, 35];
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return [
    Number.isFinite(r) ? r : 245,
    Number.isFinite(g) ? g : 166,
    Number.isFinite(b) ? b : 35,
  ];
}

/**
 * Draws the source image onto a target 2D context using the exact same framing
 * as CSS `object-cover object-[44%_22%] scale-[1.22] origin-[46%_20%]`.
 */
function drawAlignedPortrait(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  width: number,
  height: number
) {
  const natW = img.naturalWidth || 1;
  const natH = img.naturalHeight || 1;

  const coverScale = Math.max(width / natW, height / natH);
  const rw = natW * coverScale;
  const rh = natH * coverScale;
  const offsetX = (width - rw) * 0.52;
  const offsetY = (height - rh) * 0.22;

  const originX = width * 0.52;
  const originY = height * 0.24;

  ctx.save();
  ctx.fillStyle = '#F1F5F9';
  ctx.fillRect(0, 0, width, height);
  ctx.translate(originX, originY);
  ctx.scale(1.06, 1.06);
  ctx.translate(-originX, -originY);
  ctx.drawImage(img, offsetX, offsetY, rw, rh);
  ctx.restore();
}

export const PixelPortrait: React.FC<PixelPortraitProps> = ({
  src,
  alt,
  accentHex = '#F5A623',
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  const [imageLoaded, setImageLoaded] = useState(false);
  const [pixelLocked, setPixelLocked] = useState(false);

  const pixelLockedRef = useRef(pixelLocked);
  pixelLockedRef.current = pixelLocked;

  const accentRgbRef = useRef<[number, number, number]>(parseHexRgb(accentHex));
  accentRgbRef.current = parseHexRgb(accentHex);

  const gridRef = useRef<GridCellCache | null>(null);
  const sizeRef = useRef<{ width: number; height: number; dpr: number }>({
    width: 0,
    height: 0,
    dpr: 1,
  });
  const animStartRef = useRef<number>(0);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: -999,
    y: -999,
    active: false,
  });
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number>(0);

  const buildGridCache = useCallback((width: number, height: number) => {
    const img = imgRef.current;
    if (!img || !img.complete || img.naturalWidth === 0 || width <= 0 || height <= 0) {
      return;
    }

    const cellSize = width < 360 ? 8 : 9;
    const cols = Math.max(1, Math.ceil(width / cellSize));
    const rows = Math.max(1, Math.ceil(height / cellSize));

    const offscreen = document.createElement('canvas');
    offscreen.width = width;
    offscreen.height = height;
    const offCtx = offscreen.getContext('2d', { willReadFrequently: true });
    if (!offCtx) return;

    drawAlignedPortrait(offCtx, img, width, height);

    let pixels: Uint8ClampedArray | null = null;
    try {
      pixels = offCtx.getImageData(0, 0, width, height).data;
    } catch {
      pixels = null;
    }
    if (!pixels) return;

    const total = cols * rows;
    const colors = new Uint8ClampedArray(total * 4);
    const seeds = new Float32Array(total);
    const ripple = new Float32Array(total);

    for (let r = 0; r < rows; r++) {
      const sy = Math.min(height - 1, Math.floor(r * cellSize + cellSize * 0.5));
      for (let c = 0; c < cols; c++) {
        const sx = Math.min(width - 1, Math.floor(c * cellSize + cellSize * 0.5));
        const idx = r * cols + c;
        const pIdx = (sy * width + sx) * 4;

        colors[idx * 4] = pixels[pIdx];
        colors[idx * 4 + 1] = pixels[pIdx + 1];
        colors[idx * 4 + 2] = pixels[pIdx + 2];
        colors[idx * 4 + 3] = pixels[pIdx + 3];

        const h = Math.sin(c * 12.9898 + r * 78.233) * 43758.5453;
        seeds[idx] = h - Math.floor(h);
      }
    }

    gridRef.current = { cols, rows, cellSize, colors, seeds, ripple };
  }, []);

  const ensureLoopRunning = useCallback(() => {
    if (rafRef.current !== null) return;
    lastFrameRef.current = performance.now();

    const REVEAL_DURATION = 1550;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameRef.current) / 1000));
      lastFrameRef.current = now;

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      const { width, height, dpr } = sizeRef.current;
      const grid = gridRef.current;

      if (!canvas || !ctx || !grid || width <= 0 || height <= 0) {
        rafRef.current = null;
        return;
      }

      const [accentR, accentG, accentB] = accentRgbRef.current;
      const elapsed = now - animStartRef.current;
      const revealProgress = Math.min(1, elapsed / REVEAL_DURATION);
      const isRevealing = revealProgress < 1;
      const locked = pixelLockedRef.current;

      const { cols, rows, cellSize, colors, seeds, ripple } = grid;
      const ptr = pointerRef.current;
      const rippleRadius = Math.max(64, width * 0.19);
      let anyActiveRipple = false;

      if (ptr.active) {
        const minC = Math.max(0, Math.floor((ptr.x - rippleRadius) / cellSize));
        const maxC = Math.min(cols - 1, Math.ceil((ptr.x + rippleRadius) / cellSize));
        const minR = Math.max(0, Math.floor((ptr.y - rippleRadius) / cellSize));
        const maxR = Math.min(rows - 1, Math.ceil((ptr.y + rippleRadius) / cellSize));

        for (let r = minR; r <= maxR; r++) {
          const cy = r * cellSize + cellSize * 0.5;
          const dy = cy - ptr.y;
          for (let c = minC; c <= maxC; c++) {
            const cx = c * cellSize + cellSize * 0.5;
            const dx = cx - ptr.x;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < rippleRadius) {
              const strength = Math.pow(1 - dist / rippleRadius, 1.35);
              const idx = r * cols + c;
              if (strength > ripple[idx]) {
                ripple[idx] = strength;
              }
            }
          }
        }
      }

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const timeSec = now * 0.001;
      const centerCol = cols * 0.52;
      const centerRow = rows * 0.3;
      const maxDiag = Math.sqrt(cols * cols + rows * rows);

      for (let r = 0; r < rows; r++) {
        const py = r * cellSize;
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          const px = c * cellSize;

          if (ripple[idx] > 0.004) {
            ripple[idx] = Math.max(0, ripple[idx] - dt * 1.45);
            anyActiveRipple = true;
          } else {
            ripple[idx] = 0;
          }

          const rip = ripple[idx];
          const seed = seeds[idx];
          const cr = colors[idx * 4];
          const cg = colors[idx * 4 + 1];
          const cb = colors[idx * 4 + 2];

          if (isRevealing) {
            const dr = r - centerRow;
            const dc = c - centerCol;
            const radial = Math.sqrt(dr * dr + dc * dc) / (maxDiag * 0.72);
            const cellStart = radial * 0.48 + seed * 0.24;
            const localT = (revealProgress - cellStart) / 0.28;

            if (localT < 0) {
              const glint = seed > 0.965 ? 0.16 : 0.04;
              ctx.fillStyle = `rgb(${Math.round(241 - (241 - accentR) * glint)}, ${Math.round(245 - (245 - accentG) * glint)}, ${Math.round(249 - (249 - accentB) * glint)})`;
              ctx.fillRect(px, py, cellSize - 0.8, cellSize - 0.8);
            } else if (localT < 0.42) {
              const flash = 1 - localT / 0.42;
              const mixR = Math.round(cr * (1 - flash * 0.42) + accentR * (flash * 0.42));
              const mixG = Math.round(cg * (1 - flash * 0.42) + accentG * (flash * 0.42));
              const mixB = Math.round(cb * (1 - flash * 0.42) + accentB * (flash * 0.42));
              ctx.fillStyle = `rgb(${mixR},${mixG},${mixB})`;
              ctx.fillRect(px, py, cellSize - 0.8, cellSize - 0.8);
            } else if (localT < 1) {
              const alpha = locked ? 1 : 1 - (localT - 0.42) / 0.58;
              ctx.fillStyle = `rgba(${cr},${cg},${cb},${alpha.toFixed(3)})`;
              ctx.fillRect(
                px,
                py,
                cellSize - (locked ? 0.9 : 0.4),
                cellSize - (locked ? 0.9 : 0.4)
              );
            } else if (locked) {
              ctx.fillStyle = `rgb(${cr},${cg},${cb})`;
              ctx.fillRect(px, py, cellSize - 0.9, cellSize - 0.9);
            }
          } else if (locked) {
            const shimmer = Math.sin(timeSec * 2.2 + seed * 18.0) > 0.985 ? 0.22 : 0;
            const boost = Math.min(0.45, rip * 0.32 + shimmer);
            const mr = Math.min(255, Math.round(cr + (accentR - cr) * boost));
            const mg = Math.min(255, Math.round(cg + (accentG - cg) * boost));
            const mb = Math.min(255, Math.round(cb + (accentB - cb) * boost));
            const inset = rip > 0.15 ? 1.4 : 0.9;
            ctx.fillStyle = `rgb(${mr},${mg},${mb})`;
            ctx.fillRect(px, py, Math.max(2, cellSize - inset), Math.max(2, cellSize - inset));
          } else if (rip > 0.02) {
            const flash = rip * 0.24 * (0.4 + seed * 0.6);
            const mr = Math.min(255, Math.round(cr + (accentR - cr) * flash));
            const mg = Math.min(255, Math.round(cg + (accentG - cg) * flash));
            const mb = Math.min(255, Math.round(cb + (accentB - cb) * flash));
            ctx.fillStyle = `rgba(${mr},${mg},${mb},${Math.min(0.96, rip * 1.15).toFixed(3)})`;
            ctx.fillRect(px, py, cellSize - 1.1, cellSize - 1.1);
          }
        }
      }

      ctx.restore();

      if (isRevealing || locked || ptr.active || anyActiveRipple) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  }, []);

  // Measure container, rebuild grid cache, and start initial reveal when loaded
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width));
      const height = Math.max(1, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      sizeRef.current = { width, height, dpr };
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);

      if (imageLoaded) {
        buildGridCache(width, height);
        ensureLoopRunning();
      }
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(container);
    return () => ro.disconnect();
  }, [imageLoaded, buildGridCache, ensureLoopRunning]);

  // Handle already-cached images where onLoad may have fired prior to effect binding
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setImageLoaded(true);
    }
  }, [src]);

  // Kick off initial materialize reveal once image is loaded
  useEffect(() => {
    if (!imageLoaded) return;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    animStartRef.current = prefersReducedMotion ? performance.now() - 5000 : performance.now();
    ensureLoopRunning();

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [imageLoaded, ensureLoopRunning]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    pointerRef.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    };
    ensureLoopRunning();
  };

  const handlePointerLeave = () => {
    pointerRef.current.active = false;
  };

  const handleReplay = (e: React.MouseEvent) => {
    e.stopPropagation();
    animStartRef.current = performance.now();
    ensureLoopRunning();
  };

  const handleTogglePixel = (e: React.MouseEvent) => {
    e.stopPropagation();
    const next = !pixelLockedRef.current;
    pixelLockedRef.current = next;
    setPixelLocked(next);
    ensureLoopRunning();
  };

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerDown={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerCancel={handlePointerLeave}
      className={`group relative overflow-hidden ${className}`}
    >
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        onLoad={() => setImageLoaded(true)}
        className="h-full w-full object-cover object-[52%_22%] scale-[1.06] origin-[52%_24%] select-none"
        draggable={false}
      />

      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      <div className="absolute right-3.5 top-3.5 z-20 flex items-center gap-1.5">
        <button
          type="button"
          onClick={handleTogglePixel}
          aria-pressed={pixelLocked}
          aria-label={pixelLocked ? 'Switch to sharp portrait' : 'Switch to pixel mosaic mode'}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white/95 px-2.5 py-1.5 font-mono-tabular text-[11px] font-medium text-slate-700 shadow-sm transition-colors hover:border-slate-300 hover:text-slate-950"
          style={pixelLocked ? { borderColor: accentHex, color: accentHex } : undefined}
        >
          <Grid2x2 className="h-3.5 w-3.5" />
          <span>{pixelLocked ? 'Pixel On' : 'Pixel Mode'}</span>
        </button>

        <button
          type="button"
          onClick={handleReplay}
          aria-label="Replay pixel portrait animation"
          title="Replay pixel animation"
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white/95 text-slate-600 shadow-sm transition-colors hover:border-slate-300 hover:text-slate-950"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
