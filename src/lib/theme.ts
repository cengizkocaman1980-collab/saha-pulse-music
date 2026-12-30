export type TubeChannelKey =
  | 'aktif'
  | 'pasif'
  | 'cerceve'
  | 'fon'
  | 'logoF'
  | 'logoR';

export type PresetId = 'klasik' | 'karbon' | 'saha' | 'buzcam';

export interface TubeChannelDef {
  key: TubeChannelKey;
  label: string;
  cssVar: string;
  description: string;
}

export interface ThemePreset {
  id: PresetId;
  label: string;
  dotColor: string;
  channels: Record<TubeChannelKey, number>; // 0 (top) .. 1 (bottom)
  menuBg: number; // 0 (left) .. 1 (right)
  hexOverrides?: Partial<Record<TubeChannelKey | 'menuBg', string>>;
}

export interface ThemeSettings {
  presetId: PresetId | 'custom';
  channels: Record<TubeChannelKey, number>; // 0..1 tube positions
  locks: Record<TubeChannelKey, boolean>; // true = locked/passive, false = unlocked
  activeChannel: TubeChannelKey; // currently highlighted neon-green tube
  masterLocked: boolean; // master "Tema Kilidi"
  menuBg: number; // 0..1 horizontal M.Fonu slider position
  menuBgLocked: boolean;
}

export const THEME_STORAGE_KEY = 'saha_pulse_theme_v2';

export const TUBE_CHANNELS: TubeChannelDef[] = [
  {
    key: 'aktif',
    label: 'Aktif',
    cssVar: '--color-aktif',
    description: 'Seçili buton ve vurgu rengi',
  },
  {
    key: 'pasif',
    label: 'Pasif',
    cssVar: '--color-pasif',
    description: 'Seçili olmayan buton ve ikon rengi',
  },
  {
    key: 'cerceve',
    label: 'Çerçeve',
    cssVar: '--color-cerceve',
    description: 'Kart ve kenarlık rengi',
  },
  {
    key: 'fon',
    label: 'Fon',
    cssVar: '--color-fon',
    description: 'Uygulama ana arka plan rengi',
  },
  {
    key: 'logoF',
    label: 'Logo F.',
    cssVar: '--logo-bg',
    description: 'Logo zemin rengi',
  },
  {
    key: 'logoR',
    label: 'Logo R.',
    cssVar: '--logo-fg',
    description: 'Logo yazı ve nabız çizgisi rengi',
  },
];

// Vertical tube spectrum: red -> orange -> yellow -> green -> cyan -> blue -> violet -> pink -> bright white-metallic
export const TUBE_SPECTRUM_GRADIENT =
  'linear-gradient(to bottom, #ff1e1e 0%, #ff7b00 12%, #ffe600 24%, #22e54f 36%, #00e5ff 49%, #2563eb 62%, #8b2cf5 73%, #f43f9e 83%, #d8e4f2 93%, #ffffff 100%)';

export const MENU_FONU_GRADIENT =
  'linear-gradient(to right, #1e293b 0%, #ff2a2a 14%, #ff8c00 26%, #ffe600 38%, #22e54f 50%, #00e5ff 62%, #2563eb 74%, #9333ea 85%, #f43f9e 93%, #f8fafc 100%)';

interface ColorStop {
  pos: number;
  rgb: [number, number, number];
}

const SPECTRUM_STOPS: ColorStop[] = [
  { pos: 0.0, rgb: [255, 30, 30] }, // red
  { pos: 0.12, rgb: [255, 123, 0] }, // orange
  { pos: 0.24, rgb: [255, 230, 0] }, // yellow
  { pos: 0.36, rgb: [34, 229, 79] }, // green
  { pos: 0.49, rgb: [0, 229, 255] }, // cyan
  { pos: 0.62, rgb: [37, 99, 235] }, // blue
  { pos: 0.73, rgb: [139, 44, 245] }, // violet
  { pos: 0.83, rgb: [244, 63, 158] }, // pink
  { pos: 0.93, rgb: [216, 228, 242] }, // ice-silver
  { pos: 1.0, rgb: [255, 255, 255] }, // white-metallic
];

const MENU_STOPS: ColorStop[] = [
  { pos: 0.0, rgb: [30, 41, 59] }, // dark slate
  { pos: 0.14, rgb: [255, 42, 42] },
  { pos: 0.26, rgb: [255, 140, 0] },
  { pos: 0.38, rgb: [255, 230, 0] },
  { pos: 0.5, rgb: [34, 229, 79] },
  { pos: 0.62, rgb: [0, 229, 255] },
  { pos: 0.74, rgb: [37, 99, 235] },
  { pos: 0.85, rgb: [147, 51, 234] },
  { pos: 0.93, rgb: [244, 63, 158] },
  { pos: 1.0, rgb: [248, 250, 252] },
];

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function sampleStops(stops: ColorStop[], position: number): [number, number, number] {
  const p = clamp(position, 0, 1);
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    if (p >= a.pos && p <= b.pos) {
      const t = (p - a.pos) / (b.pos - a.pos || 1);
      return [
        Math.round(a.rgb[0] + (b.rgb[0] - a.rgb[0]) * t),
        Math.round(a.rgb[1] + (b.rgb[1] - a.rgb[1]) * t),
        Math.round(a.rgb[2] + (b.rgb[2] - a.rgb[2]) * t),
      ];
    }
  }
  return stops[stops.length - 1].rgb;
}

