import React, { useEffect, useRef } from 'react';
import './DitherVeil.css';

type DitherPattern = 'floyd' | 'ordered';
type DitherFit = 'contain' | 'cover';

interface DitherVeilProps {
  src: string;
  pattern?: DitherPattern;
  pixelSize?: number;
  inkColor?: string;
  paperColor?: string;
  revealRadius?: number;
  softness?: number;
  linger?: number;
  fit?: DitherFit;
  imageTopInset?: number;
  rimColor?: string;
  palette?: 'duotone';
  levels?: number;
  contrast?: number;
  brightness?: number;
  rim?: number;
  reverse?: boolean;
  wander?: boolean;
  clickBurst?: boolean;
}

interface Reveal {
  x: number;
  y: number;
  radius: number;
  opacity: number;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

function colorChannels(color: string, context: CanvasRenderingContext2D): [number, number, number] {
  context.fillStyle = '#000000';
  context.fillStyle = color;
  if (context.fillStyle.startsWith('#')) {
    let hex = context.fillStyle.slice(1);
    if (hex.length === 3 || hex.length === 4) {
      hex = hex.slice(0, 3).split('').map((part) => part + part).join('');
    } else if (hex.length === 8) {
      hex = hex.slice(0, 6);
    }
    if (hex.length !== 6) {
      throw new Error(`Unsupported DitherVeil color: ${color}`);
    }
    const value = Number.parseInt(hex, 16);
    return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
  }
  const parsed = context.fillStyle.match(/[\d.]+/g);
  if (!parsed) throw new Error(`Unsupported DitherVeil color: ${color}`);
  return [Number(parsed[0]), Number(parsed[1]), Number(parsed[2])];
}

export default function DitherVeil({
  src,
  pattern = 'floyd',
  pixelSize = 1,
  inkColor = '#120f17',
  paperColor = '#f4f1ea',
  revealRadius = 200,
  softness = 0.6,
  linger = 1,
  fit = 'contain',
  imageTopInset = 0,
  rimColor = '#a78bfa',
  levels = 2,
  contrast = 1.15,
  brightness = 0,
  rim = 0,
  reverse = false,
  wander = false,
  clickBurst = false,
}: DitherVeilProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d', { alpha: false });
    if (!container || !canvas || !context) {
      console.error('Unable to initialize the DitherVeil canvas.');
      return;
    }
    const canvasContext = context;

    const sourceCanvas = document.createElement('canvas');
    const sourceContext = sourceCanvas.getContext('2d', { willReadFrequently: true });
    const ditherCanvas = document.createElement('canvas');
    const ditherContext = ditherCanvas.getContext('2d');
    const revealCanvas = document.createElement('canvas');
    const revealContext = revealCanvas.getContext('2d');
    const maskCanvas = document.createElement('canvas');
    const maskContext = maskCanvas.getContext('2d');
    if (!sourceContext || !ditherContext || !revealContext || !maskContext) {
      console.error('Unable to initialize DitherVeil image buffers.');
      return;
    }
    const overlayContext = revealContext;
    const revealMaskContext = maskContext;

    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.decoding = 'async';
    const pointer = { x: 0, y: 0, active: false };
    const burst = { x: 0, y: 0, startedAt: 0, active: false };
    const colors = { ink: [18, 15, 23] as [number, number, number], paper: [244, 241, 234] as [number, number, number] };
    let width = 0;
    let height = 0;
    let frameId = 0;
    let isDisposed = false;
    let imageLoaded = false;
    let hasImage = false;
    let imageBounds = { x: 0, y: 0, width: 0, height: 0 };

    try {
      colors.ink = colorChannels(inkColor, context);
      colors.paper = colorChannels(paperColor, context);
    } catch (error) {
      console.error('Unable to parse DitherVeil palette colors.', error);
      return;
    }
    const rimChannels = colorChannels(rimColor, context);

    const scheduleFrame = () => {
      if (!frameId && !isDisposed) {
        frameId = window.requestAnimationFrame(renderFrame);
      }
    };

    const drawImageFit = (target: CanvasRenderingContext2D) => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      const topInset = Math.min(height, Math.round(imageTopInset * ratio));
      const availableHeight = Math.max(1, height - topInset);
      const scale =
        fit === 'cover'
          ? Math.max(width / image.naturalWidth, availableHeight / image.naturalHeight)
          : Math.min(width / image.naturalWidth, availableHeight / image.naturalHeight);
      const drawWidth = image.naturalWidth * scale;
      const drawHeight = image.naturalHeight * scale;
      imageBounds = {
        x: (width - drawWidth) / 2,
        y: topInset + (availableHeight - drawHeight) / 2,
        width: drawWidth,
        height: drawHeight,
      };
      target.clearRect(0, 0, width, height);
      target.drawImage(image, imageBounds.x, imageBounds.y, drawWidth, drawHeight);
    };

