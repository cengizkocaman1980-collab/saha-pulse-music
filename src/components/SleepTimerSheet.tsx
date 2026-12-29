import { Moon, X } from 'lucide-react';

export const SLEEP_MINUTES = [5, 10, 15, 30, 45, 60, 90];

interface Props {
  open: boolean;
  onClose: () => void;
  onSet: (minutes: number | 'endOfTrack' | 'off') => void;
  remainingSeconds: number | null;
  endOfTrack: boolean;
}

function formatRemaining(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default function SleepTimerSheet({
  open,
  onClose,
  onSet,
  remainingSeconds,
  endOfTrack,
}: Props) {
  if (!open) return null;

  const active = remainingSeconds != null || endOfTrack;

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/60" onClick={onClose}>
      <div
        className="w-full rounded-t-3xl border-t border-white/10 bg-neutral-900 p-5 pb-10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center gap-3">
          <Moon size={20} className="text-emerald-400" />
          <h2 className="font-semibold text-white">Uyku Zamanlayıcısı</h2>
          <button
            onClick={onClose}
            className="ml-auto rounded-full px-3 py-1.5 text-sm text-neutral-400 active:bg-white/10"
          >
            Kapat
          </button>
        </div>

        {active && (
          <div className="mb-4 flex items-center justify-between rounded-xl bg-emerald-500/10 px-4 py-3">
            <span className="text-sm text-emerald-400">
              {remainingSeconds != null
                ? `Kalan süre: ${formatRemaining(remainingSeconds)}`
                : 'Şarkı bitince duracak'}
            </span>
            <button
              onClick={() => onSet('off')}
              className="rounded-full bg-neutral-800 px-3 py-1.5 text-xs font-medium text-neutral-200 active:bg-neutral-700"
            >
              İptal Et
            </button>
          </div>
        )}

        <p className="mb-2 text-xs text-neutral-500">Süre seçin</p>
        <div className="mb-4 flex flex-wrap gap-2">
          {SLEEP_MINUTES.map((minutes) => (
            <button
              key={minutes}
              onClick={() => onSet(minutes)}
              className={`rounded-full px-4 py-2 text-sm font-medium ${
                remainingSeconds != null &&
                Math.abs(remainingSeconds - minutes * 60) < 60
                  ? 'bg-emerald-500 text-black'
                  : 'bg-neutral-800 text-neutral-200 active:bg-neutral-700'
              }`}
            >
              {minutes} dk
            </button>
          ))}
        </div>

        <button
          onClick={() => onSet('endOfTrack')}
          className={`flex w-full items-center justify-center rounded-xl py-3 text-sm font-medium ${
            endOfTrack
              ? 'bg-emerald-500 text-black'
              : 'bg-neutral-800 text-neutral-200 active:bg-neutral-700'
          }`}
        >
          Çalan şarkı bitince dur
        </button>

        <p className="mt-3 text-center text-[11px] text-neutral-500">
          Süre dolduğunda müzik duraklatılır; uygulama kapanmaz.
        </p>
      </div>
    </div>
  );
}
