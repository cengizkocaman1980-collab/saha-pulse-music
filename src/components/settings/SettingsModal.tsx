import {
  ArrowLeft,
  ChevronRight,
  Info,
  Palette,
  Sliders,
  Timer,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type {
  HslColor,
  ThemeChannelKey,
  ThemeSettings,
} from '../../lib/theme';
import AppearanceSection from './AppearanceSection';

export type SettingsSectionId = 'appearance' | 'audio' | 'about';

interface SectionDef {
  id: SettingsSectionId;
  label: string;
  Icon: typeof Palette;
}

const SETTINGS_SECTIONS: SectionDef[] = [
  { id: 'appearance', label: 'Görünüm', Icon: Palette },
  { id: 'audio', label: 'Ses', Icon: Sliders },
  { id: 'about', label: 'Hakkında', Icon: Info },
];

interface Props {
  open: boolean;
  onClose: () => void;
  themeSettings: ThemeSettings;
  onUpdateColor: (key: ThemeChannelKey, color: HslColor) => void;
  onToggleLock: () => void;
  onToggle3d: () => void;
  onResetTheme: () => void;
  onOpenEqualizer: () => void;
  onOpenSleepTimer: () => void;
  trackCount: number;
  playlistCount: number;
}

export default function SettingsModal({
  open,
  onClose,
  themeSettings,
  onUpdateColor,
  onToggleLock,
  onToggle3d,
  onResetTheme,
  onOpenEqualizer,
  onOpenSleepTimer,
  trackCount,
  playlistCount,
}: Props) {
  const [activeSection, setActiveSection] =
    useState<SettingsSectionId>('appearance');

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col overflow-hidden"
      style={{
        backgroundColor: 'var(--theme-bg)',
        color: 'var(--theme-text)',
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Ayarlar"
    >
      {/* Top Bar */}
      <header
        className="tactile-topbar flex min-h-[56px] flex-shrink-0 items-center justify-between border-b px-3 py-2"
        style={{
          backgroundColor: 'var(--theme-topbar)',
          borderColor: 'var(--theme-border)',
        }}
      >
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-full transition-colors active:opacity-75"
            style={{ color: 'var(--theme-topbar-text)' }}
            aria-label="Geri"
          >
            <ArrowLeft size={22} />
          </button>
          <h2
            className="text-lg font-bold tracking-tight"
            style={{ color: 'var(--theme-topbar-text)' }}
          >
            Ayarlar
          </h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="flex h-11 w-11 items-center justify-center rounded-full transition-colors active:opacity-75"
          style={{ color: 'var(--theme-inactive)' }}
          aria-label="Kapat"
        >
          <X size={20} />
        </button>
      </header>

      {/* Modular Category Tabs */}
      <div
        className="flex-shrink-0 border-b px-4 py-2.5"
        style={{
          backgroundColor: 'var(--theme-bg)',
          borderColor: 'var(--theme-border)',
        }}
      >
        <div className="mx-auto flex max-w-3xl gap-2 overflow-x-auto">
          {SETTINGS_SECTIONS.map(({ id, label, Icon }) => {
            const active = activeSection === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveSection(id)}
                className="tactile-btn flex min-h-[40px] flex-shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 py-2 text-xs font-semibold transition-all active:scale-95"
                style={{
                  backgroundColor: active
                    ? 'var(--theme-active)'
                    : 'var(--theme-surface)',
                  borderColor: active
                    ? 'var(--theme-active)'
                    : 'var(--theme-border)',
                  color: active
                    ? 'var(--theme-active-contrast)'
                    : 'var(--theme-inactive)',
                }}
              >
                <Icon size={15} />
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Active Section Body */}
      <div className="flex-1 overflow-y-auto px-4 pt-4">
        <div className="mx-auto w-full max-w-3xl">
          {activeSection === 'appearance' && (
            <AppearanceSection
              settings={themeSettings}
              onUpdateColor={onUpdateColor}
              onToggleLock={onToggleLock}
              onToggle3d={onToggle3d}
              onReset={onResetTheme}
            />
          )}

          {activeSection === 'audio' && (
            <div className="flex flex-col gap-3 pb-8">
              <p
                className="px-1 text-xs"
                style={{ color: 'var(--theme-text-muted)' }}
              >
                Mevcut ses işleme araçlarına buradan hızlıca ulaşabilirsiniz.
              </p>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenEqualizer();
                }}
                className="tactile-card flex min-h-[64px] w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left active:scale-[0.99]"
                style={{
                  backgroundColor: 'var(--theme-surface)',
                  borderColor: 'var(--theme-border)',
                }}
              >
                <span
                  className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: 'var(--theme-active-soft)',
                    color: 'var(--theme-active-bright)',
                  }}
                >
                  <Sliders size={18} />
                </span>
                <div className="min-w-0 flex-1">
                  <p
                    className="text-sm font-semibold"
                    style={{ color: 'var(--theme-text)' }}
                  >
                    Ekolayzır
                  </p>
                  <p
                    className="text-xs"
                    style={{ color: 'var(--theme-text-muted)' }}
                  >
                    5 bantlı ses ayarı ve hazır profiller
                  </p>
                </div>
                <ChevronRight
                  size={18}
                  style={{ color: 'var(--theme-inactive)' }}
                />
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSleepTimer();
                }}
                className="tactile-card flex min-h-[64px] w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left active:scale-[0.99]"
                style={{
                  backgroundColor: 'var(--theme-surface)',
                  borderColor: 'var(--theme-border)',
                }}
              >
                <span
                  className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: 'var(--theme-active-soft)',
                    color: 'var(--theme-active-bright)',
                  }}
                >
                  <Timer size={18} />
                </span>
                <div className="min-w-0 flex-1">
                  <p
                    className="text-sm font-semibold"
                    style={{ color: 'var(--theme-text)' }}
                  >
                    Uyku Zamanlayıcısı
                  </p>
                  <p
                    className="text-xs"
                    style={{ color: 'var(--theme-text-muted)' }}
                  >
                    Seçilen süre veya şarkı sonunda otomatik duraklat
                  </p>
                </div>
                <ChevronRight
                  size={18}
                  style={{ color: 'var(--theme-inactive)' }}
                />
              </button>
            </div>
          )}

          {activeSection === 'about' && (
            <div className="flex flex-col gap-3 pb-8">
              <div
                className="tactile-card rounded-2xl border p-4"
                style={{
                  backgroundColor: 'var(--theme-surface)',
                  borderColor: 'var(--theme-border)',
                }}
              >
                <p
                  className="text-base font-bold"
                  style={{ color: 'var(--theme-text)' }}
                >
                  Müzik Çalar
                </p>
                <p
                  className="mt-1 text-xs leading-relaxed"
                  style={{ color: 'var(--theme-text-muted)' }}
                >
                  Müzik dosyalarınız, çalma listeleriniz ve tema tercihleriniz
                  cihazınızda yerel olarak saklanır; internet bağlantısı gerekmez.
                </p>
              </div>

              <div
                className="tactile-card grid grid-cols-2 gap-3 rounded-2xl border p-4"
                style={{
                  backgroundColor: 'var(--theme-surface)',
                  borderColor: 'var(--theme-border)',
                }}
              >
                <div>
                  <p
                    className="text-[11px]"
                    style={{ color: 'var(--theme-text-muted)' }}
                  >
                    Kitaplıktaki Şarkı
                  </p>
                  <p
                    className="mt-0.5 text-xl font-bold tabular-nums"
                    style={{ color: 'var(--theme-active-bright)' }}
                  >
                    {trackCount}
                  </p>
                </div>
                <div>
                  <p
                    className="text-[11px]"
                    style={{ color: 'var(--theme-text-muted)' }}
                  >
                    Oynatma Listesi
                  </p>
                  <p
                    className="mt-0.5 text-xl font-bold tabular-nums"
                    style={{ color: 'var(--theme-active-bright)' }}
                  >
                    {playlistCount}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
