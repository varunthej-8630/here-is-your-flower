import * as THREE from 'three';

export type ThemeId = 'crimson' | 'blush' | 'sapphire' | 'champagne';

export interface RoseTheme {
  id: ThemeId;
  label: string;
  swatch: string;
  bgHex: string;
  accentHex: string;
  accentSoftHex: string;
  mintHex: string;
  core: THREE.Color;
  mid: THREE.Color;
  tip: THREE.Color;
  bud: THREE.Color;
  foliage: THREE.Color;
  glow: THREE.Color;
  emberPrimary: THREE.Color;
  emberSecondary: THREE.Color;
  starTint: THREE.Color;
  bloomStrength: number;
}

export const THEMES: Record<ThemeId, RoseTheme> = {
  crimson: {
    id: 'crimson',
    label: 'Crimson & Gold',
    swatch: 'linear-gradient(135deg, #b91c3b, #f5c878)',
    bgHex: '#070306',
    accentHex: '#f05270',
    accentSoftHex: '#ffdca8',
    mintHex: '#5eead4',
    core: new THREE.Color('#5a071c'),
    mid: new THREE.Color('#c81d45'),
    tip: new THREE.Color('#ffcf87'),
    bud: new THREE.Color('#e11d48'),
    foliage: new THREE.Color('#14b886'),
    glow: new THREE.Color('#ffb86c'),
    emberPrimary: new THREE.Color('#ffd37d'),
    emberSecondary: new THREE.Color('#ff5e84'),
    starTint: new THREE.Color('#ffe8d6'),
    bloomStrength: 0.28,
  },
  blush: {
    id: 'blush',
    label: 'Blush & Ruby',
    swatch: 'linear-gradient(135deg, #db2777, #fbcfe8)',
    bgHex: '#060308',
    accentHex: '#ff4f8b',
    accentSoftHex: '#ffc2d9',
    mintHex: '#63e6b4',
    core: new THREE.Color('#700f34'),
    mid: new THREE.Color('#df447d'),
    tip: new THREE.Color('#ffe0ec'),
    bud: new THREE.Color('#f74799'),
    foliage: new THREE.Color('#10b981'),
    glow: new THREE.Color('#ff8bb5'),
    emberPrimary: new THREE.Color('#ff9ec4'),
    emberSecondary: new THREE.Color('#ffe4ef'),
    starTint: new THREE.Color('#ffdceb'),
    bloomStrength: 0.25,
  },
  sapphire: {
    id: 'sapphire',
    label: 'Sapphire Galaxy',
    swatch: 'linear-gradient(135deg, #2563eb, #c084fc)',
    bgHex: '#03050d',
    accentHex: '#60a5fa',
    accentSoftHex: '#ddd6fe',
    mintHex: '#5eead4',
    core: new THREE.Color('#171859'),
    mid: new THREE.Color('#3b6cf6'),
    tip: new THREE.Color('#d8b4fe'),
    bud: new THREE.Color('#6366f1'),
    foliage: new THREE.Color('#14b8a6'),
    glow: new THREE.Color('#7dd3fc'),
    emberPrimary: new THREE.Color('#93c5fd'),
    emberSecondary: new THREE.Color('#e879f9'),
    starTint: new THREE.Color('#dbeafe'),
    bloomStrength: 0.30,
  },
  champagne: {
    id: 'champagne',
    label: 'Champagne Pearl',
    swatch: 'linear-gradient(135deg, #d97757, #fef3c7)',
    bgHex: '#080605',
    accentHex: '#f4b183',
    accentSoftHex: '#fef3c7',
    mintHex: '#6ee7b7',
    core: new THREE.Color('#6b2d2c'),
    mid: new THREE.Color('#d98a73'),
    tip: new THREE.Color('#fff5db'),
    bud: new THREE.Color('#e89984'),
    foliage: new THREE.Color('#22a07b'),
    glow: new THREE.Color('#fde68a'),
    emberPrimary: new THREE.Color('#fde68a'),
    emberSecondary: new THREE.Color('#fbcfe8'),
    starTint: new THREE.Color('#fef3c7'),
    bloomStrength: 0.24,
  },
};

export const THEME_ORDER: ThemeId[] = ['crimson', 'blush', 'sapphire', 'champagne'];

const INTRO_STOPS: Array<{ time: number; id: ThemeId }> = [
  { time: 0.0, id: 'crimson' },
  { time: 7.5, id: 'crimson' },
  { time: 11.0, id: 'blush' },
  { time: 15.0, id: 'sapphire' },
  { time: 19.0, id: 'champagne' },
  { time: 22.5, id: 'crimson' },
  { time: 41.0, id: 'crimson' },
];

const _bgA = new THREE.Color();
const _bgB = new THREE.Color();

export function sampleIntroTheme(t: number, out: RoseTheme): RoseTheme {
  let seg = 0;
  for (let i = 0; i < INTRO_STOPS.length - 1; i++) {
    if (t >= INTRO_STOPS[i].time) seg = i;
  }
  const s0 = INTRO_STOPS[seg];
  const s1 = INTRO_STOPS[Math.min(INTRO_STOPS.length - 1, seg + 1)];
  const a = THEMES[s0.id];
  const b = THEMES[s1.id];
  const raw = s1.time > s0.time ? Math.min(1, Math.max(0, (t - s0.time) / (s1.time - s0.time))) : 0;
  const k = raw * raw * (3 - 2 * raw);

  out.id = k < 0.5 ? a.id : b.id;
  out.label = k < 0.5 ? a.label : b.label;
  out.core.copy(a.core).lerp(b.core, k);
  out.mid.copy(a.mid).lerp(b.mid, k);
  out.tip.copy(a.tip).lerp(b.tip, k);
  out.bud.copy(a.bud).lerp(b.bud, k);
  out.foliage.copy(a.foliage).lerp(b.foliage, k);
  out.glow.copy(a.glow).lerp(b.glow, k);
  out.emberPrimary.copy(a.emberPrimary).lerp(b.emberPrimary, k);
  out.emberSecondary.copy(a.emberSecondary).lerp(b.emberSecondary, k);
  out.starTint.copy(a.starTint).lerp(b.starTint, k);
  out.bloomStrength = a.bloomStrength + (b.bloomStrength - a.bloomStrength) * k;

  _bgA.set(a.bgHex);
  _bgB.set(b.bgHex);
  _bgA.lerp(_bgB, k);
  out.bgHex = '#' + _bgA.getHexString();
  return out;
}
