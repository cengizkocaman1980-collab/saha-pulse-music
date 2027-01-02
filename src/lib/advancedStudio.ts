import {
  COLOR_STEPS,
  TUBE_SPECTRUM_GRADIENT,
  getHighResRgb,
  quantizePosition,
  relativeLuminance,
  rgbToHex,
  rgba,
} from './theme';
import type { TypographySettings } from './theme';

export type StudioMode = 'classic' | 'advanced';

export type AdvancedTargetKey =
  | 'aktif'
  | 'pasif'
  | 'cerceve'
  | 'fon'
  | 'logoF'
  | 'logoR'
  | 'aktifCerceve'
  | 'pasifCerceve';

export type AdvancedTubeRole =
  | 'hue'
  | 'saturation'
  | 'lightness'
  | 'metallic'
  | 'reflection'
  | 'shadow'
  | 'color';

export interface AdvancedChannelState {
  /** 0 .. 0.055 = direct Black, 0.055 .. 0.945 = 0°..360° rainbow, 0.945 .. 1 = direct White */
  hue: number;
  /** 0 .. 1 -> 0% (neutral gray/white) .. 100% (vivid) */
  saturation: number;
  /** 0 .. 1 -> 0% (black) .. 100% (white/milk/champagne) */
  lightness: number;
  /** 0 .. 1 -> 0 (pure color), >0.03 blends across 9 metallic finishes + anodized/pearl fusion */
  metallic: number;
  /** 0 .. 1 -> fixed top-down specular glass reflection & glass depth */
  reflection: number;
  /** 0 .. 1 -> surface drop shadow & frame/border prominence */
  shadow: number;
  /** 0 .. 1 -> 7th tube "Renk" (direct Klasik-style full color spectrum picker) */
  color: number;
}

export interface AdvancedStudioState {
  targets: Record<AdvancedTargetKey, AdvancedChannelState>;
}

export interface AdvancedTargetDef {
  key: AdvancedTargetKey;
  label: string;
}

export interface AdvancedTubeDef {
  key: AdvancedTubeRole;
  label: string;
  shortLabel: string;
}

export const STUDIO_MODE_STORAGE_KEY = 'sp_music_studio_mode';
export const ADVANCED_STUDIO_STORAGE_KEY = 'sp_music_advanced_studio';

export const HUE_BLACK_END = 0.055;
export const HUE_WHITE_START = 0.945;

export const ADVANCED_TARGETS: AdvancedTargetDef[] = [
  { key: 'aktif', label: 'Aktif Tuş' },
  { key: 'pasif', label: 'Pasif Tuş' },
  { key: 'cerceve', label: 'Çerçeve' },
  { key: 'fon', label: 'Fon' },
  { key: 'logoF', label: 'Logo Fonu' },
  { key: 'logoR', label: 'Logo Yazısı' },
  { key: 'aktifCerceve', label: 'Aktif Çerçeve' },
  { key: 'pasifCerceve', label: 'Pasif Çerçeve' },
];

export const ADVANCED_TUBES: AdvancedTubeDef[] = [
  { key: 'hue', label: 'Ton', shortLabel: 'Ton' },
  { key: 'saturation', label: 'Doygunluk', shortLabel: 'Doygun.' },
  { key: 'lightness', label: 'Parlaklık', shortLabel: 'Parlak.' },
  { key: 'metallic', label: 'Metalik', shortLabel: 'Metalik' },
  { key: 'reflection', label: 'Yansıma / Cam', shortLabel: 'Yansıma' },
  { key: 'shadow', label: 'Gölge / Çerçeve', shortLabel: 'Gölge' },
  { key: 'color', label: 'Renk', shortLabel: 'Renk' },
];

type RGB = [number, number, number];

interface MetallicStop {
  t: number;
  name: string;
  rgb: RGB;
  highlight: RGB;
  deep: RGB;
}

/**
 * 9 authentic metallic finishes spanning 0.06..1.0 on Tube 4 (Metalik):
 * Titanyum, Gümüş, Krom, Platin, Şampanya, Altın, Roze Altın, Bakır, Bronz
 */
export const METALLIC_STOPS: MetallicStop[] = [
  {
    t: 0.06,
    name: 'Titanyum',
    rgb: [132, 140, 152],
    highlight: [216, 224, 236],
    deep: [62, 68, 78],
  },
  {
    t: 0.18,
    name: 'Gümüş',
    rgb: [204, 212, 224],
    highlight: [248, 251, 255],
    deep: [112, 122, 136],
  },
  {
    t: 0.3,
    name: 'Krom',
    rgb: [228, 236, 246],
    highlight: [255, 255, 255],
    deep: [96, 110, 130],
  },
  {
    t: 0.42,
    name: 'Platin',
    rgb: [224, 223, 219],
    highlight: [253, 252, 248],
    deep: [126, 125, 120],
  },
  {
    t: 0.54,
    name: 'Şampanya',
    rgb: [238, 220, 168],
    highlight: [255, 249, 226],
    deep: [154, 132, 82],
  },
  {
    t: 0.66,
    name: 'Altın',
    rgb: [212, 175, 55],
    highlight: [253, 236, 150],
    deep: [124, 92, 18],
  },
  {
    t: 0.78,
    name: 'Roze Altın',
    rgb: [222, 164, 152],
    highlight: [252, 224, 214],
    deep: [132, 78, 70],
  },
  {
    t: 0.89,
    name: 'Bakır',
    rgb: [188, 114, 58],
    highlight: [240, 182, 132],
    deep: [104, 52, 20],
  },
  {
    t: 1.0,
    name: 'Bronz',
    rgb: [150, 102, 54],
    highlight: [214, 170, 116],
    deep: [76, 46, 18],
  },
];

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

