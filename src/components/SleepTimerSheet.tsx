import { Timer } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import ModalHeader from './ModalHeader';

export const SLEEP_PRESETS: Array<{ minutes: number; label: string }> = [
  { minutes: 5, label: '5 dk' },
  { minutes: 10, label: '10 dk' },
  { minutes: 15, label: '15 dk' },
  { minutes: 30, label: '30 dk' },
  { minutes: 45, label: '45 dk' },
  { minutes: 60, label: '60 dk' },
  { minutes: 90, label: '90 dk' },
  { minutes: 180, label: '3 saat' },
  { minutes: 360, label: '6 saat' },
  { minutes: 480, label: '8 saat' },
];

export const SLEEP_MINUTES = SLEEP_PRESETS.map((p) => p.minutes);

interface Props {
  open: boolean;
  onClose: () => void;
  onSet: (minutes: number | 'endOfTrack' | 'off') => void;
  remainingSeconds: number | null;
  endOfTrack: boolean;
  onGoHome: () => void;
  onOpenSettings: () => void;
}

const WHEEL_ITEM_H = 44;

function formatRemaining(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

interface WheelPickerProps {
  label: string;
  value: number;
  max: number;
  onChange: (next: number) => void;
}

/**
 * Effortless 1-swipe Scroll-Wheel + Direct Tap-to-Type numeric drum.
 * Colors bind strictly to --sp-surface-text / --sp-surface-muted so Auto-Contrast
 * always keeps digits dark/black on light/white/gray backgrounds and crisp white on dark backgrounds.
 */
function TimeWheelColumn({ label, value, max, onChange }: WheelPickerProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const scrollEndTimerRef = useRef<number | null>(null);
  const programmaticRef = useRef(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');

  const items = Array.from({ length: max + 1 }, (_, i) => i);

  // Keep scroll position aligned with value when opening or after direct numeric entry
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || editing) return;
    const targetTop = value * WHEEL_ITEM_H;
    if (Math.abs(el.scrollTop - targetTop) > 2) {
      programmaticRef.current = true;
      el.scrollTo({ top: targetTop, behavior: 'auto' });
      window.setTimeout(() => {
        programmaticRef.current = false;
      }, 80);
    }
  }, [value, editing]);

  useEffect(() => {
    return () => {
      if (scrollEndTimerRef.current != null) {
        window.clearTimeout(scrollEndTimerRef.current);
      }
    };
  }, []);

  const handleScroll = () => {
    if (programmaticRef.current) return;
    const el = scrollRef.current;
    if (!el) return;
    const idx = Math.min(max, Math.max(0, Math.round(el.scrollTop / WHEEL_ITEM_H)));
    if (idx !== value) {
      onChange(idx);
    }
    if (scrollEndTimerRef.current != null) {
      window.clearTimeout(scrollEndTimerRef.current);
    }
    scrollEndTimerRef.current = window.setTimeout(() => {
      const node = scrollRef.current;
      if (!node) return;
      const snapped = Math.min(max, Math.max(0, Math.round(node.scrollTop / WHEEL_ITEM_H)));
      const exactTop = snapped * WHEEL_ITEM_H;
      if (Math.abs(node.scrollTop - exactTop) > 1) {
        programmaticRef.current = true;
        node.scrollTo({ top: exactTop, behavior: 'smooth' });
        window.setTimeout(() => {
          programmaticRef.current = false;
        }, 180);
      }
    }, 110);
  };

  const scrollToItem = (n: number) => {
    onChange(n);
    const el = scrollRef.current;
    if (!el) return;
    programmaticRef.current = true;
    el.scrollTo({ top: n * WHEEL_ITEM_H, behavior: 'smooth' });
    window.setTimeout(() => {
      programmaticRef.current = false;
    }, 220);
  };

  const startDirectEdit = () => {
    setDraft(value.toString().padStart(2, '0'));
    setEditing(true);
  };

  const commitDirectEdit = () => {
    const parsed = parseInt(draft.replace(/\D/g, ''), 10);
    if (!Number.isNaN(parsed)) {
      const clamped = Math.min(max, Math.max(0, parsed));
      onChange(clamped);
    }
    setEditing(false);
  };

  return (
    <div className="flex flex-col items-center gap-1.5">
      <span
        className="text-[10.5px] font-extrabold uppercase tracking-wider"
        style={{ color: 'var(--sp-surface-muted)' }}
      >
        {label}
      </span>

      <div
        className="sp-inset-surface relative h-[132px] w-[88px] overflow-hidden rounded-2xl select-none"
        aria-label={`${label} seçici`}
      >
        {/* Center selection highlight band */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-1.5 top-1/2 z-0 h-[44px] -translate-y-1/2 rounded-xl"
          style={{
            backgroundColor: 'var(--sp-active-tint)',
            border: '1.5px solid var(--sp-frame-soft-border)',
          }}
        />

        {editing ? (
          <div className="relative z-20 flex h-full w-full items-center justify-center px-2">
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={2}
              autoFocus
              value={draft}
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => setDraft(e.target.value.replace(/\D/g, '').slice(0, 2))}
              onBlur={commitDirectEdit}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  commitDirectEdit();
                } else if (e.key === 'Escape') {
                  setEditing(false);
                }
              }}
              aria-label={`${label} değeri yaz`}
              className="h-[44px] w-full rounded-xl bg-transparent text-center font-mono text-3xl font-black tabular-nums outline-none"
              style={{ color: 'var(--sp-surface-text)' }}
            />
          </div>
        ) : (
          <div
            ref={scrollRef}
            onScroll={handleScroll}
            className="sp-no-scrollbar relative z-10 h-full w-full overflow-y-auto"
            style={{
              scrollSnapType: 'y mandatory',
              WebkitOverflowScrolling: 'touch',
              touchAction: 'pan-y',
            }}
          >
            {/* Top spacer so item 00 centers */}
            <div style={{ height: `${WHEEL_ITEM_H}px` }} aria-hidden="true" />
            {items.map((n) => {
              const isSelected = n === value;
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => {
                    if (isSelected) {
                      startDirectEdit();
                    } else {
                      scrollToItem(n);
                    }
                  }}
                  style={{
                    height: `${WHEEL_ITEM_H}px`,
                    scrollSnapAlign: 'center',
                    color: isSelected
                      ? 'var(--sp-surface-text)'
                      : 'var(--sp-surface-muted)',
                    opacity: isSelected ? 1 : 0.48,
                  }}
                  className={`flex w-full items-center justify-center font-mono tabular-nums transition-all ${
                    isSelected ? 'text-[28px] font-black' : 'text-[18px] font-bold'
                  }`}
                  title={isSelected ? 'Sayı yazmak için dokun' : undefined}
                >
                  {n.toString().padStart(2, '0')}
                </button>
              );
            })}
            {/* Bottom spacer so last item centers */}
            <div style={{ height: `${WHEEL_ITEM_H}px` }} aria-hidden="true" />
          </div>
        )}
      </div>
    </div>
  );
}