export function rgbToHex([r, g, b]: [number, number, number]): string {
  const h = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

export function rgba([r, g, b]: [number, number, number], a: number): string {
  return `rgba(${r}, ${g}, ${b}, ${clamp(a, 0, 1)})`;
}

function mixRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  const k = clamp(t, 0, 1);
  return [
    Math.round(a[0] + (b[0] - a[0]) * k),
    Math.round(a[1] + (b[1] - a[1]) * k),
    Math.round(a[2] + (b[2] - a[2]) * k),
  ];
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const lin = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

function getContrastHex(rgb: [number, number, number]): string {
  return relativeLuminance(rgb) > 0.45 ? '#071019' : '#f8fbff';
}

export function getTubeRawRgb(pos: number): [number, number, number] {
  return sampleStops(SPECTRUM_STOPS, pos);
}

export function getMenuRawRgb(pos: number): [number, number, number] {
  return sampleStops(MENU_STOPS, pos);
}

export function getChannelDisplayHex(key: TubeChannelKey, pos: number): string {
  const rgb = getTubeRawRgb(pos);
  if (key === 'fon') {
    return rgbToHex(pos > 0.88 ? mixRgb([14, 19, 28], rgb, 0.35) : mixRgb([6, 9, 14], rgb, 0.16));
  }
  if (key === 'logoF') {
    return rgbToHex(rgb);
  }
  if (key === 'cerceve') {
    return rgbToHex(mixRgb([18, 23, 33], rgb, 0.28));
  }
  return rgbToHex(rgb);
}

export function getNextPreset(currentId: PresetId | 'custom'): ThemePreset {
  const idx = THEME_PRESETS.findIndex((p) => p.id === currentId);
  if (idx === -1) return THEME_PRESETS[0];
  return THEME_PRESETS[(idx + 1) % THEME_PRESETS.length];
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'klasik',
    label: 'Klasik',
    dotColor: '#f97316',
    channels: {
      aktif: 0.11, // vibrant amber/orange
      pasif: 0.9, // cool silver-white
      cerceve: 0.13, // warm bronze/orange frame
      fon: 0.1, // deep warm obsidian
      logoF: 0.56, // deep midnight blue
      logoR: 0.49, // neon cyan pulse
    },
    menuBg: 0.12,
  },
  {
    id: 'karbon',
    label: 'Karbon',
    dotColor: '#00e5ff',
    channels: {
      aktif: 0.49, // ice cyan
      pasif: 0.91, // metallic silver
      cerceve: 0.55, // steel blue-cyan frame
      fon: 0.58, // dark carbon slate
      logoF: 0.6, // dark metallic navy
      logoR: 0.49, // bright neon cyan SP + lightning
    },
    menuBg: 0.0,
  },
  {
    id: 'saha',
    label: 'Saha',
    dotColor: '#fb923c',
    channels: {
      aktif: 0.14, // bright orange
      pasif: 0.89, // cool silver
      cerceve: 0.48, // cyan-rimmed contrast frame
      fon: 0.62, // deep navy blue canvas
      logoF: 0.63, // dark royal slate
      logoR: 0.18, // warm gold-orange pulse
    },
    menuBg: 0.68,
  },
  {
    id: 'buzcam',
    label: 'Buz Cam',
    dotColor: '#3b82f6',
    channels: {
      aktif: 0.55, // electric sky blue
      pasif: 0.93, // frosty ice silver
      cerceve: 0.52, // glacier cyan frame
      fon: 0.54, // deep ice-blue glass base
      logoF: 0.59, // deep sapphire glass
      logoR: 0.5, // luminous ice-cyan glow
    },
    menuBg: 0.62,
  },
];

export function createDefaultTheme(): ThemeSettings {
  const karbon = THEME_PRESETS.find((p) => p.id === 'karbon')!;
  return {
    presetId: 'karbon',
    channels: { ...karbon.channels },
    locks: {
      aktif: false,
      pasif: true,
      cerceve: true,
      fon: true,
      logoF: true,
      logoR: true,
    },
    activeChannel: 'aktif',
    masterLocked: false,
    menuBg: karbon.menuBg,
    menuBgLocked: false,
  };
}