function rgbToHsl([r, g, b]: RGB): { h: number; s: number; l: number } {
  const r1 = r / 255;
  const g1 = g / 255;
  const b1 = b / 255;
  const max = Math.max(r1, g1, b1);
  const min = Math.min(r1, g1, b1);
  const l = (max + min) / 2;
  if (max === min) {
    return { h: 0, s: 0, l };
  }
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r1) h = ((g1 - b1) / d + (g1 < b1 ? 6 : 0)) * 60;
  else if (max === g1) h = ((b1 - r1) / d + 2) * 60;
  else h = ((r1 - g1) / d + 4) * 60;
  return { h, s, l };
}

/** Maps Hue tube position (0..1) into degrees (0..360) inside the chromatic band [HUE_BLACK_END, HUE_WHITE_START] */
function huePosToDegrees(huePos: number): number {
  const span = HUE_WHITE_START - HUE_BLACK_END;
  const normalized = clamp((huePos - HUE_BLACK_END) / span, 0, 1);
  return normalized * 360;
}

/** Maps 0..360 degrees back into the chromatic band of the Hue tube */
function degreesToHuePos(deg: number): number {
  const span = HUE_WHITE_START - HUE_BLACK_END;
  const norm = (((deg % 360) + 360) % 360) / 360;
  return quantizePosition(HUE_BLACK_END + norm * span);
}

/**
 * Applies a single tube change on an AdvancedChannelState.
 * - Changing the 7th tube ('color' / Renk) samples Klasik Stüdyo's full color spectrum directly
 *   and syncs hue/saturation/lightness (with metallic=0) so the user gets instant 1-swipe colors
 *   while keeping all 6 fine-tuning tubes live-synced!
 */
export function applyAdvancedRoleChange(
  ch: AdvancedChannelState,
  role: AdvancedTubeRole,
  nextVal: number
): AdvancedChannelState {
  const q = quantizePosition(nextVal);
  if (role === 'color') {
    const rgb = getHighResRgb(q);
    if (rgb[0] <= 2 && rgb[1] <= 2 && rgb[2] <= 2) {
      return {
        ...ch,
        hue: 0.015,
        saturation: 0,
        lightness: 0,
        metallic: 0,
        color: q,
      };
    }
    if (rgb[0] >= 253 && rgb[1] >= 253 && rgb[2] >= 253) {
      return {
        ...ch,
        hue: 0.985,
        saturation: 0,
        lightness: 1,
        metallic: 0,
        color: q,
      };
    }
    const { h, s, l } = rgbToHsl(rgb);
    return {
      ...ch,
      hue: degreesToHuePos(h),
      saturation: quantizePosition(s),
      lightness: quantizePosition(l),
      metallic: 0,
      color: q,
    };
  }
  return {
    ...ch,
    [role]: q,
  };
}

export function sampleMetallicStop(metallic: number): {
  rgb: RGB;
  highlight: RGB;
  deep: RGB;
  name: string;
} {
  const m = clamp(metallic, 0, 1);
  if (m < 0.03) {
    return {
      rgb: [148, 163, 184],
      highlight: [226, 232, 240],
      deep: [71, 85, 105],
      name: 'Saf',
    };
  }
  if (m <= METALLIC_STOPS[0].t) {
    const s = METALLIC_STOPS[0];
    return { rgb: s.rgb, highlight: s.highlight, deep: s.deep, name: s.name };
  }
  for (let i = 0; i < METALLIC_STOPS.length - 1; i++) {
    const a = METALLIC_STOPS[i];
    const b = METALLIC_STOPS[i + 1];
    if (m >= a.t && m <= b.t) {
      const u = (m - a.t) / (b.t - a.t || 1);
      const eased = u * u * (3 - 2 * u);
      const nearest = u < 0.5 ? a.name : b.name;
      return {
        rgb: mixRgb(a.rgb, b.rgb, eased),
        highlight: mixRgb(a.highlight, b.highlight, eased),
        deep: mixRgb(a.deep, b.deep, eased),
        name: nearest,
      };
    }
  }
  const last = METALLIC_STOPS[METALLIC_STOPS.length - 1];
  return { rgb: last.rgb, highlight: last.highlight, deep: last.deep, name: last.name };
}

export function getMetallicLabel(metallic: number): string {
  return sampleMetallicStop(metallic).name;
}

export interface ResolvedAdvancedMaterial {
  base: RGB;
  top: RGB;
  sheen: RGB;
  bottom: RGB;
  border: RGB;
  glow: RGB;
  metallicStrength: number;
  metalName: string;
  gradientCss: string;
}

