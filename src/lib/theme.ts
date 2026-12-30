export type TubeChannelKey =
  | 'aktif'
  | 'pasif'
  | 'cerceve'
  | 'fon'
  | 'logoF'
  | 'logoR';

export type LockableChannelKey = TubeChannelKey | 'menuBg';

export type PresetId = 'klasik' | 'karbon' | 'saha' | 'buzcam';

export type UiMode = 'glossy' | 'matte' | 'classic2d';

export type FontWeightMode = 'normal' | 'bold';

export type FontFamilyMode = 'sans' | 'serif' | 'mono';

export interface TubeChannelDef {
  key: TubeChannelKey;
  label: string;
  cssVar: string;
  description: string;
}

export interface ThemePaletteValues {
  channels: Record<TubeChannelKey, number>; // 0 (top) .. 1 (bottom)
  menuBg: number; // 0 (left) .. 1 (right)
}

export interface ThemePreset extends ThemePaletteValues {
  id: PresetId;
  label: string;
  dotColor: string;
}

export interface CustomTheme extends ThemePaletteValues {
  id: string;
  name: string;
  uiMode?: UiMode;
  createdAt: number;
}

export interface ThemeSettings extends ThemePaletteValues {
  /** Active preset id, custom theme id (`custom:<id>`), or `'custom'` */
  activeThemeId: string;
  activeThemeName: string;
  /** Strictly AT MOST 1 channel unlocked across all 7 channels (6 vertical + M.Fonu) */
  unlockedChannel: LockableChannelKey | null;
  /** Master "Tema Kilidi" protecting both mixer tubes and main-screen logo preset cycling */
  masterLocked: boolean;
  /** Global visual rendering mode mapped to document root `data-ui-mode` */
  uiMode: UiMode;
}

export interface TypographySettings {
  autoContrast: boolean;
  fontScale: number; // 80 .. 130 (percentage)
  fontWeight: FontWeightMode;
  fontFamily: FontFamilyMode;
}

// Strict isolated localStorage keys with `sp_music_` prefix
export const THEME_STORAGE_KEY = 'sp_music_theme_state';
export const CUSTOM_THEMES_STORAGE_KEY = 'sp_music_custom_themes';
export const TYPOGRAPHY_STORAGE_KEY = 'sp_music_typography';

// High-resolution 2,400+ step color motor resolution
export const COLOR_STEPS = 2400;

export const TUBE_CHANNELS: TubeChannelDef[] = [
  {
    key: 'aktif',
    label: 'Aktif',
    cssVar: '--sp-active',
    description: 'Seçili buton, sekme ve oynatıcı vurgusu',
  },
  {
    key: 'pasif',
    label: 'Pasif',
    cssVar: '--sp-passive',
    description: 'Seçili olmayan tüm buton ve sekmeler',
  },
  {
    key: 'cerceve',
    label: 'Çerçeve',
    cssVar: '--sp-frame',
    description: 'Dış çerçeve kabuğu ve kart kenarlıkları',
  },
  {
    key: 'fon',
    label: 'Fon',
    cssVar: '--sp-bg',
    description: 'Ana uygulama ve oynatıcı zemin rengi',
  },
  {
    key: 'logoF',
    label: 'Logo F.',
    cssVar: '--logo-bg',
    description: '3D logo rozet arka plan rengi',
  },
  {
    key: 'logoR',
    label: 'Logo R.',
    cssVar: '--logo-fg',
    description: 'Logo monogram, nabız ve başlık rengi',
  },
];

export const FONT_FAMILY_STACKS: Record<FontFamilyMode, string> = {
  sans: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  mono: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
};

type RGB = [number, number, number];

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function mixRgb(a: RGB, b: RGB, t: number): RGB {
  const k = clamp(t, 0, 1);
  return [
    Math.round(a[0] + (b[0] - a[0]) * k),
    Math.round(a[1] + (b[1] - a[1]) * k),
    Math.round(a[2] + (b[2] - a[2]) * k),
  ];
}