export function loadThemeSettings(): ThemeSettings {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (!raw) return createDefaultTheme();
    const parsed = JSON.parse(raw) as Partial<ThemeSettings>;
    const defaults = createDefaultTheme();

    const channels = { ...defaults.channels };
    const locks = { ...defaults.locks };

    for (const def of TUBE_CHANNELS) {
      const val = parsed.channels?.[def.key];
      if (typeof val === 'number' && Number.isFinite(val)) {
        channels[def.key] = clamp(val, 0, 1);
      }
      const lockVal = parsed.locks?.[def.key];
      if (typeof lockVal === 'boolean') {
        locks[def.key] = lockVal;
      }
    }

    const activeChannel =
      TUBE_CHANNELS.some((d) => d.key === parsed.activeChannel) && parsed.activeChannel
        ? parsed.activeChannel
        : defaults.activeChannel;

    const validPresets = new Set<string>(['klasik', 'karbon', 'saha', 'buzcam', 'custom']);
    const presetId =
      typeof parsed.presetId === 'string' && validPresets.has(parsed.presetId)
        ? (parsed.presetId as ThemeSettings['presetId'])
        : 'custom';

    return {
      presetId,
      channels,
      locks,
      activeChannel,
      masterLocked:
        typeof parsed.masterLocked === 'boolean' ? parsed.masterLocked : false,
      menuBg:
        typeof parsed.menuBg === 'number' && Number.isFinite(parsed.menuBg)
          ? clamp(parsed.menuBg, 0, 1)
          : defaults.menuBg,
      menuBgLocked:
        typeof parsed.menuBgLocked === 'boolean' ? parsed.menuBgLocked : false,
    };
  } catch {
    return createDefaultTheme();
  }
}

export function saveThemeSettings(settings: ThemeSettings): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

