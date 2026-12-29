export type ThemeChannelKey =
  | 'bg'
  | 'surface'
  | 'topbar'
  | 'active'
  | 'inactive'
  | 'text';

export interface HslColor {
  h: number; // 0..360
  s: number; // 0..100
  l: number; // 0..100
}

export type ThemeColors = Record<ThemeChannelKey, HslColor>;

export interface ThemeSettings {
  colors: ThemeColors;
  locked: boolean;
  style3d: boolean;
}

export interface ThemeChannelDef {
  key: ThemeChannelKey;
  shortLabel: string;
  label: string;
  description: string;
}

export const THEME_STORAGE_KEY = 'muzik_calar_theme_v1';

export const THEME_CHANNELS: ThemeChannelDef[] = [
  {
    key: 'bg',
    shortLabel: 'Arka Plan',
    label: 'Arka Plan (Ana Fon)',
    description: 'Uygulamanın ana zemin rengi',
  },
  {
    key: 'surface',
    shortLabel: 'Çerçeve',
    label: 'Çerçeve / Kartlar',
    description: 'Kutu, panel, oynatıcı ve kenarlıklar',
  },
  {
    key: 'topbar',
    shortLabel: 'Üst Bar',
    label: 'Logo / Üst Bar Fonu',
    description: 'Üst başlık çubuğu arka planı',
  },
  {
    key: 'active',
    shortLabel: 'Aktif',
    label: 'Aktif',
    description: 'Seçili butonlar, oynatma çubuğu ve vurgular',
  },
  {
    key: 'inactive',
    shortLabel: 'Pasif',
    label: 'Pasif',
    description: 'Seçili olmayan buton ve ikonlar',
  },
  {
    key: 'text',
    shortLabel: 'Yazı',
    label: 'Yazı / İkon',
    description: 'Ana metin ve başlık rengi',
  },
];

