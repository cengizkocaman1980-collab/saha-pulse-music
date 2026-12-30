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
        className="max-h-[85dvh] w-full overflow-y-auto rounded-t-3xl border-t border-white/15 bg-neutral-900 pb-10"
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
          className="mb-5 flex w-full items-center justify-between rounded-xl bg-neutral-800/80 px-4 py-3"
        >
          <span className="text-sm font-medium text-white">
            {settings.enabled ? 'Açık' : 'Kapalı'}
          </span>
          <span
            className={`relative h-6 w-11 rounded-full transition-colors ${
              settings.enabled ? 'bg-emerald-500' : 'bg-neutral-600'
            }`}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${
                settings.enabled ? 'left-[22px]' : 'left-0.5'
              }`}
            />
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
                className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                  activePreset === name
                    ? 'bg-emerald-500 text-black'
                    : 'bg-neutral-800 text-neutral-300'
                }`}
              >
                {name}
              </button>
            ))}
            {activePreset === 'Özel' && (
              <span className="rounded-full bg-emerald-500/20 px-3 py-1.5 text-xs font-medium text-emerald-400">
                Özel
              </span>
            )}
          </div>

          <div className="flex items-end justify-between gap-2 px-1">
            {EQ_LABELS.map((label, i) => (
              <div key={label} className="flex flex-col items-center gap-2">
                <span className="text-[10px] font-medium text-emerald-400">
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
                <span className="text-[10px] text-neutral-400">{label}</span>
              </div>
            ))}
          </div>

          <p className="mt-2 text-center text-[10px] text-neutral-500">-12 dB ... +12 dB</p>

          <button
            onClick={reset}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-neutral-800 py-3 text-sm font-medium text-neutral-200 active:bg-neutral-700"
          >
            <RotateCcw size={16} /> Sıfırla
          </button>
        </div>
        </div>
      </div>
    </div>
  );
}
