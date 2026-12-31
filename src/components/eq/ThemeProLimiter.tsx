import { useEffect, useRef } from 'react';
import { getMaxVolumePercent } from '../../lib/equalizer';
import type { EqSettings } from '../../lib/equalizer';
import RotaryKnob from './RotaryKnob';

interface ThemeProLimiterProps {
  settings: EqSettings;
  isLocked: boolean;
  isPlaying: boolean;
  getInputAnalyser: () => AnalyserNode | null;
  getAnalyser: () => AnalyserNode | null;
  getDynamicsReduction: () => { limiterReduction: number; compressorReduction: number };
  onUpdate: (patch: Partial<EqSettings>) => void;
}

const METER_LEDS = 16;

export default function ThemeProLimiter({
  settings,
  isLocked,
  isPlaying,
  getInputAnalyser,
  getAnalyser,
  getDynamicsReduction,
  onUpdate,
}: ThemeProLimiterProps) {
  const maxPct = getMaxVolumePercent(settings.maxBoostDb);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const limLeftRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const limRightRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const compLeftRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const compRightRefs = useRef<Array<HTMLSpanElement | null>>([]);

  // Live gain-reduction & peak LED meters (stops completely when paused)
  useEffect(() => {
    const paintPair = (
      refsL: Array<HTMLSpanElement | null>,
      refsR: Array<HTMLSpanElement | null>,
      levelNorm: number,
      active: boolean
    ) => {
      const lit = active ? Math.round(levelNorm * METER_LEDS) : 0;
      for (let i = 0; i < METER_LEDS; i++) {
        const ratio = i / (METER_LEDS - 1);
        const col = ratio >= 0.8 ? '#ef4444' : ratio >= 0.52 ? '#facc15' : '#22c55e';
        const on = i < lit;
        const lEl = refsL[i];
        const rEl = refsR[i];
        if (lEl) {
          lEl.style.backgroundColor = on ? col : 'rgba(148, 163, 184, 0.18)';
          lEl.style.boxShadow = on ? `0 0 5px ${col}` : 'none';
        }
        if (rEl) {
          rEl.style.backgroundColor = on ? col : 'rgba(148, 163, 184, 0.18)';
          rEl.style.boxShadow = on ? `0 0 5px ${col}` : 'none';
        }
      }
    };

    if (!isPlaying || isLocked) {
      paintPair(limLeftRefs.current, limRightRefs.current, 0, false);
      paintPair(compLeftRefs.current, compRightRefs.current, 0, false);
      return;
    }

    let rafId = 0;
    const outBuf = new Uint8Array(new ArrayBuffer(128));
    let smoothLim = 0;
    let smoothComp = 0;

    const tick = () => {
      const analyser = getAnalyser();
      let rms = 0;
      if (analyser) {
        analyser.getByteTimeDomainData(outBuf);
        let sum = 0;
        for (let i = 0; i < outBuf.length; i++) {
          const v = (outBuf[i] - 128) / 128;
          sum += v * v;
        }
        rms = Math.min(1, Math.sqrt(sum / outBuf.length) * 3.1);
      }
      const { limiterReduction, compressorReduction } = getDynamicsReduction();
      const limGr = Math.min(1, Math.abs(limiterReduction) / 12 + rms * 0.45);
      const compGr = Math.min(1, Math.abs(compressorReduction) / 12 + rms * 0.4);

      smoothLim = limGr > smoothLim ? limGr : smoothLim * 0.8 + limGr * 0.2;
      smoothComp = compGr > smoothComp ? compGr : smoothComp * 0.8 + compGr * 0.2;

      paintPair(
        limLeftRefs.current,
        limRightRefs.current,
        smoothLim,
        settings.limiter
      );
      paintPair(
        compLeftRefs.current,
        compRightRefs.current,
        smoothComp,
        settings.compressorEnabled
      );

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [
    getAnalyser,
    getDynamicsReduction,
    isLocked,
    isPlaying,
    settings.compressorEnabled,
    settings.limiter,
  ]);

  // Split real-time ÖNCE | SONRA oscilloscope Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const drawFlatLine = () => {
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      ctx.clearRect(0, 0, w, h);

      // Center split divider
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(w / 2, 0);
      ctx.lineTo(w / 2, h);
      ctx.stroke();

      // Flat quiet baseline
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(8, h / 2);
      ctx.lineTo(w / 2 - 8, h / 2);
      ctx.moveTo(w / 2 + 8, h / 2);
      ctx.lineTo(w - 8, h / 2);
      ctx.stroke();
    };

    if (!isPlaying || isLocked) {
      drawFlatLine();
      window.addEventListener('resize', resize);
      return () => window.removeEventListener('resize', resize);
    }

    let rafId = 0;
    const inBuf = new Uint8Array(new ArrayBuffer(256));
    const outBuf = new Uint8Array(new ArrayBuffer(256));
    const accent =
      getComputedStyle(document.documentElement).getPropertyValue('--sp-active').trim() ||
      '#22c55e';

    const drawWave = (
      buf: Uint8Array<ArrayBuffer>,
      startX: number,
      width: number,
      h: number,
      color: string
    ) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      const len = buf.length;
      const step = width / Math.max(1, len - 1);
      for (let i = 0; i < len; i++) {
        const v = (buf[i] - 128) / 128;
        const x = startX + i * step;
        const y = h / 2 + v * (h * 0.42);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };

    const tick = () => {
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      ctx.clearRect(0, 0, w, h);

      // Horizontal baseline
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Vertical split
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.34)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(w / 2, 0);
      ctx.lineTo(w / 2, h);
      ctx.stroke();

      const inAn = getInputAnalyser();
      const outAn = getAnalyser();
      if (inAn) inAn.getByteTimeDomainData(inBuf);
      else inBuf.fill(128);
      if (outAn) outAn.getByteTimeDomainData(outBuf);
      else outBuf.fill(128);

      drawWave(inBuf, 6, w / 2 - 12, h, 'rgba(226, 232, 240, 0.78)');
      drawWave(outBuf, w / 2 + 6, w / 2 - 12, h, accent);

      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('resize', resize);
    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(rafId);
      drawFlatLine();
    };
  }, [getAnalyser, getInputAnalyser, isLocked, isPlaying]);

  const quickLevels: Array<{ label: string; pct: number }> = [
    { label: 'Sessiz', pct: 0 },
    { label: '%30', pct: 30 },
    { label: '%60', pct: 60 },
    { label: '%100', pct: 100 },
    { label: '%150', pct: Math.min(150, maxPct) },
    { label: 'Maks', pct: maxPct },
  ];

  const renderModule = (
    title: string,
    enabled: boolean,
    onToggle: () => void,
    threshold: number,
    onThreshold: (db: number) => void,
    knobLabel: string,
    refsL: React.MutableRefObject<Array<HTMLSpanElement | null>>,
    refsR: React.MutableRefObject<Array<HTMLSpanElement | null>>
  ) => {
    const threshPct = (Math.abs(threshold) / 24) * 100; // 0 dB top, -24 dB bottom

    return (
      <div className="sp-console-inset flex min-h-0 flex-1 flex-col items-center justify-between gap-1.5 rounded-2xl px-2.5 py-2">
        {/* Header + Mini Switch */}
        <div className="flex w-full items-center justify-between gap-1">
          <span
            className="truncate text-[11px] font-extrabold tracking-wide"
            style={{ color: 'var(--sp-surface-text)' }}
          >
            {title}
          </span>
          <button
            type="button"
            disabled={isLocked}
            onClick={onToggle}
            role="switch"
            aria-checked={enabled}
            aria-label={`${title} ${enabled ? 'açık' : 'kapalı'}`}
            className={`relative flex h-[20px] w-[36px] flex-shrink-0 items-center rounded-full p-[2px] transition-all active:scale-95 ${
              enabled ? 'sp-eq-switch-on' : 'sp-eq-switch-off'
            }`}
          >
            <span
              className="h-[14px] w-[14px] rounded-full bg-white shadow transition-transform duration-150"
              style={{
                transform: enabled ? 'translateX(16px)' : 'translateX(0px)',
              }}
            />
          </button>
        </div>

        {/* Dual Vertical LED Gain Meter with Threshold Reference Line */}
        <div className="relative flex min-h-[110px] w-full flex-1 items-stretch justify-center gap-2 px-2 py-1">
          <div
            className="flex flex-col justify-between text-right text-[9px] font-bold tabular-nums"
            style={{ color: 'var(--sp-surface-muted)' }}
          >
            <span>0</span>
            <span>-12</span>
            <span>-24</span>
          </div>

          <div className="relative flex flex-1 max-w-[78px] items-stretch gap-1.5">
            <div className="flex flex-1 flex-col-reverse justify-between gap-[2.5px]">
              {Array.from({ length: METER_LEDS }).map((_, i) => (
                <span
                  key={i}
                  ref={(el) => {
                    refsL.current[i] = el;
                  }}
                  className="w-full flex-1 rounded-[2px]"
                  style={{ backgroundColor: 'rgba(148, 163, 184, 0.18)' }}
                />
              ))}
            </div>
            <div className="flex flex-1 flex-col-reverse justify-between gap-[2.5px]">
              {Array.from({ length: METER_LEDS }).map((_, i) => (
                <span
                  key={i}
                  ref={(el) => {
                    refsR.current[i] = el;
                  }}
                  className="w-full flex-1 rounded-[2px]"
                  style={{ backgroundColor: 'rgba(148, 163, 184, 0.18)' }}
                />
              ))}
            </div>

            {/* Bright horizontal threshold line */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-x-1 h-[2.5px] -translate-y-1/2 rounded-full"
              style={{
                top: `${Math.max(2, Math.min(98, threshPct))}%`,
                backgroundColor: enabled ? 'var(--sp-active)' : 'rgba(148,163,184,0.5)',
                boxShadow: enabled ? '0 0 8px var(--sp-active-glow)' : 'none',
              }}
            />
          </div>
        </div>

        {/* Threshold Rotary Knob */}
        <RotaryKnob
          label={knobLabel}
          valueLabel={`${threshold.toFixed(threshold % 1 === 0 ? 0 : 1)} dB`}
          value={threshold}
          min={-24}
          max={0}
          defaultValue={title === 'LİMİTER' ? -1.5 : -12}
          size="md"
          disabled={isLocked}
          onChange={onThreshold}
        />
      </div>
    );
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      {/* Upper Half (~58%): Symmetric Dual Limiter & Compressor Modules */}
      <div className="flex min-h-0 flex-[60] gap-2">
        {renderModule(
          'LİMİTER',
          settings.limiter,
          () => onUpdate({ limiter: !settings.limiter }),
          settings.limiterThreshold,
          (val) => onUpdate({ limiterThreshold: val }),
          'Eşik',
          limLeftRefs,
          limRightRefs
        )}
        {renderModule(
          'KOMPRESÖR',
          settings.compressorEnabled,
          () => onUpdate({ compressorEnabled: !settings.compressorEnabled }),
          settings.compressorThreshold,
          (val) => onUpdate({ compressorThreshold: val }),
          'Denge / Eşik',
          compLeftRefs,
          compRightRefs
        )}
      </div>

      {/* Lower Section (~30%): Live Split ÖNCE | SONRA Oscilloscope */}
      <div className="sp-console-fon-stage relative flex min-h-[110px] flex-[32] flex-col overflow-hidden rounded-2xl p-2">
        <div className="pointer-events-none absolute inset-x-3 top-2 z-10 flex justify-between text-[10px] font-extrabold tracking-wider">
          <span style={{ color: 'rgba(226, 232, 240, 0.85)' }}>ÖNCE</span>
          <span style={{ color: 'var(--sp-active)' }}>SONRA</span>
        </div>
        <canvas
          ref={canvasRef}
          aria-label="Önce ve sonra canlı ses dalgası"
          className="h-full w-full"
        />
      </div>

      {/* Bottom Slim Strip (~38px): Quick Level Buttons */}
      <div className="flex h-[36px] flex-shrink-0 items-center gap-1">
        {quickLevels.map((lvl) => {
          const active = Math.abs(settings.volumePercent - lvl.pct) <= 1;
          return (
            <button
              key={lvl.label}
              type="button"
              disabled={isLocked}
              onClick={() => onUpdate({ volumePercent: lvl.pct })}
              aria-pressed={active}
              className={`glass-3d-btn sp-eq-dark-btn flex h-[32px] flex-1 items-center justify-center rounded-full px-1 text-[10.5px] font-extrabold tabular-nums whitespace-nowrap ${
                active ? 'glass-3d-btn-active' : ''
              }`}
            >
              {lvl.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