    const removeConnectedBackdrop = (source: ImageData) => {
      const pixels = source.data;
      const pixelCount = width * height;
      const visited = new Uint8Array(pixelCount);
      const queue = new Uint32Array(pixelCount);
      let queueEnd = 0;

      const enqueueIfBackdrop = (index: number) => {
        if (visited[index]) return;
        const offset = index * 4;
        const red = pixels[offset];
        const green = pixels[offset + 1];
        const blue = pixels[offset + 2];
        if (
          pixels[offset + 3] === 0 ||
          Math.max(red, green, blue) - Math.min(red, green, blue) > 24 ||
          (red + green + blue) / 3 < 160
        ) {
          return;
        }
        visited[index] = 1;
        queue[queueEnd] = index;
        queueEnd += 1;
      };

      const left = Math.max(0, Math.floor(imageBounds.x));
      const top = Math.max(0, Math.floor(imageBounds.y));
      const right = Math.min(width - 1, Math.ceil(imageBounds.x + imageBounds.width) - 1);
      const bottom = Math.min(height - 1, Math.ceil(imageBounds.y + imageBounds.height) - 1);
      for (let x = left; x <= right; x += 1) {
        enqueueIfBackdrop(top * width + x);
        enqueueIfBackdrop(bottom * width + x);
      }
      for (let y = top; y <= bottom; y += 1) {
        enqueueIfBackdrop(y * width + left);
        enqueueIfBackdrop(y * width + right);
      }

      for (let queueStart = 0; queueStart < queueEnd; queueStart += 1) {
        const index = queue[queueStart];
        const x = index % width;
        const y = Math.floor(index / width);
        pixels[index * 4 + 3] = 0;
        if (x > 0) enqueueIfBackdrop(index - 1);
        if (x + 1 < width) enqueueIfBackdrop(index + 1);
        if (y > 0) enqueueIfBackdrop(index - width);
        if (y + 1 < height) enqueueIfBackdrop(index + width);
      }
      sourceContext.putImageData(source, 0, 0);
    };

