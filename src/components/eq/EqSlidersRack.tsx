import { useCallback, useEffect, useRef } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { EQ_BAND_SPECS } from '../../lib/equalizer';
import type { EqBandCount } from '../../lib/equalizer';

interface EqSlidersRackProps {
  bandCount: EqBandCount;
  gains: number[];
  enabled: boolean;
  onChangeGain: (index: number, db: number) => void;
  showSpectrumBackdrop?: boolean;
  getAnalyser?: () => AnalyserNode | null;
  isPlaying?: boolean;
}

const MIN_DB = -12;
const MAX_DB = 12;
const RANGE_DB = MAX_DB - MIN_DB;

function dbToPercent(db: number): number {
  return ((MAX_DB - db) / RANGE_DB) * 100;
}

function formatDb(db: number): string {
  const rounded = Math.round(db);
  if (rounded > 0) return `+${rounded}`;
  return `${rounded}`;
}

export default function EqSlidersRack({
  bandCount,
  gains,
  enabled,
  onChangeGain,
  showSpectrumBackdrop = false,
  getAnalyser,
  isPlaying = false,
}: EqSlidersRackProps) {
  const specs = EQ_BAND_SPECS[bandCount];
  const isScrollable = bandCount > 10;
  const colRefs = useRef<Array<HTMLDivElement | null>>([]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragStateRef = useRef<{
    index: number;
    pointerId: number;
    startX: number;
    startY: number;
    active: boolean;
  } | null>(null);

  const updateFromClientY = useCallback(
    (index: number, clientY: number) => {
      const trackEl = colRefs.current[index];
      if (!trackEl) return;
      const rect = trackEl.getBoundingClientRect();
      if (rect.height <= 0) return;
      const pct = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
      const rawDb = MAX_DB - pct * RANGE_DB;
      const snapped = Math.round(rawDb * 2) / 2;
      onChangeGain(index, snapped);
    },
    [onChangeGain]
  );

  const handleTrackPointerDown = (index: number, e: ReactPointerEvent<HTMLDivElement>) => {
    if (!enabled) return;
    if (!isScrollable) {
      e.preventDefault();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      dragStateRef.current = {
        index,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        active: true,
      };
      updateFromClientY(index, e.clientY);
    } else {
      // Allow horizontal pan-x scrolling on 20/30 bands without accidentally dragging a slider
      dragStateRef.current = {
        index,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        active: false,
      };
    }
  };

  const handleTrackPointerMove = (index: number, e: ReactPointerEvent<HTMLDivElement>) => {
    const st = dragStateRef.current;
    if (!enabled || !st || st.index !== index || st.pointerId !== e.pointerId) return;
    if (!st.active) {
      const dx = Math.abs(e.clientX - st.startX);
      const dy = Math.abs(e.clientY - st.startY);
      if (dy > 6 && dy > dx * 1.25) {
        st.active = true;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      } else if (dx > 8) {
        // User intends to scroll horizontally
        dragStateRef.current = null;
        return;
      } else {
        return;
      }
    }
    e.preventDefault();
    updateFromClientY(index, e.clientY);
  };

  const handleTrackPointerUp = (index: number, e: ReactPointerEvent<HTMLDivElement>) => {
    const st = dragStateRef.current;
    if (st && st.index === index && st.pointerId === e.pointerId) {
      if (st.active) {
        try {
          e.currentTarget.releasePointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }
      dragStateRef.current = null;
    }
  };

  // Real-time translucent frequency spectrum Canvas for Theme 3 ("Canlı Spektrum")
  useEffect(() => {
    if (!showSpectrumBackdrop) return;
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

    const clearCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      ctx.clearRect(0, 0, rect.width, rect.height);
    };

    if (!isPlaying || !enabled || !getAnalyser) {
      clearCanvas();
      return;
    }

    let rafId = 0;
    const dataBuf = new Uint8Array(new ArrayBuffer(128));
    const accent =
      getComputedStyle(document.documentElement).getPropertyValue('--sp-active').trim() ||
      '#38bdf8';

    const draw = () => {
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      ctx.clearRect(0, 0, w, h);

      const analyser = getAnalyser();
      if (analyser) {
        const count = Math.min(analyser.frequencyBinCount, 64);
        analyser.getByteFrequencyData(dataBuf);
        const bars = 28;
        const step = w / bars;
        const barW = Math.max(3, step * 0.62);

        const grad = ctx.createLinearGradient(0, h, 0, 0);
        grad.addColorStop(0, accent + '66');
        grad.addColorStop(0.65, accent + 'aa');
        grad.addColorStop(1, '#ffffffaa');

        ctx.fillStyle = grad;
        ctx.beginPath();
        const pts: Array<{ x: number; y: number }> = [];

        for (let i = 0; i < bars; i++) {
          const binIdx = Math.min(
            count - 1,
            Math.floor((i / bars) * (count * 0.85))
          );
          const norm = dataBuf[binIdx] / 255;
          const barH = Math.max(2, norm * h * 0.86);
          const x = i * step + (step - barW) / 2;
          const y = h - barH;
          ctx.globalAlpha = 0.28 + norm * 0.3;
          ctx.fillRect(x, y, barW, barH);
          pts.push({ x: x + barW / 2, y });
        }

        // Smooth glowing wave curve along peaks
        if (pts.length > 1) {
          ctx.globalAlpha = 0.72;
          ctx.strokeStyle = accent;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let i = 1; i < pts.length; i++) {
            const xc = (pts[i - 1].x + pts[i].x) / 2;
            const yc = (pts[i - 1].y + pts[i].y) / 2;
            ctx.quadraticCurveTo(pts[i - 1].x, pts[i - 1].y, xc, yc);
          }
          const last = pts[pts.length - 1];
          ctx.lineTo(last.x, last.y);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }
      rafId = window.requestAnimationFrame(draw);
    };

    window.addEventListener('resize', resize);
    rafId = window.requestAnimationFrame(draw);
    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(rafId);
      clearCanvas();
    };
  }, [enabled, getAnalyser, isPlaying, showSpectrumBackdrop]);

  // Smooth SVG frequency response curve connecting knob centers
  const totalCols = specs.length;
  const colW = 100 / Math.max(1, totalCols);
  const points = specs.map((_, i) => {
    const g = gains[i] ?? 0;
    return {
      x: colW * i + colW / 2,
      y: dbToPercent(g),
    };
  });

  let curvePath = '';
  if (points.length > 1) {
    curvePath = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1];
      const cur = points[i];
      const midX = (prev.x + cur.x) / 2;
      curvePath += ` C ${midX} ${prev.y}, ${midX} ${cur.y}, ${cur.x} ${cur.y}`;
    }
  }

  return (
    <div className="sp-console-fon-stage relative flex min-h-0 flex-1 overflow-hidden rounded-2xl p-1.5">
      {showSpectrumBackdrop && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        />
      )}

      <div
        className={`sp-no-scrollbar relative z-10 flex h-full w-full ${
          isScrollable ? 'overflow-x-auto overflow-y-hidden' : 'overflow-hidden'
        }`}
        style={isScrollable ? { touchAction: 'pan-x' } : undefined}
      >
        <div
          className="relative flex h-full"
          style={{
            minWidth: isScrollable ? `${specs.length * 36}px` : '100%',
            width: isScrollable ? `${specs.length * 36}px` : '100%',
          }}
        >
          {/* SVG Overlay: Dashed 0 dB line + Smooth Frequency Curve */}
          <svg
            className="pointer-events-none absolute inset-x-0 z-10"
            style={{ top: 20, bottom: 20, width: '100%', height: 'calc(100% - 40px)' }}
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <line
              x1="0"
              y1="50"
              x2="100"
              y2="50"
              stroke="rgba(226, 232, 240, 0.34)"
              strokeWidth="0.6"
              strokeDasharray="2 2"
              vectorEffect="non-scaling-stroke"
            />
            {curvePath && (
              <path
                d={curvePath}
                fill="none"
                stroke="var(--sp-active)"
                strokeWidth="2.2"
                vectorEffect="non-scaling-stroke"
                style={{
                  opacity: enabled ? 0.92 : 0.45,
                  filter: enabled ? 'drop-shadow(0 0 5px var(--sp-active-glow))' : 'none',
                }}
              />
            )}
          </svg>

          {/* Band columns */}
          {specs.map((spec, i) => {
            const g = gains[i] ?? 0;
            const knobPct = dbToPercent(g);
            const fillTopPct = Math.min(50, knobPct);
            const fillHeightPct = Math.abs(knobPct - 50);

            return (
              <div
                key={`${bandCount}_${spec.freq}`}
                className="relative z-20 flex h-full flex-col items-center justify-between select-none"
                style={{
                  flex: isScrollable ? '0 0 36px' : '1 1 0%',
                  minWidth: isScrollable ? 36 : 0,
                }}
              >
                {/* High-contrast live dB readout */}
                <span
                  className="h-[18px] text-[10px] font-extrabold leading-[18px] tabular-nums"
                  style={{
                    color:
                      g === 0
                        ? 'var(--sp-surface-muted)'
                        : 'var(--sp-active)',
                  }}
                >
                  {formatDb(g)}
                </span>

                {/* 3D recessed glass vertical tube slider */}
                <div
                  ref={(el) => {
                    colRefs.current[i] = el;
                  }}
                  role="slider"
                  tabIndex={enabled ? 0 : -1}
                  aria-label={`${spec.label} Hz`}
                  aria-valuemin={MIN_DB}
                  aria-valuemax={MAX_DB}
                  aria-valuenow={g}
                  aria-disabled={!enabled}
                  onPointerDown={(e) => handleTrackPointerDown(i, e)}
                  onPointerMove={(e) => handleTrackPointerMove(i, e)}
                  onPointerUp={(e) => handleTrackPointerUp(i, e)}
                  onPointerCancel={(e) => handleTrackPointerUp(i, e)}
                  className="relative my-[2px] flex w-full flex-1 items-center justify-center"
                  style={{
                    touchAction: isScrollable ? 'pan-x' : 'none',
                    cursor: enabled ? 'ns-resize' : 'not-allowed',
                  }}
                >
                  {/* Glass tube groove */}
                  <div className="sp-eq-tube-track relative h-full w-[11px] overflow-hidden rounded-full">
                    {/* Active glowing fill from 0 dB center line to knob */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 rounded-full"
                      style={{
                        top: `${fillTopPct}%`,
                        height: `${fillHeightPct}%`,
                        background:
                          'linear-gradient(180deg, var(--sp-active-bright) 0%, var(--sp-active) 55%, var(--sp-active-dark) 100%)',
                        boxShadow: enabled ? '0 0 8px var(--sp-active-glow)' : 'none',
                      }}
                    />
                    {/* Subtle specular tube sheen */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-[1.5px] w-[2.5px] rounded-full bg-white/32"
                    />
                  </div>

                  {/* Convex 3D glass thumb cap */}
                  <span
                    aria-hidden="true"
                    className="sp-eq-thumb pointer-events-none absolute left-1/2 flex h-[15px] w-[24px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-[5px]"
                    style={{ top: `${knobPct}%` }}
                  >
                    <span
                      className="h-[3px] w-[12px] rounded-full"
                      style={{
                        backgroundColor: 'var(--sp-active)',
                        boxShadow: enabled ? '0 0 4px var(--sp-active-glow)' : 'none',
                      }}
                    />
                  </span>
                </div>

                {/* Frequency label */}
                <span
                  className="h-[18px] text-[9.5px] font-bold leading-[18px] tracking-tight"
                  style={{ color: 'var(--sp-surface-text)' }}
                >
                  {spec.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
