export type TubeChannelKey =
  | 'aktif'
  | 'pasif'
  | 'cerceve'
  | 'fon'
  | 'logoF'
  | 'logoR';

export type LockableChannelKey = TubeChannelKey | 'menuBg';

export type PresetId = 'klasik' | 'karbon' | 'saha' | 'buzcam';

/** Dimension axis: 'modern' (flat 2D) | 'mat' (velvety matte 3D) | 'cam' (high-gloss epoxy glass 3D) */
export type DimensionMode = 'modern' | 'mat' | 'cam';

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

export interface GlassOpticsSettings {
  /** --sp-glass-top-opacity: 0.00 .. 0.85 (default 0.58) */
  topOpacity: number;
  /** --sp-glass-top-height: 25 .. 65 % (default 48) */
  topHeight: number;
  /** --sp-glass-bottom-opacity: 0.00 .. 0.55 (default 0.24) */
  bottomOpacity: number;
  /** --sp-glass-edge-opacity: 0.00 .. 0.60 (default 0.28) */
  edgeOpacity: number;
  /** --sp-glass-depth: 0.00 .. 1.00 (default 0.60) */
  depth: number;
  /** --sp-glass-convex: 0.00 .. 1.00 (default 0.55) */
  convex: number;
}

export interface CustomTheme extends ThemePaletteValues {
  id: string;
  name: string;
  dimension?: DimensionMode;
  glassOptics?: GlassOpticsSettings;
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
  /** Visual mode: 'modern' (düz 2D) | 'mat' (kadife mat 3D) | 'cam' (parlak epoksi cam 3D) */
  dimension: DimensionMode;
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
export const GLASS_OPTICS_STORAGE_KEY = 'sp_music_glass_optics';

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
 * 2,400+ step high-resolution smooth spectrum with BLACK & WHITE squeezed tightly to extreme tips:
 *  - 0.00 .. 0.03 : Tight pure black -> deep carbon tip (3% of tube!)
 *  - 0.03 .. 0.11 : Deep jewel darks (burgundy, midnight navy, emerald teal)
 *  - 0.11 .. 0.80 : Ultra-rich smooth full spectrum (red -> orange -> gold -> yellow -> green -> turquoise -> cyan -> blue -> indigo -> purple -> magenta -> pink)
 *  - 0.80 .. 0.97 : Smooth soft pastel band (powder pink, peach, cream, mint, baby blue, lavender)
 *  - 0.97 .. 1.00 : Tight pearl -> pure white (#FFFFFF) tip (3% of tube!)
 * Total vivid + pastel core = 94% of the tube (smoothly blended across every transition).
 */
const BLACK_TIP_ANCHORS: Array<{ t: number; rgb: RGB }> = [
  { t: 0.0, rgb: [0, 0, 0] },
  { t: 0.6, rgb: [18, 22, 30] },
  { t: 1.0, rgb: [52, 16, 24] },
];

const JEWEL_DARK_ANCHORS: Array<{ t: number; rgb: RGB }> = [
  { t: 0.0, rgb: [52, 16, 24] },
  { t: 0.35, rgb: [16, 36, 74] },
  { t: 0.7, rgb: [12, 64, 54] },
  { t: 1.0, rgb: [185, 22, 28] },
];

const PASTEL_ANCHORS: Array<{ t: number; rgb: RGB }> = [
  { t: 0.0, rgb: [244, 114, 182] },
  { t: 0.18, rgb: [251, 198, 226] },
  { t: 0.36, rgb: [253, 210, 160] },
  { t: 0.54, rgb: [254, 245, 180] },
  { t: 0.7, rgb: [170, 244, 200] },
  { t: 0.86, rgb: [168, 224, 254] },
  { t: 1.0, rgb: [216, 204, 254] },
];

function sampleAnchorList(anchors: Array<{ t: number; rgb: RGB }>, t: number): RGB {
  const k = clamp(t, 0, 1);
  for (let i = 0; i < anchors.length - 1; i++) {
    const a = anchors[i];
    const b = anchors[i + 1];
    if (k >= a.t && k <= b.t) {
      const local = (k - a.t) / (b.t - a.t || 1);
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

  // Tight black tip: 0% - 3%
  if (p < 0.03) {
    return sampleAnchorList(BLACK_TIP_ANCHORS, p / 0.03);
  }

  // Deep jewel darks: 3% - 11%
  if (p < 0.11) {
    return sampleAnchorList(JEWEL_DARK_ANCHORS, (p - 0.03) / (0.11 - 0.03));
  }

  // Ultra-rich full spectrum: 11% - 80%
  if (p < 0.8) {
    const u = (p - 0.11) / (0.8 - 0.11);
    const hue = u * 336;
    const sat = 0.9 + 0.08 * Math.sin(u * Math.PI * 4);
    const lig = 0.44 + 0.12 * Math.sin(u * Math.PI * 2 + 0.2);
    const spec = hslToRgb(hue, sat, lig);
    if (u < 0.03) {
      return mixRgb(JEWEL_DARK_ANCHORS[JEWEL_DARK_ANCHORS.length - 1].rgb, spec, u / 0.03);
    }
    if (u > 0.97) {
      return mixRgb(spec, PASTEL_ANCHORS[0].rgb, (u - 0.97) / 0.03);
    }
    return spec;
  }

  // Smooth soft pastel zone: 80% - 97%
  if (p < 0.97) {
    return sampleAnchorList(PASTEL_ANCHORS, (p - 0.8) / (0.97 - 0.8));
  }

  // Tight pearl -> pure white tip: 97% - 100%
  const u = (p - 0.97) / 0.03;
  const start = PASTEL_ANCHORS[PASTEL_ANCHORS.length - 1].rgb;
  if (u < 0.35) {
    return mixRgb(start, [226, 232, 240], u / 0.35);
  }
  return mixRgb([226, 232, 240], [255, 255, 255], (u - 0.35) / 0.65);
}

/**
 * M.Fonu (horizontal slider): tight sleek metallic steel-gray on 0.00..0.05,
 * then the full squeezed-tip rich color spectrum + pastel + white end.
 */
export function getMenuRawRgb(position: number): RGB {
  const p = quantizePosition(position);
  if (p <= 0.05) {
    return mixRgb([68, 78, 94], [128, 140, 158], p / 0.05);
  }
  return getHighResRgb((p - 0.05) / 0.95);
}

function buildLinearGradient(direction: string, sampler: (p: number) => RGB, stops = 64): string {
  const parts: string[] = [];
  for (let i = 0; i <= stops; i++) {
    const p = i / stops;
    parts.push(`${rgbToHex(sampler(p))} ${(p * 100).toFixed(2)}%`);
  }
  return `linear-gradient(${direction}, ${parts.join(', ')})`;
}

export const TUBE_SPECTRUM_GRADIENT = buildLinearGradient('to bottom', getHighResRgb, 64);
export const MENU_FONU_GRADIENT = buildLinearGradient('to right', getMenuRawRgb, 64);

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
      aktif: 0.17, // vivid orange
      pasif: 0.018, // deep anthracite metallic
      cerceve: 0.032, // deep dark slate-burgundy bezel
      fon: 0.01, // pure deep obsidian black
      logoF: 0.545, // rich royal blue badge
      logoR: 0.48, // bright cyan pulse
    },
    menuBg: 0.02, // metallic steel gray
  },
  {
    id: 'karbon',
    label: 'Karbon',
    dotColor: '#00e5ff',
    channels: {
      aktif: 0.49, // electric ice cyan
      pasif: 0.018, // dark steel metallic
      cerceve: 0.056, // deep midnight navy frame
      fon: 0.01, // deep carbon black
      logoF: 0.55, // sapphire blue badge
      logoR: 0.485, // glowing cyan SP + pulse
    },
    menuBg: 0.025, // sleek 3D metallic gray M.Fonu
  },
  {
    id: 'saha',
    label: 'Saha',
    dotColor: '#fb923c',
    channels: {
      aktif: 0.185, // vibrant amber-orange
      pasif: 0.51, // steel cobalt passive buttons
      cerceve: 0.535, // cobalt blue outer frame
      fon: 0.056, // deep midnight blue canvas
      logoF: 0.56, // deep royal blue badge
      logoR: 0.21, // warm gold-amber pulse
    },
    menuBg: 0.03, // brushed metallic gray
  },
  {
    id: 'buzcam',
    label: 'Buz Cam',
    dotColor: '#3b82f6',
    channels: {
      aktif: 0.525, // electric sky blue
      pasif: 0.93, // frosted ice pastel blue-silver
      cerceve: 0.91, // glacier pastel blue frame
      fon: 0.992, // clean pearl white canvas
      logoF: 0.55, // glacier sapphire badge
      logoR: 0.485, // ice cyan glow
    },
    menuBg: 0.92, // frosted ice blue-gray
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
    dimension: 'cam',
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

export function createDefaultGlassOptics(): GlassOpticsSettings {
  return {
    topOpacity: 0.58,
    topHeight: 48,
    bottomOpacity: 0.24,
    edgeOpacity: 0.28,
    depth: 0.6,
    convex: 0.55,
  };
}

export function normalizeGlassOptics(raw: unknown): GlassOpticsSettings {
  const defaults = createDefaultGlassOptics();
  if (!raw || typeof raw !== 'object') return defaults;
  const obj = raw as Partial<Record<keyof GlassOpticsSettings, unknown>>;
  const num = (v: unknown, min: number, max: number, fb: number): number =>
    typeof v === 'number' && Number.isFinite(v) ? clamp(v, min, max) : fb;
  return {
    topOpacity: Number(num(obj.topOpacity, 0, 0.85, defaults.topOpacity).toFixed(2)),
    topHeight: Math.round(num(obj.topHeight, 25, 65, defaults.topHeight)),
    bottomOpacity: Number(num(obj.bottomOpacity, 0, 0.55, defaults.bottomOpacity).toFixed(2)),
    edgeOpacity: Number(num(obj.edgeOpacity, 0, 0.6, defaults.edgeOpacity).toFixed(2)),
    depth: Number(num(obj.depth, 0, 1, defaults.depth).toFixed(2)),
    convex: Number(num(obj.convex, 0, 1, defaults.convex).toFixed(2)),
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

const VALID_DIMENSIONS = new Set<string>(['modern', 'mat', 'cam']);
const VALID_WEIGHTS = new Set<string>(['normal', 'bold']);
const VALID_FAMILIES = new Set<string>(['sans', 'serif', 'mono']);

function normalizeDimension(raw: unknown, fallback: DimensionMode): DimensionMode {
  if (typeof raw === 'string') {
    if (VALID_DIMENSIONS.has(raw)) return raw as DimensionMode;
    if (raw === '2d' || raw === 'classic2d') return 'modern';
    if (raw === '3d') return 'cam';
  }
  return fallback;
}

export function loadThemeSettings(): ThemeSettings {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (!raw) return createDefaultTheme();
    const parsed = JSON.parse(raw) as Partial<ThemeSettings> & { uiMode?: string };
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

    const dimension: DimensionMode =
      parsed.dimension != null
        ? normalizeDimension(parsed.dimension, defaults.dimension)
        : parsed.uiMode === 'classic2d'
          ? 'modern'
          : defaults.dimension;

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
      dimension,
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
          dimension:
            item.dimension != null ? normalizeDimension(item.dimension, 'cam') : undefined,
          glassOptics:
            item.glassOptics != null ? normalizeGlassOptics(item.glassOptics) : undefined,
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

export function loadGlassOptics(): GlassOpticsSettings {
  try {
    const raw = localStorage.getItem(GLASS_OPTICS_STORAGE_KEY);
    if (!raw) return createDefaultGlassOptics();
    return normalizeGlassOptics(JSON.parse(raw));
  } catch {
    return createDefaultGlassOptics();
  }
}

export function saveGlassOptics(optics: GlassOpticsSettings): void {
  try {
    localStorage.setItem(GLASS_OPTICS_STORAGE_KEY, JSON.stringify(normalizeGlassOptics(optics)));
  } catch {
    // ignore storage errors
  }
}

export function applyGlassOpticsToDocument(optics: GlassOpticsSettings): void {
  if (typeof document === 'undefined') return;
  const o = normalizeGlassOptics(optics);
  const root = document.documentElement;
  root.style.setProperty('--sp-glass-top-opacity', o.topOpacity.toFixed(2));
  root.style.setProperty('--sp-glass-top-height', `${o.topHeight}%`);
  root.style.setProperty('--sp-glass-bottom-opacity', o.bottomOpacity.toFixed(2));
  root.style.setProperty('--sp-glass-edge-opacity', o.edgeOpacity.toFixed(2));
  root.style.setProperty('--sp-glass-depth', o.depth.toFixed(2));
  root.style.setProperty('--sp-glass-convex', o.convex.toFixed(2));
}

export interface CyclableThemeEntry {
  id: string;
  label: string;
  channels: Record<TubeChannelKey, number>;
  menuBg: number;
  dimension?: DimensionMode;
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
    dimension: c.dimension,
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

function contrastText(
  bgRgb: RGB,
  autoContrast: boolean
): { text: string; muted: string; isLight: boolean } {
  if (!autoContrast) {
    return { text: '#f4f8ff', muted: '#a9bacf', isLight: false };
  }
  const lum = relativeLuminance(bgRgb);
  if (lum > 0.45) {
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
  const { channels, menuBg, dimension } = settings;

  const activeRgb = getHighResRgb(channels.aktif);
  const passiveRgb = getHighResRgb(channels.pasif);
  const frameRgb = getHighResRgb(channels.cerceve);
  const bgRgb = getHighResRgb(channels.fon);
  const musicBgRgb = getMenuRawRgb(menuBg);
  const logoBgRgb = getHighResRgb(channels.logoF);
  const logoFgRgb = getHighResRgb(channels.logoR);

  // 1) Active (--sp-active) — balanced convex glass + matte satin tokens
  const activeLum = relativeLuminance(activeRgb);
  const activeBrightRgb = mixRgb(
    activeRgb,
    [255, 255, 255],
    activeLum > 0.7 ? 0.34 : 0.42
  );
  const activeDarkRgb = mixRgb(
    activeRgb,
    [0, 0, 0],
    activeLum < 0.08 ? 0.28 : 0.48
  );
  // Balanced Cam body keeps active color saturated from top to bottom (no inverted-trapezoid darkening)
  const activeCamTopRgb = mixRgb(activeRgb, [255, 255, 255], activeLum > 0.72 ? 0.14 : 0.18);
  const activeCamBottomRgb = mixRgb(activeRgb, [0, 0, 0], activeLum < 0.08 ? 0.1 : 0.18);
  // Soft velvety Mat tones (subtle tonal separation, zero harsh shine)
  const activeMatTopRgb = mixRgb(activeRgb, [255, 255, 255], activeLum > 0.72 ? 0.08 : 0.1);
  const activeMatBottomRgb = mixRgb(activeRgb, [0, 0, 0], activeLum < 0.08 ? 0.12 : 0.18);
  const activeBorderRgb =
    activeLum > 0.65
      ? mixRgb(activeRgb, [255, 255, 255], 0.55)
      : mixRgb(activeRgb, [255, 255, 255], 0.48);
  const activeContrast = contrastText(activeRgb, true);

  // 2) Passive (--sp-passive) — balanced convex glass + matte satin tokens
  const passiveLum = relativeLuminance(passiveRgb);
  const passiveTopRgb = mixRgb(
    passiveRgb,
    [255, 255, 255],
    passiveLum > 0.72 ? 0.28 : 0.32
  );
  const passiveBottomRgb = mixRgb(
    passiveRgb,
    [0, 0, 0],
    passiveLum < 0.08 ? 0.24 : 0.46
  );
  // Balanced Cam body stays rich & symmetrical top-to-bottom
  const passiveCamTopRgb = mixRgb(passiveRgb, [255, 255, 255], passiveLum > 0.72 ? 0.12 : 0.16);
  const passiveCamBottomRgb = mixRgb(passiveRgb, [0, 0, 0], passiveLum < 0.08 ? 0.08 : 0.18);
  // Velvety Mat body (gentle depth without any specular glare)
  const passiveMatTopRgb = mixRgb(passiveRgb, [255, 255, 255], passiveLum > 0.72 ? 0.06 : 0.09);
  const passiveMatBottomRgb = mixRgb(passiveRgb, [0, 0, 0], passiveLum < 0.08 ? 0.1 : 0.18);
  const passiveBorderRgb =
    passiveLum > 0.55
      ? mixRgb(passiveRgb, [15, 23, 42], 0.38)
      : mixRgb(passiveRgb, [226, 232, 240], 0.38);
  const passiveContrast = contrastText(passiveRgb, autoContrast);

  // 3) Frame (--sp-frame)
  const frameLum = relativeLuminance(frameRgb);
  const frameTopRgb = mixRgb(frameRgb, [255, 255, 255], frameLum > 0.75 ? 0.24 : 0.22);
  const frameBottomRgb = mixRgb(frameRgb, [0, 0, 0], frameLum < 0.08 ? 0.18 : 0.42);
  const frameBorderRgb =
    frameLum > 0.55
      ? mixRgb(frameRgb, [15, 23, 42], 0.3)
      : mixRgb(frameRgb, [226, 232, 240], 0.34);
  const frameContrast = contrastText(frameRgb, autoContrast);

  // 4) Fon (--sp-bg) — drives main screen AND Appearance console live background!
  const bgLum = relativeLuminance(bgRgb);
  const bgTopRgb = mixRgb(bgRgb, [255, 255, 255], bgLum > 0.85 ? 0.14 : 0.1);
  const bgBottomRgb = mixRgb(bgRgb, [0, 0, 0], bgLum < 0.04 ? 0.0 : 0.22);
  const bgContrast = contrastText(bgRgb, autoContrast);
  const bgIsLight = bgLum > 0.45;

  const surfaceTopRgb =
    bgLum > 0.55
      ? mixRgb(bgRgb, [255, 255, 255], 0.52)
      : mixRgb(bgRgb, [255, 255, 255], 0.15);
  const surfaceBottomRgb =
    bgLum > 0.55
      ? mixRgb(bgRgb, [0, 0, 0], 0.1)
      : mixRgb(bgRgb, [0, 0, 0], 0.32);
  const surfaceContrast = contrastText(mixRgb(surfaceTopRgb, surfaceBottomRgb, 0.5), autoContrast);

  // 5) M.Fonu (--sp-music-bg)
  const musicLum = relativeLuminance(musicBgRgb);
  const musicTopRgb = mixRgb(musicBgRgb, [255, 255, 255], musicLum > 0.72 ? 0.3 : 0.24);
  const musicBottomRgb = mixRgb(musicBgRgb, [0, 0, 0], musicLum < 0.08 ? 0.22 : 0.42);
  const musicFg = contrastText(musicBgRgb, autoContrast);

  // 6) Logo F. (--logo-bg)
  const logoBgLum = relativeLuminance(logoBgRgb);
  const logoBgTopRgb = mixRgb(logoBgRgb, [255, 255, 255], logoBgLum > 0.72 ? 0.36 : 0.24);
  const logoBgBottomRgb = mixRgb(logoBgRgb, [0, 0, 0], logoBgLum > 0.72 ? 0.28 : 0.56);

  // 7) Logo R. (--logo-fg)
  const logoFgBrightRgb = mixRgb(logoFgRgb, [255, 255, 255], 0.42);
  const logoFgDeepRgb = mixRgb(logoFgRgb, [0, 0, 0], 0.32);

  const logoSubHex = logoBgLum > 0.62 ? '#b45309' : '#fbbf24';
  const logoSubBg =
    logoBgLum > 0.62 ? 'rgba(15, 23, 42, 0.78)' : 'rgba(4, 8, 16, 0.64)';
  const logoSubBorder = 'rgba(251, 191, 36, 0.55)';
  const logoFgShadow =
    logoBgLum > 0.58 ? 'rgba(0, 0, 0, 0.48)' : 'rgba(0, 0, 0, 0.68)';
  const logoFgStroke =
    logoBgLum > 0.52 ? 'rgba(15, 23, 42, 0.55)' : 'rgba(0, 0, 0, 0.32)';

  // Primary --sp-* tokens
  root.style.setProperty('--sp-active', rgbToHex(activeRgb));
  root.style.setProperty('--sp-active-bright', rgbToHex(activeBrightRgb));
  root.style.setProperty('--sp-active-dark', rgbToHex(activeDarkRgb));
  root.style.setProperty('--sp-active-cam-top', rgbToHex(activeCamTopRgb));
  root.style.setProperty('--sp-active-cam-bottom', rgbToHex(activeCamBottomRgb));
  root.style.setProperty('--sp-active-mat-top', rgbToHex(activeMatTopRgb));
  root.style.setProperty('--sp-active-mat-bottom', rgbToHex(activeMatBottomRgb));
  root.style.setProperty('--sp-active-border', rgba(activeBorderRgb, 0.92));
  root.style.setProperty('--sp-active-contrast', activeContrast.text);
  root.style.setProperty(
    '--sp-active-text-shadow',
    activeContrast.isLight
      ? '0 1px 0 rgba(255, 255, 255, 0.45)'
      : '0 1px 2px rgba(0, 0, 0, 0.65)'
  );
  root.style.setProperty('--sp-active-soft', rgba(activeRgb, 0.22));
  root.style.setProperty('--sp-active-tint', rgba(activeRgb, 0.13));
  root.style.setProperty('--sp-active-ring', rgba(activeRgb, 0.46));
  root.style.setProperty('--sp-active-glow', rgba(activeRgb, 0.55));

  root.style.setProperty('--sp-passive', rgbToHex(passiveRgb));
  root.style.setProperty('--sp-passive-top', rgbToHex(passiveTopRgb));
  root.style.setProperty('--sp-passive-bottom', rgbToHex(passiveBottomRgb));
  root.style.setProperty('--sp-passive-cam-top', rgbToHex(passiveCamTopRgb));
  root.style.setProperty('--sp-passive-cam-bottom', rgbToHex(passiveCamBottomRgb));
  root.style.setProperty('--sp-passive-mat-top', rgbToHex(passiveMatTopRgb));
  root.style.setProperty('--sp-passive-mat-bottom', rgbToHex(passiveMatBottomRgb));
  root.style.setProperty('--sp-passive-contrast', passiveContrast.text);
  root.style.setProperty(
    '--sp-passive-text-shadow',
    passiveContrast.isLight
      ? '0 1px 0 rgba(255, 255, 255, 0.48)'
      : '0 1px 2px rgba(0, 0, 0, 0.72)'
  );
  root.style.setProperty(
    '--sp-passive-border',
    passiveLum > 0.55
      ? rgba(passiveBorderRgb, 0.52)
      : rgba(passiveBorderRgb, 0.68)
  );

  root.style.setProperty('--sp-frame', rgbToHex(frameRgb));
  root.style.setProperty('--sp-frame-top', rgbToHex(frameTopRgb));
  root.style.setProperty('--sp-frame-bottom', rgbToHex(frameBottomRgb));
  root.style.setProperty('--sp-frame-border', rgba(frameBorderRgb, 0.72));
  root.style.setProperty('--sp-frame-soft-border', rgba(frameBorderRgb, 0.34));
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
    bgIsLight ? 'rgba(15, 23, 42, 0.2)' : 'rgba(255, 255, 255, 0.18)'
  );

  // Adaptive Appearance console recessed wells & neon unlock label contrast (reacts live to --sp-bg!)
  root.style.setProperty(
    '--sp-console-inset-bg',
    bgIsLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(4, 8, 15, 0.42)'
  );
  root.style.setProperty(
    '--sp-console-inset-border',
    bgIsLight ? 'rgba(15, 23, 42, 0.18)' : 'rgba(255, 255, 255, 0.16)'
  );
  root.style.setProperty(
    '--sp-console-inset-shadow',
    bgIsLight
      ? 'inset 0 2px 6px rgba(15, 23, 42, 0.16), 0 1px 0 rgba(255, 255, 255, 0.65)'
      : 'inset 0 3px 8px rgba(0, 0, 0, 0.65), inset 0 -1px 0 rgba(255, 255, 255, 0.1)'
  );
  root.style.setProperty(
    '--sp-bezel-slot-bg',
    bgIsLight
      ? 'linear-gradient(180deg, #cbd5e1 0%, #e2e8f0 100%)'
      : 'linear-gradient(180deg, #070c14 0%, #1d2736 100%)'
  );
  root.style.setProperty(
    '--sp-bezel-slot-border',
    bgIsLight ? 'rgba(15, 23, 42, 0.28)' : 'rgba(255, 255, 255, 0.22)'
  );
  root.style.setProperty(
    '--sp-bezel-slot-shadow',
    bgIsLight
      ? 'inset 0 2px 5px rgba(15, 23, 42, 0.28), 0 1px 0 rgba(255, 255, 255, 0.72)'
      : 'inset 0 2.5px 6px rgba(0, 0, 0, 0.9), 0 1px 0 rgba(255, 255, 255, 0.14)'
  );
  root.style.setProperty(
    '--sp-unlock-text',
    bgIsLight ? '#15803d' : '#4ade80'
  );
  root.style.setProperty(
    '--sp-unlock-glow',
    bgIsLight ? 'none' : '0 0 8px rgba(34, 197, 94, 0.65)'
  );

  root.style.setProperty('--sp-music-bg', rgbToHex(musicBgRgb));
  root.style.setProperty('--sp-music-bg-top', rgbToHex(musicTopRgb));
  root.style.setProperty('--sp-music-bg-bottom', rgbToHex(musicBottomRgb));
  root.style.setProperty('--sp-music-fg', musicFg.text);

  // Logo variables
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

  // Aliases
  root.style.setProperty('--color-aktif', rgbToHex(activeRgb));
  root.style.setProperty('--color-pasif', rgbToHex(passiveRgb));
  root.style.setProperty('--color-cerceve', rgbToHex(frameRgb));
  root.style.setProperty('--color-fon', rgbToHex(bgRgb));
  root.style.setProperty('--color-logo-f', rgbToHex(logoBgRgb));
  root.style.setProperty('--color-logo-r', rgbToHex(logoFgRgb));

  root.style.setProperty('--theme-logo-bg-top', rgbToHex(logoBgTopRgb));
  root.style.setProperty('--theme-logo-bg-bottom', rgbToHex(logoBgBottomRgb));
  root.style.setProperty('--theme-logo-glow', rgba(logoFgRgb, 0.42));
  root.style.setProperty('--theme-logo-bright', rgbToHex(logoFgBrightRgb));

  // Three independent style modes: 'modern' (flat 2D) | 'mat' (velvety matte 3D) | 'cam' (high-gloss epoxy glass 3D)
  root.dataset.dimension = dimension;
  root.dataset.style3d = dimension === 'modern' ? 'false' : 'true';
  root.dataset.bgTone = bgContrast.isLight ? 'light' : 'dark';

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', rgbToHex(frameRgb));
  }
}
