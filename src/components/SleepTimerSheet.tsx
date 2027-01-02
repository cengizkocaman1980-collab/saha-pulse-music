import { ChevronDown, ChevronUp, Timer } from 'lucide-react';
import { useEffect, useState } from 'react';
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

function formatRemaining(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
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

  const stepHours = (delta: number) => {
    setCustomHours((prev) => (prev + delta + 24) % 24);
  };

  const stepMinutes = (delta: number) => {
    setCustomMinutes((prev) => (prev + delta + 60) % 60);
  };

  const handleApplyCustom = () => {
    if (totalCustomMinutes <= 0) return;
    onSet(totalCustomMinutes);
  };

  return (
    <div
      className="fixed inset-0 z-50 m-0 flex h-dvh w-screen flex-col overflow-hidden p-0"
      role="dialog"
      aria-modal="true"
      aria-label="Uyku Zamanlayıcısı"
    >
      <div
        className="sp-main-panel flex h-full w-full flex-col overflow-hidden rounded-none border-0"
        style={{ border: 'none' }}
      >
        <ModalHeader
          title="Uyku Zamanlayıcısı"
          onBack={onClose}
          helpOpen={helpOpen}
          onToggleHelp={() => setHelpOpen((prev) => !prev)}
          onCloseHelp={() => setHelpOpen(false)}
          helpTitle="Uyku Zamanlayıcısı"
          helpText="Hazır sürelerden birini seçebilir, kronometre tarzı özel saat/dakika ayarlayabilir veya çalan şarkının bitiminde durmasını seçebilirsin. Seçim yaptığında ekran kapanmaz; işin bitince Geri (◄) tuşuyla çıkabilirsin."
          onGoHome={onGoHome}
          onOpenSettings={onOpenSettings}
        />

        <div className="min-h-0 flex-1 overflow-y-auto px-3.5 py-4 pb-8">
          <div className="mx-auto flex w-full max-w-md flex-col gap-4">
            {/* Active Countdown Status Card */}
            <div className="glass-3d-card flex items-center justify-between gap-3 rounded-2xl px-4 py-3.5">
              <div className="flex min-w-0 items-center gap-2.5">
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
                <div className="min-w-0">
                  <p
                    className="text-[11px] font-bold uppercase tracking-wide"
                    style={{ color: 'var(--sp-surface-muted)' }}
                  >
                    {active ? 'Aktif Zamanlayıcı' : 'Durum'}
                  </p>
                  <p
                    className="text-lg font-black leading-tight tabular-nums"
                    style={{ color: active ? 'var(--sp-active)' : 'var(--sp-surface-text)' }}
                  >
                    {remainingSeconds != null
                      ? formatRemaining(remainingSeconds)
                      : endOfTrack
                        ? 'Şarkı Sonu'
                        : 'Kapalı'}
                  </p>
                </div>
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
            <div>
              <p
                className="mb-2 px-0.5 text-xs font-extrabold"
                style={{ color: 'var(--sp-text-muted)' }}
              >
                Hazır Süreler
              </p>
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
            </div>

            {/* Stopwatch-Style Custom Hours & Minutes Picker */}
            <div className="glass-3d-card flex flex-col gap-3 rounded-2xl p-4">
              <div className="flex items-center justify-between">
                <p
                  className="text-xs font-extrabold uppercase tracking-wide"
                  style={{ color: 'var(--sp-surface-text)' }}
                >
                  Özel Süre (Kronometre)
                </p>
                <span
                  className="text-[11px] font-bold tabular-nums"
                  style={{ color: 'var(--sp-surface-muted)' }}
                >
                  {customHours > 0 ? `${customHours} sa ` : ''}
                  {customMinutes} dk
                </span>
              </div>

              <div className="flex items-center justify-center gap-3">
                {/* Hours Drum */}
                <div className="flex flex-col items-center gap-1.5">
                  <span
                    className="text-[10px] font-extrabold uppercase tracking-wider"
                    style={{ color: 'var(--sp-surface-muted)' }}
                  >
                    Saat
                  </span>
                  <button
                    type="button"
                    onClick={() => stepHours(1)}
                    className="glass-3d-btn flex h-9 w-16 items-center justify-center rounded-xl"
                    aria-label="Saati artır"
                  >
                    <ChevronUp size={18} strokeWidth={2.7} />
                  </button>
                  <div
                    className="sp-inset-surface flex h-14 w-20 items-center justify-center rounded-2xl font-mono text-3xl font-black tabular-nums"
                    style={{ color: 'var(--sp-active)' }}
                  >
                    {customHours.toString().padStart(2, '0')}
                  </div>
                  <button
                    type="button"
                    onClick={() => stepHours(-1)}
                    className="glass-3d-btn flex h-9 w-16 items-center justify-center rounded-xl"
                    aria-label="Saati azalt"
                  >
                    <ChevronDown size={18} strokeWidth={2.7} />
                  </button>
                </div>

                {/* Colon Separator */}
                <span
                  className="mt-4 font-mono text-3xl font-black opacity-80"
                  style={{ color: 'var(--sp-surface-text)' }}
                  aria-hidden="true"
                >
                  :
                </span>

                {/* Minutes Drum */}
                <div className="flex flex-col items-center gap-1.5">
                  <span
                    className="text-[10px] font-extrabold uppercase tracking-wider"
                    style={{ color: 'var(--sp-surface-muted)' }}
                  >
                    Dakika
                  </span>
                  <button
                    type="button"
                    onClick={() => stepMinutes(1)}
                    className="glass-3d-btn flex h-9 w-16 items-center justify-center rounded-xl"
                    aria-label="Dakikayı artır"
                  >
                    <ChevronUp size={18} strokeWidth={2.7} />
                  </button>
                  <div
                    className="sp-inset-surface flex h-14 w-20 items-center justify-center rounded-2xl font-mono text-3xl font-black tabular-nums"
                    style={{ color: 'var(--sp-active)' }}
                  >
                    {customMinutes.toString().padStart(2, '0')}
                  </div>
                  <button
                    type="button"
                    onClick={() => stepMinutes(-1)}
                    className="glass-3d-btn flex h-9 w-16 items-center justify-center rounded-xl"
                    aria-label="Dakikayı azalt"
                  >
                    <ChevronDown size={18} strokeWidth={2.7} />
                  </button>
                </div>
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
