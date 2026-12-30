import { Heart, Minus, Pause, Play, RotateCcw, Plus } from 'lucide-react';
import { useState } from 'react';
import type { CSSProperties } from 'react';
import type { DimensionMode, GlassOpticsSettings } from '../../lib/theme';

interface Props {
  optics: GlassOpticsSettings;
  dimension: DimensionMode;
  onChange: (next: GlassOpticsSettings) => void;
  onReset: () => void;
}

interface SliderSpec {
  key: keyof GlassOpticsSettings;
  label: string;
  min: number;
  max: number;
  step: number;
  isPercentInt?: boolean;
}

const SLIDER_SPECS: SliderSpec[] = [
  { key: 'topOpacity', label: 'Üst Parlama Şiddeti', min: 0, max: 0.85, step: 0.01 },
  {
    key: 'topHeight',
    label: 'Üst Parlama Derinliği / Kavis',
    min: 25,
    max: 65,
    step: 1,
    isPercentInt: true,
  },
  { key: 'bottomOpacity', label: 'Alt Bombe Yansıması', min: 0, max: 0.55, step: 0.01 },
  { key: 'edgeOpacity', label: 'Kenar Işık Çizgisi', min: 0, max: 0.6, step: 0.01 },
  { key: 'depth', label: '3D Kabarıklık / Gölge', min: 0, max: 1, step: 0.01 },
  { key: 'convex', label: 'Dış Bükeylik / Kontrast', min: 0, max: 1, step: 0.01 },
];

export default function GlassOpticsTab({ optics, dimension, onChange, onReset }: Props) {
  const [previewPlaying, setPreviewPlaying] = useState(true);

  const updateKey = (spec: SliderSpec, rawVal: number) => {
    const clamped = Math.min(spec.max, Math.max(spec.min, rawVal));
    const rounded = spec.isPercentInt ? Math.round(clamped) : Number(clamped.toFixed(2));
    onChange({ ...optics, [spec.key]: rounded });
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden">
      {/* 1. FIXED TOP LIVE PREVIEW AREA — always visible while scrolling sliders */}
      <div className="sp-console-fon-stage flex flex-shrink-0 flex-col gap-1.5 rounded-2xl px-2.5 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <span
            className="text-[11px] font-bold uppercase tracking-wider opacity-85"
            style={{ color: 'var(--sp-text)' }}
          >
            Canlı Önizleme
          </span>
          {dimension !== 'cam' && (
            <span
              className="truncate text-[10px] font-semibold"
              style={{ color: 'var(--sp-active)' }}
            >
              Cam modunda ışık ayarları aktiftir
            </span>
          )}
        </div>

        <div className="flex items-center justify-between gap-1.5 py-1 sm:gap-2.5">
          {/* Active Capsule */}
          <button
            type="button"
            className="glass-3d-btn glass-3d-btn-active flex h-[38px] min-w-0 flex-1 items-center justify-center whitespace-nowrap rounded-full px-3 text-xs font-bold leading-none"
          >
            Tümü
          </button>

          {/* Passive Capsule */}
          <button
            type="button"
            className="glass-3d-btn flex h-[38px] min-w-0 flex-1 items-center justify-center whitespace-nowrap rounded-full px-3 text-xs font-bold leading-none"
          >
            Favoriler
          </button>

          {/* Round Play/Pause Toggle */}
          <button
            type="button"
            onClick={() => setPreviewPlaying((p) => !p)}
            aria-label={previewPlaying ? 'Önizleme duraklat' : 'Önizleme oynat'}
            title="Aktif / Pasif önizlemesini değiştir"
            className={`glass-3d-btn flex h-[40px] w-[40px] flex-shrink-0 items-center justify-center rounded-full ${
              previewPlaying ? 'glass-3d-btn-active' : ''
            }`}
          >
            {previewPlaying ? (
              <Pause size={17} className="fill-current" />
            ) : (
              <Play size={17} className="translate-x-[1px] fill-current" />
            )}
          </button>

          {/* Passive Round Icon Button */}
          <button
            type="button"
            aria-label="Örnek ikon butonu"
            className="glass-3d-btn flex h-[38px] w-[38px] flex-shrink-0 items-center justify-center rounded-full"
          >
            <Heart size={16} />
          </button>
        </div>
      </div>

      {/* 2. SCROLLABLE 6 LIVE OPTICS SLIDERS */}
      <div className="sp-console-fon-stage min-h-0 flex-1 overflow-y-auto rounded-2xl px-2.5 py-2.5 sm:px-3">
        <div className="flex flex-col gap-2.5">
          {SLIDER_SPECS.map((spec) => {
            const value = optics[spec.key];
            const pct = ((value - spec.min) / (spec.max - spec.min || 1)) * 100;
            const displayValue = spec.isPercentInt
              ? `${Math.round(value)}%`
              : `${Math.round(value * 100)}%`;

            return (
              <div
                key={spec.key}
                className="sp-console-inset flex flex-col gap-1 rounded-xl px-2.5 py-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="min-w-0 truncate text-[11.5px] font-bold leading-tight"
                    style={{ color: 'var(--sp-text)' }}
                  >
                    {spec.label}
                  </span>
                  <span
                    className="flex-shrink-0 text-[11px] font-extrabold tabular-nums"
                    style={{ color: 'var(--sp-active)' }}
                  >
                    {displayValue}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateKey(spec, value - spec.step)}
                    disabled={value <= spec.min}
                    aria-label={`${spec.label} azalt`}
                    className="glass-3d-btn flex h-[28px] w-[28px] flex-shrink-0 items-center justify-center rounded-full disabled:opacity-40"
                  >
                    <Minus size={14} strokeWidth={2.8} />
                  </button>

                  <input
                    type="range"
                    min={spec.min}
                    max={spec.max}
                    step={spec.step}
                    value={value}
                    onChange={(e) => updateKey(spec, Number(e.target.value))}
                    aria-label={spec.label}
                    className="progress-range min-w-0 flex-1"
                    style={{ '--range-pct': `${pct}%` } as CSSProperties}
                  />

                  <button
                    type="button"
                    onClick={() => updateKey(spec, value + spec.step)}
                    disabled={value >= spec.max}
                    aria-label={`${spec.label} artır`}
                    className="glass-3d-btn flex h-[28px] w-[28px] flex-shrink-0 items-center justify-center rounded-full disabled:opacity-40"
                  >
                    <Plus size={14} strokeWidth={2.8} />
                  </button>
                </div>
              </div>
            );
          })}

          {/* 3. RESET TO DEFAULTS BUTTON */}
          <button
            type="button"
            onClick={onReset}
            className="glass-3d-btn mt-0.5 flex h-[38px] w-full items-center justify-center gap-2 rounded-full text-xs font-extrabold"
          >
            <RotateCcw size={15} strokeWidth={2.5} />
            <span>Varsayılana Sıfırla</span>
          </button>
        </div>
      </div>
    </div>
  );
}
