import { ShieldCheck } from 'lucide-react';
import { useCallback, useRef } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import { getMaxVolumePercent, volumePercentToDb } from '../../lib/equalizer';
import type { EqSettings } from '../../lib/equalizer';

interface ThemeFaderProps {
  settings: EqSettings;
  isLocked: boolean;
  onUpdate: (patch: Partial<EqSettings>) => void;
}

const LED_COUNT = 26;

export default function ThemeFader({ settings, isLocked, onUpdate }: ThemeFaderProps) {
  const maxPct = getMaxVolumePercent(settings.maxBoostDb);
  const trackRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const norm = Math.max(0, Math.min(1, settings.volumePercent / Math.max(1, maxPct)));

  const quickLevels: Array<{ label: string; pct: number }> = [
    { label: 'Maks', pct: maxPct },
    { label: '%150', pct: Math.min(150, maxPct) },
    { label: '%100', pct: 100 },
    { label: '%60', pct: 60 },
    { label: '%30', pct: 30 },
    { label: 'Sessiz', pct: 0 },
  ];

  const updateFromClientY = useCallback(
    (clientY: number) => {
      const el = trackRef.current;
      if (!el || isLocked) return;
      const rect = el.getBoundingClientRect();
      if (rect.height <= 0) return;
      const ratio = 1 - Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
      const nextPct = Math.round(ratio * maxPct);
      if (nextPct !== settings.volumePercent) {
        onUpdate({ volumePercent: nextPct });
      }
    },
    [isLocked, maxPct, onUpdate, settings.volumePercent]
  );

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (isLocked) return;
    e.preventDefault();
    draggingRef.current = true;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    updateFromClientY(e.clientY);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || isLocked) return;
    e.preventDefault();
    updateFromClientY(e.clientY);
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const litCount = Math.round(norm * LED_COUNT);
  const frameGlowColor =
    norm >= 0.85 ? '#ef4444' : norm >= 0.62 ? '#f59e0b' : '#22c55e';

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      {/* Main Split Area: Left Quick Levels (~34%) | Right Giant 3D Power Fader (~66%) */}
      <div className="flex min-h-0 flex-1 gap-2">
        {/* Left Column */}
        <div className="sp-console-inset flex w-[34%] flex-col justify-between gap-2 rounded-2xl p-2">
          <div className="flex flex-1 flex-col justify-center gap-1.5">
            {quickLevels.map((lvl) => {
              const active = Math.abs(settings.volumePercent - lvl.pct) <= 1;
              return (
                <button
                  key={lvl.label}
                  type="button"
                  disabled={isLocked}
                  onClick={() => onUpdate({ volumePercent: lvl.pct })}
                  aria-pressed={active}
                  className={`glass-3d-btn sp-eq-dark-btn flex min-h-[34px] flex-1 items-center justify-center rounded-full px-2 text-[11.5px] font-extrabold tabular-nums ${
                    active ? 'glass-3d-btn-active' : ''
                  }`}
                >
                  {lvl.label}
                </button>
              );
            })}
          </div>

          {/* Large High-Contrast Live Readout */}
          <div className="glass-3d-card flex flex-col items-center justify-center rounded-2xl px-1.5 py-2.5 text-center">
            <span
              className="text-[24px] font-black leading-none tabular-nums sm:text-[28px]"
              style={{ color: 'var(--sp-active)' }}
            >
              %{settings.volumePercent}
            </span>
            <span
              className="mt-1 text-[11px] font-extrabold tabular-nums"
              style={{ color: 'var(--sp-surface-muted)' }}
            >
              {volumePercentToDb(settings.volumePercent)}
            </span>
          </div>
        </div>

        {/* Right / Main Giant 3D Recessed Glass & Metal Power Fader */}
        <div
          className="sp-console-fon-stage relative flex flex-1 flex-col items-center justify-center rounded-2xl p-3"
          style={{
            boxShadow: !isLocked && settings.volumePercent > 0
              ? `inset 0 0 0 1.5px ${frameGlowColor}aa, 0 0 18px ${frameGlowColor}33`
              : undefined,
          }}
        >
          <div className="flex h-full w-full items-center justify-center gap-3">
            {/* Scale Ticks 0 -> Maks */}
            <div
              className="flex h-full flex-col justify-between py-2 text-right text-[10px] font-extrabold tabular-nums"
              style={{ color: 'var(--sp-surface-muted)' }}
            >
              <span>Maks</span>
              <span>%{Math.round(maxPct * 0.75)}</span>
              <span>%{Math.round(maxPct * 0.5)}</span>
              <span>%{Math.round(maxPct * 0.25)}</span>
              <span>0</span>
            </div>

            {/* Interactive Recessed Glass Fader Track */}
            <div
              ref={trackRef}
              role="slider"
              tabIndex={isLocked ? -1 : 0}
              aria-label="Güç ses kızağı"
              aria-valuemin={0}
              aria-valuemax={maxPct}
              aria-valuenow={settings.volumePercent}
              aria-disabled={isLocked}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="relative flex h-full w-[92px] items-center justify-center py-2 select-none"
              style={{
                touchAction: 'none',
                cursor: isLocked ? 'not-allowed' : 'ns-resize',
              }}
            >
              {/* Segmented LED Channel */}
              <div className="sp-eq-tube-track relative flex h-full w-[38px] flex-col-reverse justify-between gap-[3px] overflow-hidden rounded-2xl p-1.5">
                {Array.from({ length: LED_COUNT }).map((_, i) => {
                  const ratio = i / (LED_COUNT - 1);
                  const lit = i < litCount;
                  const segColor =
                    ratio >= 0.84 ? '#ef4444' : ratio >= 0.6 ? '#facc15' : '#22c55e';
                  return (
                    <span
                      key={i}
                      className="w-full flex-1 rounded-[2.5px] transition-colors duration-75"
                      style={{
                        backgroundColor: lit ? segColor : 'rgba(148, 163, 184, 0.16)',
                        boxShadow: lit && !isLocked ? `0 0 6px ${segColor}` : 'none',
                      }}
                    />
                  );
                })}
              </div>

              {/* Tactile 3D Glass/Metal Fader Cap */}
              <div
                aria-hidden="true"
                className="sp-eq-thumb pointer-events-none absolute left-1/2 flex h-[34px] w-[78px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-xl"
                style={{
                  top: `${(1 - norm) * 100}%`,
                }}
              >
                <span
                  className="h-[4px] w-[52px] rounded-full"
                  style={{
                    backgroundColor: !isLocked && settings.volumePercent > 0 ? frameGlowColor : 'var(--sp-active)',
                    boxShadow: !isLocked && settings.volumePercent > 0
                      ? `0 0 8px ${frameGlowColor}`
                      : 'none',
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Slim Row (~44px): Limiter Toggle + Compact Bass Boost Slider */}
      <div className="sp-console-inset flex h-[48px] flex-shrink-0 items-center justify-between gap-2.5 rounded-2xl px-2.5">
        <button
          type="button"
          disabled={isLocked}
          onClick={() => onUpdate({ limiter: !settings.limiter })}
          aria-pressed={settings.limiter}
          className={`glass-3d-btn sp-eq-dark-btn flex h-[32px] flex-shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[10.5px] font-extrabold whitespace-nowrap ${
            settings.limiter ? 'glass-3d-btn-active' : ''
          }`}
        >
          <ShieldCheck size={14} />
          <span>Limiter</span>
        </button>

        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span
            className="flex-shrink-0 whitespace-nowrap text-[10.5px] font-extrabold"
            style={{ color: 'var(--sp-surface-text)' }}
          >
            Bas
          </span>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            disabled={isLocked}
            value={settings.bassBoost}
            onChange={(e) => onUpdate({ bassBoost: Number(e.target.value) })}
            className="progress-range min-w-0 flex-1"
            style={{ '--range-pct': `${settings.bassBoost}%` } as CSSProperties}
            aria-label="Bas Güçlendirme"
          />
          <span
            className="w-[32px] flex-shrink-0 text-right text-[10.5px] font-extrabold tabular-nums"
            style={{ color: 'var(--sp-active)' }}
          >
            %{settings.bassBoost}
          </span>
        </div>
      </div>
    </div>
  );
}
