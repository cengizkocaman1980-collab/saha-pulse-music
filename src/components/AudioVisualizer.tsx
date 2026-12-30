import { useEffect, useRef } from 'react';

interface Props {
  getAnalyser: () => AnalyserNode | null;
  isPlaying: boolean;
  className?: string;
}

const BAR_COUNT = 30;

function parseHexColor(input: string): [number, number, number] | null {
  const clean = input.trim();
  if (/^#[0-9a-f]{6}$/i.test(clean)) {
    return [
      parseInt(clean.slice(1, 3), 16),
      parseInt(clean.slice(3, 5), 16),
      parseInt(clean.slice(5, 7), 16),
    ];
  }
  return null;
}

function lum([r, g, b]: [number, number, number]): number {
  const lin = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

export default function AudioVisualizer({
  getAnalyser,
  isPlaying,
  className = '',
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const smoothLevelsRef = useRef<number[]>(new Array(BAR_COUNT).fill(0));
  const freqDataRef = useRef<Uint8Array<ArrayBuffer> | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId: number | null = null;
    let active = true;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      if (w <= 0 || h <= 0) return;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const draw = () => {
      if (!active) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.width / dpr;
      const height = canvas.height / dpr;
      if (width <= 0 || height <= 0) {
        rafId = requestAnimationFrame(draw);
        return;
      }

      ctx.clearRect(0, 0, width, height);

      // Read live inline CSS theme colors (zero forced style recalc on 60fps loop!)
      const rootEl = document.documentElement;
      const activeColor = rootEl.style.getPropertyValue('--sp-active').trim() || '#00d4ff';
      const musicBgColor = rootEl.style.getPropertyValue('--sp-music-bg').trim() || '#6b7688';
      const is2d = rootEl.dataset.dimension === 'modern';

      const bgRgb = parseHexColor(musicBgColor);
      const actRgb = parseHexColor(activeColor);
      let barColor = activeColor;
      let glowColor = activeColor;

      // Ensure crisp contrast if --sp-active is very close to --sp-music-bg
      if (bgRgb && actRgb) {
        const bgL = lum(bgRgb);
        const actL = lum(actRgb);
        if (Math.abs(bgL - actL) < 0.16) {
          barColor = bgL > 0.5 ? '#0f172a' : '#f8fafc';
          glowColor = barColor;
        }
      }

      const analyser = isPlaying ? getAnalyser() : null;
      let bins: Uint8Array<ArrayBuffer> | null = null;
      if (analyser) {
        if (!freqDataRef.current || freqDataRef.current.length !== analyser.frequencyBinCount) {
          freqDataRef.current = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
        }
        analyser.getByteFrequencyData(freqDataRef.current);
        bins = freqDataRef.current;
      }

      const smooth = smoothLevelsRef.current;
      let maxEnergy = 0;

      // Symmetric frequency mapping: strong bass near center, crisp highs outward
      const half = BAR_COUNT / 2;
      for (let i = 0; i < BAR_COUNT; i++) {
        const distFromCenter = Math.abs(i - (half - 0.5)) / half; // 0 (center) .. 1 (edge)
        let target = 0;
        if (isPlaying && bins) {
          const binIdx = Math.min(
            bins.length - 1,
            Math.floor(Math.pow(distFromCenter, 1.35) * (bins.length * 0.72))
          );
          const raw = bins[binIdx] / 255;
          // Gentle bass lift & high-end sparkle
          target = Math.min(1, raw * (1.12 - distFromCenter * 0.18));
        }
        const rate = target > smooth[i] ? 0.34 : 0.12;
        smooth[i] = smooth[i] + (target - smooth[i]) * rate;
        if (smooth[i] < 0.004) smooth[i] = 0;
        if (smooth[i] > maxEnergy) maxEnergy = smooth[i];
      }

      const cy = height / 2;
      const sidePad = Math.max(18, width * 0.09);
      const drawW = Math.max(40, width - sidePad * 2);
      const gap = Math.max(2.5, Math.min(5, drawW / (BAR_COUNT * 2.8)));
      const barW = Math.max(2.5, (drawW - gap * (BAR_COUNT - 1)) / BAR_COUNT);
      const maxBarH = Math.min(height * 0.66, 175);

      ctx.save();
      if (!is2d) {
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = isPlaying ? 12 : 4;
      }

      // Draw calm subtle center baseline
      ctx.globalAlpha = isPlaying ? 0.34 : 0.45;
      ctx.fillStyle = barColor;
      ctx.beginPath();
      ctx.roundRect(sidePad, cy - 1.25, drawW, 2.5, 999);
      ctx.fill();

      // Draw symmetric rounded live frequency bars
      ctx.globalAlpha = isPlaying ? 0.94 : 0.55;
      for (let i = 0; i < BAR_COUNT; i++) {
        const level = smooth[i];
        const barH = Math.max(3, level * maxBarH);
        const x = sidePad + i * (barW + gap);
        const y = cy - barH / 2;
        ctx.fillStyle = barColor;
        ctx.beginPath();
        ctx.roundRect(x, y, barW, barH, 999);
        ctx.fill();
      }
      ctx.restore();

      // Keep running only while tab visible AND (playing OR bars smoothly decaying to rest)
      if (!document.hidden && (isPlaying || maxEnergy > 0.008)) {
        rafId = requestAnimationFrame(draw);
      } else {
        rafId = null;
      }
    };

    const onVisibility = () => {
      if (document.hidden) {
        if (rafId != null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      } else if (isPlaying && rafId == null && active) {
        rafId = requestAnimationFrame(draw);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    rafId = requestAnimationFrame(draw);

    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onVisibility);
      ro.disconnect();
      if (rafId != null) cancelAnimationFrame(rafId);
    };
  }, [getAnalyser, isPlaying]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none block h-full w-full ${className}`}
    />
  );
}