/**
 * Resolves a 6-role AdvancedChannelState into rich RGB tokens + anodized/pearlescent metallic gradient.
 */
export function resolveAdvancedMaterial(ch: AdvancedChannelState): ResolvedAdvancedMaterial {
  const huePos = clamp(ch.hue, 0, 1);
  const hueDeg = huePosToDegrees(huePos);
  const sat = clamp(ch.saturation, 0, 1);
  const lig = clamp(ch.lightness, 0, 1);
  const metalVal = clamp(ch.metallic, 0, 1);
  const refl = clamp(ch.reflection, 0, 1);
  const shad = clamp(ch.shadow, 0, 1);

  // Direct one-tap Pure Black / Pure White zones on the Hue ("Ton") tube
  const isDirectBlack = huePos <= 0.046;
  const isDirectWhite = huePos >= 0.954;

  let pureRgb: RGB;
  if (isDirectBlack) {
    pureRgb = [0, 0, 0];
  } else if (huePos < HUE_BLACK_END) {
    const t = (huePos - 0.046) / (HUE_BLACK_END - 0.046);
    pureRgb = mixRgb([0, 0, 0], hslToRgb(0, sat, lig), t);
  } else if (isDirectWhite) {
    pureRgb = [255, 255, 255];
  } else if (huePos > HUE_WHITE_START) {
    const t = (huePos - HUE_WHITE_START) / (0.954 - HUE_WHITE_START);
    pureRgb = mixRgb(hslToRgb(360, sat, lig), [255, 255, 255], t);
  } else {
    pureRgb = hslToRgb(hueDeg, sat, lig);
  }

  const metalStrength =
    isDirectBlack || isDirectWhite || metalVal < 0.03
      ? 0
      : clamp((metalVal - 0.03) / 0.12, 0.25, 1);

  if (metalStrength === 0) {
    if (isDirectBlack) {
      const top: RGB = [20 + Math.round(refl * 18), 22 + Math.round(refl * 20), 28 + Math.round(refl * 22)];
      const sheen: RGB = [10 + Math.round(refl * 10), 12 + Math.round(refl * 12), 16 + Math.round(refl * 14)];
      const bottom: RGB = [0, 0, 0];
      const border: RGB = [60 + Math.round(refl * 45), 68 + Math.round(refl * 45), 82 + Math.round(refl * 45)];
      const glow: RGB = [90, 100, 118];
      return {
        base: [0, 0, 0],
        top,
        sheen,
        bottom,
        border,
        glow,
        metallicStrength: 0,
        metalName: 'Siyah',
        gradientCss: `linear-gradient(180deg, ${rgbToHex(top)} 0%, #000000 54%, #000000 100%)`,
      };
    }
    if (isDirectWhite) {
      const top: RGB = [255, 255, 255];
      const sheen: RGB = [252, 253, 255];
      const bottom: RGB = [
        236 - Math.round(shad * 18),
        240 - Math.round(shad * 18),
        246 - Math.round(shad * 16),
      ];
      const border: RGB = [
        180 - Math.round(shad * 45),
        190 - Math.round(shad * 45),
        204 - Math.round(shad * 45),
      ];
      const glow: RGB = [255, 255, 255];
      return {
        base: [255, 255, 255],
        top,
        sheen,
        bottom,
        border,
        glow,
        metallicStrength: 0,
        metalName: 'Beyaz',
        gradientCss: `linear-gradient(180deg, #ffffff 0%, #ffffff 54%, ${rgbToHex(bottom)} 100%)`,
      };
    }

    const lum = relativeLuminance(pureRgb);
    const top = mixRgb(pureRgb, [255, 255, 255], (lum > 0.72 ? 0.1 : 0.18) + refl * 0.2);
    const sheen = mixRgb(pureRgb, [255, 255, 255], 0.06 + refl * 0.14);
    const bottom = mixRgb(pureRgb, [0, 0, 0], (lum < 0.08 ? 0.1 : 0.2) + shad * 0.18);
    const border =
      lum > 0.62
        ? mixRgb(pureRgb, [15, 23, 42], 0.26 + shad * 0.22)
        : mixRgb(pureRgb, [255, 255, 255], 0.28 + refl * 0.24);
    const glow = mixRgb(pureRgb, [255, 255, 255], 0.42);
    const gradientCss = `linear-gradient(180deg, ${rgbToHex(top)} 0%, ${rgbToHex(pureRgb)} 54%, ${rgbToHex(bottom)} 100%)`;
    return {
      base: pureRgb,
      top,
      sheen,
      bottom,
      border,
      glow,
      metallicStrength: 0,
      metalName: 'Saf',
      gradientCss,
    };
  }

  // Authentic metallic preset + anodized / pearlescent fusion with selected Hue & Saturation
  const metal = sampleMetallicStop(metalVal);
  // Adjust metal lightness gently by user's lightness slider (0.5 = authentic metal brightness)
  const ligShift = (lig - 0.5) * 1.45;
  const adjustByLig = (c: RGB): RGB => {
    if (ligShift > 0) return mixRgb(c, [255, 255, 255], clamp(ligShift * 0.68, 0, 0.88));
    return mixRgb(c, [0, 0, 0], clamp(-ligShift * 0.78, 0, 0.92));
  };

  const tonedMetal = adjustByLig(metal.rgb);
  const tonedHighlight = adjustByLig(metal.highlight);
  const tonedDeep = adjustByLig(metal.deep);

  // Anodized/pearlescent fusion: low saturation = pure precious metal; high saturation = anodized tinted metal
  const anodizeMix = clamp(sat * 0.64, 0, 0.64);
  const base = mixRgb(tonedMetal, pureRgb, anodizeMix);
  const top = mixRgb(
    mixRgb(tonedHighlight, mixRgb(pureRgb, [255, 255, 255], 0.48), anodizeMix * 0.75),
    [255, 255, 255],
    0.1 + refl * 0.24
  );
  const sheen = mixRgb(tonedHighlight, base, 0.32);
  const bottom = mixRgb(
    mixRgb(tonedDeep, mixRgb(pureRgb, [0, 0, 0], 0.46), anodizeMix * 0.82),
    [0, 0, 0],
    0.08 + shad * 0.22
  );
  const border = mixRgb(tonedHighlight, [255, 255, 255], 0.28 + refl * 0.22);
  const glow = mixRgb(tonedHighlight, pureRgb, anodizeMix * 0.55);

  // Multi-band metallic specular reflection gradient (authentic brushed/anodized metal)
  const gradientCss = `linear-gradient(180deg, ${rgbToHex(top)} 0%, ${rgbToHex(base)} 34%, ${rgbToHex(sheen)} 50%, ${rgbToHex(bottom)} 84%, ${rgbToHex(mixRgb(base, top, 0.35))} 100%)`;

  return {
    base,
    top,
    sheen,
    bottom,
    border,
    glow,
    metallicStrength: metalStrength,
    metalName: metal.name,
    gradientCss,
  };
}

