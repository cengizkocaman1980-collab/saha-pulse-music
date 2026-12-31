import { ChevronDown, ShieldCheck, Zap } from 'lucide-react';
import { useCallback, useEffect, useRef } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import {
  EQ_BAND_SPECS,
  EQ_PRESET_LIST,
} from '../../lib/equalizer';
import type {
  CustomEqPreset,
  EqBandCount,
  EqSettings,
} from '../../lib/equalizer';
import RotaryKnob from './RotaryKnob';

interface ThemeQuickListProps {
  settings: EqSettings;
  customPresets: CustomEqPreset[];
  isLocked: boolean;
  isPlaying: boolean;
  getStereoAnalysers: () => { left: AnalyserNode | null; right: AnalyserNode | null };
  onUpdate: (patch: Partial<EqSettings>, markDirty?: boolean) => void;
  onChangeBandCount: (count: EqBandCount) => void;
  onChangeGain: (index: number, db: number) => void;
  onSelectBuiltIn: (id: string) => void;
  onSelectCustom: (preset: CustomEqPreset) => void;
  onSaveCustom: () => void;
}

const BAND_COUNTS: EqBandCount[] = [10, 20, 30];
const MIN_DB = -12;
const MAX_DB = 12;
const SLIDER_LEDS = 12;
const VU_LEDS = 18;

function dbToPct(db: number): number {
  return ((MAX_DB - db) / (MAX_DB - MIN_DB)) * 100;
}

function formatDb(db: number): string {
  const r = Math.round(db);
  return r > 0 ? `+${r}` : `${r}`;
}

function computeRms(analyser: AnalyserNode | null, buf: Uint8Array<ArrayBuffer>): number {
  if (!analyser) return 0;
  analyser.getByteTimeDomainData(buf);
  let sum = 0;
  for (let i = 0; i < buf.length; i++) {
    const v = (buf[i] - 128) / 128;
    sum += v * v;
  }
  return Math.min(1, Math.sqrt(sum / buf.length) * 3.0);
}