    const buildDither = () => {
      if (!imageLoaded || !width || !height) return;

      sourceCanvas.width = width;
      sourceCanvas.height = height;
      ditherCanvas.width = width;
      ditherCanvas.height = height;
      revealCanvas.width = width;
      revealCanvas.height = height;
      maskCanvas.width = width;
      maskCanvas.height = height;
      drawImageFit(sourceContext);

      let source: ImageData;
      try {
        source = sourceContext.getImageData(0, 0, width, height);
      } catch (error) {
        console.error('Unable to read the DitherVeil image. Check that the image host allows cross-origin access.', error);
        return;
      }
      removeConnectedBackdrop(source);

      const cellSize = Math.max(
        1,
        Math.ceil(pixelSize),
        Math.ceil(Math.sqrt((width * height) / 650000)),
      );
      const columns = Math.ceil(width / cellSize);
      const rows = Math.ceil(height / cellSize);
      const luminance = new Float32Array(columns * rows);
      const opacity = new Uint8Array(columns * rows);
      const quantizationLevels = Math.max(2, Math.floor(levels));
      const sourceData = source.data;

      for (let y = 0; y < rows; y += 1) {
        for (let x = 0; x < columns; x += 1) {
          const sampleX = Math.min(width - 1, x * cellSize + Math.floor(cellSize / 2));
          const sampleY = Math.min(height - 1, y * cellSize + Math.floor(cellSize / 2));
          const offset = (sampleY * width + sampleX) * 4;
          opacity[y * columns + x] = sourceData[offset + 3];
          let value =
            (0.2126 * sourceData[offset] +
              0.7152 * sourceData[offset + 1] +
              0.0722 * sourceData[offset + 2]) /
            255;
          value = clamp((value - 0.5) * contrast + 0.5 + brightness / 255, 0, 1);
          luminance[y * columns + x] = reverse ? 1 - value : value;
        }
      }

      const imageData = ditherContext.createImageData(columns, rows);
      const output = imageData.data;
      const thresholds = [0, 0.25, 0.5, 0.75];
      for (let y = 0; y < rows; y += 1) {
        for (let x = 0; x < columns; x += 1) {
          const index = y * columns + x;
          const oldValue = clamp(luminance[index], 0, 1);
          let value: number;
          if (pattern === 'floyd') {
            value = Math.round(oldValue * (quantizationLevels - 1)) / (quantizationLevels - 1);
            const error = oldValue - value;
            if (x + 1 < columns) luminance[index + 1] += (error * 7) / 16;
            if (y + 1 < rows) {
              if (x > 0) luminance[index + columns - 1] += (error * 3) / 16;
              luminance[index + columns] += (error * 5) / 16;
              if (x + 1 < columns) luminance[index + columns + 1] += error / 16;
            }
          } else {
            const threshold = thresholds[(x % 2) + ((y % 2) * 2)];
            value = Math.round(oldValue * (quantizationLevels - 1) + threshold) / (quantizationLevels - 1);
            value = clamp(value, 0, 1);
          }
          const colorIndex = index * 4;
          output[colorIndex] = Math.round(colors.ink[0] + (colors.paper[0] - colors.ink[0]) * value);
          output[colorIndex + 1] = Math.round(colors.ink[1] + (colors.paper[1] - colors.ink[1]) * value);
          output[colorIndex + 2] = Math.round(colors.ink[2] + (colors.paper[2] - colors.ink[2]) * value);
          output[colorIndex + 3] = opacity[index];
        }
      }

      const gridCanvas = document.createElement('canvas');
      gridCanvas.width = columns;
      gridCanvas.height = rows;
      const gridContext = gridCanvas.getContext('2d');
      if (!gridContext) {
        console.error('Unable to initialize the DitherVeil pixel grid.');
        return;
      }
      gridContext.putImageData(imageData, 0, 0);
      ditherContext.imageSmoothingEnabled = false;
      ditherContext.drawImage(gridCanvas, 0, 0, width, height);
      hasImage = true;
      scheduleFrame();
    };

    const drawReveal = (reveal: Reveal) => {
      const radius = Math.max(1, reveal.radius);
      const gradient = revealMaskContext.createRadialGradient(reveal.x, reveal.y, 0, reveal.x, reveal.y, radius);
      gradient.addColorStop(0, `rgba(255,255,255,${reveal.opacity})`);
      gradient.addColorStop(clamp(softness, 0, 0.98), `rgba(255,255,255,${reveal.opacity})`);
      gradient.addColorStop(1, 'rgba(255,255,255,0)');
      revealMaskContext.fillStyle = gradient;
      revealMaskContext.fillRect(0, 0, width, height);

      if (rim > 0) {
        canvasContext.beginPath();
        canvasContext.arc(reveal.x, reveal.y, radius, 0, Math.PI * 2);
        canvasContext.strokeStyle = `rgba(${rimChannels.join(',')},${clamp(rim * reveal.opacity, 0, 1)})`;
        canvasContext.lineWidth = Math.max(1, rim * 2);
        canvasContext.stroke();
      }
    };

