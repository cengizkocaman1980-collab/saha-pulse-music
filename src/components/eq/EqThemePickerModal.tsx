import {
  Activity,
  AudioLines,
  Check,
  Gauge,
  ListMusic,
  Music,
  ShieldCheck,
  SlidersHorizontal,
  Volume2,
  X,
} from 'lucide-react';
import { EQ_THEME_LIST } from '../../lib/equalizer';
import type { EqThemeId } from '../../lib/equalizer';

interface EqThemePickerModalProps {
  open: boolean;
  activeTheme: EqThemeId;
  onSelect: (theme: EqThemeId) => void;
  onClose: () => void;
}

function ThemeIcon({ id }: { id: EqThemeId }) {
  switch (id) {
    case 'amp':
      return <Volume2 size={20} strokeWidth={2.4} />;
    case 'spectrum':
      return <Activity size={20} strokeWidth={2.4} />;
    case 'fader':
      return <Gauge size={20} strokeWidth={2.4} />;
    case 'quicklist':
      return <ListMusic size={20} strokeWidth={2.4} />;
    case 'prolimiter':
      return <ShieldCheck size={20} strokeWidth={2.4} />;
    case 'orchestra':
      return <Music size={20} strokeWidth={2.4} />;
    default:
      return <SlidersHorizontal size={20} strokeWidth={2.4} />;
  }
}

export default function EqThemePickerModal({
  open,
  activeTheme,
  onSelect,
  onClose,
}: EqThemePickerModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center bg-black/72 p-3 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Ekolayzer Temaları"
      onClick={onClose}
    >
      <div
        className="sp-main-panel flex max-h-[88dvh] w-full max-w-sm flex-col overflow-hidden rounded-[26px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="glass-3d-topbar flex flex-shrink-0 items-center justify-between gap-2 px-4 py-3"
          style={{ borderBottomColor: 'var(--sp-frame-soft-border)' }}
        >
          <div className="flex items-center gap-2">
            <AudioLines size={18} style={{ color: 'var(--sp-active)' }} />
            <h3
              className="text-[15px] font-extrabold leading-tight"
              style={{ color: 'var(--sp-frame-text)' }}
            >
              Ekolayzer Temaları (7)
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="glass-3d-btn flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl"
            aria-label="Kapat"
          >
            <X size={16} strokeWidth={2.6} />
          </button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-3">
          {EQ_THEME_LIST.map((theme) => {
            const selected = activeTheme === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => {
                  onSelect(theme.id);
                  onClose();
                }}
                aria-pressed={selected}
                className={`glass-3d-btn flex w-full items-center gap-2.5 rounded-2xl px-2.5 py-2 text-left ${
                  selected ? 'glass-3d-btn-active' : ''
                }`}
              >
                <span
                  className="glass-3d-icon-box flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl"
                  style={{
                    background: selected
                      ? 'rgba(255,255,255,0.22)'
                      : 'linear-gradient(180deg, var(--sp-active-bright) 0%, var(--sp-active) 55%, var(--sp-active-dark) 100%)',
                    color: selected ? 'currentColor' : 'var(--sp-active-contrast)',
                  }}
                >
                  <ThemeIcon id={theme.id} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[12.5px] font-extrabold leading-snug">
                    {theme.name}
                  </span>
                  <span className="mt-0.5 block text-[10.5px] leading-snug opacity-85">
                    {theme.description}
                  </span>
                </span>
                {selected && (
                  <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-white/25">
                    <Check size={14} strokeWidth={3} />
                  </span>
                )}
              </button>
            );
          })}

          <div className="glass-3d-card mt-1 rounded-2xl p-3">
            <p
              className="mb-1.5 text-[11px] font-extrabold"
              style={{ color: 'var(--sp-active)' }}
            >
              Kullanım ve Güvenlik Notları
            </p>
            <ul
              className="flex flex-col gap-1.5 text-[10.5px] leading-relaxed"
              style={{ color: 'var(--sp-surface-text)' }}
            >
              <li>• Yeşil anahtar kapalıyken tüm tuşlar ve ayarlar kilitlenir.</li>
              <li>• 20 ve 30 bantta sürgü alanını yana kaydırarak tüm frekanslara ulaşabilirsiniz.</li>
              <li>• Yüksek ses yükseltmede hoparlör koruması için Aşırı Ses Koruması (Limiter) açık tutulmalıdır.</li>
              <li>• Orkestra Sahnesi&apos;nde dokunduğunuz enstrüman kendi frekans aralığını öne çıkarır.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
