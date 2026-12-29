import { Box, Lock, Play, RotateCcw, Unlock } from 'lucide-react';
import { useState } from 'react';
import type {
  HslColor,
  ThemeChannelKey,
  ThemeSettings,
} from '../../lib/theme';
import {
  THEME_CHANNELS,
  hslToHex,
} from '../../lib/theme';
import ColorTube from './ColorTube';
import type { TubeAxis } from './ColorTube';

interface Props {
  settings: ThemeSettings;
  onUpdateColor: (key: ThemeChannelKey, color: HslColor) => void;
  onToggleLock: () => void;
  onToggle3d: () => void;
  onReset: () => void;
}

const HUE_SLIDER_BG =
  'linear-gradient(to right, #ff0000 0%, #ff8000 12%, #ffff00 24%, #80ff00 36%, #00ff00 45%, #00ff80 54%, #00ffff 62%, #0080ff 72%, #0000ff 80%, #8000ff 88%, #ff00ff 94%, #ff0000 100%)';

export default function AppearanceSection({
  settings,
  onUpdateColor,
  onToggleLock,
  onToggle3d,
  onReset,
}: Props) {
  const [selectedKey, setSelectedKey] = useState<ThemeChannelKey>('active');
  const [axis, setAxis] = useState<TubeAxis>('hue');
  const [confirmReset, setConfirmReset] = useState(false);

  const selectedDef =
    THEME_CHANNELS.find((c) => c.key === selectedKey) ?? THEME_CHANNELS[0];
  const selectedColor = settings.colors[selectedKey];
  const selectedHex = hslToHex(selectedColor);

  const lightnessTrackBg = `linear-gradient(to right, hsl(${selectedColor.h}, ${selectedColor.s}%, 4%) 0%, hsl(${selectedColor.h}, ${selectedColor.s}%, 50%) 50%, hsl(${selectedColor.h}, ${selectedColor.s}%, 96%) 100%)`;
  const satTrackBg = `linear-gradient(to right, hsl(${selectedColor.h}, 0%, ${Math.max(18, Math.min(82, selectedColor.l))}%) 0%, hsl(${selectedColor.h}, 100%, ${Math.max(25, Math.min(72, selectedColor.l))}%) 100%)`;

  const handleResetConfirm = () => {
    setConfirmReset(false);
    onReset();
  };

  return (
    <div className="flex flex-col gap-4 pb-6">
      {/* Compact live mini preview bar */}
      <div
        className="tactile-card overflow-hidden rounded-2xl border"
        style={{
          backgroundColor: 'var(--theme-bg)',
          borderColor: 'var(--theme-border)',
        }}
      >
        <div
          className="tactile-topbar flex items-center justify-between border-b px-3.5 py-2"
          style={{
            backgroundColor: 'var(--theme-topbar)',
            borderColor: 'var(--theme-border)',
          }}
        >
          <span
            className="text-xs font-semibold tracking-wide"
            style={{ color: 'var(--theme-topbar-text)' }}
          >
            Canlı Önizleme
          </span>
          <span
            className="tactile-btn rounded-full px-2.5 py-1 text-[10px] font-semibold"
            style={{
              backgroundColor: 'var(--theme-active)',
              color: 'var(--theme-active-contrast)',
            }}
          >
            Müzik Ekle
          </span>
        </div>
        <div className="flex items-center gap-3 px-3.5 py-3">
          <div
            className="tactile-card flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg border"
            style={{
              backgroundColor: 'var(--theme-surface)',
              borderColor: 'var(--theme-border)',
              color: 'var(--theme-active-bright)',
            }}
          >
            <Play size={14} className="fill-current translate-x-[1px]" />
          </div>
          <div className="min-w-0 flex-1">
            <p
              className="truncate text-xs font-semibold"
              style={{ color: 'var(--theme-text)' }}
            >
              Örnek Parça Başlığı
            </p>
            <p
              className="truncate text-[11px]"
              style={{ color: 'var(--theme-inactive)' }}
            >
              Sanatçı Adı • 03:42
            </p>
            <div
              className="mt-1.5 h-1 w-full overflow-hidden rounded-full"
              style={{ backgroundColor: 'var(--theme-track)' }}
            >
              <div
                className="h-full w-3/5 rounded-full"
                style={{ backgroundColor: 'var(--theme-active-bright)' }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Mode, Lock, and 3D Style Controls */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {/* Lock Toggle Button */}
        <button
          type="button"
          onClick={onToggleLock}
          aria-pressed={settings.locked}
          className="tactile-btn flex min-h-[48px] items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left transition-colors active:scale-[0.98]"
          style={{
            backgroundColor: settings.locked
              ? 'var(--theme-active-soft)'
              : 'var(--theme-surface)',
            borderColor: settings.locked
              ? 'var(--theme-active)'
              : 'var(--theme-border)',
          }}
        >
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-8 w-8 items-center justify-center rounded-xl"
              style={{
                backgroundColor: settings.locked
                  ? 'var(--theme-active)'
                  : 'var(--theme-surface-elevated)',
                color: settings.locked
                  ? 'var(--theme-active-contrast)'
                  : 'var(--theme-text)',
              }}
            >
              {settings.locked ? <Lock size={16} /> : <Unlock size={16} />}
            </span>
            <div className="min-w-0">
              <p
                className="text-xs font-semibold leading-tight"
                style={{ color: 'var(--theme-text)' }}
              >
                {settings.locked ? 'Tüpler Kilitli' : 'Kilit Açık'}
              </p>
              <p
                className="text-[10px] leading-tight"
                style={{ color: 'var(--theme-text-muted)' }}
              >
                {settings.locked
                  ? 'Değiştirmek için kilidi açın'
                  : 'Yanlış dokunuşları önler'}
              </p>
            </div>
          </div>
          <span
            className="text-[11px] font-semibold"
            style={{
              color: settings.locked
                ? 'var(--theme-active-bright)'
                : 'var(--theme-inactive)',
            }}
          >
            {settings.locked ? 'Aç' : 'Kilitle'}
          </span>
        </button>

        {/* 3D Tactile Glossy Toggle */}
        <button
          type="button"
          onClick={onToggle3d}
          aria-pressed={settings.style3d}
          className="tactile-btn flex min-h-[48px] items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left transition-colors active:scale-[0.98]"
          style={{
            backgroundColor: settings.style3d
              ? 'var(--theme-active-soft)'
              : 'var(--theme-surface)',
            borderColor: settings.style3d
              ? 'var(--theme-active)'
              : 'var(--theme-border)',
          }}
        >
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-8 w-8 items-center justify-center rounded-xl"
              style={{
                backgroundColor: settings.style3d
                  ? 'var(--theme-active)'
                  : 'var(--theme-surface-elevated)',
                color: settings.style3d
                  ? 'var(--theme-active-contrast)'
                  : 'var(--theme-text)',
              }}
            >
              <Box size={16} />
            </span>
            <div className="min-w-0">
              <p
                className="text-xs font-semibold leading-tight"
                style={{ color: 'var(--theme-text)' }}
              >
                3D Dokunsal Stil
              </p>
              <p
                className="text-[10px] leading-tight"
                style={{ color: 'var(--theme-text-muted)' }}
              >
                {settings.style3d ? 'Parlak kabartmalı görünüm' : 'Sade düz görünüm'}
              </p>
            </div>
          </div>
          <span
            className="relative h-6 w-11 flex-shrink-0 rounded-full transition-colors"
            style={{
              backgroundColor: settings.style3d
                ? 'var(--theme-active)'
                : 'var(--theme-surface-elevated)',
              border: '1px solid var(--theme-border)',
            }}
          >
            <span
              className="absolute top-[2px] h-[18px] w-[18px] rounded-full bg-white shadow-md transition-all"
              style={{ left: settings.style3d ? '22px' : '2px' }}
            />
          </span>
        </button>
      </div>

      {/* 6 Vertical Glass Color Tubes Panel */}
      <div
        className="tactile-card rounded-3xl border px-3 py-4 sm:px-5"
        style={{
          backgroundColor: 'var(--theme-surface)',
          borderColor: 'var(--theme-border)',
        }}
      >
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h3
              className="text-sm font-semibold"
              style={{ color: 'var(--theme-text)' }}
            >
              Renk Tüpleri
            </h3>
            <p
              className="truncate text-[11px]"
              style={{ color: 'var(--theme-text-muted)' }}
            >
              {settings.locked
                ? 'Kilit devrede — kaydırma kapalı'
                : 'Parmağınızla yukarı-aşağı sürükleyin'}
            </p>
          </div>

          {/* Axis segmented toggle */}
          <div
            className="tactile-inset flex flex-shrink-0 rounded-xl border p-0.5"
            style={{
              backgroundColor: 'var(--theme-bg)',
              borderColor: 'var(--theme-border)',
            }}
          >
            {(
              [
                { id: 'hue' as TubeAxis, label: 'Renk' },
                { id: 'lightness' as TubeAxis, label: 'Koyuluk' },
              ]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setAxis(opt.id)}
                className="min-h-[32px] whitespace-nowrap rounded-[10px] px-2.5 text-[11px] font-semibold transition-all"
                style={{
                  backgroundColor:
                    axis === opt.id ? 'var(--theme-active)' : 'transparent',
                  color:
                    axis === opt.id
                      ? 'var(--theme-active-contrast)'
                      : 'var(--theme-text-muted)',
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* 6 side-by-side glass color tubes */}
        <div className="grid grid-cols-6 gap-1.5 sm:gap-3.5">
          {THEME_CHANNELS.map((channel) => (
            <ColorTube
              key={channel.key}
              shortLabel={channel.shortLabel}
              fullLabel={channel.label}
              color={settings.colors[channel.key]}
              axis={axis}
              selected={selectedKey === channel.key}
              locked={settings.locked}
              style3d={settings.style3d}
              onSelect={() => setSelectedKey(channel.key)}
              onChange={(next) => onUpdateColor(channel.key, next)}
            />
          ))}
        </div>
      </div>

      {/* Selected Tube Precision Panel */}
      <div
        className={`tactile-card rounded-3xl border p-4 transition-opacity ${
          settings.locked ? 'opacity-70' : ''
        }`}
        style={{
          backgroundColor: 'var(--theme-surface)',
          borderColor: 'var(--theme-border)',
        }}
      >
        <div className="mb-4 flex items-center gap-3">
          {/* Live Preview Ring */}
          <div
            className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full p-1"
            style={{
              border: '2px solid var(--theme-active-bright)',
              backgroundColor: 'var(--theme-bg)',
              boxShadow: '0 0 14px var(--theme-active-glow)',
            }}
          >
            <div
              className="h-full w-full rounded-full border border-white/25"
              style={{ backgroundColor: selectedHex }}
            />
          </div>

          <div className="min-w-0 flex-1">
            <p
              className="truncate text-sm font-semibold"
              style={{ color: 'var(--theme-text)' }}
            >
              {selectedDef.label}
            </p>
            <p
              className="truncate text-[11px]"
              style={{ color: 'var(--theme-text-muted)' }}
            >
              {selectedDef.description}
            </p>
          </div>

          <span
            className="flex-shrink-0 rounded-xl border px-2.5 py-1.5 font-mono text-xs font-semibold uppercase tabular-nums"
            style={{
              backgroundColor: 'var(--theme-bg)',
              borderColor: 'var(--theme-border)',
              color: 'var(--theme-text)',
            }}
          >
            {selectedHex}
          </span>
        </div>

        {/* Precision Hue slider */}
        <div className="mb-3">
          <div className="mb-1 flex items-center justify-between text-[11px]">
            <span style={{ color: 'var(--theme-text-muted)' }}>
              Ana Renk (Ton)
            </span>
            <span
              className="font-mono tabular-nums"
              style={{ color: 'var(--theme-text)' }}
            >
              {selectedColor.h}°
            </span>
          </div>
          <div
            className="relative flex h-7 items-center rounded-full px-0.5"
            style={{ background: HUE_SLIDER_BG }}
          >
            <input
              type="range"
              min={0}
              max={360}
              step={1}
              disabled={settings.locked}
              value={selectedColor.h}
              onChange={(e) => {
                const h = Number(e.target.value);
                const s = selectedColor.s < 28 ? 62 : selectedColor.s;
                const l =
                  selectedColor.l < 8
                    ? 14
                    : selectedColor.l > 94
                      ? 88
                      : selectedColor.l;
                onUpdateColor(selectedKey, { h, s, l });
              }}
              className="color-slider w-full"
              style={
                {
                  '--slider-thumb-color': `hsl(${selectedColor.h}, 85%, 52%)`,
                } as React.CSSProperties
              }
              aria-label={`${selectedDef.label} ana renk`}
            />
          </div>
        </div>

        {/* Precision Lightness slider */}
        <div className="mb-3">
          <div className="mb-1 flex items-center justify-between text-[11px]">
            <span style={{ color: 'var(--theme-text-muted)' }}>
              Koyuluk / Parlaklık
            </span>
            <span
              className="font-mono tabular-nums"
              style={{ color: 'var(--theme-text)' }}
            >
              %{selectedColor.l}
            </span>
          </div>
          <div
            className="relative flex h-7 items-center rounded-full px-0.5"
            style={{ background: lightnessTrackBg }}
          >
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              disabled={settings.locked}
              value={selectedColor.l}
              onChange={(e) =>
                onUpdateColor(selectedKey, {
                  ...selectedColor,
                  l: Number(e.target.value),
                })
              }
              className="color-slider w-full"
              style={
                {
                  '--slider-thumb-color': selectedHex,
                } as React.CSSProperties
              }
              aria-label={`${selectedDef.label} koyuluk ve parlaklık`}
            />
          </div>
        </div>

        {/* Precision Saturation slider */}
        <div>
          <div className="mb-1 flex items-center justify-between text-[11px]">
            <span style={{ color: 'var(--theme-text-muted)' }}>
              Renk Canlılığı (Doygunluk)
            </span>
            <span
              className="font-mono tabular-nums"
              style={{ color: 'var(--theme-text)' }}
            >
              %{selectedColor.s}
            </span>
          </div>
          <div
            className="relative flex h-7 items-center rounded-full px-0.5"
            style={{ background: satTrackBg }}
          >
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              disabled={settings.locked}
              value={selectedColor.s}
              onChange={(e) =>
                onUpdateColor(selectedKey, {
                  ...selectedColor,
                  s: Number(e.target.value),
                })
              }
              className="color-slider w-full"
              style={
                {
                  '--slider-thumb-color': selectedHex,
                } as React.CSSProperties
              }
              aria-label={`${selectedDef.label} renk canlılığı`}
            />
          </div>
        </div>
      </div>

      {/* Reset to Default with In-App Confirmation */}
      {!confirmReset ? (
        <button
          type="button"
          onClick={() => setConfirmReset(true)}
          className="tactile-btn flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-sm font-semibold active:scale-[0.98]"
          style={{
            backgroundColor: 'var(--theme-surface)',
            borderColor: 'var(--theme-border)',
            color: 'var(--theme-text)',
          }}
        >
          <RotateCcw size={16} />
          Varsayılana Sıfırla
        </button>
      ) : (
        <div
          className="tactile-card rounded-2xl border p-4"
          style={{
            backgroundColor: 'var(--theme-surface)',
            borderColor: 'rgba(244, 63, 94, 0.45)',
          }}
        >
          <p
            className="mb-3 text-sm font-medium"
            style={{ color: 'var(--theme-text)' }}
          >
            Tüm görünüm renkleri ve stil ayarları orijinal koyu temaya sıfırlansın mı?
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="tactile-btn min-h-[44px] flex-1 rounded-xl border text-sm font-medium active:scale-[0.98]"
              style={{
                backgroundColor: 'var(--theme-surface-elevated)',
                borderColor: 'var(--theme-border)',
                color: 'var(--theme-text)',
              }}
            >
              İptal
            </button>
            <button
              type="button"
              onClick={handleResetConfirm}
              className="tactile-btn min-h-[44px] flex-1 rounded-xl bg-rose-500 text-sm font-semibold text-white active:scale-[0.98]"
            >
              Evet, Sıfırla
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
