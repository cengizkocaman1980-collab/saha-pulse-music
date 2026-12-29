import { ArrowLeft, Check, Minus, Plus, RotateCcw, Save } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import {
  MENU_FONU_GRADIENT,
  THEME_PRESETS,
  TUBE_CHANNELS,
  getMenuRawRgb,
  rgbToHex,
} from '../../lib/theme';
import type { PresetId, ThemeSettings, TubeChannelKey } from '../../lib/theme';
import SahaPulseLogo from '../SahaPulseLogo';
import ColorTube from './ColorTube';

interface Props {
  settings: ThemeSettings;
  onChangeChannel: (key: TubeChannelKey, pos: number) => void;
  onToggleChannelLock: (key: TubeChannelKey) => void;
  onSelectChannel: (key: TubeChannelKey) => void;
  onToggleMasterLock: () => void;
  onChangeMenuBg: (pos: number) => void;
  onToggleMenuBgLock: () => void;
  onApplyPreset: (presetId: PresetId) => void;
  onStepActiveChannel: (delta: number) => void;
  onSave: () => void;
  onReset: () => void;
  onBack: () => void;
}

export default function AppearanceSection({
  settings,
  onChangeChannel,
  onToggleChannelLock,
  onSelectChannel,
  onToggleMasterLock,
  onChangeMenuBg,
  onToggleMenuBgLock,
  onApplyPreset,
  onStepActiveChannel,
  onSave,
  onReset,
  onBack,
}: Props) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const menuTrackRef = useRef<HTMLDivElement>(null);
  const menuDraggingRef = useRef(false);

  const menuBlocked = settings.masterLocked || settings.menuBgLocked;
  const menuPreviewHex = rgbToHex(getMenuRawRgb(settings.menuBg));

  const updateMenuFromX = useCallback(
    (clientX: number) => {
      const el = menuTrackRef.current;
      if (!el || menuBlocked) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0) return;
      const pct = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      onChangeMenuBg(Number(pct.toFixed(4)));
    },
    [menuBlocked, onChangeMenuBg]
  );

  const handleMenuDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (menuBlocked) return;
    e.preventDefault();
    menuDraggingRef.current = true;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    updateMenuFromX(e.clientX);
  };

  const handleMenuMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!menuDraggingRef.current || menuBlocked) return;
    e.preventDefault();
    updateMenuFromX(e.clientX);
  };

  const handleMenuEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!menuDraggingRef.current) return;
    menuDraggingRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handleSaveClick = () => {
    onSave();
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1600);
  };

  const handleResetConfirm = () => {
    setConfirmReset(false);
    onReset();
  };

  return (
    <div className="flex flex-col gap-3 pb-4">
      {/* Double-framed dark metallic 3D color mixer console */}
      <div className="glass-3d-console-outer rounded-[26px] p-1.5 sm:p-2">
        <div className="glass-3d-console-inner flex flex-col gap-3.5 rounded-[20px] p-2.5 sm:p-4">
          {/* A) TOP CONTROL STRIP: Mini Logo + Tema Kilidi + M.Fonu Horizontal Slider */}
          <div className="glass-3d-inset flex items-center gap-2 rounded-2xl px-2 py-2 sm:gap-3 sm:px-3">
            {/* Far left: Mini 3D SP logo badge */}
            <SahaPulseLogo variant="mini" />

            {/* Master "Tema Kilidi" button */}
            <button
              type="button"
              onClick={onToggleMasterLock}
              aria-pressed={settings.masterLocked}
              className="flex flex-shrink-0 flex-col items-center justify-center gap-1 rounded-xl px-2 py-1.5 transition-all active:scale-95"
              style={{
                background: settings.masterLocked
                  ? 'linear-gradient(180deg, rgba(22, 163, 74, 0.36) 0%, rgba(5, 46, 22, 0.72) 100%)'
                  : 'linear-gradient(180deg, rgba(255,255,255,0.08) 0%, rgba(0,0,0,0.45) 100%)',
                border: settings.masterLocked
                  ? '1.5px solid #4ade80'
                  : '1px solid rgba(255,255,255,0.22)',
                boxShadow: settings.masterLocked
                  ? '0 0 14px rgba(34, 197, 94, 0.72), inset 0 1px 0 rgba(255,255,255,0.4)'
                  : 'inset 0 2px 5px rgba(0,0,0,0.65)',
              }}
            >
              <span
                className={`relative flex h-5 w-10 items-center rounded-full px-[2px] ${
                  settings.masterLocked
                    ? 'glass-3d-toggle-neon'
                    : 'glass-3d-toggle-off'
                }`}
              >
                <span
                  className="glass-3d-knob h-3.5 w-3.5 rounded-full transition-transform duration-150"
                  style={{
                    transform: settings.masterLocked
                      ? 'translateX(19px)'
                      : 'translateX(0px)',
                  }}
                />
              </span>
              <span
                className="whitespace-nowrap text-[9px] font-bold leading-none tracking-tight"
                style={{
                  color: settings.masterLocked ? '#4ade80' : '#d2dfef',
                }}
              >
                Tema Kilidi
              </span>
            </button>

            {/* Right: M.Fonu horizontal thin glass rainbow slider + mini lock toggle */}
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex items-center justify-between gap-1.5">
                <span
                  className="truncate text-[10px] font-bold leading-none"
                  style={{ color: 'var(--theme-text-muted)' }}
                >
                  M.Fonu
                </span>
                <button
                  type="button"
                  onClick={onToggleMenuBgLock}
                  disabled={settings.masterLocked}
                  aria-label={`M.Fonu ${menuBlocked ? 'kilitli' : 'açık'}`}
                  aria-pressed={!settings.menuBgLocked}
                  className={`relative flex h-4 w-8 flex-shrink-0 items-center rounded-full px-[2px] transition-all active:scale-95 disabled:opacity-50 ${
                    !menuBlocked ? 'glass-3d-toggle-neon' : 'glass-3d-toggle-off'
                  }`}
                >
                  <span
                    className="glass-3d-knob h-2.5 w-2.5 rounded-full transition-transform duration-150"
                    style={{
                      transform: !menuBlocked
                        ? 'translateX(15px)'
                        : 'translateX(0px)',
                    }}
                  />
                </button>
              </div>

              <div
                ref={menuTrackRef}
                role="slider"
                tabIndex={menuBlocked ? -1 : 0}
                aria-label="Menü fonu renk sürgüsü"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(settings.menuBg * 100)}
                aria-disabled={menuBlocked}
                onPointerDown={handleMenuDown}
                onPointerMove={handleMenuMove}
                onPointerUp={handleMenuEnd}
                onPointerCancel={handleMenuEnd}
                className={`relative flex h-6 w-full items-center rounded-full ${
                  menuBlocked ? 'cursor-not-allowed opacity-55' : 'cursor-ew-resize'
                }`}
                style={{
                  touchAction: 'none',
                  background: MENU_FONU_GRADIENT,
                  border: '1px solid rgba(255,255,255,0.34)',
                  boxShadow:
                    'inset 0 2px 5px rgba(0,0,0,0.65), 0 1px 0 rgba(255,255,255,0.18)',
                }}
              >
                {/* Glossy horizontal glass sheen */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-1/2 rounded-t-full"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(255,255,255,0.52) 0%, rgba(255,255,255,0) 100%)',
                  }}
                />
                {/* Vertical metallic 3D thumb with white border */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 z-10 h-7 w-3 -translate-x-1/2 -translate-y-1/2 rounded-[5px] border-2 border-white"
                  style={{
                    left: `calc(${settings.menuBg * 100}% * 0.88 + 6%)`,
                    background:
                      'linear-gradient(90deg, #e2e8f0 0%, #64748b 50%, #1e293b 100%)',
                    boxShadow: `0 2px 7px rgba(0,0,0,0.9), 0 0 8px ${menuPreviewHex}`,
                  }}
                />
              </div>
            </div>
          </div>

          {/* B) 4-PRESET 3D GLOSSY CAPSULE BUTTONS */}
          <div className="grid grid-cols-4 gap-1.5 sm:gap-2.5">
            {THEME_PRESETS.map((preset) => {
              const isSelected = settings.presetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onApplyPreset(preset.id)}
                  disabled={settings.masterLocked}
                  aria-pressed={isSelected}
                  className={`glass-3d-btn flex min-h-[38px] items-center justify-center gap-1 rounded-full px-1.5 text-[10.5px] font-bold whitespace-nowrap disabled:opacity-55 sm:gap-1.5 sm:text-xs ${
                    isSelected ? 'glass-3d-btn-active' : ''
                  }`}
                  style={
                    isSelected
                      ? undefined
                      : { color: 'var(--theme-text)' }
                  }
                >
                  <span
                    className="h-2.5 w-2.5 flex-shrink-0 rounded-full border border-white/75"
                    style={{
                      backgroundColor: preset.dotColor,
                      boxShadow: `0 0 7px ${preset.dotColor}`,
                    }}
                  />
                  <span className="truncate">{preset.label}</span>
                </button>
              );
            })}
          </div>

          {/* C + D) 6 CHANNEL LOCK TOGGLES & 6 THIN 3D GLASS VERTICAL TUBES */}
          <div className="glass-3d-inset rounded-2xl px-1.5 py-3 sm:px-4 sm:py-4">
            <div className="grid grid-cols-6 gap-1 sm:gap-3">
              {TUBE_CHANNELS.map((channel) => (
                <ColorTube
                  key={channel.key}
                  channelKey={channel.key}
                  label={channel.label}
                  position={settings.channels[channel.key]}
                  isActive={settings.activeChannel === channel.key}
                  isLocked={settings.locks[channel.key]}
                  masterLocked={settings.masterLocked}
                  onToggleChannel={() => onToggleChannelLock(channel.key)}
                  onSelectChannel={() => onSelectChannel(channel.key)}
                  onChange={(pos) => onChangeChannel(channel.key, pos)}
                />
              ))}
            </div>
          </div>

          {/* Inline Reset Confirmation Bar (when triggered) */}
          {confirmReset && (
            <div
              className="glass-3d-card flex flex-col gap-2.5 rounded-2xl p-3 sm:flex-row sm:items-center sm:justify-between"
              style={{ borderColor: 'rgba(244, 63, 94, 0.58)' }}
            >
              <p className="text-xs font-semibold text-white">
                Tüm renk tüpleri varsayılan Karbon temasına sıfırlansın mı?
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="glass-3d-btn min-h-[38px] flex-1 rounded-xl px-4 text-xs font-bold text-white sm:flex-none"
                >
                  İptal
                </button>
                <button
                  type="button"
                  onClick={handleResetConfirm}
                  className="glass-3d-btn glass-3d-btn-danger min-h-[38px] flex-1 rounded-xl px-4 text-xs font-bold sm:flex-none"
                >
                  Sıfırla
                </button>
              </div>
            </div>
          )}

          {/* E) BOTTOM ACTION BAR: 5 Square 3D Glossy Buttons */}
          <div className="flex items-center justify-between gap-2 pt-0.5">
            {/* Left Group: Back + Reset */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onBack}
                className="glass-3d-btn flex h-12 w-12 items-center justify-center rounded-2xl text-white"
                aria-label="Geri"
                title="Geri"
              >
                <ArrowLeft size={20} />
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset((v) => !v)}
                className="glass-3d-btn flex h-12 w-12 items-center justify-center rounded-2xl text-white"
                aria-label="Varsayılana Sıfırla"
                title="Varsayılana Sıfırla"
              >
                <RotateCcw size={19} />
              </button>
            </div>

            {/* Subtle save feedback message */}
            {savedNotice && (
              <span
                className="glass-3d-pill-badge flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-extrabold"
              >
                <Check size={12} /> Kaydedildi
              </span>
            )}

            {/* Right Group: Fine Adjust - , + , Save (turquoise 3D glowing frame) */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onStepActiveChannel(-0.015)}
                disabled={settings.masterLocked || settings.locks[settings.activeChannel]}
                className="glass-3d-btn flex h-12 w-12 items-center justify-center rounded-2xl text-white disabled:opacity-45"
                aria-label="Hassas ayar azalt"
                title="Hassas ayar (-)"
              >
                <Minus size={20} />
              </button>
              <button
                type="button"
                onClick={() => onStepActiveChannel(0.015)}
                disabled={settings.masterLocked || settings.locks[settings.activeChannel]}
                className="glass-3d-btn flex h-12 w-12 items-center justify-center rounded-2xl text-white disabled:opacity-45"
                aria-label="Hassas ayar artır"
                title="Hassas ayar (+)"
              >
                <Plus size={20} />
              </button>
              <button
                type="button"
                onClick={handleSaveClick}
                className="glass-3d-btn glass-3d-btn-cyan flex h-12 w-12 items-center justify-center rounded-2xl"
                aria-label="Temayı kaydet"
                title="Kaydet"
              >
                {savedNotice ? <Check size={20} strokeWidth={2.7} /> : <Save size={20} />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