export default function ThemeQuickList({
  settings,
  customPresets,
  isLocked,
  isPlaying,
  getStereoAnalysers,
  onUpdate,
  onChangeBandCount,
  onChangeGain,
  onSelectBuiltIn,
  onSelectCustom,
  onSaveCustom,
}: ThemeQuickListProps) {
  const specs = EQ_BAND_SPECS[settings.bandCount];
  const isScrollable = settings.bandCount > 10;
  const colRefs = useRef<Array<HTMLDivElement | null>>([]);
  const vuLeftRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const vuRightRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const dragRef = useRef<{
    index: number;
    pointerId: number;
    startX: number;
    startY: number;
    active: boolean;
  } | null>(null);

  const updateFromClientY = useCallback(
    (index: number, clientY: number) => {
      const el = colRefs.current[index];
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.height <= 0) return;
      const pct = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
      const rawDb = MAX_DB - pct * (MAX_DB - MIN_DB);
      onChangeGain(index, Math.round(rawDb * 2) / 2);
    },
    [onChangeGain]
  );

  const handleTrackDown = (index: number, e: ReactPointerEvent<HTMLDivElement>) => {
    if (isLocked) return;
    if (!isScrollable) {
      e.preventDefault();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      dragRef.current = {
        index,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        active: true,
      };
      updateFromClientY(index, e.clientY);
    } else {
      dragRef.current = {
        index,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        active: false,
      };
    }
  };

  const handleTrackMove = (index: number, e: ReactPointerEvent<HTMLDivElement>) => {
    const st = dragRef.current;
    if (isLocked || !st || st.index !== index || st.pointerId !== e.pointerId) return;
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
        dragRef.current = null;
        return;
      } else {
        return;
      }
    }
    e.preventDefault();
    updateFromClientY(index, e.clientY);
  };

  const handleTrackUp = (index: number, e: ReactPointerEvent<HTMLDivElement>) => {
    const st = dragRef.current;
    if (st && st.index === index && st.pointerId === e.pointerId) {
      if (st.active) {
        try {
          e.currentTarget.releasePointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }
      dragRef.current = null;
    }
  };

  // Real-time vertical Stereo LED VU Meter
  useEffect(() => {
    const paint = (refs: Array<HTMLSpanElement | null>, level: number) => {
      const lit = Math.round(level * VU_LEDS);
      for (let i = 0; i < VU_LEDS; i++) {
        const el = refs[i];
        if (!el) continue;
        const on = i < lit && !isLocked;
        const ratio = i / (VU_LEDS - 1);
        const col = ratio >= 0.82 ? '#ef4444' : ratio >= 0.58 ? '#facc15' : '#22c55e';
        el.style.backgroundColor = on ? col : 'rgba(148, 163, 184, 0.18)';
        el.style.boxShadow = on ? `0 0 5px ${col}` : 'none';
      }
    };

    if (!isPlaying || isLocked) {
      paint(vuLeftRefs.current, 0);
      paint(vuRightRefs.current, 0);
      return;
    }

    let rafId = 0;
    const bufL = new Uint8Array(new ArrayBuffer(128));
    const bufR = new Uint8Array(new ArrayBuffer(128));
    let smoothL = 0;
    let smoothR = 0;

    const tick = () => {
      const { left, right } = getStereoAnalysers();
      const rawL = computeRms(left, bufL);
      const rawR = computeRms(right, bufR);
      smoothL = rawL > smoothL ? rawL : smoothL * 0.8 + rawL * 0.2;
      smoothR = rawR > smoothR ? rawR : smoothR * 0.8 + rawR * 0.2;
      paint(vuLeftRefs.current, smoothL);
      paint(vuRightRefs.current, smoothR);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [getStereoAnalysers, isLocked, isPlaying]);

  const activeSelectValue = customPresets.some((p) => p.id === settings.activePresetId)
    ? `custom:${settings.activePresetId}`
    : `preset:${settings.activePresetId}`;

  const handleSelectChange = (val: string) => {
    if (isLocked) return;
    if (val.startsWith('preset:')) {
      onSelectBuiltIn(val.slice(7));
    } else if (val.startsWith('custom:')) {
      const id = val.slice(7);
      const found = customPresets.find((p) => p.id === id);
      if (found) onSelectCustom(found);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      {/* Top Bar (~42px): Dropdown Profile Selector + 💾 + [10 | 20 | 30] */}
      <div className="flex h-[38px] flex-shrink-0 items-center gap-1.5">
        <div className="glass-3d-btn relative flex h-[34px] min-w-0 flex-1 items-center justify-between gap-1 rounded-full px-3">
          <span className="pointer-events-none truncate text-[11.5px] font-extrabold">
            {activeSelectValue.startsWith('custom:')
              ? customPresets.find((p) => `custom:${p.id}` === activeSelectValue)?.name ?? 'Özel'
              : EQ_PRESET_LIST.find((p) => `preset:${p.id}` === activeSelectValue)?.label ?? 'Düz'}
            {settings.isDirty ? ' *' : ''}
          </span>
          <ChevronDown size={14} className="pointer-events-none flex-shrink-0 opacity-85" />
          <select
            disabled={isLocked}
            value={activeSelectValue}
            onChange={(e) => handleSelectChange(e.target.value)}
            className="sp-select-overlay"
            aria-label="Profil seç"
          >
            <optgroup label="Hazır Profiller">
              {EQ_PRESET_LIST.map((p) => (
                <option key={p.id} value={`preset:${p.id}`}>
                  {p.label}
                </option>
              ))}
            </optgroup>
            {customPresets.length > 0 && (
              <optgroup label="Özel Profiller">
                {customPresets.map((p) => (
                  <option key={p.id} value={`custom:${p.id}`}>
                    {p.name} ({p.bandCount})
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </div>

        <button
          type="button"
          disabled={isLocked}
          onClick={onSaveCustom}
          className="glass-3d-btn flex h-[34px] w-[36px] flex-shrink-0 items-center justify-center rounded-xl text-[17px] leading-none"
          aria-label="Özel profil kaydet"
          title="Kaydet"
        >
          <span aria-hidden="true">💾</span>
        </button>

        <div className="flex flex-shrink-0 items-center gap-1">
          {BAND_COUNTS.map((c) => {
            const active = settings.bandCount === c;
            return (
              <button
                key={c}
                type="button"
                disabled={isLocked}
                onClick={() => onChangeBandCount(c)}
                aria-pressed={active}
                className={`glass-3d-btn flex h-[30px] min-w-[30px] items-center justify-center rounded-full px-1.5 text-[10.5px] font-extrabold tabular-nums ${
                  active ? 'glass-3d-btn-active' : ''
                }`}
              >
                {c}
              </button>
            );
          })}
        </div>
      </div>

      {/* Middle (~52%): Left LED Sliders (~82%) + Right Vertical Stereo VU Meter (~18%) */}
      <div className="flex min-h-0 flex-[56] gap-1.5">
        <div className="sp-console-fon-stage relative flex min-w-0 flex-[82] overflow-hidden rounded-2xl p-1.5">
          <div
            className={`sp-no-scrollbar flex h-full w-full ${
              isScrollable ? 'overflow-x-auto overflow-y-hidden' : 'overflow-hidden'
            }`}
            style={isScrollable ? { touchAction: 'pan-x' } : undefined}
          >
            <div
              className="flex h-full"
              style={{
                minWidth: isScrollable ? `${specs.length * 36}px` : '100%',
                width: isScrollable ? `${specs.length * 36}px` : '100%',
              }}
            >
              {specs.map((spec, i) => {
                const g = settings.gains[i] ?? 0;
                const knobPct = dbToPct(g);
                const levelNorm = (g - MIN_DB) / (MAX_DB - MIN_DB);
                const litLeds = Math.round(levelNorm * SLIDER_LEDS);

                return (
                  <div
                    key={`${settings.bandCount}_${spec.freq}`}
                    className="flex h-full flex-col items-center justify-between select-none"
                    style={{
                      flex: isScrollable ? '0 0 36px' : '1 1 0%',
                      minWidth: isScrollable ? 36 : 0,
                    }}
                  >
                    <span
                      className="h-[16px] text-[9.5px] font-extrabold leading-[16px] tabular-nums"
                      style={{
                        color: g === 0 ? 'var(--sp-surface-muted)' : 'var(--sp-active)',
                      }}
                    >
                      {formatDb(g)}
                    </span>

                    <div
                      ref={(el) => {
                        colRefs.current[i] = el;
                      }}
                      role="slider"
                      tabIndex={isLocked ? -1 : 0}
                      aria-label={`${spec.label} Hz`}
                      aria-valuemin={MIN_DB}
                      aria-valuemax={MAX_DB}
                      aria-valuenow={g}
                      aria-disabled={isLocked}
                      onPointerDown={(e) => handleTrackDown(i, e)}
                      onPointerMove={(e) => handleTrackMove(i, e)}
                      onPointerUp={(e) => handleTrackUp(i, e)}
                      onPointerCancel={(e) => handleTrackUp(i, e)}
                      className="relative my-[2px] flex w-full flex-1 items-center justify-center"
                      style={{
                        touchAction: isScrollable ? 'pan-x' : 'none',
                        cursor: isLocked ? 'not-allowed' : 'ns-resize',
                      }}
                    >
                      {/* Segmented LED Track */}
                      <div className="sp-eq-tube-track flex h-full w-[12px] flex-col-reverse justify-between gap-[2px] overflow-hidden rounded-full p-[2px]">
                        {Array.from({ length: SLIDER_LEDS }).map((_, ledIdx) => {
                          const lit = ledIdx < litLeds;
                          return (
                            <span
                              key={ledIdx}
                              className="w-full flex-1 rounded-[1.5px]"
                              style={{
                                backgroundColor: lit
                                  ? 'var(--sp-active)'
                                  : 'rgba(148, 163, 184, 0.2)',
                                boxShadow: lit && !isLocked ? '0 0 4px var(--sp-active-glow)' : 'none',
                              }}
                            />
                          );
                        })}
                      </div>

                      {/* Convex glass thumb */}
                      <span
                        aria-hidden="true"
                        className="sp-eq-thumb pointer-events-none absolute left-1/2 flex h-[14px] w-[22px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-[5px]"
                        style={{ top: `${knobPct}%` }}
                      >
                        <span
                          className="h-[2.5px] w-[11px] rounded-full"
                          style={{ backgroundColor: 'var(--sp-active)' }}
                        />
                      </span>
                    </div>

                    <span
                      className="h-[16px] text-[9px] font-bold leading-[16px]"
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

        {/* Full-Height Vertical Stereo LED VU Meter */}
        <div className="sp-console-inset flex w-[18%] max-w-[66px] flex-shrink-0 flex-col items-center gap-1 rounded-2xl px-1.5 py-2">
          <div className="flex w-full flex-1 items-stretch justify-center gap-1.5">
            <div className="flex flex-1 flex-col-reverse justify-between gap-[2px]">
              {Array.from({ length: VU_LEDS }).map((_, i) => (
                <span
                  key={i}
                  ref={(el) => {
                    vuLeftRefs.current[i] = el;
                  }}
                  className="w-full flex-1 rounded-[2px]"
                  style={{ backgroundColor: 'rgba(148, 163, 184, 0.18)' }}
                />
              ))}
            </div>
            <div className="flex flex-1 flex-col-reverse justify-between gap-[2px]">
              {Array.from({ length: VU_LEDS }).map((_, i) => (
                <span
                  key={i}
                  ref={(el) => {
                    vuRightRefs.current[i] = el;
                  }}
                  className="w-full flex-1 rounded-[2px]"
                  style={{ backgroundColor: 'rgba(148, 163, 184, 0.18)' }}
                />
              ))}
            </div>
          </div>
          <div
            className="flex w-full justify-around text-[9.5px] font-extrabold leading-none"
            style={{ color: 'var(--sp-surface-muted)' }}
          >
            <span>L</span>
            <span>R</span>
          </div>
        </div>
      </div>

      {/* Bottom Area (~30%): 2 Medium Knobs + Süper Bas + Limiter */}
      <div className="sp-console-inset flex flex-shrink-0 flex-col gap-2 rounded-2xl px-3 py-2.5">
        <div className="grid grid-cols-2 items-center justify-items-center gap-2">
          <RotaryKnob
            label="Bas Güçlendirme"
            valueLabel={`%${settings.bassBoost}`}
            value={settings.bassBoost}
            min={0}
            max={100}
            defaultValue={0}
            size="md"
            disabled={isLocked}
            onChange={(val) => onUpdate({ bassBoost: val })}
          />
          <RotaryKnob
            label="Sanallaştırıcı"
            valueLabel={`%${settings.virtualizer}`}
            value={settings.virtualizer}
            min={0}
            max={100}
            defaultValue={0}
            size="md"
            disabled={isLocked}
            onChange={(val) => onUpdate({ virtualizer: val })}
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isLocked}
            onClick={() => {
              const nextSuper = !settings.superBass;
              onUpdate({
                superBass: nextSuper,
                limiter: nextSuper ? true : settings.limiter,
              });
            }}
            aria-pressed={settings.superBass}
            className={`glass-3d-btn flex h-[34px] flex-1 items-center justify-center gap-1.5 rounded-full px-3 text-[11.5px] font-extrabold whitespace-nowrap ${
              settings.superBass ? 'glass-3d-btn-active' : ''
            }`}
          >
            <Zap size={14} className={settings.superBass ? 'fill-current' : ''} />
            <span>Süper Bas {settings.superBass ? '(+6 dB)' : ''}</span>
          </button>

          <button
            type="button"
            disabled={isLocked}
            onClick={() => onUpdate({ limiter: !settings.limiter })}
            aria-pressed={settings.limiter}
            className={`glass-3d-btn sp-eq-dark-btn flex h-[34px] flex-shrink-0 items-center justify-center gap-1 rounded-full px-3 text-[11px] font-extrabold whitespace-nowrap ${
              settings.limiter ? 'glass-3d-btn-active' : ''
            }`}
          >
            <ShieldCheck size={14} />
            <span>Limiter</span>
          </button>
        </div>
      </div>
    </div>
  );
}