export function applyThemeToDocument(settings: ThemeSettings): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const { channels, menuBg } = settings;

  const aktifRgb = getTubeRawRgb(channels.aktif);
  const pasifRaw = getTubeRawRgb(channels.pasif);
  const cerceveRaw = getTubeRawRgb(channels.cerceve);
  const fonRaw = getTubeRawRgb(channels.fon);
  const logoFRaw = getTubeRawRgb(channels.logoF);
  const logoRRgb = getTubeRawRgb(channels.logoR);
  const menuRaw = getMenuRawRgb(menuBg);

  // Derived deep hardware surface tones so text always remains high-contrast and rich 3D
  const fonTopRgb = mixRgb([12, 16, 24], fonRaw, channels.fon > 0.9 ? 0.24 : 0.17);
  const fonBaseRgb = mixRgb([4, 6, 10], fonRaw, channels.fon > 0.9 ? 0.14 : 0.09);

  const surfaceTopRgb = mixRgb([34, 42, 56], menuRaw, menuBg < 0.04 ? 0.08 : 0.24);
  const surfaceBottomRgb = mixRgb([11, 15, 22], menuRaw, menuBg < 0.04 ? 0.08 : 0.18);
  const surfaceElevatedRgb = mixRgb([46, 56, 74], cerceveRaw, 0.22);

  const topbarTopRgb = mixRgb([30, 38, 52], menuRaw, menuBg < 0.04 ? 0.14 : 0.3);
  const topbarBottomRgb = mixRgb([10, 14, 20], menuRaw, menuBg < 0.04 ? 0.12 : 0.22);

  const cerceveEdgeRgb = mixRgb([145, 165, 190], cerceveRaw, 0.58);
  const pasifRgb = mixRgb([150, 164, 182], pasifRaw, 0.55);

  const aktifDarkRgb = mixRgb(aktifRgb, [0, 0, 0], 0.38);
  const aktifBrightRgb = mixRgb(aktifRgb, [255, 255, 255], 0.24);

  // Logo F. (--logo-bg) preserves both bright & dark colors with automatic 3D depth shading
  const logoBgRgb = logoFRaw;
  const logoBgLum = relativeLuminance(logoBgRgb);
  const logoBgTopRgb = mixRgb(logoBgRgb, [255, 255, 255], logoBgLum > 0.72 ? 0.36 : 0.24);
  const logoBgBottomRgb = mixRgb(logoBgRgb, [0, 0, 0], logoBgLum > 0.72 ? 0.28 : 0.56);

  // Logo R. (--logo-fg) drives SP, pulse line, and SAHA PULSE
  const logoFgRgb = logoRRgb;
  const logoFgBrightRgb = mixRgb(logoFgRgb, [255, 255, 255], 0.42);
  const logoFgDeepRgb = mixRgb(logoFgRgb, [0, 0, 0], 0.32);

  // Contrast-safe secondary labels ("Paradise" & "Music Player") on ANY --logo-bg
  const logoSubHex = logoBgLum > 0.52 ? '#3b1d06' : '#fbbf24';
  const logoSubBg =
    logoBgLum > 0.52 ? 'rgba(255, 255, 255, 0.62)' : 'rgba(4, 8, 16, 0.62)';
  const logoSubBorder =
    logoBgLum > 0.52 ? 'rgba(59, 29, 6, 0.38)' : 'rgba(251, 191, 36, 0.45)';
  const logoFgShadow =
    logoBgLum > 0.58 ? 'rgba(0, 0, 0, 0.45)' : 'rgba(0, 0, 0, 0.68)';
  const logoFgStroke =
    logoBgLum > 0.52 ? 'rgba(15, 23, 42, 0.55)' : 'rgba(0, 0, 0, 0.32)';

  // Requested live CSS variables
  root.style.setProperty('--color-aktif', rgbToHex(aktifRgb));
  root.style.setProperty('--color-pasif', rgbToHex(pasifRgb));
  root.style.setProperty('--color-cerceve', rgbToHex(cerceveEdgeRgb));
  root.style.setProperty('--color-fon', rgbToHex(fonBaseRgb));
  root.style.setProperty('--color-logo-f', rgbToHex(logoBgRgb));
  root.style.setProperty('--color-logo-r', rgbToHex(logoFgRgb));

  // Standardized logo variables
  root.style.setProperty('--logo-bg', rgbToHex(logoBgRgb));
  root.style.setProperty('--logo-bg-top', rgbToHex(logoBgTopRgb));
  root.style.setProperty('--logo-bg-bottom', rgbToHex(logoBgBottomRgb));
  root.style.setProperty('--logo-fg', rgbToHex(logoFgRgb));
  root.style.setProperty('--logo-fg-bright', rgbToHex(logoFgBrightRgb));
  root.style.setProperty('--logo-fg-deep', rgbToHex(logoFgDeepRgb));
  root.style.setProperty('--logo-fg-shadow', logoFgShadow);
  root.style.setProperty('--logo-fg-stroke', logoFgStroke);
  root.style.setProperty('--logo-sub', logoSubHex);
  root.style.setProperty('--logo-sub-bg', logoSubBg);
  root.style.setProperty('--logo-sub-border', logoSubBorder);

  // Derived glossy 3D theme tokens consumed across the entire app
  root.style.setProperty('--theme-bg', rgbToHex(fonBaseRgb));
  root.style.setProperty('--theme-bg-top', rgbToHex(fonTopRgb));
  root.style.setProperty('--theme-surface', rgbToHex(surfaceTopRgb));
  root.style.setProperty('--theme-surface-bottom', rgbToHex(surfaceBottomRgb));
  root.style.setProperty('--theme-surface-glass', rgba(surfaceBottomRgb, 0.9));
  root.style.setProperty('--theme-surface-elevated', rgbToHex(surfaceElevatedRgb));
  root.style.setProperty('--theme-topbar', rgbToHex(topbarTopRgb));
  root.style.setProperty('--theme-topbar-bottom', rgbToHex(topbarBottomRgb));
  root.style.setProperty('--theme-topbar-text', '#f1f7ff');
  root.style.setProperty('--theme-active', rgbToHex(aktifRgb));
  root.style.setProperty('--theme-active-dark', rgbToHex(aktifDarkRgb));
  root.style.setProperty('--theme-active-bright', rgbToHex(aktifBrightRgb));
  root.style.setProperty('--theme-active-contrast', getContrastHex(aktifRgb));
  root.style.setProperty('--theme-active-soft', rgba(aktifRgb, 0.2));
  root.style.setProperty('--theme-active-glow', rgba(aktifRgb, 0.58));
  root.style.setProperty('--theme-inactive', rgbToHex(pasifRgb));
  root.style.setProperty('--theme-text', '#f4f8ff');
  root.style.setProperty('--theme-text-muted', '#a9bacf');
  root.style.setProperty('--theme-border', rgba(cerceveEdgeRgb, 0.34));
  root.style.setProperty('--theme-border-strong', rgba(cerceveEdgeRgb, 0.58));
  root.style.setProperty('--theme-hover', rgba(aktifRgb, 0.14));
  root.style.setProperty('--theme-hover-strong', rgba(aktifRgb, 0.2));
  root.style.setProperty('--theme-track', 'rgba(255, 255, 255, 0.18)');
  root.style.setProperty('--theme-logo-bg-top', rgbToHex(logoBgTopRgb));
  root.style.setProperty('--theme-logo-bg-bottom', rgbToHex(logoBgBottomRgb));
  root.style.setProperty('--theme-logo-glow', rgba(logoFgRgb, 0.72));
  root.style.setProperty('--theme-logo-bright', rgbToHex(logoFgBrightRgb));

  root.dataset.style3d = 'true';

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', rgbToHex(fonBaseRgb));
  }
}
