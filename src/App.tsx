import {
  AlarmClock,
  ChevronDown,
  Heart,
  Library,
  ListMusic,
  ListPlus,
  Lock,
  Music2,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import PlayerBar from './components/PlayerBar';
import FloatingControlBar from './components/FloatingControlBar';
import EqualizerSheet from './components/EqualizerSheet';
import SleepTimerSheet from './components/SleepTimerSheet';
import PlaylistsScreen from './components/PlaylistsScreen';
import TrackRow from './components/TrackRow';
import SettingsModal from './components/settings/SettingsModal';
import SahaPulseLogo from './components/SahaPulseLogo';
import SpDialogHost, { spConfirm } from './components/ui/SpDialog';
import type { Playlist, Track } from './lib/db';
import { db } from './lib/db';
import { formatTime } from './lib/format';
import { migrateTrackMeta, parseId3, probeDuration, resolveTrackMeta } from './lib/id3';
import { usePlayer } from './lib/usePlayer';
import type { EqSettings } from './lib/equalizer';
import type { SleepTimerMode } from './lib/usePlayer';
import {
  computeNextAlarmTimestamp,
  FallbackAlarmChime,
  formatClock,
  loadAlarmConfig,
  saveAlarmConfig,
} from './lib/alarm';
import type { AlarmConfig } from './lib/alarm';
import {
  applyTypographyToDocument,
  createDefaultTheme,
  getCustomThemeStudioMode,
  getNextCyclableTheme,
  loadCustomThemes,
  loadThemeSettings,
  loadTypographySettings,
  quantizePosition,
  saveCustomThemes,
  saveThemeSettings,
  saveTypographySettings,
} from './lib/theme';
import type {
  CustomTheme,
  DimensionMode,
  LockableChannelKey,
  ThemeSettings,
  TubeChannelKey,
  TypographySettings,
} from './lib/theme';
import {
  applyAdvancedRoleChange,
  applyAdvancedStudioToDocument,
  clearAdvancedStudioFromDocument,
  createDefaultAdvancedStudioState,
  loadAdvancedStudioState,
  loadStudioMode,
  saveAdvancedStudioState,
  saveStudioMode,
} from './lib/advancedStudio';
import type {
  AdvancedStudioState,
  AdvancedTargetKey,
  AdvancedTubeRole,
  StudioMode,
} from './lib/advancedStudio';
import { applyEqRingColorsToDocument, loadEqRingColors } from './lib/camTest';
import {
  deleteThemeBlob,
  downloadThemeFromUrl,
  getThemeBlob,
  loadTrackScreenThemes,
  loadUploadedThemeMetas,
  saveMediaThemeBlob,
  saveTrackScreenThemes,
  saveUploadedThemeMetas,
} from './lib/screenThemes';
import type {
  ScreenThemeSelection,
  UploadedScreenThemeMeta,
} from './lib/screenThemes';
import { APP_VERSION, useAutoUpdate } from './lib/useAutoUpdate';

type Tab = 'kutuphane' | 'listeler';

type LibraryView =
  | { kind: 'all' }
  | { kind: 'favorites' }
  | { kind: 'recent' }
  | { kind: 'playlist'; id: string; name: string };

const AUDIO_EXTS = /\.(mp3|wav|m4a|aac|ogg|oga|opus|flac|weba|webm)$/i;
const FLOATING_BAR_ENABLED_KEY = 'sp_music_floating_bar_enabled';

function loadFloatingBarEnabled(): boolean {
  try {
    const raw = localStorage.getItem(FLOATING_BAR_ENABLED_KEY);
    if (raw === 'false' || raw === '0') return false;
    return true;
  } catch {
    return true;
  }
}

export default function App() {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [tab, setTab] = useState<Tab>('kutuphane');
  const [view, setView] = useState<LibraryView>({ kind: 'all' });
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<'eklenen' | 'baslik' | 'sanatci' | 'sure'>('eklenen');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [playerOpen, setPlayerOpen] = useState(false);
  const [addToPlaylistTrack, setAddToPlaylistTrack] = useState<Track | null>(null);
  const [menuTrack, setMenuTrack] = useState<Track | null>(null);
  const [eqOpen, setEqOpen] = useState(false);
  const [sleepOpen, setSleepOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [alarm, setAlarm] = useState<AlarmConfig>(loadAlarmConfig);
  const [alarmRinging, setAlarmRinging] = useState(false);

  const [themeSettings, setThemeSettings] = useState<ThemeSettings>(loadThemeSettings);
  const [studioMode, setStudioMode] = useState<StudioMode>(loadStudioMode);
  const [advancedStudio, setAdvancedStudio] = useState<AdvancedStudioState>(
    loadAdvancedStudioState
  );
  const [customThemes, setCustomThemes] = useState<CustomTheme[]>(loadCustomThemes);
  const [trackScreenThemes, setTrackScreenThemes] = useState<
    Record<string, ScreenThemeSelection>
  >(loadTrackScreenThemes);
  const [uploadedScreenThemes, setUploadedScreenThemes] = useState<UploadedScreenThemeMeta[]>(
    loadUploadedThemeMetas
  );
  const [screenThemeUrls, setScreenThemeUrls] = useState<Record<string, string>>({});
  const [typography, setTypography] = useState<TypographySettings>(loadTypographySettings);
  const [floatingBarEnabled, setFloatingBarEnabled] = useState<boolean>(loadFloatingBarEnabled);
  const [eqDataVersion, setEqDataVersion] = useState(0);
  const [themeToast, setThemeToast] = useState<{ text: string; locked: boolean } | null>(null);
  const [artworkUrls, setArtworkUrls] = useState<Record<string, string>>({});

  const autoUpdate = useAutoUpdate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const libraryScrollRef = useRef<HTMLDivElement>(null);
  const toastTimerRef = useRef<number | null>(null);
  const themeSaveTimerRef = useRef<number | null>(null);
  const advSaveTimerRef = useRef<number | null>(null);
  const typoSaveTimerRef = useRef<number | null>(null);
  const latestThemeRef = useRef<ThemeSettings>(themeSettings);
  const latestAdvRef = useRef<AdvancedStudioState>(advancedStudio);
  const latestTypoRef = useRef<TypographySettings>(typography);
  const tracksRef = useRef<Track[]>([]);
  const alarmRef = useRef<AlarmConfig>(alarm);
  const alarmRingingRef = useRef<boolean>(alarmRinging);
  const alarmChimeRef = useRef<FallbackAlarmChime | null>(null);

  tracksRef.current = tracks;
  alarmRef.current = alarm;
  alarmRingingRef.current = alarmRinging;
  latestThemeRef.current = themeSettings;
  latestAdvRef.current = advancedStudio;
  latestTypoRef.current = typography;

  useEffect(() => {
    const flushPending = () => {
      if (themeSaveTimerRef.current != null) {
        window.clearTimeout(themeSaveTimerRef.current);
        themeSaveTimerRef.current = null;
        saveThemeSettings(latestThemeRef.current);
      }
      if (advSaveTimerRef.current != null) {
        window.clearTimeout(advSaveTimerRef.current);
        advSaveTimerRef.current = null;
        saveAdvancedStudioState(latestAdvRef.current);
      }
      if (typoSaveTimerRef.current != null) {
        window.clearTimeout(typoSaveTimerRef.current);
        typoSaveTimerRef.current = null;
        saveTypographySettings(latestTypoRef.current);
      }
    };
    window.addEventListener('beforeunload', flushPending);
    return () => {
      window.removeEventListener('beforeunload', flushPending);
      flushPending();
      if (toastTimerRef.current != null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Single instant live CSS variable application + debounced (200ms) localStorage persistence
  useEffect(() => {
    applyTypographyToDocument(typography, themeSettings);
    if (studioMode === 'advanced') {
      applyAdvancedStudioToDocument(advancedStudio, typography);
    } else {
      clearAdvancedStudioFromDocument();
      applyEqRingColorsToDocument(loadEqRingColors());
    }
    if (themeSaveTimerRef.current != null) window.clearTimeout(themeSaveTimerRef.current);
    themeSaveTimerRef.current = window.setTimeout(() => {
      themeSaveTimerRef.current = null;
      saveThemeSettings(themeSettings);
    }, 200);
  }, [themeSettings, typography, studioMode, advancedStudio]);

  useEffect(() => {
    if (advSaveTimerRef.current != null) window.clearTimeout(advSaveTimerRef.current);
    advSaveTimerRef.current = window.setTimeout(() => {
      advSaveTimerRef.current = null;
      saveAdvancedStudioState(advancedStudio);
    }, 200);
  }, [advancedStudio]);

  useEffect(() => {
    if (typoSaveTimerRef.current != null) window.clearTimeout(typoSaveTimerRef.current);
    typoSaveTimerRef.current = window.setTimeout(() => {
      typoSaveTimerRef.current = null;
      saveTypographySettings(typography);
    }, 200);
  }, [typography]);

  useEffect(() => {
    try {
      localStorage.setItem(FLOATING_BAR_ENABLED_KEY, floatingBarEnabled ? 'true' : 'false');
    } catch {
      // ignore storage errors
    }
  }, [floatingBarEnabled]);

  // Persist per-track visual/media assignments
  useEffect(() => {
    saveTrackScreenThemes(trackScreenThemes);
  }, [trackScreenThemes]);

  // Persist independent clock-time alarm config
  useEffect(() => {
    saveAlarmConfig(alarm);
  }, [alarm]);

  // Clean up fallback alarm chime on unmount
  useEffect(() => {
    return () => {
      alarmChimeRef.current?.stop();
    };
  }, []);

  // Hydrate object URLs for uploaded/downloaded screen theme media stored in IndexedDB
  const screenThemeUrlsRef = useRef<Record<string, string>>({});
  screenThemeUrlsRef.current = screenThemeUrls;

  useEffect(() => {
    let cancelled = false;
    uploadedScreenThemes.forEach((meta) => {
      if (screenThemeUrlsRef.current[meta.id]) return;
      void getThemeBlob(meta.id).then((blob) => {
        if (!blob || cancelled) return;
        const url = URL.createObjectURL(blob);
        setScreenThemeUrls((prev) => {
          if (prev[meta.id]) {
            URL.revokeObjectURL(url);
            return prev;
          }
          return { ...prev, [meta.id]: url };
        });
      });
    });
    return () => {
      cancelled = true;
    };
  }, [uploadedScreenThemes]);

  const activeTrackIdRef = useRef<string | null>(null);

  const assignScreenThemeToCurrentTrack = useCallback((sel: ScreenThemeSelection) => {
    const tid = activeTrackIdRef.current;
    if (!tid) return;
    setTrackScreenThemes((prev) => {
      const next = { ...prev };
      if (sel.kind === 'tube') {
        delete next[tid];
      } else {
        next[tid] = sel;
      }
      return next;
    });
  }, []);

  const handleSelectScreenTheme = useCallback(
    (sel: ScreenThemeSelection) => {
      assignScreenThemeToCurrentTrack(sel);
    },
    [assignScreenThemeToCurrentTrack]
  );

  const importJsonPalette = useCallback(
    (raw: unknown, fallbackName: string) => {
      const obj = raw as Partial<CustomTheme>;
      if (!obj || typeof obj !== 'object' || !obj.channels) {
        throw new Error('Geçersiz JSON tema dosyası.');
      }
      const nextChannels = { ...themeSettings.channels };
      const keys: TubeChannelKey[] = ['aktif', 'pasif', 'cerceve', 'fon', 'logoF', 'logoR'];
      for (const k of keys) {
        const v = obj.channels[k];
        if (typeof v === 'number' && Number.isFinite(v)) {
          nextChannels[k] = quantizePosition(v);
        }
      }
      const nextMenuBg =
        typeof obj.menuBg === 'number' && Number.isFinite(obj.menuBg)
          ? quantizePosition(obj.menuBg)
          : themeSettings.menuBg;
      const rawDim: unknown = obj.dimension;
      const newItem: CustomTheme = {
        id: `ct_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        name: typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : fallbackName,
        channels: nextChannels,
        menuBg: nextMenuBg,
        dimension:
          rawDim === 'modern' || rawDim === 'mat' || rawDim === 'cam'
            ? rawDim
            : rawDim === '2d' || rawDim === 'classic2d'
              ? 'modern'
              : rawDim === '3d'
                ? 'cam'
                : undefined,
        studioMode,
        advancedTargets:
          studioMode === 'advanced' && obj.advancedTargets && typeof obj.advancedTargets === 'object'
            ? obj.advancedTargets
            : undefined,
        createdAt: Date.now(),
      };
      setCustomThemes((prev) => {
        const next = [newItem, ...prev];
        saveCustomThemes(next);
        return next;
      });
      setThemeSettings((prev) => ({
        ...prev,
        activeThemeId: `custom:${newItem.id}`,
        activeThemeName: newItem.name,
        channels: { ...newItem.channels },
        menuBg: newItem.menuBg,
        dimension: newItem.dimension ?? prev.dimension,
      }));
    },
    [themeSettings.channels, themeSettings.menuBg, studioMode]
  );

  const handleImportScreenThemeFile = useCallback(
    async (file: File) => {
      if (/\.json$/i.test(file.name) || file.type === 'application/json') {
        const text = await file.text();
        importJsonPalette(JSON.parse(text), file.name.replace(/\.[^.]+$/, ''));
        return;
      }
      const meta = await saveMediaThemeBlob(file, file.name, 'file', file.name);
      const url = URL.createObjectURL(file);
      setScreenThemeUrls((prev) => ({ ...prev, [meta.id]: url }));
      setUploadedScreenThemes((prev) => {
        const next = [meta, ...prev];
        saveUploadedThemeMetas(next);
        return next;
      });
      assignScreenThemeToCurrentTrack({ kind: 'custom', id: meta.id });
    },
    [importJsonPalette, assignScreenThemeToCurrentTrack]
  );

  const handleDownloadScreenThemeUrl = useCallback(
    async (url: string) => {
      const result = await downloadThemeFromUrl(url);
      if (result.type === 'palette') {
        importJsonPalette(result.data, result.name);
        return;
      }
      const blobUrl = URL.createObjectURL(result.blob);
      setScreenThemeUrls((prev) => ({ ...prev, [result.meta.id]: blobUrl }));
      setUploadedScreenThemes((prev) => {
        const next = [result.meta, ...prev];
        saveUploadedThemeMetas(next);
        return next;
      });
      assignScreenThemeToCurrentTrack({ kind: 'custom', id: result.meta.id });
    },
    [importJsonPalette, assignScreenThemeToCurrentTrack]
  );

  const handleDeleteScreenTheme = useCallback(async (id: string) => {
    await deleteThemeBlob(id);
    setUploadedScreenThemes((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveUploadedThemeMetas(next);
      return next;
    });
    setScreenThemeUrls((prev) => {
      const old = prev[id];
      if (old) URL.revokeObjectURL(old);
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
    setTrackScreenThemes((prev) => {
      const next = { ...prev };
      for (const [tid, sel] of Object.entries(next)) {
        if (sel.kind === 'custom' && sel.id === id) {
          delete next[tid];
        }
      }
      return next;
    });
  }, []);

  const showThemeToast = useCallback((text: string, locked = false) => {
    setThemeToast({ text, locked });
    if (toastTimerRef.current != null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setThemeToast(null);
      toastTimerRef.current = null;
    }, 1800);
  }, []);

  // Strictly SINGLE active unlocked channel across all 7 channels (6 vertical + M.Fonu)
  const toggleSingleChannel = useCallback((key: LockableChannelKey) => {
    setThemeSettings((prev) => {
      if (prev.masterLocked) return prev;
      return {
        ...prev,
        unlockedChannel: prev.unlockedChannel === key ? null : key,
      };
    });
  }, []);

  const changeChannel = useCallback((key: TubeChannelKey, pos: number) => {
    setThemeSettings((prev) => {
      if (prev.masterLocked || prev.unlockedChannel !== key) return prev;
      return {
        ...prev,
        activeThemeId: 'custom',
        activeThemeName: 'Özel',
        channels: { ...prev.channels, [key]: quantizePosition(pos) },
      };
    });
  }, []);

  const changeMenuBg = useCallback((pos: number) => {
    setThemeSettings((prev) => {
      if (prev.masterLocked || prev.unlockedChannel !== 'menuBg') return prev;
      return {
        ...prev,
        activeThemeId: 'custom',
        activeThemeName: 'Özel',
        menuBg: quantizePosition(pos),
      };
    });
  }, []);

  const toggleMasterLock = useCallback(() => {
    setThemeSettings((prev) => ({ ...prev, masterLocked: !prev.masterLocked }));
  }, []);

  const setDimension = useCallback((dimension: DimensionMode) => {
    setThemeSettings((prev) => ({
      ...prev,
      dimension,
    }));
  }, []);

  const stepActiveChannel = useCallback((delta: number) => {
    setThemeSettings((prev) => {
      const ch = prev.unlockedChannel;
      if (prev.masterLocked || !ch) return prev;
      if (ch === 'menuBg') {
        return {
          ...prev,
          activeThemeId: 'custom',
          activeThemeName: 'Özel',
          menuBg: quantizePosition(prev.menuBg + delta),
        };
      }
      return {
        ...prev,
        activeThemeId: 'custom',
        activeThemeName: 'Özel',
        channels: {
          ...prev.channels,
          [ch]: quantizePosition(prev.channels[ch] + delta),
        },
      };
    });
  }, []);

  const toggleFloatingBar = useCallback(() => {
    setFloatingBarEnabled((prev) => {
      const next = !prev;
      showThemeToast(next ? 'Gezinen çubuk açık' : 'Gezinen çubuk kapalı', !next);
      return next;
    });
  }, [showThemeToast]);

  const goHome = useCallback(() => {
    setEqOpen(false);
    setSleepOpen(false);
    setSettingsOpen(false);
    setPlayerOpen(false);
    setTab('kutuphane');
    setView({ kind: 'all' });
    libraryScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openSettingsFromAnyScreen = useCallback(() => {
    setEqOpen(false);
    setSleepOpen(false);
    setPlayerOpen(false);
    setSettingsOpen(true);
  }, []);

  const handleSelectStudioMode = useCallback((mode: StudioMode) => {
    setStudioMode(mode);
    saveStudioMode(mode);
  }, []);

  const handleChangeAdvancedChannel = useCallback(
    (target: AdvancedTargetKey, role: AdvancedTubeRole, nextVal: number) => {
      if (latestThemeRef.current.masterLocked) return;
      setAdvancedStudio((prev) => ({
        targets: {
          ...prev.targets,
          [target]: applyAdvancedRoleChange(prev.targets[target], role, nextVal),
        },
      }));
    },
    []
  );

  const handleResetAdvancedStudio = useCallback(() => {
    const next = createDefaultAdvancedStudioState();
    if (advSaveTimerRef.current != null) {
      window.clearTimeout(advSaveTimerRef.current);
      advSaveTimerRef.current = null;
    }
    setAdvancedStudio(next);
    saveAdvancedStudioState(next);
    showThemeToast('Gelişmiş Stüdyo sıfırlandı', false);
  }, [showThemeToast]);

  const saveTheme = useCallback(() => {
    if (themeSaveTimerRef.current != null) {
      window.clearTimeout(themeSaveTimerRef.current);
      themeSaveTimerRef.current = null;
    }
    if (advSaveTimerRef.current != null) {
      window.clearTimeout(advSaveTimerRef.current);
      advSaveTimerRef.current = null;
    }
    saveThemeSettings(latestThemeRef.current);
    saveAdvancedStudioState(latestAdvRef.current);
  }, []);

  const saveTypographyNow = useCallback(() => {
    if (typoSaveTimerRef.current != null) {
      window.clearTimeout(typoSaveTimerRef.current);
      typoSaveTimerRef.current = null;
    }
    saveTypographySettings(latestTypoRef.current);
  }, []);

  const resetTheme = useCallback(() => {
    const next = createDefaultTheme();
    if (themeSaveTimerRef.current != null) {
      window.clearTimeout(themeSaveTimerRef.current);
      themeSaveTimerRef.current = null;
    }
    setThemeSettings(next);
    saveThemeSettings(next);
    showThemeToast('Varsayılan tema yüklendi', false);
  }, [showThemeToast]);

  const saveCustomTheme = useCallback(
    (name: string) => {
      const clonedAdvancedTargets =
        studioMode === 'advanced'
          ? {
              aktif: { ...advancedStudio.targets.aktif },
              pasif: { ...advancedStudio.targets.pasif },
              cerceve: { ...advancedStudio.targets.cerceve },
              fon: { ...advancedStudio.targets.fon },
              logoF: { ...advancedStudio.targets.logoF },
              logoR: { ...advancedStudio.targets.logoR },
              aktifCerceve: { ...advancedStudio.targets.aktifCerceve },
              pasifCerceve: { ...advancedStudio.targets.pasifCerceve },
            }
          : undefined;
      const newItem: CustomTheme = {
        id: `ct_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        name: name.trim(),
        channels: { ...themeSettings.channels },
        menuBg: themeSettings.menuBg,
        dimension: themeSettings.dimension,
        studioMode,
        advancedTargets: clonedAdvancedTargets,
        createdAt: Date.now(),
      };
      setCustomThemes((prev) => {
        const next = [newItem, ...prev];
        saveCustomThemes(next);
        return next;
      });
      setThemeSettings((prev) => ({
        ...prev,
        activeThemeId: `custom:${newItem.id}`,
        activeThemeName: newItem.name,
      }));
      showThemeToast(`Kaydedildi: ${newItem.name}`, false);
    },
    [
      themeSettings.channels,
      themeSettings.menuBg,
      themeSettings.dimension,
      studioMode,
      advancedStudio,
      showThemeToast,
    ]
  );

  const applyCustomTheme = useCallback(
    (item: CustomTheme) => {
      const itemMode = getCustomThemeStudioMode(item);
      // Never accidentally jump across studios — only apply matching studio mode values
      if (itemMode !== studioMode) return;

      if (studioMode === 'advanced') {
        if (item.advancedTargets) {
          const def = createDefaultAdvancedStudioState().targets;
          const hydrate = (k: AdvancedTargetKey) => ({
            ...def[k],
            ...item.advancedTargets?.[k],
            color: item.advancedTargets?.[k]?.color ?? def[k].color,
          });
          const nextAdv: AdvancedStudioState = {
            targets: {
              aktif: hydrate('aktif'),
              pasif: hydrate('pasif'),
              cerceve: hydrate('cerceve'),
              fon: hydrate('fon'),
              logoF: hydrate('logoF'),
              logoR: hydrate('logoR'),
              aktifCerceve: hydrate('aktifCerceve'),
              pasifCerceve: hydrate('pasifCerceve'),
            },
          };
          setAdvancedStudio(nextAdv);
          saveAdvancedStudioState(nextAdv);
        }
        setThemeSettings((prev) => {
          const next: ThemeSettings = {
            ...prev,
            activeThemeId: `custom:${item.id}`,
            activeThemeName: item.name,
            dimension: item.dimension ?? prev.dimension,
          };
          saveThemeSettings(next);
          return next;
        });
      } else {
        setThemeSettings((prev) => {
          const next: ThemeSettings = {
            ...prev,
            activeThemeId: `custom:${item.id}`,
            activeThemeName: item.name,
            channels: { ...item.channels },
            menuBg: item.menuBg,
            dimension: item.dimension ?? prev.dimension,
          };
          saveThemeSettings(next);
          return next;
        });
      }
      showThemeToast(`Tema: ${item.name}`, false);
    },
    [studioMode, showThemeToast]
  );

  const deleteCustomTheme = useCallback((id: string) => {
    setCustomThemes((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveCustomThemes(next);
      return next;
    });
    setThemeSettings((prev) =>
      prev.activeThemeId === `custom:${id}`
        ? { ...prev, activeThemeId: 'custom', activeThemeName: 'Özel' }
        : prev
    );
  }, []);

  // Main-screen top-left logo click:
  //  - If locked (🔒): show brief passive toast "Kilitli" (do NOT switch theme)
  //  - If unlocked (🔓): silently cycle ONLY user-saved palettes for the active studioMode
  const cycleThemeFromLogo = useCallback(() => {
    if (themeSettings.masterLocked) {
      showThemeToast('Kilitli', true);
      return;
    }
    const studioFiltered = customThemes.filter(
      (t) => getCustomThemeStudioMode(t) === studioMode
    );
    const next = getNextCyclableTheme(themeSettings.activeThemeId, studioFiltered);
    if (!next) {
      showThemeToast('Kayıtlı tema yok', false);
      return;
    }
    if (studioMode === 'advanced' && next.advancedTargets) {
      const def = createDefaultAdvancedStudioState().targets;
      const hydrate = (k: AdvancedTargetKey) => ({
        ...def[k],
        ...next.advancedTargets?.[k],
        color: next.advancedTargets?.[k]?.color ?? def[k].color,
      });
      const nextAdv: AdvancedStudioState = {
        targets: {
          aktif: hydrate('aktif'),
          pasif: hydrate('pasif'),
          cerceve: hydrate('cerceve'),
          fon: hydrate('fon'),
          logoF: hydrate('logoF'),
          logoR: hydrate('logoR'),
          aktifCerceve: hydrate('aktifCerceve'),
          pasifCerceve: hydrate('pasifCerceve'),
        },
      };
      setAdvancedStudio(nextAdv);
      saveAdvancedStudioState(nextAdv);
      setThemeSettings((prev) => {
        if (prev.masterLocked) return prev;
        return {
          ...prev,
          activeThemeId: next.id,
          activeThemeName: next.label,
          dimension: next.dimension ?? prev.dimension,
        };
      });
    } else {
      setThemeSettings((prev) => {
        if (prev.masterLocked) return prev;
        return {
          ...prev,
          activeThemeId: next.id,
          activeThemeName: next.label,
          channels: { ...next.channels },
          menuBg: next.menuBg,
          dimension: next.dimension ?? prev.dimension,
        };
      });
    }
  }, [themeSettings.masterLocked, themeSettings.activeThemeId, customThemes, studioMode, showThemeToast]);

  const refreshArtwork = useCallback((ids: string[]) => {
    ids.forEach((id) => {
      void db.getBlob(id).then((rec) => {
        if (rec?.artwork) {
          const url = URL.createObjectURL(rec.artwork);
          setArtworkUrls((prev) => {
            const prevUrl = prev[id];
            if (prevUrl) URL.revokeObjectURL(prevUrl);
            return { ...prev, [id]: url };
          });
        }
      });
    });
  }, []);

  const hasRunId3RecoveryRef = useRef(false);

  const loadTracks = useCallback(() => {
    void db.getTracks().then((list) => {
      const migrated: Track[] = [];
      const toPersist: Track[] = [];
      for (const t of list) {
        const { next, changed } = migrateTrackMeta(t);
        migrated.push(next);
        if (changed) toPersist.push(next);
      }
      if (toPersist.length > 0) {
        for (const t of toPersist) {
          void db.putTrack(t);
        }
      }
      migrated.sort((a, b) => b.addedAt - a.addedAt);
      setTracks(migrated);
      refreshArtwork(migrated.filter((t) => t.hasArtwork).map((t) => t.id));

      // One-time background recovery: re-read ID3v1/v2 & APIC artwork from blobs for tracks missing artist or artwork
      if (!hasRunId3RecoveryRef.current) {
        hasRunId3RecoveryRef.current = true;
        const candidates = migrated.filter((t) => !t.artist || !t.hasArtwork);
        if (candidates.length > 0) {
          void (async () => {
            let anyUpdated = false;
            const recoveredArtIds: string[] = [];
            for (const track of candidates) {
              const rec = await db.getBlob(track.id);
              if (!rec?.audio) continue;
              const id3 = await parseId3(rec.audio);
              const resolved = resolveTrackMeta(track.title, id3);
              const nextTrack: Track = {
                ...track,
                title: id3.title ? resolved.title : track.title,
                artist: track.artist || resolved.artist,
                album: track.album || resolved.album,
                hasArtwork: track.hasArtwork || Boolean(id3.artwork),
              };
              const trackChanged =
                nextTrack.title !== track.title ||
                nextTrack.artist !== track.artist ||
                nextTrack.album !== track.album ||
                nextTrack.hasArtwork !== track.hasArtwork;
              if (id3.artwork && !rec.artwork) {
                await db.putBlob({ ...rec, artwork: id3.artwork });
                recoveredArtIds.push(track.id);
              }
              if (trackChanged) {
                await db.putTrack(nextTrack);
                anyUpdated = true;
              }
            }
            if (anyUpdated) {
              const refreshed = await db.getTracks();
              refreshed.sort((a, b) => b.addedAt - a.addedAt);
              setTracks(refreshed);
              if (recoveredArtIds.length > 0) {
                refreshArtwork(recoveredArtIds);
              }
            }
          })();
        }
      }
    });
    void db.getPlaylists().then(setPlaylists);
  }, [refreshArtwork]);

  useEffect(() => {
    loadTracks();
  }, [loadTracks]);

  const onTracksChanged = useCallback(() => {
    void db.getTracks().then((list) => {
      list.sort((a, b) => b.addedAt - a.addedAt);
      setTracks(list);
    });
  }, []);

  const player = usePlayer(onTracksChanged);
  const { prepareAudio, pausePlayback, ensureAudibleForAlarm, playTracks } = player;

  // Independent clock-time alarm controls (never cancel or modify Sleep Timer)
  const handleStartAlarm = useCallback(
    (hour: number, minute: number) => {
      prepareAudio();
      alarmChimeRef.current?.stop();
      setAlarmRinging(false);
      setAlarm((prev) => ({
        ...prev,
        enabled: true,
        hour,
        minute,
        nextTriggerAt: computeNextAlarmTimestamp(hour, minute),
      }));
    },
    [prepareAudio]
  );

  const handleCancelAlarm = useCallback(() => {
    alarmChimeRef.current?.stop();
    setAlarmRinging(false);
    setAlarm((prev) => ({
      ...prev,
      enabled: false,
      nextTriggerAt: null,
    }));
  }, []);

  const handleStopAlarm = useCallback(() => {
    alarmChimeRef.current?.stop();
    setAlarmRinging(false);
    pausePlayback();
    setAlarm((prev) => ({
      ...prev,
      enabled: false,
      nextTriggerAt: null,
    }));
  }, [pausePlayback]);

  const handleSelectAlarmTrack = useCallback((trackId: string) => {
    setAlarm((prev) => ({
      ...prev,
      trackId,
    }));
  }, []);

  // 1-second independent clock watcher for Alarm (stable deps so playback ticks never reset interval)
  useEffect(() => {
    const checkAlarm = () => {
      const current = alarmRef.current;
      if (!current.enabled || alarmRingingRef.current || current.nextTriggerAt == null) return;
      if (Date.now() < current.nextTriggerAt) return;

      alarmRingingRef.current = true;
      setAlarmRinging(true);
      setAlarm((prev) => ({
        ...prev,
        enabled: false,
        nextTriggerAt: null,
      }));

      const allTracks = tracksRef.current;
      const selectedIdx = current.trackId
        ? allTracks.findIndex((t) => t.id === current.trackId)
        : -1;
      const targetIdx = selectedIdx >= 0 ? selectedIdx : allTracks.length > 0 ? 0 : -1;

      if (targetIdx >= 0) {
        ensureAudibleForAlarm();
        void playTracks(allTracks, targetIdx);
      } else {
        if (!alarmChimeRef.current) {
          alarmChimeRef.current = new FallbackAlarmChime();
        }
        alarmChimeRef.current.start();
      }
    };

    const id = window.setInterval(checkAlarm, 1000);
    return () => {
      window.clearInterval(id);
    };
  }, [ensureAudibleForAlarm, playTracks]);

  const handleFiles = useCallback(
    async (fileList: FileList | null) => {
      if (!fileList || fileList.length === 0) return;
      setUploadError(null);
      setUploading(true);
      const files = Array.from(fileList);
      let skipped = 0;

      for (const file of files) {
        const looksAudio =
          file.type.startsWith('audio/') || AUDIO_EXTS.test(file.name) || file.type === '';
        if (!looksAudio) {
          skipped++;
          continue;
        }
        const id = `t_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
        const meta = await parseId3(file);
        const resolved = resolveTrackMeta(file.name, meta);
        const duration = await probeDuration(file);

        const track: Track = {
          id,
          title: resolved.title,
          artist: resolved.artist,
          album: resolved.album,
          duration,
          favorite: false,
          playCount: 0,
          lastPlayedAt: null,
          addedAt: Date.now(),
          mime: file.type || 'audio/mpeg',
          hasArtwork: Boolean(resolved.artwork),
        };
        try {
          await db.putBlob({ id, audio: file, artwork: meta.artwork ?? null });
          await db.putTrack(track);
        } catch (e) {
          console.error('Dosya kaydedilemedi:', file.name, e);
          skipped++;
        }
      }

      setUploading(false);
      if (skipped > 0) {
        setUploadError(`${skipped} dosya eklenemedi. Desteklenen türler: MP3, WAV, M4A, OGG, FLAC`);
      }
      loadTracks();
      if (fileInputRef.current) fileInputRef.current.value = '';
    },
    [loadTracks]
  );

  const sortedTracks = useMemo(() => {
    const base = [...tracks];
    switch (sort) {
      case 'baslik':
        return base.sort((a, b) => a.title.localeCompare(b.title, 'tr'));
      case 'sanatci':
        return base.sort((a, b) => a.artist.localeCompare(b.artist, 'tr'));
      case 'sure':
        return base.sort((a, b) => b.duration - a.duration);
      default:
        return base.sort((a, b) => b.addedAt - a.addedAt);
    }
  }, [tracks, sort]);

  const viewTracks = useMemo(() => {
    let list = sortedTracks;
    if (view.kind === 'favorites') list = list.filter((t) => t.favorite);
    if (view.kind === 'recent') {
      list = list
        .filter((t) => t.lastPlayedAt != null)
        .sort((a, b) => (b.lastPlayedAt ?? 0) - (a.lastPlayedAt ?? 0))
        .slice(0, 50);
    }
    if (view.kind === 'playlist') {
      const pl = playlists.find((p) => p.id === view.id);
      if (!pl) return [];
      const order = new Map(pl.trackIds.map((id, i) => [id, i]));
      return sortedTracks
        .filter((t) => order.has(t.id))
        .sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
    }
    const q = query.trim().toLocaleLowerCase('tr');
    if (q) {
      list = list.filter(
        (t) =>
          t.title.toLocaleLowerCase('tr').includes(q) ||
          t.artist.toLocaleLowerCase('tr').includes(q) ||
          t.album.toLocaleLowerCase('tr').includes(q)
      );
    }
    return list;
  }, [sortedTracks, view, playlists, query]);

  const playFromList = (track: Track) => {
    const idx = viewTracks.findIndex((t) => t.id === track.id);
    const queue = idx >= 0 ? viewTracks : [track];
    void player.playTracks(queue, Math.max(0, idx));
    setPlayerOpen(true);
  };

  const currentTrack = useMemo(
    () => tracks.find((t) => t.id === player.trackId) ?? null,
    [tracks, player.trackId]
  );

  activeTrackIdRef.current = currentTrack?.id ?? null;

  const activeScreenTheme: ScreenThemeSelection = useMemo(() => {
    if (!currentTrack) return { kind: 'tube', id: 'tube' };
    return trackScreenThemes[currentTrack.id] ?? { kind: 'tube', id: 'tube' };
  }, [currentTrack, trackScreenThemes]);

  const toggleFavorite = async (track: Track) => {
    const updated = { ...track, favorite: !track.favorite };
    await db.putTrack(updated);
    onTracksChanged();
  };

  const deleteTrack = async (track: Track) => {
    const ok = await spConfirm(
      `"${track.title}" kitaplıktan silinsin mi?`,
      'Şarkıyı Sil',
      'Sil',
      true
    );
    if (!ok) return;
    await db.deleteTrack(track.id);
    await db.deleteBlob(track.id);
    const cleaned = playlists.map((pl) => ({
      ...pl,
      trackIds: pl.trackIds.filter((id) => id !== track.id),
    }));
    for (const pl of cleaned) await db.putPlaylist(pl);
    loadTracks();
  };

  const createPlaylist = async (name: string) => {
    const pl: Playlist = {
      id: `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
      name,
      trackIds: [],
      createdAt: Date.now(),
    };
    await db.putPlaylist(pl);
    loadTracks();
  };

  const deletePlaylist = async (id: string) => {
    const target = playlists.find((p) => p.id === id);
    const ok = await spConfirm(
      `"${target?.name ?? 'Liste'}" oynatma listesi silinsin mi?`,
      'Listeyi Sil',
      'Sil',
      true
    );
    if (!ok) return;
    await db.deletePlaylist(id);
    if (view.kind === 'playlist' && view.id === id) setView({ kind: 'all' });
    loadTracks();
  };

  const addTrackToPlaylist = async (plId: string, trackId: string) => {
    const pl = playlists.find((p) => p.id === plId);
    if (!pl || pl.trackIds.includes(trackId)) return;
    await db.putPlaylist({ ...pl, trackIds: [...pl.trackIds, trackId] });
    loadTracks();
  };

  const removeTrackFromCurrentPlaylist = async (track: Track) => {
    if (view.kind !== 'playlist') return;
    const pl = playlists.find((p) => p.id === view.id);
    if (!pl) return;
    await db.putPlaylist({ ...pl, trackIds: pl.trackIds.filter((id) => id !== track.id) });
    loadTracks();
  };

  const screenTitle =
    view.kind === 'all'
      ? 'Kitaplık'
      : view.kind === 'favorites'
        ? 'Favoriler'
        : view.kind === 'recent'
          ? 'Son Çalınanlar'
          : playlists.find((p) => p.id === view.id)?.name ?? 'Liste';

  const activeMenuTrack = menuTrack
    ? tracks.find((t) => t.id === menuTrack.id) ?? menuTrack
    : null;

  return (
    /* Vertical full-height (100dvh) with sleek rounded outer frame horizontally */
    <div className="sp-outer-frame flex h-dvh w-full flex-col overflow-hidden antialiased">
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.opus,.flac"
        multiple
        className="hidden"
        onChange={(e) => void handleFiles(e.target.files)}
      />

      {tab === 'kutuphane' ? (
        <div className="flex flex-1 flex-col overflow-hidden">
          {/* Outer frame top bar area */}
          <header className="glass-3d-topbar px-2.5 pb-2.5 pt-2.5 sm:px-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                {view.kind !== 'all' ? (
                  <>
                    <button
                      onClick={() => setView({ kind: 'all' })}
                      className="glass-3d-btn flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl"
                      aria-label="Geri"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        className="h-[18px] w-[18px] -translate-x-[1px]"
                        aria-hidden="true"
                      >
                        <polygon points="16,5 6,12 16,19" fill="currentColor" />
                      </svg>
                    </button>
                    <h1
                      className="sp-fs-lg truncate font-extrabold leading-tight"
                      style={{ color: 'var(--sp-frame-text)' }}
                    >
                      {screenTitle}
                    </h1>
                  </>
                ) : (
                  <div className="flex min-w-0 items-center gap-2">
                    <SahaPulseLogo
                      onClick={cycleThemeFromLogo}
                      ariaLabel={
                        themeSettings.masterLocked
                          ? 'Kilitli'
                          : 'Kayıtlı tema değiştir'
                      }
                      title={
                        themeSettings.masterLocked
                          ? 'Kilitli'
                          : 'Dokunarak kayıtlı temayı değiştir'
                      }
                    />
                    <h1
                      className="sp-fs-lg truncate font-extrabold leading-tight"
                      style={{ color: 'var(--sp-frame-text)' }}
                    >
                      Kitaplık
                    </h1>
                  </div>
                )}
              </div>

              <div className="flex flex-shrink-0 items-center gap-1.5">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="glass-3d-btn glass-3d-btn-active flex min-h-[34px] items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-extrabold disabled:opacity-50 sm:min-h-[36px] sm:px-3 sm:text-sm"
                >
                  {uploading ? (
                    <Music2 size={13} className="animate-spin" />
                  ) : (
                    <Upload size={13} />
                  )}
                  Müzik Ekle
                </button>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className="glass-3d-btn flex h-[32px] w-[32px] flex-shrink-0 items-center justify-center rounded-xl text-[15px] leading-none"
                  aria-label="Ayarlar"
                  title="Ayarlar"
                >
                  <span aria-hidden="true">⚙️</span>
                </button>
              </div>
            </div>

            <div className="mt-2.5 flex gap-2">
              <div className="relative flex-1">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 opacity-70"
                  style={{ color: '#cbd5e1' }}
                />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Şarkı, sanatçı, albüm ara"
                  className="glass-3d-inset w-full rounded-full py-2 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-[var(--sp-active)]"
                  style={{ color: '#f4f8ff' }}
                />
              </div>
              <div className="glass-3d-btn relative inline-flex h-[40px] flex-shrink-0 items-center justify-center gap-1 rounded-full px-3 text-xs font-bold sm:px-3.5">
                <span className="pointer-events-none whitespace-nowrap">
                  {sort === 'eklenen'
                    ? 'Eklenme'
                    : sort === 'baslik'
                      ? 'Başlık'
                      : sort === 'sanatci'
                        ? 'Sanatçı'
                        : 'Süre'}
                </span>
                <ChevronDown size={14} className="pointer-events-none flex-shrink-0 opacity-85" />
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value as typeof sort)}
                  className="sp-select-overlay"
                  aria-label="Sıralama"
                >
                  <option value="eklenen">Eklenme</option>
                  <option value="baslik">Başlık</option>
                  <option value="sanatci">Sanatçı</option>
                  <option value="sure">Süre</option>
                </select>
              </div>
            </div>
          </header>

          {/* Sleek Rounded Main Content Panel inside Outer Frame */}
          <div className="flex min-h-0 flex-1 flex-col px-2 pt-1 pb-0">
            <div className="sp-main-panel flex min-h-0 flex-1 flex-col overflow-hidden rounded-t-[24px]">
              {uploadError && (
                <p className="glass-3d-card mx-3 mt-2.5 rounded-xl px-3 py-2 text-xs text-rose-300">
                  {uploadError}
                </p>
              )}

              {/* Filter Tabs (active -> --sp-active, passive -> --sp-passive) */}
              <div className="flex flex-wrap gap-1.5 px-3 pb-2 pt-2.5 sm:gap-2">
                {[
                  { label: 'Tümü', active: view.kind === 'all', onClick: () => setView({ kind: 'all' }) },
                  { label: 'Favoriler', active: view.kind === 'favorites', onClick: () => setView({ kind: 'favorites' }) },
                  { label: 'Son Çalınanlar', active: view.kind === 'recent', onClick: () => setView({ kind: 'recent' }) },
                ].map((chip) => (
                  <button
                    key={chip.label}
                    onClick={chip.onClick}
                    className={`glass-3d-btn min-h-[36px] max-w-full overflow-hidden text-ellipsis whitespace-nowrap rounded-full px-3 py-1.5 font-bold sm:px-4 ${
                      chip.active ? 'glass-3d-btn-active' : ''
                    }`}
                  >
                    <span className="sp-fs-xs">{chip.label}</span>
                  </button>
                ))}
              </div>

              <div ref={libraryScrollRef} className="flex-1 overflow-y-auto px-2 pb-[180px] sm:px-3">
                {tracks.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-4 px-6 pt-14 text-center">
                    <div className="glass-3d-card flex h-24 w-24 items-center justify-center rounded-3xl">
                      <Music2 size={42} style={{ color: 'var(--sp-active)' }} />
                    </div>
                    <div>
                      <p className="text-base font-bold" style={{ color: 'var(--sp-text)' }}>
                        Kitaplığın boş
                      </p>
                      <p className="mt-1 text-sm" style={{ color: 'var(--sp-text-muted)' }}>
                        Müzik Ekle düğmesine dokunup telefonundan şarkı seç. Dosyalar cihazında
                        saklanır, internet gerekmez.
                      </p>
                    </div>
                  </div>
                ) : viewTracks.length === 0 ? (
                  <p
                    className="px-4 pt-10 text-center text-sm"
                    style={{ color: 'var(--sp-text-muted)' }}
                  >
                    {query ? 'Aramaya uyan şarkı yok' : 'Bu listede henüz şarkı yok'}
                  </p>
                ) : (
                  viewTracks.map((track) => (
                    <TrackRow
                      key={track.id}
                      track={track}
                      artworkUrl={artworkUrls[track.id]}
                      active={currentTrack?.id === track.id}
                      playing={player.isPlaying}
                      onPlay={() => playFromList(track)}
                      onToggleFavorite={() => void toggleFavorite(track)}
                      onOpenMenu={() => setMenuTrack(track)}
                      subtitle={
                        view.kind === 'recent' && track.lastPlayedAt
                          ? `${formatTime(track.duration)} • ${new Date(track.lastPlayedAt).toLocaleDateString('tr-TR')}`
                          : undefined
                      }
                    />
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-1 flex-col overflow-hidden">
          <PlaylistsScreen
            playlists={playlists}
            tracks={tracks}
            onCreate={(name) => void createPlaylist(name)}
            onDelete={(id) => void deletePlaylist(id)}
            onOpen={(pl) => {
              setView({ kind: 'playlist', id: pl.id, name: pl.name });
              setTab('kutuphane');
            }}
            currentPlaylistId={view.kind === 'playlist' ? view.id : null}
            onGoHome={goHome}
            onOpenSettings={() => setSettingsOpen(true)}
            onCycleTheme={cycleThemeFromLogo}
            themeLocked={themeSettings.masterLocked}
          />
        </div>
      )}

      <PlayerBar
        track={currentTrack}
        artworkUrl={currentTrack ? artworkUrls[currentTrack.id] : undefined}
        activeScreenTheme={activeScreenTheme}
        activeScreenThemeUrl={
          activeScreenTheme.kind === 'custom'
            ? screenThemeUrls[activeScreenTheme.id] ?? null
            : null
        }
        activeScreenThemeMeta={
          activeScreenTheme.kind === 'custom'
            ? uploadedScreenThemes.find((m) => m.id === activeScreenTheme.id) ?? null
            : null
        }
        getAnalyser={player.getAnalyser}
        isPlaying={player.isPlaying}
        currentTime={player.currentTime}
        duration={player.duration}
        volume={player.volume}
        muted={player.muted}
        repeat={player.repeat}
        shuffle={player.shuffle}
        onTogglePlay={() => void player.togglePlay()}
        onNext={() => player.next(true)}
        onPrev={() => player.prev()}
        onSeek={(t) => player.seek(t)}
        onVolume={(v) => player.setVolume(v)}
        onToggleMute={player.toggleMute}
        onCycleRepeat={player.cycleRepeat}
        onToggleShuffle={player.toggleShuffle}
        onToggleFavorite={() => currentTrack && void toggleFavorite(currentTrack)}
        onOpen={() => setPlayerOpen(true)}
        open={playerOpen}
        onClose={() => setPlayerOpen(false)}
        onOpenEqualizer={() => setEqOpen(true)}
        onGoHome={goHome}
        onOpenSettings={openSettingsFromAnyScreen}
        onOpenSleepTimer={() => setSleepOpen(true)}
        sleepActive={
          player.sleepRemaining != null ||
          player.sleepEndOfTrack ||
          alarm.enabled ||
          alarmRinging
        }
        floatingBarEnabled={floatingBarEnabled}
        onToggleFloatingBar={toggleFloatingBar}
      />

      <FloatingControlBar
        visible={floatingBarEnabled && !playerOpen}
        isPlaying={player.isPlaying}
        muted={player.muted}
        volume={player.volume}
        hasTrack={Boolean(currentTrack)}
        onToggleMute={player.toggleMute}
        onPrev={player.prev}
        onTogglePlay={() => void player.togglePlay()}
        onNext={() => player.next(true)}
      />

      <EqualizerSheet
        open={eqOpen}
        onClose={() => setEqOpen(false)}
        onGoHome={goHome}
        onOpenSettings={openSettingsFromAnyScreen}
        onApply={(settings: EqSettings) => player.applyEq(settings)}
        getAnalyser={player.getAnalyser}
        getInputAnalyser={player.getInputAnalyser}
        getStereoAnalysers={player.getStereoAnalysers}
        getDynamicsReduction={player.getDynamicsReduction}
        isPlaying={player.isPlaying}
        externalVersion={eqDataVersion}
      />

      <SleepTimerSheet
        open={sleepOpen}
        onClose={() => setSleepOpen(false)}
        onGoHome={goHome}
        onOpenSettings={openSettingsFromAnyScreen}
        onSet={(value) => {
          const mode: SleepTimerMode =
            value === 'off'
              ? { type: 'off' }
              : value === 'endOfTrack'
                ? { type: 'endOfTrack' }
                : { type: 'minutes', minutes: value };
          player.setSleepTimer(mode);
        }}
        remainingSeconds={player.sleepRemaining}
        endOfTrack={player.sleepEndOfTrack}
        alarm={alarm}
        alarmRinging={alarmRinging}
        tracks={tracks}
        onStartAlarm={handleStartAlarm}
        onCancelAlarm={handleCancelAlarm}
        onStopAlarm={handleStopAlarm}
        onSelectAlarmTrack={handleSelectAlarmTrack}
      />

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onGoHome={goHome}
        themeSettings={themeSettings}
        studioMode={studioMode}
        advancedStudio={advancedStudio}
        onSelectStudioMode={handleSelectStudioMode}
        onChangeAdvancedChannel={handleChangeAdvancedChannel}
        onResetAdvancedStudio={handleResetAdvancedStudio}
        customThemes={customThemes}
        activeScreenTheme={activeScreenTheme}
        currentTrackTitle={currentTrack?.title ?? null}
        uploadedScreenThemes={uploadedScreenThemes}
        screenThemeUrls={screenThemeUrls}
        onSelectScreenTheme={handleSelectScreenTheme}
        onImportScreenThemeFile={handleImportScreenThemeFile}
        onDownloadScreenThemeUrl={handleDownloadScreenThemeUrl}
        onDeleteScreenTheme={handleDeleteScreenTheme}
        typography={typography}
        onChangeTypography={setTypography}
        onSaveTypography={saveTypographyNow}
        onChangeChannel={changeChannel}
        onToggleSingleChannel={toggleSingleChannel}
        onToggleMasterLock={toggleMasterLock}
        onSetDimension={setDimension}
        onChangeMenuBg={changeMenuBg}
        onStepActiveChannel={stepActiveChannel}
        onSaveTheme={saveTheme}
        onResetTheme={resetTheme}
        onSaveCustomTheme={saveCustomTheme}
        onApplyCustomTheme={applyCustomTheme}
        onDeleteCustomTheme={deleteCustomTheme}
        onOpenEqualizer={() => setEqOpen(true)}
        onApplyEqSettings={(settings: EqSettings) => player.applyEq(settings)}
        onEqDataChanged={() => setEqDataVersion((v) => v + 1)}
        onOpenSleepTimer={() => setSleepOpen(true)}
        sleepRemaining={player.sleepRemaining}
        sleepEndOfTrack={player.sleepEndOfTrack}
        alarmTimeLabel={
          alarm.enabled || alarmRinging ? formatClock(alarm.hour, alarm.minute) : null
        }
        trackCount={tracks.length}
        playlistCount={playlists.length}
        appVersion={APP_VERSION}
        checkingUpdate={autoUpdate.checking}
        updateStatusMessage={autoUpdate.statusMessage}
        onCheckUpdate={() => void autoUpdate.checkNow()}
        floatingBarEnabled={floatingBarEnabled}
        onToggleFloatingBar={toggleFloatingBar}
      />

      {/* Active Ringing Alarm Banner (when Sleep/Alarm sheet is closed) */}
      {alarmRinging && !sleepOpen && (
        <div
          className="fixed inset-x-0 top-[70px] z-[92] flex justify-center px-3"
          role="alert"
        >
          <div className="glass-3d-card flex w-full max-w-sm items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 shadow-2xl">
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className="glass-3d-icon-box flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl"
                style={{
                  background:
                    'linear-gradient(180deg, var(--sp-active-bright) 0%, var(--sp-active) 55%, var(--sp-active-dark) 100%)',
                  color: 'var(--sp-active-contrast)',
                }}
              >
                <AlarmClock size={18} strokeWidth={2.4} />
              </span>
              <span
                className="truncate font-mono text-sm font-black tabular-nums"
                style={{ color: 'var(--sp-surface-text)' }}
              >
                {formatClock(alarm.hour, alarm.minute)} — Aktif
              </span>
            </div>
            <button
              type="button"
              onClick={handleStopAlarm}
              className="glass-3d-btn glass-3d-btn-active flex h-9 flex-shrink-0 items-center justify-center rounded-xl px-4 text-xs font-extrabold"
            >
              Durdur
            </button>
          </div>
        </div>
      )}

      {/* Short theme switch / Tema Kilidi toast */}
      {themeToast && !autoUpdate.updating && (
        <div
          className="toast-enter pointer-events-none fixed inset-x-0 top-[74px] z-[90] flex justify-center px-4"
          role="status"
          aria-live="polite"
        >
          <div
            className="glass-3d-card flex items-center gap-2 rounded-full px-4 py-2 text-xs font-extrabold shadow-2xl"
            style={{
              borderColor: themeToast.locked
                ? 'rgba(148, 163, 184, 0.7)'
                : 'var(--sp-active)',
              color: themeToast.locked ? 'var(--sp-surface-muted)' : 'var(--sp-active)',
            }}
          >
            {themeToast.locked ? (
              <Lock size={14} strokeWidth={2.5} />
            ) : (
              <span
                className="h-2.5 w-2.5 rounded-full border border-white/80"
                style={{
                  backgroundColor: 'var(--sp-active)',
                  boxShadow: '0 0 8px var(--sp-active)',
                }}
              />
            )}
            <span>{themeToast.text}</span>
          </div>
        </div>
      )}

      {autoUpdate.updating && (
        <div
          className="pointer-events-none fixed inset-x-0 top-4 z-[95] flex justify-center px-4"
          role="status"
          aria-live="polite"
        >
          <div className="glass-3d-btn flex items-center gap-2.5 rounded-full px-5 py-2.5 text-sm font-extrabold shadow-2xl">
            <RefreshCw size={16} className="animate-spin" />
            <span>Yeni sürüm yükleniyor...</span>
          </div>
        </div>
      )}

      {/* Bottom Navigation inside Outer Frame */}
      <nav
        className="glass-3d-topbar fixed inset-x-0 bottom-0 z-30 flex items-center gap-2.5 border-t px-3 py-2 backdrop-blur-md"
        style={{
          borderTopColor: 'var(--sp-frame-border)',
          borderBottom: 'none',
        }}
      >
        {[
          { id: 'kutuphane' as Tab, label: 'Kitaplık', Icon: Library },
          { id: 'listeler' as Tab, label: 'Listeler', Icon: ListMusic },
        ].map(({ id, label, Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`glass-3d-btn flex min-w-0 flex-1 items-center justify-center gap-2 overflow-hidden rounded-2xl px-2 py-2.5 font-bold ${
                active ? 'glass-3d-btn-active' : ''
              }`}
            >
              <Icon size={18} className="flex-shrink-0" />
              <span className="sp-fs-xs truncate">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Add to playlist sheet */}
      {addToPlaylistTrack && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/70 backdrop-blur-sm"
          onClick={() => setAddToPlaylistTrack(null)}
        >
          <div
            className="glass-3d-card w-full rounded-t-3xl p-5 pb-10"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center gap-3">
              <ListPlus size={20} style={{ color: 'var(--sp-active)' }} />
              <p className="font-bold" style={{ color: 'var(--sp-surface-text)' }}>
                Oynatma listesine ekle
              </p>
              <button
                onClick={() => setAddToPlaylistTrack(null)}
                className="glass-3d-btn ml-auto flex h-9 w-9 items-center justify-center rounded-xl"
                aria-label="Kapat"
              >
                <X size={18} />
              </button>
            </div>
            {playlists.length === 0 ? (
              <p className="text-sm" style={{ color: 'var(--sp-surface-muted)' }}>
                Önce Listeler sekmesinden bir oynatma listesi oluştur.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {playlists.map((pl) => {
                  const alreadyAdded = pl.trackIds.includes(addToPlaylistTrack.id);
                  return (
                    <button
                      key={pl.id}
                      onClick={() => {
                        void addTrackToPlaylist(pl.id, addToPlaylistTrack.id);
                      }}
                      className={`glass-3d-btn rounded-xl px-4 py-3 text-left text-sm font-semibold ${
                        alreadyAdded ? 'glass-3d-btn-active' : ''
                      }`}
                    >
                      {pl.name}
                      <span className="opacity-75">
                        {' '}• {pl.trackIds.length} şarkı{alreadyAdded ? ' • Eklendi' : ''}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Root-level 3D Track Actions Modal (z-[9999], never clipped by TrackRow) */}
      {activeMenuTrack && (
        <div
          className="fixed inset-0 z-[9999] flex items-end justify-center bg-black/68 p-3 pb-6 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`${activeMenuTrack.title} seçenekleri`}
          onClick={() => setMenuTrack(null)}
        >
          <div
            className="glass-3d-card help-box-enter w-full max-w-sm rounded-3xl p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3.5 flex items-start justify-between gap-2.5">
              <div className="min-w-0 flex-1">
                <p
                  className="text-[15px] font-extrabold leading-snug line-clamp-2"
                  style={{ color: 'var(--sp-surface-text)' }}
                >
                  {activeMenuTrack.title}
                </p>
                {(activeMenuTrack.artist || activeMenuTrack.album) && (
                  <p
                    className="sp-fs-xs mt-0.5 truncate leading-tight"
                    style={{ color: 'var(--sp-surface-muted)' }}
                  >
                    {[activeMenuTrack.artist, activeMenuTrack.album]
                      .filter(Boolean)
                      .join(' • ')}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setMenuTrack(null)}
                className="glass-3d-btn flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl"
                aria-label="Kapat"
              >
                <X size={17} />
              </button>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const target = activeMenuTrack;
                  setMenuTrack(null);
                  setAddToPlaylistTrack(target);
                }}
                className="glass-3d-btn flex min-h-[46px] w-full items-center gap-3 rounded-2xl px-4 py-2.5 text-left text-sm font-bold"
              >
                <ListPlus size={19} className="flex-shrink-0" />
                <span>Oynatma Listesine Ekle</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  void toggleFavorite(activeMenuTrack);
                }}
                className="glass-3d-btn flex min-h-[46px] w-full items-center gap-3 rounded-2xl px-4 py-2.5 text-left text-sm font-bold"
              >
                <Heart
                  size={19}
                  className={`flex-shrink-0 ${
                    activeMenuTrack.favorite ? 'fill-rose-500 text-rose-500' : ''
                  }`}
                />
                <span>
                  {activeMenuTrack.favorite
                    ? 'Favorilerden Çıkar'
                    : 'Favorilere Ekle'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const target = activeMenuTrack;
                  setMenuTrack(null);
                  if (view.kind === 'playlist') {
                    void removeTrackFromCurrentPlaylist(target);
                  } else {
                    void deleteTrack(target);
                  }
                }}
                className="glass-3d-btn flex min-h-[46px] w-full items-center gap-3 rounded-2xl px-4 py-2.5 text-left text-sm font-bold"
              >
                <Trash2 size={19} className="flex-shrink-0" />
                <span>
                  {view.kind === 'playlist'
                    ? 'Listeden Kaldır'
                    : 'Şarkıyı Kaldır / Sil'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Centralized Promise-based 3D Alert / Confirm / Prompt host */}
      <SpDialogHost />
    </div>
  );
}