export default function SleepTimerSheet({
  open,
  onClose,
  onSet,
  remainingSeconds,
  endOfTrack,
  onGoHome,
  onOpenSettings,
}: Props) {
  const [helpOpen, setHelpOpen] = useState(false);
  const [customHours, setCustomHours] = useState(0);
  const [customMinutes, setCustomMinutes] = useState(20);

  useEffect(() => {
    setHelpOpen(false);
  }, [open]);

  if (!open) return null;

  const active = remainingSeconds != null || endOfTrack;
  const totalCustomMinutes = customHours * 60 + customMinutes;

  const handleApplyCustom = () => {
    if (totalCustomMinutes <= 0) return;
    onSet(totalCustomMinutes);
  };

  return (
    <div
      className="sp-outer-frame fixed inset-0 z-50 flex h-dvh w-full flex-col overflow-hidden px-2 py-1.5"
      role="dialog"
      aria-modal="true"
      aria-label="Uyku Zamanlayıcı"
    >
      <div className="sp-main-panel flex h-full w-full flex-col overflow-hidden rounded-[24px]">
        <ModalHeader
          title="Uyku Zamanlayıcı"
          roundedTop
          onBack={onClose}
          helpOpen={helpOpen}
          onToggleHelp={() => setHelpOpen((prev) => !prev)}
          onCloseHelp={() => setHelpOpen(false)}
          helpTitle="Uyku Zamanlayıcı"
          helpText="Hazır sürelerden birini seçebilir, saat ve dakika çarkını kaydırarak veya ortadaki sayıya dokunup doğrudan yazarak özel süre başlatabilirsin. İşin bitince Geri (◄) tuşuyla çıkabilirsin."
          onGoHome={onGoHome}
          onOpenSettings={onOpenSettings}
        />

        <div className="min-h-0 flex-1 overflow-y-auto px-3.5 py-3.5 pb-8">
          <div className="mx-auto flex w-full max-w-md flex-col gap-3.5">
            {/* Compact Countdown Bar — strictly auto-contrast (--sp-surface-text) */}
            <div className="glass-3d-card flex items-center justify-between gap-3 rounded-2xl px-4 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className="glass-3d-icon-box flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl"
                  style={{
                    background: active
                      ? 'linear-gradient(180deg, var(--sp-active-bright) 0%, var(--sp-active) 55%, var(--sp-active-dark) 100%)'
                      : 'linear-gradient(180deg, var(--sp-passive-top) 0%, var(--sp-passive) 55%, var(--sp-passive-bottom) 100%)',
                    color: active ? 'var(--sp-active-contrast)' : 'var(--sp-passive-contrast)',
                  }}
                >
                  <Timer size={20} strokeWidth={2.4} />
                </span>
                <p
                  className="font-mono text-2xl font-black leading-none tabular-nums"
                  style={{ color: 'var(--sp-surface-text)' }}
                >
                  {remainingSeconds != null
                    ? formatRemaining(remainingSeconds)
                    : endOfTrack
                      ? 'Şarkı Sonu'
                      : 'Kapalı'}
                </p>
              </div>
              {active && (
                <button
                  type="button"
                  onClick={() => onSet('off')}
                  className="glass-3d-btn flex h-9 flex-shrink-0 items-center justify-center rounded-xl px-3.5 text-xs font-extrabold"
                >
                  İptal Et
                </button>
              )}
            </div>

            {/* Uniform Compact Grid of 10 Preset Durations (5x2) */}
            <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
              {SLEEP_PRESETS.map((preset) => {
                const selected =
                  remainingSeconds != null &&
                  Math.abs(remainingSeconds - preset.minutes * 60) < 60;
                return (
                  <button
                    key={preset.minutes}
                    type="button"
                    onClick={() => onSet(preset.minutes)}
                    aria-pressed={selected}
                    className={`glass-3d-btn flex h-[38px] w-full items-center justify-center whitespace-nowrap rounded-xl px-1 text-[11px] font-extrabold leading-none tabular-nums sm:h-[40px] sm:text-xs ${
                      selected ? 'glass-3d-btn-active' : ''
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            {/* Practical Swipe Scroll-Wheel + Direct Tap-to-Type Custom Time Picker */}
            <div className="glass-3d-card flex flex-col gap-3 rounded-2xl p-4">
              <div className="flex items-center justify-center gap-3.5">
                <TimeWheelColumn
                  label="Saat"
                  value={customHours}
                  max={23}
                  onChange={setCustomHours}
                />

                <span
                  className="mt-5 font-mono text-3xl font-black"
                  style={{ color: 'var(--sp-surface-text)' }}
                  aria-hidden="true"
                >
                  :
                </span>

                <TimeWheelColumn
                  label="Dakika"
                  value={customMinutes}
                  max={59}
                  onChange={setCustomMinutes}
                />
              </div>

              <button
                type="button"
                disabled={totalCustomMinutes <= 0}
                onClick={handleApplyCustom}
                className="glass-3d-btn glass-3d-btn-active flex h-[42px] w-full items-center justify-center rounded-2xl text-sm font-extrabold disabled:opacity-45"
              >
                Özel Süreyi Başlat
              </button>
            </div>

            {/* End of Current Track Option */}
            <button
              type="button"
              onClick={() => onSet('endOfTrack')}
              aria-pressed={endOfTrack}
              className={`glass-3d-btn flex h-[46px] w-full items-center justify-center rounded-2xl text-sm font-extrabold ${
                endOfTrack ? 'glass-3d-btn-active' : ''
              }`}
            >
              Çalan şarkı bitince dur
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