export function resolveAdvancedTargetHex(ch: AdvancedChannelState): string {
  return rgbToHex(resolveAdvancedMaterial(ch).base);
}

/**
 * Builds the vertical CSS gradient (top -> bottom) for each of the 6 role-specific tubes.
 * Note: For Hue, 0 is top (0°) and 1 is bottom (360°).
 * For Saturation, Lightness, Metallic, Reflection, Shadow:
 * value 1.0 = TOP (100%), value 0.0 = BOTTOM (0%) so sliding UP increases intensity!
 */
export function buildRoleTubeGradient(role: AdvancedTubeRole, ch: AdvancedChannelState): string {
  if (role === 'color') {
    return TUBE_SPECTRUM_GRADIENT;
  }

  const hueDeg = huePosToDegrees(clamp(ch.hue, 0, 1));

  if (role === 'hue') {
    // Thin direct Black band at top (0..5.5%), full 0°..360° rainbow in middle (5.5..94.5%), direct White band at bottom (94.5..100%)
    const stops: string[] = ['#000000 0%', '#000000 4.6%'];
    const span = HUE_WHITE_START - HUE_BLACK_END;
    for (let i = 0; i <= 24; i++) {
      const u = i / 24;
      const pct = (HUE_BLACK_END + u * span) * 100;
      stops.push(`${rgbToHex(hslToRgb(u * 360, 0.96, 0.52))} ${pct.toFixed(1)}%`);
    }
    stops.push('#ffffff 95.4%', '#ffffff 100%');
    return `linear-gradient(to bottom, ${stops.join(', ')})`;
  }

  if (role === 'saturation') {
    const previewL = clamp(ch.lightness, 0.24, 0.78);
    const vivid = rgbToHex(hslToRgb(hueDeg, 1, previewL));
    const mid = rgbToHex(hslToRgb(hueDeg, 0.5, previewL));
    const neutral = rgbToHex(hslToRgb(hueDeg, 0, previewL));
    return `linear-gradient(to bottom, ${vivid} 0%, ${mid} 50%, ${neutral} 100%)`;
  }

  if (role === 'lightness') {
    const previewS = clamp(ch.saturation, 0.15, 1);
    const topWhite = '#ffffff';
    const milkChampagne = rgbToHex(mixRgb(hslToRgb(hueDeg, previewS, 0.88), [255, 250, 238], 0.35));
    const midColor = rgbToHex(hslToRgb(hueDeg, previewS, 0.5));
    const deepColor = rgbToHex(hslToRgb(hueDeg, previewS, 0.2));
    return `linear-gradient(to bottom, ${topWhite} 0%, ${milkChampagne} 22%, ${midColor} 52%, ${deepColor} 80%, #000000 100%)`;
  }

  if (role === 'metallic') {
    // Top = 1.0 (Bronz) down through Bakır, Roze Altın, Altın, Şampanya, Platin, Krom, Gümüş, Titanyum -> Bottom = 0.0 (Saf)
    const stops: string[] = [];
    const pureHex = rgbToHex(hslToRgb(hueDeg, clamp(ch.saturation, 0.1, 0.95), clamp(ch.lightness, 0.25, 0.72)));
    for (let i = METALLIC_STOPS.length - 1; i >= 0; i--) {
      const st = METALLIC_STOPS[i];
      const topPct = (1 - st.t) * 100;
      const blended =
        ch.saturation > 0.2
          ? mixRgb(st.rgb, hslToRgb(hueDeg, ch.saturation, 0.54), clamp(ch.saturation * 0.35, 0, 0.35))
          : st.rgb;
      stops.push(`${rgbToHex(blended)} ${topPct.toFixed(1)}%`);
    }
    stops.push(`${pureHex} 100%`);
    return `linear-gradient(to bottom, ${stops.join(', ')})`;
  }

  if (role === 'reflection') {
    const baseHex = resolveAdvancedTargetHex({ ...ch, reflection: 0.2 });
    return `linear-gradient(to bottom, #ffffff 0%, rgba(255,255,255,0.82) 18%, ${baseHex} 66%, #0b1220 100%)`;
  }

  // shadow / frame prominence: Top = 100% crisp glowing rim + deep shadow, Bottom = 0% flat soft
  const baseHex = resolveAdvancedTargetHex(ch);
  const brightHex = rgbToHex(resolveAdvancedMaterial(ch).border);
  return `linear-gradient(to bottom, ${brightHex} 0%, ${baseHex} 38%, #1e293b 72%, #05070c 100%)`;
}