function hslToRgb(h: number, s: number, l: number): RGB {
  const hue = ((h % 360) + 360) % 360;
  const sat = clamp(s, 0, 1);
  const lig = clamp(l, 0, 1);
  const c = (1 - Math.abs(2 * lig - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = lig - c / 2;
  let r1 = 0;
  let g1 = 0;
  let b1 = 0;
  if (hue < 60) [r1, g1, b1] = [c, x, 0];
  else if (hue < 120) [r1, g1, b1] = [x, c, 0];
  else if (hue < 180) [r1, g1, b1] = [0, c, x];
  else if (hue < 240) [r1, g1, b1] = [0, x, c];
  else if (hue < 300) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];
  return [
    Math.round((r1 + m) * 255),
    Math.round((g1 + m) * 255),
    Math.round((b1 + m) * 255),
  ];
}

export function rgbToHex([r, g, b]: RGB): string {
  const h = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

export function rgba([r, g, b]: RGB, a: number): string {
  return `rgba(${r}, ${g}, ${b}, ${clamp(a, 0, 1)})`;
}

export function relativeLuminance([r, g, b]: RGB): number {
  const lin = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

/**
 * 2,400+ step smooth color spectrum engine:
 *  - 0.00 .. 0.12 : Pure black -> deep anthracite / navy / burgundy / emerald darks
 *  - 0.12 .. 0.68 : Smooth full spectrum (red -> coral -> orange -> gold -> yellow -> lime -> green -> emerald -> turquoise -> cyan -> sky -> cobalt -> indigo -> violet -> purple -> magenta -> pink)
 *  - 0.68 .. 0.88 : Soft pastel tones (powder pink, baby blue, mint, lavender, cream, peach, light silver)
 *  - 0.88 .. 1.00 : Pearl gray -> pure white (#FFFFFF)
 */
const DARK_ANCHORS: Array<{ t: number; rgb: RGB }> = [
  { t: 0.0, rgb: [0, 0, 0] }, // pure black
  { t: 0.28, rgb: [18, 22, 30] }, // deep anthracite
  { t: 0.52, rgb: [16, 32, 62] }, // deep navy
  { t: 0.74, rgb: [56, 16, 28] }, // deep burgundy
  { t: 0.9, rgb: [12, 48, 38] }, // deep emerald
  { t: 1.0, rgb: [130, 14, 18] }, // transition into deep crimson red
];

const PASTEL_ANCHORS: Array<{ t: number; rgb: RGB }> = [
  { t: 0.0, rgb: [244, 114, 182] }, // soft pink bridge from spectrum end
  { t: 0.18, rgb: [251, 207, 232] }, // pudra (powder pink)
  { t: 0.36, rgb: [254, 215, 170] }, // şeftali (peach)
  { t: 0.52, rgb: [254, 249, 195] }, // krem (warm cream)
  { t: 0.68, rgb: [187, 247, 208] }, // nane (mint)
  { t: 0.82, rgb: [186, 230, 253] }, // bebek mavisi (baby blue)
  { t: 0.94, rgb: [221, 214, 254] }, // lavanta (lavender)
  { t: 1.0, rgb: [226, 232, 240] }, // açık gümüş (light silver)
];

function sampleAnchorList(anchors: Array<{ t: number; rgb: RGB }>, t: number): RGB {
  const k = clamp(t, 0, 1);
  for (let i = 0; i < anchors.length - 1; i++) {
    const a = anchors[i];
    const b = anchors[i + 1];
    if (k >= a.t && k <= b.t) {
      const local = (k - a.t) / (b.t - a.t || 1);
      // Smoothstep easing for silk-smooth transitions between anchors
      const eased = local * local * (3 - 2 * local);
      return mixRgb(a.rgb, b.rgb, eased);
    }
  }
  return anchors[anchors.length - 1].rgb;
}

export function quantizePosition(pos: number): number {
  const idx = Math.round(clamp(pos, 0, 1) * COLOR_STEPS);
  return idx / COLOR_STEPS;
}

export function getHighResRgb(position: number): RGB {
  const p = quantizePosition(position);

  // Zone 1: 0% - 12% (Pure Black & Deep Darks)
  if (p < 0.12) {
    return sampleAnchorList(DARK_ANCHORS, p / 0.12);
  }

  // Zone 2: 12% - 68% (Full smooth spectrum: red -> pink via 332deg hue sweep with gentle saturation/lightness modulation)
  if (p < 0.68) {
    const u = (p - 0.12) / (0.68 - 0.12);
    // Sweep hue smoothly 0° (red) -> 335° (pink-magenta)
    const hue = u * 335;
    // Slight rich -> mid-soft modulation so transitions feel lush & velvety
    const sat = 0.88 + 0.08 * Math.sin(u * Math.PI * 3);
    const lig = 0.42 + 0.13 * Math.sin(u * Math.PI * 2 + 0.25);
    // Blend cleanly at the lower/upper borders
    if (u < 0.04) {
      const start = sampleAnchorList(DARK_ANCHORS, 1);
      const spec = hslToRgb(hue, sat, lig);
      return mixRgb(start, spec, u / 0.04);
    }
    if (u > 0.96) {
      const spec = hslToRgb(hue, sat, lig);
      return mixRgb(spec, PASTEL_ANCHORS[0].rgb, (u - 0.96) / 0.04);
    }
    return hslToRgb(hue, sat, lig);
  }

  // Zone 3: 68% - 88% (Soft Pastels)
  if (p < 0.88) {
    const u = (p - 0.68) / (0.88 - 0.68);
    return sampleAnchorList(PASTEL_ANCHORS, u);
  }

  // Zone 4: 88% - 100% (Pearl Gray -> Pure White)
  const u = (p - 0.88) / 0.12;
  const silver: RGB = [226, 232, 240];
  const pearl: RGB = [208, 215, 224];
  if (u < 0.35) {
    return mixRgb(silver, pearl, u / 0.35);
  }
  return mixRgb(pearl, [255, 255, 255], (u - 0.35) / 0.65);
}

/**
 * M.Fonu (horizontal slider) shares the exact 2,400+ smooth engine,
 * with sleek metallic steel-gray positioned at 0.00..0.08 so the default looks hardware-grade.
 */
export function getMenuRawRgb(position: number): RGB {
  const p = quantizePosition(position);
  if (p <= 0.08) {
    return mixRgb([72, 82, 98], [138, 150, 168], p / 0.08);
  }
  return getHighResRgb((p - 0.08) / 0.92);
}

function buildLinearGradient(direction: string, sampler: (p: number) => RGB, stops = 48): string {
  const parts: string[] = [];
  for (let i = 0; i <= stops; i++) {
    const p = i / stops;
    parts.push(`${rgbToHex(sampler(p))} ${(p * 100).toFixed(2)}%`);
  }
  return `linear-gradient(${direction}, ${parts.join(', ')})`;
}

export const TUBE_SPECTRUM_GRADIENT = buildLinearGradient('to bottom', getHighResRgb, 52);
export const MENU_FONU_GRADIENT = buildLinearGradient('to right', getMenuRawRgb, 52);

export function getTubeRawRgb(pos: number): RGB {
  return getHighResRgb(pos);
}

export function getChannelDisplayHex(key: TubeChannelKey, pos: number): string {
  void key;
  return rgbToHex(getHighResRgb(pos));
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'klasik',
    label: 'Klasik',
    dotColor: '#f97316',
    channels: {
      aktif: 0.175, // warm vibrant orange
      pasif: 0.04, // deep anthracite metallic
      cerceve: 0.075, // deep bronze-slate frame
      fon: 0.025, // deep warm obsidian
      logoF: 0.48, // rich royal blue badge
      logoR: 0.43, // bright cyan pulse
    },
    menuBg: 0.035, // metallic gray music box
  },
  {
    id: 'karbon',
    label: 'Karbon',
    dotColor: '#00e5ff',
    channels: {
      aktif: 0.425, // ice cyan
      pasif: 0.045, // dark steel metallic
      cerceve: 0.06, // deep carbon navy frame
      fon: 0.015, // deep obsidian black
      logoF: 0.47, // sapphire blue badge
      logoR: 0.42, // glowing cyan SP + pulse
    },
    menuBg: 0.04, // sleek 3D metallic gray M.Fonu
  },
  {
    id: 'saha',
    label: 'Saha',
    dotColor: '#fb923c',
    channels: {
      aktif: 0.185, // bright gold-orange
      pasif: 0.45, // steel blue-slate passive buttons
      cerceve: 0.46, // cobalt-blue outer frame
      fon: 0.055, // deep midnight blue canvas
      logoF: 0.49, // deep royal blue badge
      logoR: 0.21, // warm gold-amber pulse
    },
    menuBg: 0.05, // brushed metallic gray
  },
  {
    id: 'buzcam',
    label: 'Buz Cam',
    dotColor: '#3b82f6',
    channels: {
      aktif: 0.455, // electric sky blue
      pasif: 0.85, // frosted ice silver passive
      cerceve: 0.82, // glacier pastel blue frame
      fon: 0.94, // soft light pearl-white canvas (showcases auto-contrast!)
      logoF: 0.48, // glacier sapphire badge
      logoR: 0.42, // ice cyan glow
    },
    menuBg: 0.83, // frosted ice metallic gray-blue
  },
];

export function createDefaultTheme(): ThemeSettings {
  const karbon = THEME_PRESETS.find((p) => p.id === 'karbon')!;
  return {
    activeThemeId: karbon.id,
    activeThemeName: karbon.label,
    channels: { ...karbon.channels },
    menuBg: karbon.menuBg,
    unlockedChannel: 'aktif',
    masterLocked: false,
    uiMode: 'glossy',
  };
}

export function createDefaultTypography(): TypographySettings {
  return {
    autoContrast: true,
    fontScale: 100,
    fontWeight: 'normal',
    fontFamily: 'sans',
  };
}

const VALID_CHANNELS = new Set<string>([
  'aktif',
  'pasif',
  'cerceve',
  'fon',
  'logoF',
  'logoR',
  'menuBg',
]);

const VALID_UI_MODES = new Set<string>(['glossy', 'matte', 'classic2d']);
const VALID_WEIGHTS = new Set<string>(['normal', 'bold']);
const VALID_FAMILIES = new Set<string>(['sans', 'serif', 'mono']);

export function loadThemeSettings(): ThemeSettings {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (!raw) return createDefaultTheme();
    const parsed = JSON.parse(raw) as Partial<ThemeSettings>;
    const defaults = createDefaultTheme();

    const channels = { ...defaults.channels };
    for (const def of TUBE_CHANNELS) {
      const val = parsed.channels?.[def.key];
      if (typeof val === 'number' && Number.isFinite(val)) {
        channels[def.key] = quantizePosition(val);
      }
    }

    const menuBg =
      typeof parsed.menuBg === 'number' && Number.isFinite(parsed.menuBg)
        ? quantizePosition(parsed.menuBg)
        : defaults.menuBg;

    const unlockedChannel =
      parsed.unlockedChannel === null
        ? null
        : typeof parsed.unlockedChannel === 'string' &&
            VALID_CHANNELS.has(parsed.unlockedChannel)
          ? (parsed.unlockedChannel as LockableChannelKey)
          : defaults.unlockedChannel;

    const uiMode =
      typeof parsed.uiMode === 'string' && VALID_UI_MODES.has(parsed.uiMode)
        ? (parsed.uiMode as UiMode)
        : defaults.uiMode;

    return {
      activeThemeId:
        typeof parsed.activeThemeId === 'string' && parsed.activeThemeId
          ? parsed.activeThemeId
          : 'custom',
      activeThemeName:
        typeof parsed.activeThemeName === 'string' && parsed.activeThemeName
          ? parsed.activeThemeName
          : 'Özel',
      channels,
      menuBg,
      unlockedChannel,
      masterLocked: Boolean(parsed.masterLocked),
      uiMode,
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

export function loadCustomThemes(): CustomTheme[] {
  try {
    const raw = localStorage.getItem(CUSTOM_THEMES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const defaults = createDefaultTheme();
    return parsed
      .filter((item): item is Partial<CustomTheme> & { id: string; name: string } => {
        return (
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.name === 'string' &&
          item.name.trim().length > 0
        );
      })
      .map((item) => {
        const channels = { ...defaults.channels };
        for (const def of TUBE_CHANNELS) {
          const val = item.channels?.[def.key];
          if (typeof val === 'number' && Number.isFinite(val)) {
            channels[def.key] = quantizePosition(val);
          }
        }
        return {
          id: item.id,
          name: item.name.trim(),
          channels,
          menuBg:
            typeof item.menuBg === 'number' && Number.isFinite(item.menuBg)
              ? quantizePosition(item.menuBg)
              : defaults.menuBg,
          uiMode:
            typeof item.uiMode === 'string' && VALID_UI_MODES.has(item.uiMode)
              ? (item.uiMode as UiMode)
              : undefined,
          createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
        };
      });
  } catch {
    return [];
  }
}

export function saveCustomThemes(list: CustomTheme[]): void {
  try {
    localStorage.setItem(CUSTOM_THEMES_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

export function loadTypographySettings(): TypographySettings {
  try {
    const raw = localStorage.getItem(TYPOGRAPHY_STORAGE_KEY);
    if (!raw) return createDefaultTypography();
    const parsed = JSON.parse(raw) as Partial<TypographySettings>;
    const defaults = createDefaultTypography();
    return {
      autoContrast:
        typeof parsed.autoContrast === 'boolean'
          ? parsed.autoContrast
          : defaults.autoContrast,
      fontScale:
        typeof parsed.fontScale === 'number' && Number.isFinite(parsed.fontScale)
          ? Math.round(clamp(parsed.fontScale, 80, 130))
          : defaults.fontScale,
      fontWeight:
        typeof parsed.fontWeight === 'string' && VALID_WEIGHTS.has(parsed.fontWeight)
          ? (parsed.fontWeight as FontWeightMode)
          : defaults.fontWeight,
      fontFamily:
        typeof parsed.fontFamily === 'string' && VALID_FAMILIES.has(parsed.fontFamily)
          ? (parsed.fontFamily as FontFamilyMode)
          : defaults.fontFamily,
    };
  } catch {
    return createDefaultTypography();
  }
}

export function saveTypographySettings(settings: TypographySettings): void {
  try {
    localStorage.setItem(TYPOGRAPHY_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

export interface CyclableThemeEntry {
  id: string;
  label: string;
  channels: Record<TubeChannelKey, number>;
  menuBg: number;
  uiMode?: UiMode;
  isCustom: boolean;
}

export function getCyclableThemes(customThemes: CustomTheme[]): CyclableThemeEntry[] {
  const base: CyclableThemeEntry[] = THEME_PRESETS.map((p) => ({
    id: p.id,
    label: p.label,
    channels: p.channels,
    menuBg: p.menuBg,
    isCustom: false,
  }));
  const custom: CyclableThemeEntry[] = customThemes.map((c) => ({
    id: `custom:${c.id}`,
    label: c.name,
    channels: c.channels,
    menuBg: c.menuBg,
    uiMode: c.uiMode,
    isCustom: true,
  }));
  return [...base, ...custom];
}

export function getNextCyclableTheme(
  currentId: string,
  customThemes: CustomTheme[]
): CyclableThemeEntry {
  const list = getCyclableThemes(customThemes);
  const idx = list.findIndex((t) => t.id === currentId);
  if (idx === -1) return list[0];
  return list[(idx + 1) % list.length];
}

function contrastText(bgRgb: RGB, autoContrast: boolean): { text: string; muted: string; isLight: boolean } {
  if (!autoContrast) {
    return { text: '#f4f8ff', muted: '#a9bacf', isLight: false };
  }
  const lum = relativeLuminance(bgRgb);
  if (lum > 0.46) {
    return { text: '#0b1220', muted: '#334155', isLight: true };
  }
  return { text: '#f4f8ff', muted: '#b6c5d8', isLight: false };
}

export function applyTypographyToDocument(
  typography: TypographySettings,
  currentTheme?: ThemeSettings
): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const scale = clamp(typography.fontScale, 80, 130) / 100;
  root.style.setProperty('--sp-font-scale', scale.toFixed(3));
  root.style.setProperty('--sp-font-family', FONT_FAMILY_STACKS[typography.fontFamily]);
  root.style.setProperty(
    '--sp-font-weight-body',
    typography.fontWeight === 'bold' ? '600' : '400'
  );
  root.style.setProperty(
    '--sp-font-weight-heading',
    typography.fontWeight === 'bold' ? '800' : '600'
  );
  root.dataset.autoContrast = typography.autoContrast ? 'true' : 'false';

  if (currentTheme) {
    applyThemeToDocument(currentTheme, typography);
  }
}

export function applyThemeToDocument(
  settings: ThemeSettings,
  typography?: TypographySettings
): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const autoContrast = typography ? typography.autoContrast : true;
  const { channels, menuBg, uiMode } = settings;

  // True direct RGB from 2,400+ step motor for every single channel
  const activeRgb = getHighResRgb(channels.aktif);
  const passiveRgb = getHighResRgb(channels.pasif);
  const frameRgb = getHighResRgb(channels.cerceve);
  const bgRgb = getHighResRgb(channels.fon);
  const musicBgRgb = getMenuRawRgb(menuBg);
  const logoBgRgb = getHighResRgb(channels.logoF);
  const logoFgRgb = getHighResRgb(channels.logoR);

  // 1) Active (--sp-active)
  const activeLum = relativeLuminance(activeRgb);
  const activeBrightRgb = mixRgb(activeRgb, [255, 255, 255], activeLum > 0.7 ? 0.28 : 0.34);
  const activeDarkRgb = mixRgb(activeRgb, [0, 0, 0], activeLum < 0.08 ? 0.2 : 0.38);
  const activeContrast = contrastText(activeRgb, true);

  // 2) Passive (--sp-passive) — drives ALL unselected buttons, tabs & secondary hardware
  const passiveLum = relativeLuminance(passiveRgb);
  const passiveTopRgb = mixRgb(passiveRgb, [255, 255, 255], passiveLum > 0.75 ? 0.24 : 0.22);
  const passiveBottomRgb = mixRgb(passiveRgb, [0, 0, 0], passiveLum < 0.08 ? 0.15 : 0.36);
  const passiveContrast = contrastText(passiveRgb, autoContrast);

  // 3) Frame (--sp-frame) — outer frame shell wrapping topbar & rounded inner main panel + card borders
  const frameLum = relativeLuminance(frameRgb);
  const frameTopRgb = mixRgb(frameRgb, [255, 255, 255], frameLum > 0.75 ? 0.2 : 0.16);
  const frameBottomRgb = mixRgb(frameRgb, [0, 0, 0], frameLum < 0.08 ? 0.12 : 0.34);
  const frameBorderRgb =
    frameLum > 0.55 ? mixRgb(frameRgb, [0, 0, 0], 0.26) : mixRgb(frameRgb, [255, 255, 255], 0.32);
  const frameContrast = contrastText(frameRgb, autoContrast);

  // 4) Fon (--sp-bg) — main canvas inside outer frame & Now Playing background
  const bgLum = relativeLuminance(bgRgb);
  const bgTopRgb = mixRgb(bgRgb, [255, 255, 255], bgLum > 0.85 ? 0.15 : 0.08);
  const bgBottomRgb = mixRgb(bgRgb, [0, 0, 0], bgLum < 0.04 ? 0.0 : 0.18);
  const bgContrast = contrastText(bgRgb, autoContrast);

  // Card surface softly derived from Fon so light/dark/colored backgrounds look cohesive and readable
  const surfaceTopRgb =
    bgLum > 0.55
      ? mixRgb(bgRgb, [255, 255, 255], 0.55)
      : mixRgb(bgRgb, [255, 255, 255], 0.13);
  const surfaceBottomRgb =
    bgLum > 0.55
      ? mixRgb(bgRgb, [0, 0, 0], 0.08)
      : mixRgb(bgRgb, [0, 0, 0], 0.28);
  const surfaceContrast = contrastText(mixRgb(surfaceTopRgb, surfaceBottomRgb, 0.5), autoContrast);

  // 5) M.Fonu (--sp-music-bg) — Now Playing center album/play box & stage card (independent of Fon!)
  const musicLum = relativeLuminance(musicBgRgb);
  const musicTopRgb = mixRgb(musicBgRgb, [255, 255, 255], musicLum > 0.72 ? 0.28 : 0.2);
  const musicBottomRgb = mixRgb(musicBgRgb, [0, 0, 0], musicLum < 0.08 ? 0.2 : 0.38);
  const musicFg = contrastText(musicBgRgb, autoContrast);

  // 6) Logo F. (--logo-bg)
  const logoBgLum = relativeLuminance(logoBgRgb);
  const logoBgTopRgb = mixRgb(logoBgRgb, [255, 255, 255], logoBgLum > 0.72 ? 0.36 : 0.24);
  const logoBgBottomRgb = mixRgb(logoBgRgb, [0, 0, 0], logoBgLum > 0.72 ? 0.28 : 0.56);

  // 7) Logo R. (--logo-fg)
  const logoFgBrightRgb = mixRgb(logoFgRgb, [255, 255, 255], 0.42);
  const logoFgDeepRgb = mixRgb(logoFgRgb, [0, 0, 0], 0.32);

  // Secondary logo labels ("Paradise" & "Music Player") stay crisp warm gold/amber on any badge color
  const logoSubHex = logoBgLum > 0.62 ? '#b45309' : '#fbbf24';
  const logoSubBg =
    logoBgLum > 0.62 ? 'rgba(15, 23, 42, 0.78)' : 'rgba(4, 8, 16, 0.64)';
  const logoSubBorder = 'rgba(251, 191, 36, 0.55)';
  const logoFgShadow =
    logoBgLum > 0.58 ? 'rgba(0, 0, 0, 0.48)' : 'rgba(0, 0, 0, 0.68)';
  const logoFgStroke =
    logoBgLum > 0.52 ? 'rgba(15, 23, 42, 0.55)' : 'rgba(0, 0, 0, 0.32)';

  // ---- Primary requested --sp-* CSS variables ----
  root.style.setProperty('--sp-active', rgbToHex(activeRgb));
  root.style.setProperty('--sp-active-bright', rgbToHex(activeBrightRgb));
  root.style.setProperty('--sp-active-dark', rgbToHex(activeDarkRgb));
  root.style.setProperty('--sp-active-contrast', activeContrast.text);
  root.style.setProperty('--sp-active-soft', rgba(activeRgb, 0.22));
  root.style.setProperty('--sp-active-glow', rgba(activeRgb, 0.58));

  root.style.setProperty('--sp-passive', rgbToHex(passiveRgb));
  root.style.setProperty('--sp-passive-top', rgbToHex(passiveTopRgb));
  root.style.setProperty('--sp-passive-bottom', rgbToHex(passiveBottomRgb));
  root.style.setProperty('--sp-passive-contrast', passiveContrast.text);
  root.style.setProperty(
    '--sp-passive-border',
    passiveLum > 0.55 ? 'rgba(15, 23, 42, 0.28)' : 'rgba(255, 255, 255, 0.3)'
  );

  root.style.setProperty('--sp-frame', rgbToHex(frameRgb));
  root.style.setProperty('--sp-frame-top', rgbToHex(frameTopRgb));
  root.style.setProperty('--sp-frame-bottom', rgbToHex(frameBottomRgb));
  root.style.setProperty('--sp-frame-border', rgba(frameBorderRgb, 0.68));
  root.style.setProperty('--sp-frame-soft-border', rgba(frameBorderRgb, 0.36));
  root.style.setProperty('--sp-frame-text', frameContrast.text);
  root.style.setProperty('--sp-frame-muted', frameContrast.muted);

  root.style.setProperty('--sp-bg', rgbToHex(bgRgb));
  root.style.setProperty('--sp-bg-top', rgbToHex(bgTopRgb));
  root.style.setProperty('--sp-bg-bottom', rgbToHex(bgBottomRgb));
  root.style.setProperty('--sp-text', bgContrast.text);
  root.style.setProperty('--sp-text-muted', bgContrast.muted);
  root.style.setProperty('--sp-surface-top', rgbToHex(surfaceTopRgb));
  root.style.setProperty('--sp-surface-bottom', rgbToHex(surfaceBottomRgb));
  root.style.setProperty('--sp-surface-text', surfaceContrast.text);
  root.style.setProperty('--sp-surface-muted', surfaceContrast.muted);
  root.style.setProperty(
    '--sp-track-bg',
    bgLum > 0.55 ? 'rgba(15, 23, 42, 0.2)' : 'rgba(255, 255, 255, 0.18)'
  );

  root.style.setProperty('--sp-music-bg', rgbToHex(musicBgRgb));
  root.style.setProperty('--sp-music-bg-top', rgbToHex(musicTopRgb));
  root.style.setProperty('--sp-music-bg-bottom', rgbToHex(musicBottomRgb));
  root.style.setProperty('--sp-music-fg', musicFg.text);

  // ---- Logo CSS variables ----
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

  // ---- Backwards-compatible aliases pointing directly at --sp-* tokens ----
  root.style.setProperty('--color-aktif', rgbToHex(activeRgb));
  root.style.setProperty('--color-pasif', rgbToHex(passiveRgb));
  root.style.setProperty('--color-cerceve', rgbToHex(frameRgb));
  root.style.setProperty('--color-fon', rgbToHex(bgRgb));
  root.style.setProperty('--color-logo-f', rgbToHex(logoBgRgb));
  root.style.setProperty('--color-logo-r', rgbToHex(logoFgRgb));

  root.style.setProperty('--theme-bg', rgbToHex(bgRgb));
  root.style.setProperty('--theme-bg-top', rgbToHex(bgTopRgb));
  root.style.setProperty('--theme-surface', rgbToHex(surfaceTopRgb));
  root.style.setProperty('--theme-surface-bottom', rgbToHex(surfaceBottomRgb));
  root.style.setProperty('--theme-surface-glass', rgba(surfaceBottomRgb, 0.92));
  root.style.setProperty('--theme-surface-elevated', rgbToHex(passiveTopRgb));
  root.style.setProperty('--theme-topbar', rgbToHex(frameTopRgb));
  root.style.setProperty('--theme-topbar-bottom', rgbToHex(frameBottomRgb));
  root.style.setProperty('--theme-topbar-text', frameContrast.text);
  root.style.setProperty('--theme-active', rgbToHex(activeRgb));
  root.style.setProperty('--theme-active-dark', rgbToHex(activeDarkRgb));
  root.style.setProperty('--theme-active-bright', rgbToHex(activeBrightRgb));
  root.style.setProperty('--theme-active-contrast', activeContrast.text);
  root.style.setProperty('--theme-active-soft', rgba(activeRgb, 0.2));
  root.style.setProperty('--theme-active-glow', rgba(activeRgb, 0.58));
  root.style.setProperty('--theme-inactive', passiveContrast.text);
  root.style.setProperty('--theme-text', bgContrast.text);
  root.style.setProperty('--theme-text-muted', bgContrast.muted);
  root.style.setProperty('--theme-border', rgba(frameBorderRgb, 0.42));
  root.style.setProperty('--theme-border-strong', rgba(frameBorderRgb, 0.72));
  root.style.setProperty('--theme-hover', rgba(activeRgb, 0.14));
  root.style.setProperty('--theme-hover-strong', rgba(activeRgb, 0.22));
  root.style.setProperty(
    '--theme-track',
    bgLum > 0.55 ? 'rgba(15, 23, 42, 0.2)' : 'rgba(255, 255, 255, 0.18)'
  );
  root.style.setProperty('--theme-logo-bg-top', rgbToHex(logoBgTopRgb));
  root.style.setProperty('--theme-logo-bg-bottom', rgbToHex(logoBgBottomRgb));
  root.style.setProperty('--theme-logo-glow', rgba(logoFgRgb, 0.72));
  root.style.setProperty('--theme-logo-bright', rgbToHex(logoFgBrightRgb));

  // Global 3-mode switch: 'glossy' | 'matte' | 'classic2d'
  root.dataset.uiMode = uiMode;
  root.dataset.style3d = uiMode === 'classic2d' ? 'false' : 'true';
  root.dataset.bgTone = bgContrast.isLight ? 'light' : 'dark';

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', rgbToHex(frameRgb));
  }
}
