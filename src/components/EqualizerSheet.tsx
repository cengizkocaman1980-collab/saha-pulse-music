import {
  ChevronLeft,
  MoreVertical,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Volume2,
  Waves,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import {
  computeOrchestraBandGains,
  createDefaultOrchestraLevels,
  EQ_PRESET_LIST,
  getMaxVolumePercent,
  getPresetGains,
  getReverbStageLabel,
  interpolateGains,
  loadCustomEqPresets,
  loadEqSettings,
  loadEqTheme,
  saveCustomEqPresets,
  saveEqTheme,
} from '../lib/equalizer';
import type {
  CustomEqPreset,
  EqBandCount,
  EqSettings,
  EqTabMode,
  EqThemeId,
  OrchestraInstrumentId,
} from '../lib/equalizer';
import EqSlidersRack from './eq/EqSlidersRack';
import EqThemePickerModal from './eq/EqThemePickerModal';
import RotaryKnob from './eq/RotaryKnob';
import StereoVuMeter from './eq/StereoVuMeter';
import ThemeFader from './eq/ThemeFader';
import ThemeOrchestra from './eq/ThemeOrchestra';
import ThemeProLimiter from './eq/ThemeProLimiter';
import ThemeQuickList from './eq/ThemeQuickList';
import SahaPulseLogo from './SahaPulseLogo';
import { spAlert, spConfirm, spPrompt } from './ui/SpDialog';

interface EqualizerSheetProps {
  open: boolean;
  onClose: () => void;
  onGoHome: () => void;
  onOpenSettings: () => void;
  onApply: (settings: EqSettings) => void;
  getAnalyser: () => AnalyserNode | null;
  getInputAnalyser: () => AnalyserNode | null;
  getStereoAnalysers: () => { left: AnalyserNode | null; right: AnalyserNode | null };
  getDynamicsReduction: () => { limiterReduction: number; compressorReduction: number };
  isPlaying: boolean;
  externalVersion?: number;
}

type AmpFace = 'sliders' | 'amp';

const BAND_COUNTS: EqBandCount[] = [10, 20, 30];

export default function EqualizerSheet({
  open,
  onClose,
  onGoHome,
  onOpenSettings,
  onApply,
  getAnalyser,
  getInputAnalyser,
  getStereoAnalysers,
  getDynamicsReduction,
  isPlaying,
  externalVersion = 0,
}: EqualizerSheetProps) {
  const [settings, setSettings] = useState<EqSettings>(loadEqSettings);
  const [customPresets, setCustomPresets] = useState<CustomEqPreset[]>(loadCustomEqPresets);
  const [eqTheme, setEqTheme] = useState<EqThemeId>(loadEqTheme);
  const [themePickerOpen, setThemePickerOpen] = useState(false);
  const [ampFace, setAmpFace] = useState<AmpFace>('amp');
  const [menuPresetId, setMenuPresetId] = useState<string | null>(null);

  const longPressTimerRef = useRef<number | null>(null);
  const ampSwipeStartRef = useRef<{ x: number; y: number } | null>(null);

  // Sync whenever opened or updated externally (e.g. Ayarlar > Ses backup/ceiling/theme)
  useEffect(() => {
    if (open) {
      setSettings(loadEqSettings());
      setCustomPresets(loadCustomEqPresets());
      setEqTheme(loadEqTheme());
      setMenuPresetId(null);
    }
  }, [open, externalVersion]);

  useEffect(() => {
    return () => {
      if (longPressTimerRef.current != null) {
        window.clearTimeout(longPressTimerRef.current);
      }
    };
  }, []);

  const commit = useCallback(
    (next: EqSettings) => {
      setSettings(next);
      onApply(next);
    },
    [onApply]
  );

  const updatePartial = useCallback(
    (patch: Partial<EqSettings>, markDirty = false) => {
      setSettings((prev) => {
        if (!prev.enabled) return prev; // STRICT FULL LOCK
        const next: EqSettings = {
          ...prev,
          ...patch,
          isDirty: markDirty ? true : (patch.isDirty ?? prev.isDirty),
        };
        onApply(next);
        return next;
      });
    },
    [onApply]
  );

  const handleSelectTheme = (nextTheme: EqThemeId) => {
    setEqTheme(nextTheme);
    saveEqTheme(nextTheme);
  };

  const toggleEnabled = () => {
    setSettings((prev) => {
      const next: EqSettings = { ...prev, enabled: !prev.enabled };
      onApply(next);
      return next;
    });
    setMenuPresetId(null);
  };

  const handleResetFlat = () => {
    if (!settings.enabled) return;
    commit({
      ...settings,
      activePresetId: 'duz',
      activeTab: 'presets',
      isDirty: false,
      gains: new Array(settings.bandCount).fill(0),
      superBass: false,
      orchestraLevels: createDefaultOrchestraLevels(),
    });
  };

  const handleBandCountChange = (target: EqBandCount) => {
    if (!settings.enabled || target === settings.bandCount) return;
    const interpolated = interpolateGains(settings.gains, settings.bandCount, target);
    commit({
      ...settings,
      bandCount: target,
      gains: interpolated,
    });
  };

  const handleTabChange = (tab: EqTabMode) => {
    if (!settings.enabled) return;
    commit({ ...settings, activeTab: tab });
    setMenuPresetId(null);
  };

  const handleChangeGain = useCallback(
    (index: number, db: number) => {
      setSettings((prev) => {
        if (!prev.enabled) return prev; // STRICT FULL LOCK
        if (prev.gains[index] === db) return prev;
        const gains = [...prev.gains];
        gains[index] = db;
        const next: EqSettings = {
          ...prev,
          gains,
          isDirty: true,
        };
        onApply(next);
        return next;
      });
    },
    [onApply]
  );

  const handleChangeOrchestraInstrument = useCallback(
    (id: OrchestraInstrumentId, db: number) => {
      setSettings((prev) => {
        if (!prev.enabled) return prev; // STRICT FULL LOCK
        const clamped = Math.max(-6, Math.min(10, Math.round(db)));
        const nextLevels = {
          ...prev.orchestraLevels,
          [id]: clamped,
        };
        const next: EqSettings = {
          ...prev,
          orchestraLevels: nextLevels,
          gains: computeOrchestraBandGains(nextLevels, prev.bandCount),
          isDirty: true,
        };
        onApply(next);
        return next;
      });
    },
    [onApply]
  );

  const handleSelectBuiltInPreset = (presetId: string) => {
    if (!settings.enabled) return;
    commit({
      ...settings,
      activeTab: 'presets',
      activePresetId: presetId,
      isDirty: false,
      gains: getPresetGains(presetId, settings.bandCount),
    });
  };

  const handleSelectCustomPreset = (preset: CustomEqPreset) => {
    if (!settings.enabled) return;
    const maxPct = getMaxVolumePercent(settings.maxBoostDb);
    commit({
      ...settings,
      activeTab: 'custom',
      activePresetId: preset.id,
      bandCount: preset.bandCount,
      gains: [...preset.gains],
      bassBoost: preset.bassBoost,
      virtualizer: preset.virtualizer,
      volumePercent: Math.min(maxPct, preset.volumePercent),
      reverb: preset.reverb,
      surround3d: preset.surround3d,
      trebleBoost: preset.trebleBoost,
      balance: preset.balance,
      crossfadeSec: preset.crossfadeSec,
      limiter: preset.limiter,
      superBass: preset.superBass ?? false,
      compressorEnabled: preset.compressorEnabled ?? false,
      compressorThreshold: preset.compressorThreshold ?? -12,
      limiterThreshold: preset.limiterThreshold ?? -1.5,
      orchestraLevels: preset.orchestraLevels
        ? { ...createDefaultOrchestraLevels(), ...preset.orchestraLevels }
        : createDefaultOrchestraLevels(),
      isDirty: false,
    });
  };

  const handleSaveNewCustomPreset = async () => {
    if (!settings.enabled) return;
    const rawName = await spPrompt(
      'Bu ekolayzer ve efekt ayarı için bir ad yaz:',
      '',
      'Özel Profil Kaydet',
      'Örn: Kulaklık, Araba...'
    );
    if (!rawName) return;
    const trimmed = rawName.trim();
    if (!trimmed) {
      await spAlert('Lütfen geçerli bir profil adı yaz.', 'Ad Gerekli');
      return;
    }
    const duplicate = customPresets.find(
      (p) => p.name.toLocaleLowerCase('tr') === trimmed.toLocaleLowerCase('tr')
    );
    if (duplicate) {
      const overwrite = await spConfirm(
        `"${duplicate.name}" adlı profil zaten var. Üzerine yazılsın mı?`,
        'Aynı İsimde Profil',
        'Üzerine Yaz'
      );
      if (!overwrite) return;
      const now = Date.now();
      const updated = customPresets.map((p) =>
        p.id === duplicate.id
          ? {
              ...p,
              bandCount: settings.bandCount,
              gains: [...settings.gains],
              bassBoost: settings.bassBoost,
              virtualizer: settings.virtualizer,
              volumePercent: settings.volumePercent,
              reverb: settings.reverb,
              surround3d: settings.surround3d,
              trebleBoost: settings.trebleBoost,
              balance: settings.balance,
              crossfadeSec: settings.crossfadeSec,
              limiter: settings.limiter,
              superBass: settings.superBass,
              compressorEnabled: settings.compressorEnabled,
              compressorThreshold: settings.compressorThreshold,
              limiterThreshold: settings.limiterThreshold,
              orchestraLevels: { ...settings.orchestraLevels },
              updatedAt: now,
            }
          : p
      );
      setCustomPresets(updated);
      saveCustomEqPresets(updated);
      commit({
        ...settings,
        activeTab: 'custom',
        activePresetId: duplicate.id,
        isDirty: false,
      });
      return;
    }

    const now = Date.now();
    const created: CustomEqPreset = {
      id: `eq_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
      bandCount: settings.bandCount,
      gains: [...settings.gains],
      bassBoost: settings.bassBoost,
      virtualizer: settings.virtualizer,
      volumePercent: settings.volumePercent,
      reverb: settings.reverb,
      surround3d: settings.surround3d,
      trebleBoost: settings.trebleBoost,
      balance: settings.balance,
      crossfadeSec: settings.crossfadeSec,
      limiter: settings.limiter,
      superBass: settings.superBass,
      compressorEnabled: settings.compressorEnabled,
      compressorThreshold: settings.compressorThreshold,
      limiterThreshold: settings.limiterThreshold,
      orchestraLevels: { ...settings.orchestraLevels },
      createdAt: now,
      updatedAt: now,
    };
    const nextList = [created, ...customPresets];
    setCustomPresets(nextList);
    saveCustomEqPresets(nextList);
    commit({
      ...settings,
      activeTab: 'custom',
      activePresetId: created.id,
      isDirty: false,
    });
  };

  const handleOverwritePreset = async (preset: CustomEqPreset) => {
    setMenuPresetId(null);
    if (!settings.enabled) return;
    const ok = await spConfirm(
      `"${preset.name}" profili mevcut ayarlarla güncellensin mi?`,
      'Üzerine Yaz',
      'Güncelle'
    );
    if (!ok) return;
    const nextList = customPresets.map((p) =>
      p.id === preset.id
        ? {
            ...p,
            bandCount: settings.bandCount,
            gains: [...settings.gains],
            bassBoost: settings.bassBoost,
            virtualizer: settings.virtualizer,
            volumePercent: settings.volumePercent,
            reverb: settings.reverb,
            surround3d: settings.surround3d,
            trebleBoost: settings.trebleBoost,
            balance: settings.balance,
            crossfadeSec: settings.crossfadeSec,
            limiter: settings.limiter,
            superBass: settings.superBass,
            compressorEnabled: settings.compressorEnabled,
            compressorThreshold: settings.compressorThreshold,
            limiterThreshold: settings.limiterThreshold,
            orchestraLevels: { ...settings.orchestraLevels },
            updatedAt: Date.now(),
          }
        : p
    );
    setCustomPresets(nextList);
    saveCustomEqPresets(nextList);
    commit({ ...settings, activePresetId: preset.id, isDirty: false });
  };

  const handleRenamePreset = async (preset: CustomEqPreset) => {
    setMenuPresetId(null);
    if (!settings.enabled) return;
    const nextName = await spPrompt(
      'Yeni profil adını yaz:',
      preset.name,
      'Adını Değiştir',
      preset.name
    );
    if (!nextName) return;
    const trimmed = nextName.trim();
    if (!trimmed) return;
    const conflict = customPresets.find(
      (p) =>
        p.id !== preset.id &&
        p.name.toLocaleLowerCase('tr') === trimmed.toLocaleLowerCase('tr')
    );
    if (conflict) {
      await spAlert(`"${trimmed}" adında başka bir profil zaten var.`, 'İsim Kullanılıyor');
      return;
    }
    const nextList = customPresets.map((p) =>
      p.id === preset.id ? { ...p, name: trimmed, updatedAt: Date.now() } : p
    );
    setCustomPresets(nextList);
    saveCustomEqPresets(nextList);
  };

  const handleDeletePreset = async (preset: CustomEqPreset) => {
    setMenuPresetId(null);
    if (!settings.enabled) return;
    const ok = await spConfirm(
      `"${preset.name}" profili silinsin mi?`,
      'Profili Sil',
      'Sil',
      true
    );
    if (!ok) return;
    const nextList = customPresets.filter((p) => p.id !== preset.id);
    setCustomPresets(nextList);
    saveCustomEqPresets(nextList);
    if (settings.activePresetId === preset.id) {
      commit({
        ...settings,
        activeTab: 'presets',
        activePresetId: 'duz',
        isDirty: false,
      });
    }
  };

  const startLongPress = (id: string) => {
    if (!settings.enabled) return;
    if (longPressTimerRef.current != null) window.clearTimeout(longPressTimerRef.current);
    longPressTimerRef.current = window.setTimeout(() => {
      setMenuPresetId(id);
      longPressTimerRef.current = null;
    }, 520);
  };

  const clearLongPress = () => {
    if (longPressTimerRef.current != null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  if (!open) return null;

  const isLocked = !settings.enabled;
  const maxPct = getMaxVolumePercent(settings.maxBoostDb);
  const selectedMenuPreset = menuPresetId
    ? customPresets.find((p) => p.id === menuPresetId) ?? null
    : null;

  const studioQuickLevels: Array<{ label: string; pct: number }> = [
    { label: 'Sessiz', pct: 0 },
    { label: '%30', pct: 30 },
    { label: '%60', pct: 60 },
    { label: '%90', pct: 90 },
    { label: '%100', pct: 100 },
    { label: '%150', pct: Math.min(150, maxPct) },
    { label: 'Maks', pct: maxPct },
  ];

  const ampQuickLevels: Array<{ label: string; pct: number }> = [
    { label: '%30', pct: 30 },
    { label: '%60', pct: 60 },
    { label: '%90', pct: 90 },
    { label: 'Maks', pct: maxPct },
  ];

  const lockWrapClass = isLocked
    ? 'pointer-events-none opacity-[0.42] select-none transition-opacity'
    : 'transition-opacity';

  const renderBandAndPresetBar = () => (
    <div className="flex flex-shrink-0 flex-col gap-1.5">
      {/* Compact single-line Band Selector [10 | 20 | 30] + [Hazır | Özel] */}
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1">
          {BAND_COUNTS.map((count) => {
            const active = settings.bandCount === count;
            return (
              <button
                key={count}
                type="button"
                disabled={isLocked}
                onClick={() => handleBandCountChange(count)}
                aria-pressed={active}
                className={`glass-3d-btn flex h-[28px] min-w-[36px] items-center justify-center rounded-full px-2 text-[11px] font-extrabold tabular-nums ${
                  active ? 'glass-3d-btn-active' : ''
                }`}
              >
                {count}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={isLocked}
            onClick={() => handleTabChange('presets')}
            aria-pressed={settings.activeTab === 'presets'}
            className={`glass-3d-btn flex h-[28px] items-center justify-center rounded-full px-2.5 text-[11px] font-extrabold ${
              settings.activeTab === 'presets' ? 'glass-3d-btn-active' : ''
            }`}
          >
            Hazır
          </button>
          <button
            type="button"
            disabled={isLocked}
            onClick={() => handleTabChange('custom')}
            aria-pressed={settings.activeTab === 'custom'}
            className={`glass-3d-btn flex h-[28px] items-center justify-center rounded-full px-2.5 text-[11px] font-extrabold whitespace-nowrap ${
              settings.activeTab === 'custom' ? 'glass-3d-btn-active' : ''
            }`}
          >
            Özel ({customPresets.length})
          </button>
        </div>
      </div>

      {/* Single-line horizontal scrolling preset strip (NEVER wraps) */}
      <div className="sp-no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5">
        {(settings.activeTab === 'custom' || settings.isDirty) && (
          <button
            type="button"
            disabled={isLocked}
            onClick={() => void handleSaveNewCustomPreset()}
            className="glass-3d-btn glass-3d-btn-active flex h-[29px] flex-shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 text-[11px] font-extrabold"
          >
            <span aria-hidden="true">💾</span>
            <span>Kaydet</span>
          </button>
        )}

        {settings.activeTab === 'presets'
          ? EQ_PRESET_LIST.map((preset) => {
              const active = settings.activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  disabled={isLocked}
                  onClick={() => handleSelectBuiltInPreset(preset.id)}
                  aria-pressed={active}
                  className={`glass-3d-btn flex h-[29px] flex-shrink-0 items-center justify-center whitespace-nowrap rounded-full px-2.5 text-[11px] font-bold ${
                    active ? 'glass-3d-btn-active' : ''
                  }`}
                >
                  {preset.label}
                  {active && settings.isDirty ? ' *' : ''}
                </button>
              );
            })
          : customPresets.length === 0 ? (
              <span
                className="flex-shrink-0 px-2 text-[11px] font-semibold"
                style={{ color: 'var(--sp-surface-muted)' }}
              >
                Henüz kayıtlı özel profil yok
              </span>
            ) : (
              customPresets.map((preset) => {
                const active = settings.activePresetId === preset.id;
                return (
                  <div
                    key={preset.id}
                    className="flex flex-shrink-0 items-center gap-0.5"
                    onPointerDown={() => startLongPress(preset.id)}
                    onPointerUp={clearLongPress}
                    onPointerLeave={clearLongPress}
                    onPointerCancel={clearLongPress}
                  >
                    <button
                      type="button"
                      disabled={isLocked}
                      onClick={() => handleSelectCustomPreset(preset)}
                      aria-pressed={active}
                      className={`glass-3d-btn flex h-[29px] items-center gap-1 whitespace-nowrap rounded-full px-2.5 text-[11px] font-bold ${
                        active ? 'glass-3d-btn-active' : ''
                      }`}
                    >
                      <span>{preset.name}</span>
                      <span className="text-[9.5px] opacity-75">{preset.bandCount}</span>
                    </button>
                    <button
                      type="button"
                      disabled={isLocked}
                      onClick={() => setMenuPresetId(preset.id)}
                      className="glass-3d-btn flex h-[27px] w-[24px] flex-shrink-0 items-center justify-center rounded-full"
                      aria-label={`${preset.name} seçenekleri`}
                    >
                      <MoreVertical size={13} />
                    </button>
                  </div>
                );
              })
            )}
      </div>
    </div>
  );

  const cycleReverbStage = () => {
    const next =
      settings.reverb < 10 ? 30 : settings.reverb < 40 ? 60 : settings.reverb < 75 ? 92 : 0;
    updatePartial({ reverb: next });
  };

  const renderStudioTheme = () => (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      {/* Upper ~52%: Controls + 3D Glass Tube Vertical Sliders */}
      <div className="flex min-h-0 flex-[52] flex-col gap-1.5">
        {renderBandAndPresetBar()}
        <EqSlidersRack
          bandCount={settings.bandCount}
          gains={settings.gains}
          enabled={settings.enabled}
          onChangeGain={handleChangeGain}
        />
      </div>

      {/* Lower ~44%: 3 Rotary Glass Knobs + Quick Volume Strip + 4 Effect Toggles */}
      <div className="sp-console-inset flex flex-shrink-0 flex-col justify-between gap-2 rounded-2xl px-2.5 py-2">
        <div className="grid grid-cols-3 items-center justify-items-center gap-1">
          <RotaryKnob
            label="Bas Güçlendirme"
            valueLabel={`%${settings.bassBoost}`}
            value={settings.bassBoost}
            min={0}
            max={100}
            defaultValue={0}
            size="md"
            disabled={isLocked}
            onChange={(val) => updatePartial({ bassBoost: val })}
          />
          <RotaryKnob
            label="Sanallaştırıcı"
            valueLabel={`%${settings.virtualizer}`}
            value={settings.virtualizer}
            min={0}
            max={100}
            defaultValue={0}
            size="md"
            disabled={isLocked}
            onChange={(val) => updatePartial({ virtualizer: val })}
          />
          <RotaryKnob
            label="Ses Seviyesi"
            valueLabel={`%${settings.volumePercent}`}
            value={settings.volumePercent}
            min={0}
            max={maxPct}
            defaultValue={100}
            size="md"
            disabled={isLocked}
            onChange={(val) => updatePartial({ volumePercent: val })}
          />
        </div>

        {/* Quick % Level Buttons */}
        <div className="sp-no-scrollbar flex flex-nowrap items-center justify-between gap-1 overflow-x-auto">
          {studioQuickLevels.map((lvl) => {
            const active = Math.abs(settings.volumePercent - lvl.pct) <= 1;
            return (
              <button
                key={lvl.label}
                type="button"
                disabled={isLocked}
                onClick={() => updatePartial({ volumePercent: lvl.pct })}
                aria-pressed={active}
                className={`glass-3d-btn sp-eq-dark-btn flex h-[28px] flex-1 flex-shrink-0 items-center justify-center whitespace-nowrap rounded-full px-1.5 text-[10px] font-extrabold tabular-nums ${
                  active ? 'glass-3d-btn-active' : ''
                }`}
              >
                {lvl.label}
              </button>
            );
          })}
        </div>

        {/* 4 Compact Toggle Switches (2×2 Grid) */}
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            disabled={isLocked}
            onClick={() => updatePartial({ limiter: !settings.limiter })}
            aria-pressed={settings.limiter}
            className={`glass-3d-btn sp-eq-dark-btn flex h-[32px] items-center justify-center gap-1.5 rounded-xl px-2 text-[10.5px] font-extrabold whitespace-nowrap ${
              settings.limiter ? 'glass-3d-btn-active' : ''
            }`}
          >
            <ShieldCheck size={13} className="flex-shrink-0" />
            <span className="truncate">Limiter</span>
          </button>

          <button
            type="button"
            disabled={isLocked}
            onClick={() => updatePartial({ surround3d: !settings.surround3d })}
            aria-pressed={settings.surround3d}
            className={`glass-3d-btn flex h-[32px] items-center justify-center gap-1.5 rounded-xl px-2 text-[10.5px] font-extrabold whitespace-nowrap ${
              settings.surround3d ? 'glass-3d-btn-active' : ''
            }`}
          >
            <Waves size={13} className="flex-shrink-0" />
            <span className="truncate">3D Çevresel Ses</span>
          </button>

          <button
            type="button"
            disabled={isLocked}
            onClick={cycleReverbStage}
            aria-pressed={settings.reverb >= 10}
            className={`glass-3d-btn flex h-[32px] items-center justify-center gap-1.5 rounded-xl px-2 text-[10.5px] font-extrabold whitespace-nowrap ${
              settings.reverb >= 10 ? 'glass-3d-btn-active' : ''
            }`}
          >
            <Volume2 size={13} className="flex-shrink-0" />
            <span className="truncate">Yankı: {getReverbStageLabel(settings.reverb)}</span>
          </button>

          <button
            type="button"
            disabled={isLocked}
            onClick={() =>
              updatePartial({ trebleBoost: settings.trebleBoost > 0 ? 0 : 60 })
            }
            aria-pressed={settings.trebleBoost > 0}
            className={`glass-3d-btn flex h-[32px] items-center justify-center gap-1.5 rounded-xl px-2 text-[10.5px] font-extrabold whitespace-nowrap ${
              settings.trebleBoost > 0 ? 'glass-3d-btn-active' : ''
            }`}
          >
            <Sparkles size={13} className="flex-shrink-0" />
            <span className="truncate">
              Tiz {settings.trebleBoost > 0 ? `%${settings.trebleBoost}` : 'Kapalı'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );

  const renderAmpTheme = () => (
    <div
      className="flex min-h-0 flex-1 flex-col gap-2"
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest('[role="slider"]')) {
          ampSwipeStartRef.current = null;
          return;
        }
        ampSwipeStartRef.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerUp={(e) => {
        const start = ampSwipeStartRef.current;
        ampSwipeStartRef.current = null;
        if (!start || isLocked) return;
        const dx = e.clientX - start.x;
        const dy = e.clientY - start.y;
        if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          setAmpFace(dx < 0 ? 'amp' : 'sliders');
        }
      }}
    >
      {/* Compact [Sürgüler | Amfi] Switcher */}
      <div className="flex flex-shrink-0 items-center justify-center gap-1.5">
        <button
          type="button"
          disabled={isLocked}
          onClick={() => setAmpFace('sliders')}
          aria-pressed={ampFace === 'sliders'}
          className={`glass-3d-btn flex h-[30px] flex-1 max-w-[140px] items-center justify-center rounded-full text-[11.5px] font-extrabold ${
            ampFace === 'sliders' ? 'glass-3d-btn-active' : ''
          }`}
        >
          Sürgüler
        </button>
        <button
          type="button"
          disabled={isLocked}
          onClick={() => setAmpFace('amp')}
          aria-pressed={ampFace === 'amp'}
          className={`glass-3d-btn flex h-[30px] flex-1 max-w-[140px] items-center justify-center rounded-full text-[11.5px] font-extrabold ${
            ampFace === 'amp' ? 'glass-3d-btn-active' : ''
          }`}
        >
          Amfi
        </button>
      </div>

      {ampFace === 'sliders' ? (
        <div className="flex min-h-0 flex-1 flex-col gap-1.5">
          {renderBandAndPresetBar()}
          <EqSlidersRack
            bandCount={settings.bandCount}
            gains={settings.gains}
            enabled={settings.enabled}
            onChangeGain={handleChangeGain}
          />
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col justify-between gap-2 overflow-y-auto pb-1">
          {/* 2 Large Hero Knobs */}
          <div className="sp-console-inset grid grid-cols-2 items-center justify-items-center gap-2 rounded-2xl px-3 py-2.5">
            <RotaryKnob
              label="Bas Güçlendirme"
              valueLabel={`%${settings.bassBoost}`}
              value={settings.bassBoost}
              min={0}
              max={100}
              defaultValue={0}
              size="lg"
              disabled={isLocked}
              onChange={(val) => updatePartial({ bassBoost: val })}
            />
            <RotaryKnob
              label="Ses Yükseltici"
              valueLabel={`%${settings.volumePercent}`}
              value={settings.volumePercent}
              min={0}
              max={maxPct}
              defaultValue={100}
              size="lg"
              disabled={isLocked}
              onChange={(val) => updatePartial({ volumePercent: val })}
            />
          </div>

          {/* 3 Medium Knobs */}
          <div className="sp-console-inset grid grid-cols-3 items-center justify-items-center gap-1 rounded-2xl px-2 py-2">
            <RotaryKnob
              label="Oda Akustiği"
              valueLabel={getReverbStageLabel(settings.reverb)}
              value={settings.reverb}
              min={0}
              max={100}
              defaultValue={0}
              size="md"
              disabled={isLocked}
              onChange={(val) => updatePartial({ reverb: val })}
            />
            <RotaryKnob
              label="Crossfade"
              valueLabel={settings.crossfadeSec === 0 ? 'Kapalı' : `${settings.crossfadeSec} sn`}
              value={settings.crossfadeSec}
              min={0}
              max={10}
              defaultValue={0}
              size="md"
              disabled={isLocked}
              onChange={(val) => updatePartial({ crossfadeSec: val })}
            />
            <RotaryKnob
              label="Balans"
              valueLabel={
                settings.balance === 0
                  ? 'Merkez'
                  : settings.balance < 0
                    ? `Sol ${Math.abs(settings.balance)}`
                    : `Sağ ${settings.balance}`
              }
              value={settings.balance}
              min={-100}
              max={100}
              defaultValue={0}
              size="md"
              disabled={isLocked}
              onChange={(val) => updatePartial({ balance: val })}
            />
          </div>

          {/* Live Stereo LED VU Meters */}
          <StereoVuMeter
            getStereoAnalysers={getStereoAnalysers}
            isPlaying={isPlaying}
            disabled={isLocked}
          />

          {/* Horizontal Treble Clarity Slider + Quick Level + Limiter */}
          <div className="sp-console-inset flex flex-col gap-2 rounded-2xl px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <span
                className="text-[11px] font-extrabold"
                style={{ color: 'var(--sp-surface-text)' }}
              >
                Tiz Netliği
              </span>
              <span
                className="text-[11px] font-extrabold tabular-nums"
                style={{ color: 'var(--sp-active)' }}
              >
                %{settings.trebleBoost}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              disabled={isLocked}
              value={settings.trebleBoost}
              onChange={(e) => updatePartial({ trebleBoost: Number(e.target.value) })}
              className="progress-range w-full"
              style={{ '--range-pct': `${settings.trebleBoost}%` } as CSSProperties}
              aria-label="Tiz Netliği"
            />
            <div className="flex items-center gap-1.5">
              {ampQuickLevels.map((lvl) => {
                const active = Math.abs(settings.volumePercent - lvl.pct) <= 1;
                return (
                  <button
                    key={lvl.label}
                    type="button"
                    disabled={isLocked}
                    onClick={() => updatePartial({ volumePercent: lvl.pct })}
                    aria-pressed={active}
                    className={`glass-3d-btn sp-eq-dark-btn flex h-[30px] flex-1 items-center justify-center rounded-full text-[10.5px] font-extrabold tabular-nums ${
                      active ? 'glass-3d-btn-active' : ''
                    }`}
                  >
                    {lvl.label}
                  </button>
                );
              })}
              <button
                type="button"
                disabled={isLocked}
                onClick={() => updatePartial({ limiter: !settings.limiter })}
                aria-pressed={settings.limiter}
                className={`glass-3d-btn sp-eq-dark-btn flex h-[30px] items-center justify-center gap-1 rounded-full px-2.5 text-[10.5px] font-extrabold whitespace-nowrap ${
                  settings.limiter ? 'glass-3d-btn-active' : ''
                }`}
              >
                <ShieldCheck size={13} />
                <span>Limiter</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const renderSpectrumTheme = () => (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      {/* Main ~68% live translucent spectrum Canvas behind 10/20/30 sliders */}
      <div className="flex min-h-0 flex-[68] flex-col">
        <EqSlidersRack
          bandCount={settings.bandCount}
          gains={settings.gains}
          enabled={settings.enabled}
          onChangeGain={handleChangeGain}
          showSpectrumBackdrop
          getAnalyser={getAnalyser}
          isPlaying={isPlaying}
        />
      </div>

      {/* Compact controls beneath */}
      <div className="sp-console-inset flex flex-shrink-0 flex-col gap-2 rounded-2xl px-2.5 py-2">
        {renderBandAndPresetBar()}
        <div className="flex items-center justify-between gap-2">
          <span
            className="truncate text-[10.5px] font-semibold"
            style={{ color: 'var(--sp-surface-muted)' }}
          >
            {isLocked
              ? 'Kapalı — ayarlar korumada'
              : '±12 dB · 20/30 bantta yana kaydır'}
          </span>
          <button
            type="button"
            disabled={isLocked}
            onClick={() => updatePartial({ limiter: !settings.limiter })}
            aria-pressed={settings.limiter}
            className={`glass-3d-btn sp-eq-dark-btn flex h-[28px] flex-shrink-0 items-center gap-1 rounded-full px-2.5 text-[10.5px] font-extrabold whitespace-nowrap ${
              settings.limiter ? 'glass-3d-btn-active' : ''
            }`}
          >
            <ShieldCheck size={13} />
            <span>Limiter {settings.limiter ? 'Açık' : 'Kapalı'}</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div
      className="sp-outer-frame fixed inset-0 z-[65] flex h-dvh w-full flex-col overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Ekolayzer"
    >
      {/* Common Compact Top Bar (~50px, fits 360px cleanly in 1 line) */}
      <header className="glass-3d-topbar flex h-[54px] flex-shrink-0 items-center justify-between gap-1 px-2">
        {/* Left: < + 🏡 + single ⚙️ */}
        <div className="flex flex-shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onClose}
            className="glass-3d-btn flex h-[31px] w-[31px] flex-shrink-0 items-center justify-center rounded-xl"
            aria-label="Geri"
            title="Geri"
          >
            <ChevronLeft size={18} strokeWidth={2.7} />
          </button>
          <button
            type="button"
            onClick={onGoHome}
            className="glass-3d-btn flex h-[31px] w-[31px] flex-shrink-0 items-center justify-center rounded-xl text-[14px] leading-none"
            aria-label="Ana menü"
            title="Ana menü"
          >
            <span aria-hidden="true">🏡</span>
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="glass-3d-btn flex h-[31px] w-[31px] flex-shrink-0 items-center justify-center rounded-xl text-[14px] leading-none"
            aria-label="Ayarlar"
            title="Ayarlar"
          >
            <span aria-hidden="true">⚙️</span>
          </button>
        </div>

        {/* Center: Compact clickable SP logo opens Equalizer Theme Selector & Notes */}
        <div className="flex min-w-0 flex-1 items-center justify-center px-1">
          <div className="scale-[0.76] rounded-[14px] ring-1 ring-white/25">
            <SahaPulseLogo
              onClick={() => setThemePickerOpen(true)}
              ariaLabel="Ekolayzer teması seç"
              title="Ekolayzer temalarını ve notları aç"
            />
          </div>
        </div>

        {/* Right: Round Reset (locked when OFF) + Fixed GREEN On/Off switch */}
        <div className="flex flex-shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={handleResetFlat}
            disabled={isLocked}
            className={`glass-3d-btn flex h-[31px] w-[31px] flex-shrink-0 items-center justify-center rounded-full ${
              isLocked ? 'pointer-events-none opacity-[0.42]' : ''
            }`}
            aria-label="Sıfırla"
            title="Tüm bantları 0 dB yap"
          >
            <RotateCcw size={14} strokeWidth={2.6} />
          </button>

          <button
            type="button"
            onClick={toggleEnabled}
            role="switch"
            aria-checked={settings.enabled}
            aria-label={settings.enabled ? 'Ekolayzer açık' : 'Ekolayzer kapalı'}
            title={
              settings.enabled
                ? 'Açık (kapatmak için dokun)'
                : 'Kapalı (açmak için dokun)'
            }
            className={`relative flex h-[24px] w-[42px] flex-shrink-0 items-center rounded-full p-[2px] transition-all active:scale-95 ${
              settings.enabled ? 'sp-eq-switch-on' : 'sp-eq-switch-off'
            }`}
          >
            <span
              className="h-[18px] w-[18px] rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.45)] transition-transform duration-150"
              style={{
                transform: settings.enabled ? 'translateX(18px)' : 'translateX(0px)',
              }}
            />
          </button>
        </div>
      </header>

      {/* Main Fullscreen Body — STRICT full lock when OFF */}
      <div className="flex min-h-0 flex-1 flex-col p-0">
        <div
          className={`sp-main-panel flex min-h-0 flex-1 flex-col overflow-hidden rounded-none border-0 p-2 sm:p-2.5 ${lockWrapClass}`}
          style={{ border: 'none' }}
          aria-disabled={isLocked}
        >
          {eqTheme === 'studio' && renderStudioTheme()}
          {eqTheme === 'amp' && renderAmpTheme()}
          {eqTheme === 'spectrum' && renderSpectrumTheme()}
          {eqTheme === 'fader' && (
            <ThemeFader
              settings={settings}
              isLocked={isLocked}
              onUpdate={(patch) => updatePartial(patch)}
            />
          )}
          {eqTheme === 'quicklist' && (
            <ThemeQuickList
              settings={settings}
              customPresets={customPresets}
              isLocked={isLocked}
              isPlaying={isPlaying}
              getStereoAnalysers={getStereoAnalysers}
              onUpdate={(patch, markDirty) => updatePartial(patch, markDirty)}
              onChangeBandCount={handleBandCountChange}
              onChangeGain={handleChangeGain}
              onSelectBuiltIn={handleSelectBuiltInPreset}
              onSelectCustom={handleSelectCustomPreset}
              onSaveCustom={() => void handleSaveNewCustomPreset()}
            />
          )}
          {eqTheme === 'prolimiter' && (
            <ThemeProLimiter
              settings={settings}
              isLocked={isLocked}
              isPlaying={isPlaying}
              getInputAnalyser={getInputAnalyser}
              getAnalyser={getAnalyser}
              getDynamicsReduction={getDynamicsReduction}
              onUpdate={(patch) => updatePartial(patch)}
            />
          )}
          {eqTheme === 'orchestra' && (
            <ThemeOrchestra
              settings={settings}
              isLocked={isLocked}
              isPlaying={isPlaying}
              getAnalyser={getAnalyser}
              onChangeInstrument={handleChangeOrchestraInstrument}
              onChangeReverb={(reverb) => updatePartial({ reverb })}
              onSaveScene={() => void handleSaveNewCustomPreset()}
              onToggleLimiter={() => updatePartial({ limiter: !settings.limiter })}
            />
          )}
        </div>
      </div>

      {/* Custom Preset Action Sheet (Üzerine Yaz, Adını Değiştir, Sil) */}
      {selectedMenuPreset && (
        <div
          className="fixed inset-0 z-[90] flex items-end justify-center bg-black/68 p-3 pb-6 backdrop-blur-sm sm:items-center"
          onClick={() => setMenuPresetId(null)}
        >
          <div
            className="glass-3d-card flex w-full max-w-xs flex-col gap-2 rounded-3xl p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <p
              className="truncate text-center text-sm font-extrabold"
              style={{ color: 'var(--sp-surface-text)' }}
            >
              {selectedMenuPreset.name}
            </p>
            <button
              type="button"
              onClick={() => void handleOverwritePreset(selectedMenuPreset)}
              className="glass-3d-btn glass-3d-btn-active min-h-[42px] rounded-2xl text-xs font-extrabold"
            >
              Üzerine Yaz
            </button>
            <button
              type="button"
              onClick={() => void handleRenamePreset(selectedMenuPreset)}
              className="glass-3d-btn min-h-[42px] rounded-2xl text-xs font-bold"
            >
              Adını Değiştir
            </button>
            <button
              type="button"
              onClick={() => void handleDeletePreset(selectedMenuPreset)}
              className="glass-3d-btn min-h-[42px] rounded-2xl text-xs font-bold text-rose-300"
            >
              Sil
            </button>
            <button
              type="button"
              onClick={() => setMenuPresetId(null)}
              className="glass-3d-btn mt-1 min-h-[38px] rounded-2xl text-xs font-bold opacity-85"
            >
              Kapat
            </button>
          </div>
        </div>
      )}

      {/* Shared Equalizer Theme Picker & Safety Notes Modal */}
      <EqThemePickerModal
        open={themePickerOpen}
        activeTheme={eqTheme}
        onSelect={handleSelectTheme}
        onClose={() => setThemePickerOpen(false)}
      />
    </div>
  );
}
