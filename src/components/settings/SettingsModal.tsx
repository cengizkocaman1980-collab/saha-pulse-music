import {
  ChevronRight,
  Globe,
  Info,
  Palette,
  RefreshCw,
  Sliders,
  Timer,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { THEME_PRESETS } from '../../lib/theme';
import type { PresetId, ThemeSettings, TubeChannelKey } from '../../lib/theme';
import ModalHeader from '../ModalHeader';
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
  appVersion: string;
  checkingUpdate: boolean;
  updateStatusMessage: string | null;
  onCheckUpdate: () => void;
}

const HELP_MAP: Record<SettingsViewId, { title: string; text: string }> = {
  menu: {
    title: 'Ayarlar Merkezi',
    text: 'Görünüm, ses ekolayzırı, uyku zamanlayıcısı ve uygulama bilgilerine bu menüden ulaşabilirsin. Herhangi bir alt ekranda sağ üstteki Saha Pulse logosuna dokunarak o ekrana özel bilgi kutusunu açıp kapatabilirsin.',
  },
  general: {
    title: 'Genel Tercihler',
    text: 'Uygulama dili, çevrimdışı yerel depolama ve aktif Tema Kilidi durumunu buradan görebilirsin. Müzik dosyaların ve çalma listelerin yalnızca cihazında saklanır; internet bağlantısı gerekmez.',
  },
  appearance: {
    title: 'Görünüm & Renk Konsolu',
    text: '6 dikey cam tüpü kaydırarak Aktif, Pasif, Çerçeve, Fon, Logo F. (logo zemini) ve Logo R. (logo yazı ve nabız çizgisi) renklerini canlı değiştirebilirsin. M.Fonu sürgüsü kart zeminlerini ayarlar. Tema Kilidi açıkken renkler ve ana ekran logo dokunuşuyla tema değişimi korunur. Alt kısımdaki − / + düğmeleri seçili tüpü hassas ayarlar, Kaydet cihaz hafızasına yazar.',
  },
  about: {
    title: 'Saha Pulse Music Player',
    text: 'Cihazındaki müzikleri çevrimdışı oynatan, 5 bantlı ekolayzır, uyku zamanlayıcısı ve canlı tema konsoluna sahip müzik çalar. Güncellemeleri Kontrol Et düğmesiyle yeni sürüm olup olmadığını anında denetleyebilirsin; şarkıların ve temaların korunur.',
  },
};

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
  appVersion,
  checkingUpdate,
  updateStatusMessage,
  onCheckUpdate,
}: Props) {
  const [view, setView] = useState<SettingsViewId>('menu');
  const [helpOpen, setHelpOpen] = useState(false);

  // Reset contextual help closed whenever modal opens/closes or active sub-view changes
  useEffect(() => {
    setHelpOpen(false);
  }, [open, view]);

  if (!open) return null;

  const activePresetLabel =
    themeSettings.presetId === 'custom'
      ? 'Özel'
      : THEME_PRESETS.find((p) => p.id === themeSettings.presetId)?.label ??
        'Karbon';

  const handleBack = () => {
    if (view === 'menu') {
      setHelpOpen(false);
      onClose();
    } else {
      setView('menu');
    }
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
      subtitle: 'Dil ve yerel depolama',
      badge: 'TR',
      Icon: Globe,
      iconBg: 'linear-gradient(180deg, #60a5fa 0%, #2563eb 55%, #1e3a8a 100%)',
      onClick: () => setView('general'),
    },
    {
      id: 'appearance',
      title: 'Görünüm',
      subtitle: '6’lı 3D cam renk konsolu',
      badge: activePresetLabel,
      Icon: Palette,
      iconBg: 'linear-gradient(180deg, #fb923c 0%, #ea580c 55%, #7c2d12 100%)',
      onClick: () => setView('appearance'),
    },
    {
      id: 'audio',
      title: 'Ses',
      subtitle: '5 bantlı ekolayzır',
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
      subtitle: 'Otomatik duraklatma',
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
      subtitle: 'Sürüm ve uygulama bilgileri',
      badge: `${trackCount} Şarkı`,
      Icon: Info,
      iconBg: 'linear-gradient(180deg, #fde047 0%, #d97706 58%, #78350f 100%)',
      onClick: () => setView('about'),
    },
  ];

  const activeHelp = HELP_MAP[view];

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
      aria-label={titleMap[view]}
    >
      <ModalHeader
        title={titleMap[view]}
        onBack={handleBack}
        helpOpen={helpOpen}
        onToggleHelp={() => setHelpOpen((prev) => !prev)}
        onCloseHelp={() => setHelpOpen(false)}
        helpTitle={activeHelp.title}
        helpText={activeHelp.text}
      />

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-3 py-3 sm:px-5 sm:py-4">
        <div className="mx-auto w-full max-w-xl">
          {view === 'menu' && (
            <div className="flex flex-col gap-3 pb-6">
              {/* Featured 3D Saha Pulse Badge Card */}
              <div className="glass-3d-card flex items-center gap-4 rounded-3xl p-4">
                <SahaPulseLogo variant="lg" />
                <div className="min-w-0 flex-1">
                  <p
                    className="truncate text-base font-black tracking-wide"
                    style={{
                      background:
                        'linear-gradient(180deg, var(--logo-fg-bright) 0%, var(--logo-fg) 100%)',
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
                <p className="text-sm font-bold text-white">Uygulama Dili</p>
                <span className="glass-3d-pill-badge rounded-full px-3 py-1 text-xs font-extrabold">
                  Türkçe (TR)
                </span>
              </div>

              <div className="glass-3d-card flex items-center justify-between rounded-2xl p-4">
                <p className="text-sm font-bold text-white">Çevrimdışı Depolama</p>
                <span className="glass-3d-pill-badge rounded-full px-3 py-1 text-xs font-extrabold">
                  Yerel
                </span>
              </div>

              <div className="glass-3d-card flex items-center justify-between rounded-2xl p-4">
                <p className="text-sm font-bold text-white">Tema Kilidi Durumu</p>
                <span className="glass-3d-pill-badge rounded-full px-3 py-1 text-xs font-extrabold">
                  {themeSettings.masterLocked ? 'Kilitli' : 'Açık'}
                </span>
              </div>
            </div>
          )}

          {view === 'about' && (
            <div className="flex flex-col items-center gap-4 pb-6 pt-2">
              <SahaPulseLogo variant="lg" />
              <div className="glass-3d-card w-full rounded-3xl p-4 text-center">
                <p className="text-base font-extrabold text-white">
                  Saha Pulse Music Player
                </p>
                <p className="mt-0.5 text-xs font-semibold text-amber-400">
                  Paradise Edition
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

              {/* Active Build Version & Manual Auto-Update Check */}
              <div className="glass-3d-card flex w-full flex-col gap-3 rounded-3xl p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p
                      className="text-[11px] font-semibold"
                      style={{ color: 'var(--theme-text-muted)' }}
                    >
                      Aktif Sürüm
                    </p>
                    <p className="mt-0.5 truncate font-mono text-sm font-bold tabular-nums text-white">
                      {appVersion}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onCheckUpdate}
                    disabled={checkingUpdate}
                    className="glass-3d-btn glass-3d-btn-cyan flex min-h-[42px] items-center gap-1.5 whitespace-nowrap rounded-2xl px-3.5 py-2 text-xs font-extrabold disabled:opacity-60"
                  >
                    <RefreshCw
                      size={15}
                      className={checkingUpdate ? 'animate-spin' : ''}
                    />
                    Güncellemeleri Kontrol Et
                  </button>
                </div>
                {updateStatusMessage && (
                  <p
                    className="text-center text-xs font-semibold"
                    style={{ color: 'var(--theme-active-bright)' }}
                  >
                    {updateStatusMessage}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
