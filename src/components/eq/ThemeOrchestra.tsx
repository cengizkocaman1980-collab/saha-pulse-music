import { ShieldCheck } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import {
  ORCHESTRA_INSTRUMENTS,
  getReverbStageLabel,
} from '../../lib/equalizer';
import type {
  EqSettings,
  OrchestraInstrumentId,
  OrchestraInstrumentSpec,
} from '../../lib/equalizer';

interface ThemeOrchestraProps {
  settings: EqSettings;
  isLocked: boolean;
  isPlaying: boolean;
  getAnalyser: () => AnalyserNode | null;
  onChangeInstrument: (id: OrchestraInstrumentId, db: number) => void;
  onChangeReverb: (reverb: number) => void;
  onSaveScene: () => void;
  onToggleLimiter: () => void;
}

const ACOUSTICS: Array<{ label: string; reverb: number }> = [
  { label: 'Kuru', reverb: 0 },
  { label: 'Oda', reverb: 30 },
  { label: 'Salon', reverb: 62 },
  { label: 'Konser', reverb: 94 },
];

function InstrumentSvg({ id }: { id: OrchestraInstrumentId }) {
  switch (id) {
    case 'davul':
      return (
        <svg viewBox="0 0 48 48" className="h-[34px] w-[34px]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="24" cy="26" r="14" fill="currentColor" fillOpacity="0.16" />
          <circle cx="24" cy="26" r="7" />
          <path d="M12 16l6 4M36 16l-6 4M14 40l3-4M34 40l-3-4" />
        </svg>
      );
    case 'trampet':
      return (
        <svg viewBox="0 0 48 48" className="h-[34px] w-[34px]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <ellipse cx="24" cy="20" rx="14" ry="5" fill="currentColor" fillOpacity="0.18" />
          <path d="M10 20v12c0 2.8 6.3 5 14 5s14-2.2 14-5V20" />
          <path d="M16 25v11M24 25v12M32 25v11M11 10l12 8M37 10l-12 8" />
        </svg>
      );
    case 'zil':
      return (
        <svg viewBox="0 0 48 48" className="h-[34px] w-[34px]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <ellipse cx="24" cy="18" rx="16" ry="5" fill="currentColor" fillOpacity="0.22" />
          <path d="M24 14v26M16 40l8-6 8 6" />
          <path d="M8 15l4-3M40 15l-4-3" />
        </svg>
      );
    case 'basgitar':
      return (
        <svg viewBox="0 0 48 48" className="h-[36px] w-[36px]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M28 8l10 4-3 5-5-2-9 13c2.5 3.5 1.5 9-3 11.5-4 2.2-9 .6-11-3.4-2-4-.2-9 4-11l17-17z" fill="currentColor" fillOpacity="0.18" />
          <circle cx="17" cy="33" r="2.2" fill="currentColor" />
        </svg>
      );
    case 'piyano':
      return (
        <svg viewBox="0 0 48 48" className="h-[36px] w-[36px]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="7" y="14" width="34" height="22" rx="4" fill="currentColor" fillOpacity="0.14" />
          <path d="M15.5 14v22M24 14v22M32.5 14v22" />
          <rect x="13" y="14" width="5" height="12" rx="1" fill="currentColor" />
          <rect x="21.5" y="14" width="5" height="12" rx="1" fill="currentColor" />
          <rect x="30" y="14" width="5" height="12" rx="1" fill="currentColor" />
        </svg>
      );
    case 'flut':
      return (
        <svg viewBox="0 0 48 48" className="h-[36px] w-[36px]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 36L39 10" strokeWidth="4.2" />
          <circle cx="19" cy="27.5" r="1.4" fill="#0f172a" />
          <circle cx="24" cy="23" r="1.4" fill="#0f172a" />
          <circle cx="29" cy="18.5" r="1.4" fill="#0f172a" />
          <path d="M12 18c2-2 5-1 5 2" />
        </svg>
      );
    case 'gitar':
      return (
        <svg viewBox="0 0 48 48" className="h-[38px] w-[38px]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M34 9l5 5-3 3-3-3-9 9c2 3.5 1 8.5-2.5 11.5s-8.5 3.8-12 .8-3.8-8.2-.8-11.8c3-3.5 8-4.5 11.5-2.5l9-9-3-3 3-3z" fill="currentColor" fillOpacity="0.18" />
          <circle cx="18" cy="31" r="2.8" />
        </svg>
      );
    case 'vokal':
      return (
        <svg viewBox="0 0 48 48" className="h-[38px] w-[38px]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="18" y="8" width="12" height="19" rx="6" fill="currentColor" fillOpacity="0.22" />
          <path d="M13 23a11 11 0 0 0 22 0M24 34v7M17 41h14" />
        </svg>
      );
    case 'keman':
      return (
        <svg viewBox="0 0 48 48" className="h-[38px] w-[38px]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M24 9v10M24 19c4 0 6 3 4.5 6.5 3.5 1.5 5.5 6 3 10.5-1.8 3-4.5 4.5-7.5 4.5s-5.7-1.5-7.5-4.5c-2.5-4.5-.5-9 3-10.5C18 22 20 19 24 19z" fill="currentColor" fillOpacity="0.18" />
          <path d="M20 12h8M11 33L39 14" strokeWidth="1.9" />
        </svg>
      );
  }
}