export function createDefaultAdvancedStudioState(): AdvancedStudioState {
  return {
    targets: {
      aktif: {
        hue: 0.525, // vivid cyan
        saturation: 0.96,
        lightness: 0.5,
        metallic: 0,
        reflection: 0.72,
        shadow: 0.58,
        color: 0.49,
      },
      pasif: {
        hue: 0.6, // dark slate navy
        saturation: 0.34,
        lightness: 0.17,
        metallic: 0,
        reflection: 0.58,
        shadow: 0.52,
        color: 0.018,
      },
      cerceve: {
        hue: 0.61,
        saturation: 0.42,
        lightness: 0.15,
        metallic: 0,
        reflection: 0.45,
        shadow: 0.56,
        color: 0.056,
      },
      fon: {
        hue: 0.61,
        saturation: 0.46,
        lightness: 0.06,
        metallic: 0,
        reflection: 0.2,
        shadow: 0.45,
        color: 0.01,
      },
      logoF: {
        hue: 0.62,
        saturation: 0.82,
        lightness: 0.46,
        metallic: 0,
        reflection: 0.68,
        shadow: 0.6,
        color: 0.55,
      },
      logoR: {
        hue: 0.52,
        saturation: 0.98,
        lightness: 0.56,
        metallic: 0,
        reflection: 0.75,
        shadow: 0.55,
        color: 0.485,
      },
      aktifCerceve: {
        hue: 0.52, // vivid turquoise (#06B6D4)
        saturation: 0.95,
        lightness: 0.43,
        metallic: 0,
        reflection: 0.8,
        shadow: 0.66,
        color: 0.498,
      },
      pasifCerceve: {
        hue: 0.615, // refined cobalt blue (#2563EB)
        saturation: 0.83,
        lightness: 0.53,
        metallic: 0,
        reflection: 0.55,
        shadow: 0.52,
        color: 0.57,
      },
    },
  };
}

export function loadStudioMode(): StudioMode {
  try {
    const raw = localStorage.getItem(STUDIO_MODE_STORAGE_KEY);
    if (raw === 'classic' || raw === 'advanced') return raw;
    return 'advanced';
  } catch {
    return 'advanced';
  }
}

export function saveStudioMode(mode: StudioMode): void {
  try {
    localStorage.setItem(STUDIO_MODE_STORAGE_KEY, mode);
  } catch {
    // ignore storage errors
  }
}

function normalizeChannel(
  raw: Partial<AdvancedChannelState> | undefined,
  fallback: AdvancedChannelState
): AdvancedChannelState {
  const num = (v: unknown, fb: number) =>
    typeof v === 'number' && Number.isFinite(v) ? quantizePosition(v) : fb;
  return {
    hue: num(raw?.hue, fallback.hue),
    saturation: num(raw?.saturation, fallback.saturation),
    lightness: num(raw?.lightness, fallback.lightness),
    metallic: num(raw?.metallic, fallback.metallic),
    reflection: num(raw?.reflection, fallback.reflection),
    shadow: num(raw?.shadow, fallback.shadow),
    color: num(raw?.color, fallback.color),
  };
}

