import { useEffect, useState } from 'react';
import ModalHeader from './ModalHeader';

export const SLEEP_MINUTES = [5, 10, 15, 30, 45, 60, 90];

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
  onGoHome,
  onOpenSettings,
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
        className="sp-main-panel w-full rounded-t-3xl pb-10"
        style={{ borderBottom: 'none' }}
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
          onGoHome={onGoHome}
          onOpenSettings={onOpenSettings}
        />

        <div className="p-5 pb-0">
          {active && (
            <div className="glass-3d-card mb-4 flex items-center justify-between rounded-2xl px-4 py-3">
              <span className="text-sm font-bold" style={{ color: 'var(--sp-active)' }}>
                {remainingSeconds != null
                  ? `Kalan süre: ${formatRemaining(remainingSeconds)}`
                  : 'Şarkı bitince duracak'}
              </span>
              <button
                onClick={() => onSet('off')}
                className="glass-3d-btn rounded-full px-3 py-1.5 text-xs font-bold"
              >
                İptal Et
              </button>
            </div>
          )}

          <p className="mb-2 text-xs font-semibold" style={{ color: 'var(--sp-text-muted)' }}>
            Süre seçin
          </p>
          <div className="mb-4 flex flex-wrap gap-2">
            {SLEEP_MINUTES.map((minutes) => (
              <button
                key={minutes}
                onClick={() => onSet(minutes)}
                className={`glass-3d-btn rounded-full px-4 py-2 text-sm font-bold ${
                  remainingSeconds != null &&
                  Math.abs(remainingSeconds - minutes * 60) < 60
                    ? 'glass-3d-btn-active'
                    : ''
                }`}
              >
                {minutes} dk
              </button>
            ))}
          </div>

          <button
            onClick={() => onSet('endOfTrack')}
            className={`glass-3d-btn flex w-full items-center justify-center rounded-2xl py-3 text-sm font-bold ${
              endOfTrack ? 'glass-3d-btn-active' : ''
            }`}
          >
            Çalan şarkı bitince dur
          </button>
        </div>
      </div>
    </div>
  );
}
