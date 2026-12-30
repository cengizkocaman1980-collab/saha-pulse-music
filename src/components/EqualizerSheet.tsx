import { RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { EQ_LABELS, EQ_PRESETS, loadEqSettings } from '../lib/equalizer';
import type { EqSettings } from '../lib/equalizer';
import ModalHeader from './ModalHeader';

interface Props {
  open: boolean;
  onClose: () => void;
  onApply: (settings: EqSettings) => void;
}

export default function EqualizerSheet({ open, onClose, onApply }: Props) {
  const [settings, setSettings] = useState<EqSettings>(loadEqSettings);
  const [activePreset, setActivePreset] = useState<string>(settings.preset);
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    setHelpOpen(false);
  }, [open]);

  if (!open) return null;

  const update = (next: EqSettings) => {
    setSettings(next);
    onApply(next);
  };

  const toggleEnabled = () => {
    update({ ...settings, enabled: !settings.enabled });
  };

  const setGain = (index: number, value: number) => {
    const gains = settings.gains.map((g, i) => (i === index ? value : g));
    update({ ...settings, gains, preset: 'Özel' });
    setActivePreset('Özel');
  };

  const applyPreset = (name: string) => {
    update({ ...settings, enabled: true, preset: name, gains: [...EQ_PRESETS[name]] });
    setActivePreset(name);
  };

  const reset = () => {
    update({ enabled: false, preset: 'Düz', gains: [...EQ_PRESETS['Düz']] });
    setActivePreset('Düz');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/65 backdrop-blur-sm" onClick={onClose}>
      <div
        className="sp-main-panel max-h-[85dvh] w-full overflow-y-auto rounded-t-3xl pb-10"
        style={{ borderBottom: 'none' }}
        onClick={(e) => e.stopPropagation()}
      >
        <ModalHeader
          title="Ekolayzır"
          onBack={onClose}
          helpOpen={helpOpen}
          onToggleHelp={() => setHelpOpen((prev) => !prev)}
          onCloseHelp={() => setHelpOpen(false)}
          helpTitle="5 Bantlı Ekolayzır"
          helpText="Ekolayzırı açıp hazır ses profillerinden birini seçebilir veya 5 frekans bandını -12 dB ile +12 dB arasında ayrı ayrı ayarlayabilirsin. Sıfırla düğmesi ayarları Düz profiline döndürür."
          roundedTop
        />

        <div className="p-5 pb-0">
          <button
            onClick={toggleEnabled}
            className="glass-3d-card mb-5 flex w-full items-center justify-between rounded-2xl px-4 py-3"
          >
            <span className="text-sm font-bold" style={{ color: 'var(--sp-surface-text)' }}>
              {settings.enabled ? 'Açık' : 'Kapalı'}
            </span>
            <span className="sp-switch-bezel">
              <span
                className={`relative flex h-5 w-10 items-center rounded-full px-[2px] transition-colors ${
                  settings.enabled ? 'glass-3d-toggle-neon' : 'glass-3d-toggle-off'
                }`}
              >
                <span
                  className="glass-3d-knob h-3.5 w-3.5 rounded-full transition-transform duration-150"
                  style={{
                    transform: settings.enabled ? 'translateX(19px)' : 'translateX(0px)',
                  }}
                />
              </span>
            </span>
          </button>

          <div
            className={`transition-opacity ${settings.enabled ? '' : 'pointer-events-none opacity-40'}`}
          >
            <div className="mb-6 flex flex-wrap gap-2">
              {Object.keys(EQ_PRESETS).map((name) => (
                <button
                  key={name}
                  onClick={() => applyPreset(name)}
                  className={`glass-3d-btn rounded-full px-3 py-1.5 text-xs font-bold ${
                    activePreset === name ? 'glass-3d-btn-active' : ''
                  }`}
                >
                  {name}
                </button>
              ))}
              {activePreset === 'Özel' && (
                <span className="glass-3d-pill-badge rounded-full px-3 py-1.5 text-xs font-extrabold">
                  Özel
                </span>
              )}
            </div>

            <div className="flex items-end justify-between gap-2 px-1">
              {EQ_LABELS.map((label, i) => (
                <div key={label} className="flex flex-col items-center gap-2">
                  <span
                    className="text-[10px] font-bold tabular-nums"
                    style={{ color: 'var(--sp-active)' }}
                  >
                    {settings.gains[i] > 0 ? `+${settings.gains[i]}` : settings.gains[i]}
                  </span>
                  <input
                    type="range"
                    min={-12}
                    max={12}
                    step={1}
                    value={settings.gains[i]}
                    onChange={(e) => setGain(i, Number(e.target.value))}
                    className="vertical-range"
                    aria-label={`${label} Hz kazanç`}
                  />
                  <span className="text-[10px] font-semibold" style={{ color: 'var(--sp-text-muted)' }}>
                    {label}
                  </span>
                </div>
              ))}
            </div>

            <p className="mt-2 text-center text-[10px]" style={{ color: 'var(--sp-text-muted)' }}>
              -12 dB ... +12 dB
            </p>

            <button
              onClick={reset}
              className="glass-3d-btn mt-4 flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-bold"
            >
              <RotateCcw size={16} /> Sıfırla
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