export function loadAdvancedStudioState(): AdvancedStudioState {
  const defaults = createDefaultAdvancedStudioState();
  try {
    const raw = localStorage.getItem(ADVANCED_STUDIO_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<AdvancedStudioState>;
    const targets = { ...defaults.targets };
    for (const def of ADVANCED_TARGETS) {
      targets[def.key] = normalizeChannel(parsed.targets?.[def.key], defaults.targets[def.key]);
    }
    return { targets };
  } catch {
    return defaults;
  }
}

export function saveAdvancedStudioState(state: AdvancedStudioState): void {
  try {
    localStorage.setItem(ADVANCED_STUDIO_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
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

export function applyAdvancedStudioToDocument(
  state: AdvancedStudioState,
  typography?: TypographySettings
): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const autoContrast = typography ? typography.autoContrast : true;

  const activeMat = resolveAdvancedMaterial(state.targets.aktif);
  const passiveMat = resolveAdvancedMaterial(state.targets.pasif);
  const frameMat = resolveAdvancedMaterial(state.targets.cerceve);
  const bgMat = resolveAdvancedMaterial(state.targets.fon);
  const logoBgMat = resolveAdvancedMaterial(state.targets.logoF);
  const logoFgMat = resolveAdvancedMaterial(state.targets.logoR);
  const ringActiveMat = resolveAdvancedMaterial(state.targets.aktifCerceve);
  const ringPassiveMat = resolveAdvancedMaterial(state.targets.pasifCerceve);

  const activeRgb = activeMat.base;
  const passiveRgb = passiveMat.base;
  const frameRgb = frameMat.base;
  const bgRgb = bgMat.base;
  const logoBgRgb = logoBgMat.base;
  const logoFgRgb = logoFgMat.base;

  const activeContrast = contrastText(activeRgb, true);
  const passiveContrast = contrastText(passiveRgb, autoContrast);
  const frameContrast = contrastText(frameRgb, autoContrast);
  const bgContrast = contrastText(bgRgb, autoContrast);
  const bgLum = relativeLuminance(bgRgb);
  const bgIsLight = bgLum > 0.45;

  const surfaceTopRgb =
    bgLum > 0.55
      ? mixRgb(bgRgb, [255, 255, 255], 0.52)
      : mixRgb(bgRgb, [255, 255, 255], 0.16);
  const surfaceBottomRgb =
    bgLum > 0.55 ? mixRgb(bgRgb, [0, 0, 0], 0.1) : mixRgb(bgRgb, [0, 0, 0], 0.34);
  const surfaceMidRgb = mixRgb(surfaceTopRgb, surfaceBottomRgb, 0.5);
  const surfaceContrast = contrastText(surfaceMidRgb, autoContrast);
  const activeCardBgRgb = mixRgb(surfaceMidRgb, activeRgb, 0.16);
  const activeCardContrast = contrastText(activeCardBgRgb, true);

  const logoBgLum = relativeLuminance(logoBgRgb);
  const logoSubHex = logoBgLum > 0.62 ? '#b45309' : '#fbbf24';
  const logoSubBg = logoBgLum > 0.62 ? 'rgba(15, 23, 42, 0.78)' : 'rgba(4, 8, 16, 0.64)';
  const logoFgShadow = logoBgLum > 0.58 ? 'rgba(0, 0, 0, 0.48)' : 'rgba(0, 0, 0, 0.68)';
  const logoFgStroke = logoBgLum > 0.52 ? 'rgba(15, 23, 42, 0.55)' : 'rgba(0, 0, 0, 0.32)';

  // Core --sp-active tokens
  root.style.setProperty('--sp-active', rgbToHex(activeRgb));
  root.style.setProperty('--sp-active-bright', rgbToHex(activeMat.top));
  root.style.setProperty('--sp-active-dark', rgbToHex(activeMat.bottom));
  root.style.setProperty('--sp-active-cam-top', rgbToHex(activeMat.top));
  root.style.setProperty('--sp-active-cam-bottom', rgbToHex(activeMat.bottom));
  root.style.setProperty('--sp-active-mat-top', rgbToHex(activeMat.top));
  root.style.setProperty('--sp-active-mat-bottom', rgbToHex(activeMat.bottom));
  root.style.setProperty('--sp-active-border', rgba(activeMat.border, 0.92));
  root.style.setProperty('--sp-active-contrast', activeContrast.text);
  root.style.setProperty(
    '--sp-active-text-shadow',
    activeContrast.isLight
      ? '0 1px 0 rgba(255, 255, 255, 0.45)'
      : '0 1px 2px rgba(0, 0, 0, 0.65)'
  );
  root.style.setProperty('--sp-active-soft', rgba(activeRgb, 0.22));
  root.style.setProperty('--sp-active-tint', rgba(activeRgb, 0.13));
  root.style.setProperty('--sp-active-ring', rgba(activeRgb, 0.48));
  root.style.setProperty(
    '--sp-active-glow',
    rgba(activeMat.glow, 0.28 + state.targets.aktif.shadow * 0.48)
  );

  // Core --sp-passive tokens
  root.style.setProperty('--sp-passive', rgbToHex(passiveRgb));
  root.style.setProperty('--sp-passive-top', rgbToHex(passiveMat.top));
  root.style.setProperty('--sp-passive-bottom', rgbToHex(passiveMat.bottom));
  root.style.setProperty('--sp-passive-cam-top', rgbToHex(passiveMat.top));
  root.style.setProperty('--sp-passive-cam-bottom', rgbToHex(passiveMat.bottom));
  root.style.setProperty('--sp-passive-mat-top', rgbToHex(passiveMat.top));
  root.style.setProperty('--sp-passive-mat-bottom', rgbToHex(passiveMat.bottom));
  root.style.setProperty('--sp-passive-contrast', passiveContrast.text);
  root.style.setProperty(
    '--sp-passive-text-shadow',
    passiveContrast.isLight
      ? '0 1px 0 rgba(255, 255, 255, 0.48)'
      : '0 1px 2px rgba(0, 0, 0, 0.72)'
  );
  root.style.setProperty('--sp-passive-border', rgba(passiveMat.border, 0.68));

  // Core --sp-frame tokens
  root.style.setProperty('--sp-frame', rgbToHex(frameRgb));
  root.style.setProperty('--sp-frame-top', rgbToHex(frameMat.top));
  root.style.setProperty('--sp-frame-bottom', rgbToHex(frameMat.bottom));
  root.style.setProperty(
    '--sp-frame-border',
    rgba(frameMat.border, 0.42 + state.targets.cerceve.shadow * 0.5)
  );
  root.style.setProperty(
    '--sp-frame-soft-border',
    rgba(frameMat.border, 0.2 + state.targets.cerceve.shadow * 0.36)
  );
  root.style.setProperty('--sp-frame-text', frameContrast.text);
  root.style.setProperty('--sp-frame-muted', frameContrast.muted);

  // Core --sp-bg tokens
  root.style.setProperty('--sp-bg', rgbToHex(bgRgb));
  root.style.setProperty('--sp-bg-top', rgbToHex(bgMat.top));
  root.style.setProperty('--sp-bg-bottom', rgbToHex(bgMat.bottom));
  root.style.setProperty('--sp-text', bgContrast.text);
  root.style.setProperty('--sp-text-muted', bgContrast.muted);
  root.style.setProperty('--sp-surface-top', rgbToHex(surfaceTopRgb));
  root.style.setProperty('--sp-surface-bottom', rgbToHex(surfaceBottomRgb));
  root.style.setProperty('--sp-surface-text', surfaceContrast.text);
  root.style.setProperty('--sp-surface-muted', surfaceContrast.muted);
  root.style.setProperty('--sp-active-card-text', activeCardContrast.text);
  root.style.setProperty('--sp-active-card-muted', activeCardContrast.muted);
  root.style.setProperty(
    '--sp-track-bg',
    bgIsLight ? 'rgba(15, 23, 42, 0.2)' : 'rgba(255, 255, 255, 0.18)'
  );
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
  root.style.setProperty('--sp-unlock-text', bgIsLight ? '#15803d' : '#4ade80');
  root.style.setProperty(
    '--sp-unlock-glow',
    bgIsLight ? 'none' : '0 0 8px rgba(34, 197, 94, 0.65)'
  );

  // Logo variables
  root.style.setProperty('--logo-bg', rgbToHex(logoBgRgb));
  root.style.setProperty('--logo-bg-top', rgbToHex(logoBgMat.top));
  root.style.setProperty('--logo-bg-bottom', rgbToHex(logoBgMat.bottom));
  root.style.setProperty('--logo-fg', rgbToHex(logoFgRgb));
  root.style.setProperty('--logo-fg-bright', rgbToHex(logoFgMat.top));
  root.style.setProperty('--logo-fg-deep', rgbToHex(logoFgMat.bottom));
  root.style.setProperty('--logo-fg-shadow', logoFgShadow);
  root.style.setProperty('--logo-fg-stroke', logoFgStroke);
  root.style.setProperty('--logo-sub', logoSubHex);
  root.style.setProperty('--logo-sub-bg', logoSubBg);
  root.style.setProperty('--logo-sub-border', 'rgba(251, 191, 36, 0.55)');

  // Aliases
  root.style.setProperty('--color-aktif', rgbToHex(activeRgb));
  root.style.setProperty('--color-pasif', rgbToHex(passiveRgb));
  root.style.setProperty('--color-cerceve', rgbToHex(frameRgb));
  root.style.setProperty('--color-fon', rgbToHex(bgRgb));
  root.style.setProperty('--color-logo-f', rgbToHex(logoBgRgb));
  root.style.setProperty('--color-logo-r', rgbToHex(logoFgRgb));
  root.style.setProperty('--theme-logo-bg-top', rgbToHex(logoBgMat.top));
  root.style.setProperty('--theme-logo-bg-bottom', rgbToHex(logoBgMat.bottom));
  root.style.setProperty(
    '--theme-logo-glow',
    rgba(logoFgMat.glow, 0.24 + state.targets.logoR.shadow * 0.45)
  );
  root.style.setProperty('--theme-logo-bright', rgbToHex(logoFgMat.top));

  // Active & Passive Frame rings (--eq-ring-active / --eq-ring-passive)
  const ringActShadowAlpha = 0.14 + state.targets.aktifCerceve.shadow * 0.56;
  const ringPasShadowAlpha = 0.12 + state.targets.pasifCerceve.shadow * 0.52;
  root.style.setProperty('--eq-ring-active', rgbToHex(ringActiveMat.base));
  root.style.setProperty('--eq-ring-active-glow', rgbToHex(ringActiveMat.glow));
  root.style.setProperty(
    '--eq-ring-active-shadow',
    rgba(ringActiveMat.base, ringActShadowAlpha)
  );
  root.style.setProperty('--eq-ring-passive', rgbToHex(ringPassiveMat.base));
  root.style.setProperty('--eq-ring-passive-glow', rgbToHex(ringPassiveMat.glow));
  root.style.setProperty(
    '--eq-ring-passive-shadow',
    rgba(ringPassiveMat.base, ringPasShadowAlpha)
  );

  // Advanced Material Tokens (metallic gradients, fixed top-down reflection, surface shadows)
  root.style.setProperty('--sp-adv-active-grad', activeMat.gradientCss);
  root.style.setProperty('--sp-adv-passive-grad', passiveMat.gradientCss);
  root.style.setProperty('--sp-adv-frame-grad', frameMat.gradientCss);
  root.style.setProperty('--sp-adv-fon-grad', bgMat.gradientCss);

  root.style.setProperty('--sp-adv-active-gloss', state.targets.aktif.reflection.toFixed(3));
  root.style.setProperty('--sp-adv-passive-gloss', state.targets.pasif.reflection.toFixed(3));
  root.style.setProperty('--sp-adv-frame-gloss', state.targets.cerceve.reflection.toFixed(3));
  root.style.setProperty('--sp-adv-fon-gloss', state.targets.fon.reflection.toFixed(3));

  const actShadowBlur = Math.round(4 + state.targets.aktif.shadow * 20);
  const actShadowAlpha = (0.14 + state.targets.aktif.shadow * 0.52).toFixed(2);
  const pasShadowBlur = Math.round(3 + state.targets.pasif.shadow * 18);
  const pasShadowAlpha = (0.12 + state.targets.pasif.shadow * 0.52).toFixed(2);
  const frameShadowBlur = Math.round(6 + state.targets.cerceve.shadow * 26);
  const frameShadowAlpha = (0.2 + state.targets.cerceve.shadow * 0.56).toFixed(2);
  const logoShadowBlur = Math.round(5 + state.targets.logoF.shadow * 18);
  const logoShadowAlpha = (0.2 + state.targets.logoF.shadow * 0.55).toFixed(2);

  root.style.setProperty(
    '--sp-adv-active-drop',
    `0 ${Math.round(2 + state.targets.aktif.shadow * 7)}px ${actShadowBlur}px rgba(0, 0, 0, ${actShadowAlpha})`
  );
  root.style.setProperty(
    '--sp-adv-passive-drop',
    `0 ${Math.round(2 + state.targets.pasif.shadow * 6)}px ${pasShadowBlur}px rgba(0, 0, 0, ${pasShadowAlpha})`
  );
  root.style.setProperty(
    '--sp-adv-frame-drop',
    `0 ${Math.round(4 + state.targets.cerceve.shadow * 10)}px ${frameShadowBlur}px rgba(0, 0, 0, ${frameShadowAlpha})`
  );
  root.style.setProperty(
    '--sp-adv-logo-drop',
    `0 ${Math.round(3 + state.targets.logoF.shadow * 7)}px ${logoShadowBlur}px rgba(0, 0, 0, ${logoShadowAlpha})`
  );
  root.style.setProperty(
    '--sp-adv-ring-active-w',
    `${(0.9 + state.targets.aktifCerceve.shadow * 1.4).toFixed(2)}px`
  );
  root.style.setProperty(
    '--sp-adv-ring-passive-w',
    `${(0.9 + state.targets.pasifCerceve.shadow * 1.3).toFixed(2)}px`
  );

  root.dataset.studioMode = 'advanced';
  root.dataset.bgTone = bgContrast.isLight ? 'light' : 'dark';

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', rgbToHex(frameRgb));
  }
}

export function clearAdvancedStudioFromDocument(): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  delete root.dataset.studioMode;
  const props = [
    '--sp-adv-active-grad',
    '--sp-adv-passive-grad',
    '--sp-adv-frame-grad',
    '--sp-adv-fon-grad',
    '--sp-adv-active-gloss',
    '--sp-adv-passive-gloss',
    '--sp-adv-frame-gloss',
    '--sp-adv-fon-gloss',
    '--sp-adv-active-drop',
    '--sp-adv-passive-drop',
    '--sp-adv-frame-drop',
    '--sp-adv-logo-drop',
    '--sp-adv-ring-active-w',
    '--sp-adv-ring-passive-w',
  ];
  for (const p of props) {
    root.style.removeProperty(p);
  }
}

export function getAdvancedTubeDisplayValue(role: AdvancedTubeRole, value: number): string {
  const v = clamp(value, 0, 1);
  if (role === 'hue') {
    if (v <= 0.046) return 'Siyah';
    if (v >= 0.954) return 'Beyaz';
    return `${Math.round(huePosToDegrees(v))}°`;
  }
  if (role === 'color') return rgbToHex(getHighResRgb(v));
  if (role === 'metallic') return v < 0.03 ? '%0' : getMetallicLabel(v);
  return `%${Math.round(v * 100)}`;
}

export { COLOR_STEPS };
