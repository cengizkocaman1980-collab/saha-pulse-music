import { useEffect, useState } from 'react';
import ModalHeader from './ModalHeader';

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
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    setHelpOpen(false);
  }, [open]);

  if (!open) return null;

  const active = remainingSeconds != null || endOfTrack;

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/65 backdrop-blur-sm" onClick={onClose}>
      <div
        className="w-full rounded-t-3xl border-t border-white/15 bg-neutral-900 pb-10"
        onClick={(e) => e.stopPropagation()}
      >
        <ModalHeader
          title="Uyku Zamanlayıcısı"
          onBack={onClose}
          helpOpen={helpOpen}
          onToggleHelp={() => setHelpOpen((prev) => !prev)}
          onCloseHelp={() => setHelpOpen(false)}
          helpTitle="Uyku Zamanlayıcısı"
          helpText="Belirli bir süre seçerek veya çalan şarkının bitimini ayarlayarak müziği otomatik duraklatabilirsin. Süre dolduğunda oynatma durur; uygulama kapanmaz."
          roundedTop
        />

        <div className="p-5 pb-0">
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
        </div>
      </div>
    </div>
  );
}
