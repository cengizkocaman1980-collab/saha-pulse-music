import { useEffect, useState } from 'react';

export type CamLevel = 1 | 2 | 3 | 4 | 5 | 6;

export interface EqRingTone {
  main: string;
  glow: string;
  shadow: string;
}

export interface EqRingColors {
  active: EqRingTone;
  /** null means use the level's native passive bezel (silver on L1, deep blue on L2–L5, glossy white on L6) */
  passive: EqRingTone | null;
  activePos?: number;
  passivePos?: number;
}

export interface EqRingSwatch extends EqRingTone {
  id: 'gold' | 'turquoise';
  label: string;
  tubePos: number;
}

export const EQ_RING_SWATCHES: EqRingSwatch[] = [
  {
    id: 'gold',
    label: 'Altın',
    main: '#D4AF37',
    glow: '#FDE68A',
    shadow: 'rgba(212, 175, 55, 0.35)',
    tubePos: 0.2,
  },
  {
    id: 'turquoise',
    label: 'Turkuaz',
    main: '#06B6D4',
    glow: '#67E8F9',
    shadow: 'rgba(6, 182, 212, 0.35)',
    tubePos: 0.58,
  },
];

export const DEFAULT_EQ_RING_COLORS: EqRingColors = {
  active: {
    main: '#06B6D4',
    glow: '#67E8F9',
    shadow: 'rgba(6, 182, 212, 0.35)',
  },
  passive: null,
  activePos: 0.58,
  passivePos: 0.72,
};

const STORAGE_KEY = 'sp_music_cam_level';
const CHANGE_EVENT = 'sp-cam-level-change';
const RING_STORAGE_KEY = 'sp_music_eq_ring_colors';
const RING_CHANGE_EVENT = 'sp-eq-ring-change';

function normalizeLevel(raw: unknown): CamLevel {
  const n = Number(raw);
  if (n === 1 || n === 2 || n === 3 || n === 4 || n === 5 || n === 6) return n;
  return 2;
}

function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return [r, g, b];
    }
  }
  return [6, 182, 212];
}

export function deriveRingToneFromHex(hex: string): EqRingTone {
  const upper = hex.toUpperCase();
  const preset = EQ_RING_SWATCHES.find((s) => s.main.toUpperCase() === upper);
  if (preset) {
    return { main: preset.main, glow: preset.glow, shadow: preset.shadow };
  }
  const [r, g, b] = hexToRgbTuple(hex);
  const mix = (c: number) => Math.min(255, Math.round(c + (255 - c) * 0.52));
  const toHex = (c: number) => c.toString(16).padStart(2, '0');
  const glow = `#${toHex(mix(r))}${toHex(mix(g))}${toHex(mix(b))}`;
  return {
    main: hex,
    glow,
    shadow: `rgba(${r}, ${g}, ${b}, 0.35)`,
  };
}

export function applyCamLevelToDocument(level: CamLevel): void {
  if (typeof document === 'undefined') return;
  const normalized = normalizeLevel(level);
  const root = document.documentElement;
  root.style.setProperty('--sp-cam-lvl', '1');
  root.dataset.eqCamLevel = String(normalized);
  root.dataset.camLevel = String(normalized);
}

export function applyEqRingColorsToDocument(colors: EqRingColors): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.style.setProperty('--eq-ring-active', colors.active.main);
  root.style.setProperty('--eq-ring-active-glow', colors.active.glow);
  root.style.setProperty('--eq-ring-active-shadow', colors.active.shadow);

  if (colors.passive) {
    root.style.setProperty('--eq-ring-passive', colors.passive.main);
    root.style.setProperty('--eq-ring-passive-glow', colors.passive.glow);
    root.style.setProperty('--eq-ring-passive-shadow', colors.passive.shadow);
  } else {
    root.style.removeProperty('--eq-ring-passive');
    root.style.removeProperty('--eq-ring-passive-glow');
    root.style.removeProperty('--eq-ring-passive-shadow');
  }
}