export const DEFAULT_THEME_SETTINGS: ThemeSettings = {
  colors: {
    bg: { h: 0, s: 0, l: 4 }, // #0a0a0a
    surface: { h: 0, s: 0, l: 9 }, // #171717
    topbar: { h: 0, s: 0, l: 7 }, // #121212
    active: { h: 160, s: 84, l: 39 }, // #10b981
    inactive: { h: 0, s: 0, l: 45 }, // #737373
    text: { h: 0, s: 0, l: 98 }, // #fafafa
  },
  locked: false,
  style3d: false,
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function hslToRgb({ h, s, l }: HslColor): [number, number, number] {
  const hh = ((h % 360) + 360) % 360;
  const ss = clamp(s, 0, 100) / 100;
  const ll = clamp(l, 0, 100) / 100;

  const c = (1 - Math.abs(2 * ll - 1)) * ss;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = ll - c / 2;

  let r = 0;
  let g = 0;
  let b = 0;
  if (hh < 60) {
    r = c;
    g = x;
  } else if (hh < 120) {
    r = x;
    g = c;
  } else if (hh < 180) {
    g = c;
    b = x;
  } else if (hh < 240) {
    g = x;
    b = c;
  } else if (hh < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }

  return [
    Math.round((r + m) * 255),
    Math.round((g + m) * 255),
    Math.round((b + m) * 255),
  ];
}

export function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function hslToHex(color: HslColor): string {
  const [r, g, b] = hslToRgb(color);
  return rgbToHex(r, g, b);
}

export function rgbToRgba(rgb: [number, number, number], alpha: number): string {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${clamp(alpha, 0, 1)})`;
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const linear = [r, g, b].map((channel) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function getContrastHex(rgb: [number, number, number]): string {
  return relativeLuminance(rgb) > 0.45 ? '#0a0a0a' : '#ffffff';
}

function mixRgb(
  a: [number, number, number],
  b: [number, number, number],
  ratio: number
): [number, number, number] {
  const t = clamp(ratio, 0, 1);
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

function isValidHsl(value: unknown): value is HslColor {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.h === 'number' &&
    Number.isFinite(v.h) &&
    typeof v.s === 'number' &&
    Number.isFinite(v.s) &&
    typeof v.l === 'number' &&
    Number.isFinite(v.l)
  );
}

export function cloneDefaultTheme(): ThemeSettings {
  return {
    colors: {
      bg: { ...DEFAULT_THEME_SETTINGS.colors.bg },
      surface: { ...DEFAULT_THEME_SETTINGS.colors.surface },
      topbar: { ...DEFAULT_THEME_SETTINGS.colors.topbar },
      active: { ...DEFAULT_THEME_SETTINGS.colors.active },
      inactive: { ...DEFAULT_THEME_SETTINGS.colors.inactive },
      text: { ...DEFAULT_THEME_SETTINGS.colors.text },
    },
    locked: DEFAULT_THEME_SETTINGS.locked,
    style3d: DEFAULT_THEME_SETTINGS.style3d,
  };
}

export function loadThemeSettings(): ThemeSettings {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (!raw) return cloneDefaultTheme();
    const parsed = JSON.parse(raw) as Partial<ThemeSettings>;
    const defaults = cloneDefaultTheme();

    const colors = { ...defaults.colors };
    if (parsed.colors && typeof parsed.colors === 'object') {
      for (const def of THEME_CHANNELS) {
        const candidate = parsed.colors[def.key];
        if (isValidHsl(candidate)) {
          colors[def.key] = {
            h: clamp(Math.round(candidate.h), 0, 360),
            s: clamp(Math.round(candidate.s), 0, 100),
            l: clamp(Math.round(candidate.l), 0, 100),
          };
        }
      }
    }

    return {
      colors,
      locked: typeof parsed.locked === 'boolean' ? parsed.locked : false,
      style3d: typeof parsed.style3d === 'boolean' ? parsed.style3d : false,
    };
  } catch {
    return cloneDefaultTheme();
  }
}

export function saveThemeSettings(settings: ThemeSettings): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage quota errors
  }
}

export function applyThemeToDocument(settings: ThemeSettings): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const { bg, surface, topbar, active, inactive, text } = settings.colors;

  const bgRgb = hslToRgb(bg);
  const surfaceRgb = hslToRgb(surface);
  const topbarRgb = hslToRgb(topbar);
  const activeRgb = hslToRgb(active);
  const inactiveRgb = hslToRgb(inactive);
  const textRgb = hslToRgb(text);

  const bgHex = rgbToHex(...bgRgb);
  const surfaceHex = rgbToHex(...surfaceRgb);
  const topbarHex = rgbToHex(...topbarRgb);
  const activeHex = rgbToHex(...activeRgb);
  const inactiveHex = rgbToHex(...inactiveRgb);
  const textHex = rgbToHex(...textRgb);

  const isLightSurface = relativeLuminance(surfaceRgb) > 0.45;
  const surfaceElevatedHsl: HslColor = isLightSurface
    ? { h: surface.h, s: surface.s, l: clamp(surface.l - 7, 0, 100) }
    : { h: surface.h, s: surface.s, l: clamp(surface.l + 7, 0, 100) };
  const surfaceElevatedRgb = hslToRgb(surfaceElevatedHsl);
  const surfaceElevatedHex = rgbToHex(...surfaceElevatedRgb);

  const activeBrightHsl: HslColor = {
    h: active.h,
    s: clamp(active.s, 0, 100),
    l: clamp(isLightSurface ? active.l - 6 : active.l + 11, 10, 88),
  };
  const activeBrightHex = hslToHex(activeBrightHsl);

  const mutedTextRgb = mixRgb(textRgb, bgRgb, 0.36);
  const borderRgb = mixRgb(surfaceRgb, textRgb, isLightSurface ? 0.14 : 0.15);
  const hoverRgb = isLightSurface ? [0, 0, 0] as [number, number, number] : [255, 255, 255] as [number, number, number];
  const topbarLum = relativeLuminance(topbarRgb);
  const textLum = relativeLuminance(textRgb);
  const topbarTextHex =
    Math.abs(topbarLum - textLum) > 0.25 ? textHex : getContrastHex(topbarRgb);

  root.style.setProperty('--theme-bg', bgHex);
  root.style.setProperty('--theme-surface', surfaceHex);
  root.style.setProperty('--theme-surface-glass', rgbToRgba(surfaceRgb, 0.92));
  root.style.setProperty('--theme-surface-elevated', surfaceElevatedHex);
  root.style.setProperty('--theme-topbar', topbarHex);
  root.style.setProperty('--theme-topbar-glass', rgbToRgba(topbarRgb, 0.92));
  root.style.setProperty('--theme-topbar-text', topbarTextHex);
  root.style.setProperty('--theme-active', activeHex);
  root.style.setProperty('--theme-active-bright', activeBrightHex);
  root.style.setProperty('--theme-active-contrast', getContrastHex(activeRgb));
  root.style.setProperty('--theme-active-soft', rgbToRgba(activeRgb, 0.18));
  root.style.setProperty('--theme-active-glow', rgbToRgba(activeRgb, 0.45));
  root.style.setProperty('--theme-inactive', inactiveHex);
  root.style.setProperty('--theme-text', textHex);
  root.style.setProperty('--theme-text-muted', rgbToHex(...mutedTextRgb));
  root.style.setProperty('--theme-border', rgbToRgba(borderRgb, 0.9));
  root.style.setProperty('--theme-hover', rgbToRgba(hoverRgb, 0.08));
  root.style.setProperty('--theme-hover-strong', rgbToRgba(hoverRgb, 0.14));
  root.style.setProperty('--theme-track', rgbToRgba(textRgb, 0.16));

  root.dataset.style3d = settings.style3d ? 'true' : 'false';

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', bgHex);
  }
}
