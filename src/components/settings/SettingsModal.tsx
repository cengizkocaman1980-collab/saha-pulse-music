import {
  ArrowLeft,
  ChevronRight,
  Globe,
  Info,
  Palette,
  Sliders,
  Timer,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { THEME_PRESETS } from '../../lib/theme';
import type { PresetId, ThemeSettings, TubeChannelKey } from '../../lib/theme';
import SahaPulseLogo from '../SahaPulseLogo';
import AppearanceSection from './AppearanceSection';

export type SettingsViewId = 'menu' | 'general' | 'appearance' | 'about';

interface Props {
  open: boolean;
  onClose: () => void;
  themeSettings: ThemeSettings;
  onChangeChannel: (key: TubeChannelKey, pos: number) => void;
  onToggleChannelLock: (key: TubeChannelKey) => void;
  onSelectChannel: (key: TubeChannelKey) => void;
  onToggleMasterLock: () => void;
  onChangeMenuBg: (pos: number) => void;
  onToggleMenuBgLock: () => void;
  onApplyPreset: (presetId: PresetId) => void;
  onStepActiveChannel: (delta: number) => void;
  onSaveTheme: () => void;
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
  onChangeChannel,
  onToggleChannelLock,
  onSelectChannel,
  onToggleMasterLock,
  onChangeMenuBg,
  onToggleMenuBgLock,
  onApplyPreset,
  onStepActiveChannel,
  onSaveTheme,
  onResetTheme,
  onOpenEqualizer,
  onOpenSleepTimer,
  trackCount,
  playlistCount,
}: Props) {
  const [view, setView] = useState<SettingsViewId>('menu');

  if (!open) return null;

  const activePresetLabel =
    themeSettings.presetId === 'custom'
      ? 'Özel'
      : THEME_PRESETS.find((p) => p.id === themeSettings.presetId)?.label ??
        'Karbon';

  const handleBack = () => {
    if (view === 'menu') onClose();
    else setView('menu');
  };

  const titleMap: Record<SettingsViewId, string> = {
    menu: 'Ayarlar',
    general: 'Genel',
    appearance: 'Görünüm',
    about: 'Hakkında',
  };

  const menuRows = [
    {
      id: 'general',
      title: 'Genel',
      subtitle: 'Dil ve yerel depolama tercihleri',
      badge: 'TR',
      Icon: Globe,
      iconBg: 'linear-gradient(180deg, #60a5fa 0%, #2563eb 55%, #1e3a8a 100%)',
      onClick: () => setView('general'),
    },
    {
      id: 'appearance',
      title: 'Görünüm',
      subtitle: '6’lı 3D cam renk tüpü konsolu',
      badge: activePresetLabel,
      Icon: Palette,
      iconBg: 'linear-gradient(180deg, #fb923c 0%, #ea580c 55%, #7c2d12 100%)',
      onClick: () => setView('appearance'),
    },
    {
      id: 'audio',
      title: 'Ses',
      subtitle: '5 bantlı ekolayzır ve hazır profiller',
      badge: '5 Bant',
      Icon: Sliders,
      iconBg: 'linear-gradient(180deg, #c084fc 0%, #9333ea 55%, #4c1d95 100%)',
      onClick: () => {
        onClose();
        onOpenEqualizer();
      },
    },
    {
      id: 'sleep',
      title: 'Uyku Zamanlayıcı',
      subtitle: 'Otomatik duraklatma sayacı',
      badge: 'Zamanla',
      Icon: Timer,
      iconBg: 'linear-gradient(180deg, #34d399 0%, #059669 55%, #064e3b 100%)',
      onClick: () => {
        onClose();
        onOpenSleepTimer();
      },
    },
    {
      id: 'about',
      title: 'Hakkında',
      subtitle: 'Saha Pulse Music Player bilgileri',
      badge: `${trackCount} Şarkı`,
      Icon: Info,
      iconBg: 'linear-gradient(180deg, #fde047 0%, #d97706 58%, #78350f 100%)',
      onClick: () => setView('about'),
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col overflow-hidden"
      style={{
        background:
          'radial-gradient(circle at 50% 0%, var(--theme-bg-top) 0%, var(--theme-bg) 56%, #020408 100%)',
        color: 'var(--theme-text)',
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Ayarlar"
    >
      {/* Top 3D Metallic Bar */}
      <header className="glass-3d-topbar flex min-h-[60px] flex-shrink-0 items-center justify-between gap-2 px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={handleBack}
            className="glass-3d-btn flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl text-white"
            aria-label="Geri"
          >
            <ArrowLeft size={19} />
          </button>
          <div className="min-w-0">
            <h2
              className="truncate text-lg font-extrabold leading-tight tracking-tight"
              style={{ color: 'var(--theme-topbar-text)' }}
            >
              {titleMap[view]}
            </h2>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="glass-3d-btn flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl text-white"
          aria-label="Kapat"
        >
          <X size={19} />
        </button>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-3 py-3 sm:px-5 sm:py-4">
        <div className="mx-auto w-full max-w-xl">
          {view === 'menu' && (
            <div className="flex flex-col gap-3 pb-6">
              {/* Featured 3D Saha Pulse Badge Card */}
              <div className="glass-3d-card flex items-center gap-4 rounded-3xl p-4">
                <SahaPulseLogo variant="badge" className="!h-20 !w-20 !rounded-[20px]" />
                <div className="min-w-0 flex-1">
                  <p
                    className="truncate text-base font-black tracking-wide"
                    style={{
                      background:
                        'linear-gradient(180deg, #ffffff 0%, var(--theme-logo-bright) 48%, var(--color-logo-r) 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                    }}
                  >
                    SAHA PULSE
                  </p>
                  <p className="mt-0.5 text-xs font-semibold text-amber-400">
                    Music Player
                  </p>
                  <p
                    className="mt-1.5 text-[11px]"
                    style={{ color: 'var(--theme-text-muted)' }}
                  >
                    {trackCount} şarkı • {playlistCount} oynatma listesi
                  </p>
                </div>
              </div>

              {/* 3D Capsule Settings Row Cards */}
              {menuRows.map(({ id, title, subtitle, badge, Icon, iconBg, onClick }) => (
                <button
                  key={id}
                  type="button"
                  onClick={onClick}
                  className="glass-3d-btn flex min-h-[68px] w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left"
                >
                  {/* Colored 3D glossy square icon box */}
                  <span
                    className="glass-3d-icon-box flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl text-white"
                    style={{ background: iconBg }}
                  >
                    <Icon size={21} strokeWidth={2.3} />
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-white">
                      {title}
                    </span>
                    <span
                      className="block truncate text-[11px]"
                      style={{ color: 'var(--theme-text-muted)' }}
                    >
                      {subtitle}
                    </span>
                  </span>

                  {/* Bright cyan 3D status pill badge + chevron */}
                  <span className="glass-3d-pill-badge flex-shrink-0 rounded-full px-2.5 py-1 text-[10.5px] font-extrabold leading-none">
                    {badge}
                  </span>
                  <ChevronRight
                    size={18}
                    className="flex-shrink-0"
                    style={{ color: 'var(--theme-inactive)' }}
                  />
                </button>
              ))}
            </div>
          )}

          {view === 'appearance' && (
            <AppearanceSection
              settings={themeSettings}
              onChangeChannel={onChangeChannel}
              onToggleChannelLock={onToggleChannelLock}
              onSelectChannel={onSelectChannel}
              onToggleMasterLock={onToggleMasterLock}
              onChangeMenuBg={onChangeMenuBg}
              onToggleMenuBgLock={onToggleMenuBgLock}
              onApplyPreset={onApplyPreset}
              onStepActiveChannel={onStepActiveChannel}
              onSave={onSaveTheme}
              onReset={onResetTheme}
              onBack={() => setView('menu')}
            />
          )}

          {view === 'general' && (
            <div className="flex flex-col gap-3 pb-6">
              <div className="glass-3d-card flex items-center justify-between rounded-2xl p-4">
                <div>
                  <p className="text-sm font-bold text-white">Uygulama Dili</p>
                  <p className="text-xs" style={{ color: 'var(--theme-text-muted)' }}>
                    Arayüz ve bildirim metinleri
                  </p>
                </div>
                <span className="glass-3d-pill-badge rounded-full px-3 py-1 text-xs font-extrabold">
                  Türkçe (TR)
                </span>
              </div>

              <div className="glass-3d-card flex items-center justify-between rounded-2xl p-4">
                <div>
                  <p className="text-sm font-bold text-white">Çevrimdışı Depolama</p>
                  <p className="text-xs" style={{ color: 'var(--theme-text-muted)' }}>
                    Şarkılar ve listeler cihazda güvenle tutulur
                  </p>
                </div>
                <span className="glass-3d-pill-badge rounded-full px-3 py-1 text-xs font-extrabold">
                  Yerel
                </span>
              </div>

              <div className="glass-3d-card flex items-center justify-between rounded-2xl p-4">
                <div>
                  <p className="text-sm font-bold text-white">Tema Kilidi Durumu</p>
                  <p className="text-xs" style={{ color: 'var(--theme-text-muted)' }}>
                    Görünüm konsolu yanlış dokunuş koruması
                  </p>
                </div>
                <span className="glass-3d-pill-badge rounded-full px-3 py-1 text-xs font-extrabold">
                  {themeSettings.masterLocked ? 'Kilitli' : 'Açık'}
                </span>
              </div>
            </div>
          )}

          {view === 'about' && (
            <div className="flex flex-col items-center gap-4 pb-6 pt-2">
              <SahaPulseLogo variant="badge" />
              <div className="glass-3d-card w-full rounded-3xl p-4 text-center">
                <p className="text-base font-extrabold text-white">
                  Saha Pulse Music Player
                </p>
                <p
                  className="mt-1.5 text-xs leading-relaxed"
                  style={{ color: 'var(--theme-text-muted)' }}
                >
                  Cihazınızdaki müzik dosyalarını çevrimdışı çalan, 5 bantlı gerçek
                  zamanlı ekolayzır, uyku zamanlayıcısı ve 3D cam renk konsoluna
                  sahip mobil müzik çalar.
                </p>
              </div>
              <div className="grid w-full grid-cols-2 gap-3">
                <div className="glass-3d-card rounded-2xl p-4 text-center">
                  <p className="text-[11px]" style={{ color: 'var(--theme-text-muted)' }}>
                    Kitaplık
                  </p>
                  <p
                    className="mt-1 text-2xl font-black tabular-nums"
                    style={{ color: 'var(--theme-active-bright)' }}
                  >
                    {trackCount}
                  </p>
                </div>
                <div className="glass-3d-card rounded-2xl p-4 text-center">
                  <p className="text-[11px]" style={{ color: 'var(--theme-text-muted)' }}>
                    Oynatma Listesi
                  </p>
                  <p
                    className="mt-1 text-2xl font-black tabular-nums"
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