export function loadCamLevel(): CamLevel {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return 2;
    return normalizeLevel(raw);
  } catch {
    return 2;
  }
}

export function saveCamLevel(level: CamLevel): void {
  const normalized = normalizeLevel(level);
  applyCamLevelToDocument(normalized);
  try {
    localStorage.setItem(STORAGE_KEY, String(normalized));
  } catch {
    // ignore storage errors
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<CamLevel>(CHANGE_EVENT, { detail: normalized }));
  }
}

function isValidTone(raw: unknown): raw is EqRingTone {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Partial<EqRingTone>;
  return (
    typeof obj.main === 'string' &&
    obj.main.startsWith('#') &&
    typeof obj.glow === 'string' &&
    typeof obj.shadow === 'string'
  );
}

function normalizePos(raw: unknown, fallback: number): number {
  return typeof raw === 'number' && Number.isFinite(raw)
    ? Math.min(1, Math.max(0, raw))
    : fallback;
}

export function loadEqRingColors(): EqRingColors {
  try {
    const raw = localStorage.getItem(RING_STORAGE_KEY);
    if (!raw) return DEFAULT_EQ_RING_COLORS;
    const parsed = JSON.parse(raw) as Partial<EqRingColors>;
    return {
      active: isValidTone(parsed.active) ? parsed.active : DEFAULT_EQ_RING_COLORS.active,
      passive: parsed.passive === null ? null : isValidTone(parsed.passive) ? parsed.passive : null,
      activePos: normalizePos(parsed.activePos, 0.58),
      passivePos: normalizePos(parsed.passivePos, 0.72),
    };
  } catch {
    return DEFAULT_EQ_RING_COLORS;
  }
}

export function saveEqRingColors(colors: EqRingColors): void {
  applyEqRingColorsToDocument(colors);
  try {
    localStorage.setItem(RING_STORAGE_KEY, JSON.stringify(colors));
  } catch {
    // ignore storage errors
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<EqRingColors>(RING_CHANGE_EVENT, { detail: colors }));
  }
}

export function useCamLevel(): [CamLevel, (next: CamLevel) => void] {
  const [level, setLevel] = useState<CamLevel>(() => loadCamLevel());

  useEffect(() => {
    applyCamLevelToDocument(level);
  }, [level]);

  useEffect(() => {
    const onChange = (e: Event) => {
      const custom = e as CustomEvent<CamLevel>;
      const next = normalizeLevel(custom.detail ?? loadCamLevel());
      setLevel(next);
      applyCamLevelToDocument(next);
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        const next = normalizeLevel(e.newValue);
        setLevel(next);
        applyCamLevelToDocument(next);
      }
    };
    window.addEventListener(CHANGE_EVENT, onChange);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(CHANGE_EVENT, onChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const update = (next: CamLevel) => {
    const normalized = normalizeLevel(next);
    setLevel(normalized);
    saveCamLevel(normalized);
  };

  return [level, update];
}

export function useEqRingColors(): [EqRingColors, (next: EqRingColors) => void] {
  const [colors, setColors] = useState<EqRingColors>(() => loadEqRingColors());

  useEffect(() => {
    applyEqRingColorsToDocument(colors);
  }, [colors]);

  useEffect(() => {
    const onChange = (e: Event) => {
      const custom = e as CustomEvent<EqRingColors>;
      const next = custom.detail ?? loadEqRingColors();
      setColors(next);
      applyEqRingColorsToDocument(next);
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === RING_STORAGE_KEY) {
        const next = loadEqRingColors();
        setColors(next);
        applyEqRingColorsToDocument(next);
      }
    };
    window.addEventListener(RING_CHANGE_EVENT, onChange);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(RING_CHANGE_EVENT, onChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const update = (next: EqRingColors) => {
    setColors(next);
    saveEqRingColors(next);
  };

  return [colors, update];
}
