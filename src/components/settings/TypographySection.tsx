import { Minus, Music2, Plus } from 'lucide-react';
import { FONT_FAMILY_STACKS } from '../../lib/theme';
import type { FontFamilyMode, FontWeightMode, TypographySettings } from '../../lib/theme';

interface Props {
  settings: TypographySettings;
  onChange: (next: TypographySettings) => void;
}

const FONT_OPTIONS: Array<{ id: FontFamilyMode; label: string; sample: string }> = [
  { id: 'sans', label: 'Standart', sample: 'Aa' },
  { id: 'serif', label: 'Klasik', sample: 'Aa' },
  { id: 'mono', label: 'Teknik', sample: 'Aa' },
];

const WEIGHT_OPTIONS: Array<{ id: FontWeightMode; label: string }> = [
  { id: 'normal', label: 'Normal' },
  { id: 'bold', label: 'Kalın' },
];

export default function TypographySection({ settings, onChange }: Props) {
  const stepScale = (delta: number) => {
    const nextScale = Math.min(125, Math.max(85, settings.fontScale + delta));
    onChange({ ...settings, fontScale: nextScale });
  };

  return (
    <div className="flex flex-col gap-3 pb-20">
      {/* Live Preview Card */}
      <div className="glass-3d-card rounded-3xl p-4">
        <p
          className="mb-2 text-[11px] font-bold uppercase tracking-wider"
          style={{ color: 'var(--sp-surface-muted)' }}
        >
          Canlı Önizleme
        </p>
        <div className="sp-inset-surface flex items-center gap-3 rounded-2xl px-3.5 py-3">
          <div
            className="glass-3d-icon-box flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl"
            style={{
              background:
                'linear-gradient(180deg, var(--sp-active-bright) 0%, var(--sp-active) 55%, var(--sp-active-dark) 100%)',
              color: 'var(--sp-active-contrast)',
            }}
          >
            <Music2 size={20} />
          </div>
          <div
            className="min-w-0 flex-1"
            style={{ fontFamily: FONT_FAMILY_STACKS[settings.fontFamily] }}
          >
            <p
              className="sp-fs-sm truncate leading-snug"
              style={{
                color: 'var(--sp-surface-text)',
                fontWeight: settings.fontWeight === 'bold' ? 800 : 600,
              }}
            >
              Saha Rüzgarı (Gece Kaydı)
            </p>
            <p
              className="sp-fs-xs mt-0.5 truncate"
              style={{
                color: 'var(--sp-surface-muted)',
                fontWeight: settings.fontWeight === 'bold' ? 600 : 400,
              }}
            >
              Paradise Ensemble • 03:48
            </p>
          </div>
        </div>
      </div>

      {/* Auto Contrast Switch */}
      <div className="glass-3d-card flex items-center justify-between gap-3 rounded-2xl p-4">
        <div className="min-w-0">
          <p className="text-sm font-bold" style={{ color: 'var(--sp-surface-text)' }}>
            Otomatik Kontrast
          </p>
        </div>
        <div className="sp-switch-bezel flex-shrink-0">
          <button
            type="button"
            onClick={() =>
              onChange({ ...settings, autoContrast: !settings.autoContrast })
            }
            aria-label={`Otomatik Kontrast ${settings.autoContrast ? 'açık' : 'kapalı'}`}
            aria-pressed={settings.autoContrast}
            className={`relative flex h-6 w-12 items-center rounded-full px-[3px] transition-all active:scale-95 ${
              settings.autoContrast ? 'glass-3d-toggle-neon' : 'glass-3d-toggle-off'
            }`}
          >
            <span
              className="glass-3d-knob h-4 w-4 rounded-full transition-transform duration-150"
              style={{
                transform: settings.autoContrast
                  ? 'translateX(22px)'
                  : 'translateX(0px)',
              }}
            />
          </button>
        </div>
      </div>

      {/* Font Size (- / % / +) */}
      <div className="glass-3d-card flex items-center justify-between gap-3 rounded-2xl p-4">
        <p className="text-sm font-bold" style={{ color: 'var(--sp-surface-text)' }}>
          Yazı Boyutu
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => stepScale(-5)}
            disabled={settings.fontScale <= 85}
            className="glass-3d-btn flex h-10 w-10 items-center justify-center rounded-xl disabled:opacity-45"
            aria-label="Yazı boyutunu küçült"
          >
            <Minus size={18} strokeWidth={2.7} />
          </button>
          <span
            className="glass-3d-pill-badge flex min-w-[56px] items-center justify-center rounded-full px-2.5 py-1.5 text-xs font-extrabold tabular-nums"
          >
            %{settings.fontScale}
          </span>
          <button
            type="button"
            onClick={() => stepScale(5)}
            disabled={settings.fontScale >= 125}
            className="glass-3d-btn flex h-10 w-10 items-center justify-center rounded-xl disabled:opacity-45"
            aria-label="Yazı boyutunu büyüt"
          >
            <Plus size={18} strokeWidth={2.7} />
          </button>
        </div>
      </div>

      {/* Font Weight (Normal / Kalın) */}
      <div className="glass-3d-card flex flex-col gap-2.5 rounded-2xl p-4">
        <p className="text-sm font-bold" style={{ color: 'var(--sp-surface-text)' }}>
          Yazı Kalınlığı
        </p>
        <div className="grid grid-cols-2 gap-2.5">
          {WEIGHT_OPTIONS.map((opt) => {
            const active = settings.fontWeight === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChange({ ...settings, fontWeight: opt.id })}
                aria-pressed={active}
                className={`glass-3d-btn min-h-[44px] rounded-2xl px-3 text-sm ${
                  active ? 'glass-3d-btn-active' : ''
                }`}
                style={{ fontWeight: opt.id === 'bold' ? 800 : 500 }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Font Family (3 offline options) */}
      <div className="glass-3d-card flex flex-col gap-2.5 rounded-2xl p-4">
        <p className="text-sm font-bold" style={{ color: 'var(--sp-surface-text)' }}>
          Yazı Tipi
        </p>
        <div className="grid grid-cols-3 gap-2">
          {FONT_OPTIONS.map((opt) => {
            const active = settings.fontFamily === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChange({ ...settings, fontFamily: opt.id })}
                aria-pressed={active}
                className={`glass-3d-btn flex min-h-[58px] flex-col items-center justify-center gap-0.5 rounded-2xl px-1.5 py-2 ${
                  active ? 'glass-3d-btn-active' : ''
                }`}
                style={{ fontFamily: FONT_FAMILY_STACKS[opt.id] }}
              >
                <span className="text-base font-extrabold leading-none">{opt.sample}</span>
                <span className="text-[11px] font-bold leading-tight">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