    function renderFrame(now: number) {
      frameId = 0;
      if (isDisposed || !hasImage) return;

      canvasContext.clearRect(0, 0, width, height);
      canvasContext.drawImage(ditherCanvas, 0, 0);
      revealMaskContext.clearRect(0, 0, width, height);
      const reveals: Reveal[] = [];

      if (pointer.active) {
        reveals.push({ x: pointer.x, y: pointer.y, radius: revealRadius, opacity: 1 });
      } else if (wander) {
        reveals.push({
          x: width * (0.5 + Math.cos(now / 3000) * 0.25),
          y: height * (0.5 + Math.sin(now / 2300) * 0.2),
          radius: revealRadius,
          opacity: 1,
        });
      }

      if (burst.active) {
        const elapsed = now - burst.startedAt;
        const duration = Math.max(500, linger * 1000 + 500);
        if (elapsed < duration) {
          const progress = clamp(elapsed / 500, 0, 1);
          const fade = elapsed <= 500 ? 1 : 1 - (elapsed - 500) / (duration - 500);
          reveals.push({
            x: burst.x,
            y: burst.y,
            radius: revealRadius * (1 + progress * 0.8),
            opacity: fade,
          });
        } else {
          burst.active = false;
        }
      }

      for (const reveal of reveals) drawReveal(reveal);
      if (reveals.length) {
        overlayContext.clearRect(0, 0, width, height);
        overlayContext.drawImage(sourceCanvas, 0, 0);
        overlayContext.globalCompositeOperation = 'destination-in';
        overlayContext.drawImage(maskCanvas, 0, 0);
        overlayContext.globalCompositeOperation = 'source-over';
        canvasContext.drawImage(revealCanvas, 0, 0);
      }

      if (reveals.length || burst.active || wander) scheduleFrame();
    }

    const resizeObserver = new ResizeObserver(() => {
      const bounds = container.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      width = Math.max(1, Math.round(bounds.width * ratio));
      height = Math.max(1, Math.round(bounds.height * ratio));
      canvas.width = width;
      canvas.height = height;
      canvasContext.imageSmoothingEnabled = false;
      buildDither();
    });

    const setPointer = (event: PointerEvent) => {
      const bounds = canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      pointer.x = (event.clientX - bounds.left) * ratio;
      pointer.y = (event.clientY - bounds.top) * ratio;
      pointer.active = true;
      scheduleFrame();
    };
    const clearPointer = () => {
      pointer.active = false;
      scheduleFrame();
    };
    const createBurst = (event: MouseEvent) => {
      if (!clickBurst) return;
      const bounds = canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      burst.x = (event.clientX - bounds.left) * ratio;
      burst.y = (event.clientY - bounds.top) * ratio;
      burst.startedAt = performance.now();
      burst.active = true;
      scheduleFrame();
    };
    const handleImageLoad = () => {
      imageLoaded = true;
      buildDither();
    };
    const handleImageError = () => {
      console.error(`Unable to load the DitherVeil image: ${src}`);
    };

    image.addEventListener('load', handleImageLoad);
    image.addEventListener('error', handleImageError);
    image.src = src;
    resizeObserver.observe(container);
    canvas.addEventListener('pointermove', setPointer);
    canvas.addEventListener('pointerleave', clearPointer);
    canvas.addEventListener('click', createBurst);

    return () => {
      isDisposed = true;
      window.cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      canvas.removeEventListener('pointermove', setPointer);
      canvas.removeEventListener('pointerleave', clearPointer);
      canvas.removeEventListener('click', createBurst);
      image.removeEventListener('load', handleImageLoad);
      image.removeEventListener('error', handleImageError);
    };
  }, [
    brightness,
    clickBurst,
    contrast,
    fit,
    imageTopInset,
    inkColor,
    levels,
    linger,
    paperColor,
    pattern,
    pixelSize,
    revealRadius,
    reverse,
    rim,
    rimColor,
    softness,
    src,
    wander,
  ]);

  return (
    <div ref={containerRef} className="dither-veil" aria-hidden="true">
      <canvas ref={canvasRef} className="dither-veil-canvas" />
    </div>
  );
}