export default function ThemeOrchestra({
  settings,
  isLocked,
  isPlaying,
  getAnalyser,
  onChangeInstrument,
  onChangeReverb,
  onSaveScene,
  onToggleLimiter,
}: ThemeOrchestraProps) {
  const glowRefs = useRef<Partial<Record<OrchestraInstrumentId, HTMLSpanElement | null>>>({});
  const dragRef = useRef<{
    id: OrchestraInstrumentId;
    startY: number;
    startDb: number;
    moved: boolean;
  } | null>(null);

  // Subtle per-instrument frequency energy pulse from live AnalyserNode
  useEffect(() => {
    const resetGlow = () => {
      for (const inst of ORCHESTRA_INSTRUMENTS) {
        const el = glowRefs.current[inst.id];
        if (el) el.style.opacity = '0';
      }
    };

    if (!isPlaying || isLocked) {
      resetGlow();
      return;
    }

    let rafId = 0;
    const freqBuf = new Uint8Array(new ArrayBuffer(128));

    const tick = () => {
      const analyser = getAnalyser();
      if (analyser) {
        analyser.getByteFrequencyData(freqBuf);
        const count = Math.min(analyser.frequencyBinCount, freqBuf.length);
        for (const inst of ORCHESTRA_INSTRUMENTS) {
          const el = glowRefs.current[inst.id];
          if (!el) continue;
          const lo = Math.floor(inst.meterRange[0] * count);
          const hi = Math.max(lo + 1, Math.floor(inst.meterRange[1] * count));
          let sum = 0;
          for (let i = lo; i < hi && i < count; i++) sum += freqBuf[i];
          const avg = sum / Math.max(1, hi - lo) / 255;
          const db = settings.orchestraLevels[inst.id] ?? 0;
          const boostMul = db > 0 ? 1 + db * 0.08 : 0.45;
          el.style.opacity = String(Math.min(0.95, avg * boostMul));
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      resetGlow();
    };
  }, [getAnalyser, isLocked, isPlaying, settings.orchestraLevels]);

  const handleInstDown = (
    inst: OrchestraInstrumentSpec,
    e: ReactPointerEvent<HTMLButtonElement>
  ) => {
    if (isLocked) return;
    e.preventDefault();
    dragRef.current = {
      id: inst.id,
      startY: e.clientY,
      startDb: settings.orchestraLevels[inst.id] ?? 0,
      moved: false,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handleInstMove = (
    inst: OrchestraInstrumentSpec,
    e: ReactPointerEvent<HTMLButtonElement>
  ) => {
    const d = dragRef.current;
    if (isLocked || !d || d.id !== inst.id) return;
    const dy = d.startY - e.clientY;
    if (!d.moved && Math.abs(dy) > 8) {
      d.moved = true;
    }
    if (d.moved) {
      const next = Math.max(-6, Math.min(10, Math.round(d.startDb + dy / 10)));
      if (next !== (settings.orchestraLevels[inst.id] ?? 0)) {
        onChangeInstrument(inst.id, next);
      }
    }
  };

  const handleInstUp = (
    inst: OrchestraInstrumentSpec,
    e: ReactPointerEvent<HTMLButtonElement>
  ) => {
    const d = dragRef.current;
    dragRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    if (isLocked || !d || d.id !== inst.id) return;
    if (!d.moved) {
      // Single tap cycle: 0 -> +4 -> +8 -> 0 dB
      const cur = settings.orchestraLevels[inst.id] ?? 0;
      const next = cur < 2 ? 4 : cur < 7 ? 8 : 0;
      onChangeInstrument(inst.id, next);
    }
  };

  const rows: Array<{
    key: 'back' | 'mid' | 'front';
    items: OrchestraInstrumentSpec[];
    yClass: string;
  }> = [
    {
      key: 'back',
      items: ORCHESTRA_INSTRUMENTS.filter((i) => i.row === 'back'),
      yClass: 'px-4',
    },
    {
      key: 'mid',
      items: ORCHESTRA_INSTRUMENTS.filter((i) => i.row === 'mid'),
      yClass: 'px-2',
    },
    {
      key: 'front',
      items: ORCHESTRA_INSTRUMENTS.filter((i) => i.row === 'front'),
      yClass: 'px-1',
    },
  ];

  const activeAcoustic = getReverbStageLabel(settings.reverb);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      {/* Visual Animated Concert Stage (~78% height) */}
      <div
        className="sp-stage-bezel relative flex min-h-0 flex-1 flex-col justify-between overflow-hidden rounded-[22px] px-2 pb-3 pt-4"
        style={{
          background:
            'radial-gradient(ellipse at 50% -10%, var(--sp-active-soft) 0%, transparent 55%), linear-gradient(180deg, #070b14 0%, #0d1424 58%, #1d1510 100%)',
        }}
      >
        {/* Subtle Ambient Stage Ceiling Lights */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-28 opacity-45"
          style={{
            background:
              'radial-gradient(ellipse at 20% 0%, rgba(255,255,255,0.28), transparent 46%), radial-gradient(ellipse at 50% 0%, var(--sp-active-glow), transparent 42%), radial-gradient(ellipse at 80% 0%, rgba(255,255,255,0.28), transparent 46%)',
          }}
        />

        {/* Curved Theater Stage Floor Arc */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-12 left-[-10%] right-[-10%] h-36 rounded-[50%] border-t border-amber-200/25"
          style={{
            background:
              'radial-gradient(ellipse at 50% 10%, rgba(180, 120, 62, 0.28) 0%, rgba(28, 18, 12, 0.92) 70%)',
            boxShadow: 'inset 0 6px 18px rgba(255, 220, 160, 0.14)',
          }}
        />

        {/* 3 Semicircular Depth Tiers */}
        <div className="relative z-10 flex h-full flex-col justify-around py-1">
          {rows.map((row) => (
            <div
              key={row.key}
              className={`grid grid-cols-3 items-center justify-items-center gap-1.5 ${row.yClass}`}
            >
              {row.items.map((inst) => {
                const db = settings.orchestraLevels[inst.id] ?? 0;
                const boosted = db > 0;
                const lowered = db < 0;
                const transformStyle = boosted
                  ? 'translateY(10px) scale(1.18)'
                  : lowered
                    ? 'translateY(-4px) scale(0.92)'
                    : 'translateY(0px) scale(1)';

                return (
                  <button
                    key={inst.id}
                    type="button"
                    disabled={isLocked}
                    onPointerDown={(e) => handleInstDown(inst, e)}
                    onPointerMove={(e) => handleInstMove(inst, e)}
                    onPointerUp={(e) => handleInstUp(inst, e)}
                    onPointerCancel={(e) => handleInstUp(inst, e)}
                    aria-label={`${inst.label}: ${db > 0 ? `+${db}` : db} dB`}
                    title={`${inst.label} — Dokun: öne çıkar, sürükle: ince ayar`}
                    className="relative flex w-full max-w-[96px] flex-col items-center gap-1 rounded-2xl px-1.5 py-2 select-none focus:outline-none"
                    style={{
                      touchAction: 'none',
                      transform: transformStyle,
                      opacity: lowered ? 0.65 : 1,
                      transition: 'transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.22s ease',
                      zIndex: boosted ? 20 : 10,
                    }}
                  >
                    {/* Overhead Bright Spotlight Cone when boosted */}
                    {boosted && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-12 left-1/2 h-24 w-24 -translate-x-1/2 rounded-full blur-md"
                        style={{
                          background:
                            'radial-gradient(ellipse at 50% 0%, var(--sp-active-bright) 0%, var(--sp-active-soft) 50%, transparent 78%)',
                          opacity: Math.min(0.92, 0.45 + db * 0.055),
                        }}
                      />
                    )}

                    {/* Instrument Pedestal / Figure */}
                    <span
                      className="glass-3d-btn relative flex h-[54px] w-[54px] items-center justify-center rounded-2xl"
                      style={{
                        borderColor: boosted ? 'var(--sp-active)' : undefined,
                        color: boosted
                          ? 'var(--sp-active-contrast)'
                          : 'var(--sp-passive-contrast)',
                        background: boosted
                          ? 'linear-gradient(180deg, var(--sp-active-bright) 0%, var(--sp-active) 58%, var(--sp-active-dark) 100%)'
                          : undefined,
                        boxShadow: boosted
                          ? '0 0 18px var(--sp-active-glow), 0 8px 18px rgba(0,0,0,0.5)'
                          : undefined,
                      }}
                    >
                      {/* Real-time rhythmic energy ring */}
                      <span
                        ref={(el) => {
                          glowRefs.current[inst.id] = el;
                        }}
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-2xl ring-2"
                        style={{
                          opacity: 0,
                          boxShadow: '0 0 14px var(--sp-active-glow)',
                          borderColor: 'var(--sp-active-bright)',
                        }}
                      />
                      <InstrumentSvg id={inst.id} />
                    </span>

                    {/* Label + Live dB Badge */}
                    <span className="whitespace-nowrap text-[11px] font-extrabold leading-none text-white drop-shadow">
                      {inst.label}
                    </span>
                    <span
                      className="rounded-full px-1.5 py-[1px] text-[9.5px] font-extrabold leading-tight tabular-nums"
                      style={{
                        backgroundColor: boosted
                          ? 'var(--sp-active)'
                          : lowered
                            ? 'rgba(15, 23, 42, 0.72)'
                            : 'rgba(15, 23, 42, 0.52)',
                        color: boosted
                          ? 'var(--sp-active-contrast)'
                          : lowered
                            ? '#cbd5e1'
                            : 'rgba(226, 232, 240, 0.85)',
                      }}
                    >
                      {db > 0 ? `+${db}` : db} dB
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Strip (~16% height): Sahne Akustiği + Save Scene + Limiter */}
      <div className="sp-console-inset flex flex-shrink-0 flex-col gap-2 rounded-2xl px-2.5 py-2">
        {/* Top Row: Sahne Akustiği Selector */}
        <div className="flex items-center gap-1.5">
          <span
            className="flex-shrink-0 pr-0.5 text-[10.5px] font-extrabold whitespace-nowrap"
            style={{ color: 'var(--sp-surface-text)' }}
          >
            Sahne
          </span>
          <div className="grid flex-1 grid-cols-4 gap-1">
            {ACOUSTICS.map((ac) => {
              const active = activeAcoustic === ac.label;
              return (
                <button
                  key={ac.label}
                  type="button"
                  disabled={isLocked}
                  onClick={() => onChangeReverb(ac.reverb)}
                  aria-pressed={active}
                  className={`glass-3d-btn flex h-[30px] items-center justify-center rounded-full px-1 text-[10.5px] font-extrabold whitespace-nowrap ${
                    active ? 'glass-3d-btn-active' : ''
                  }`}
                >
                  {ac.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Row: Save Scene + Limiter */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isLocked}
            onClick={onSaveScene}
            className="glass-3d-btn glass-3d-btn-active flex h-[34px] flex-1 items-center justify-center gap-1.5 rounded-full px-3 text-[11.5px] font-extrabold whitespace-nowrap"
          >
            <span aria-hidden="true">💾</span>
            <span>Sahneyi Kaydet</span>
          </button>

          <button
            type="button"
            disabled={isLocked}
            onClick={onToggleLimiter}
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
