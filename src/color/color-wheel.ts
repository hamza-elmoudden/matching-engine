// ============================================
// Itten's 12-step color wheel + color analysis
// ============================================

export interface HslColor {
  /** Hue in degrees, 0-360 */
  h: number;
  /** Saturation, 0-100 */
  s: number;
  /** Lightness, 0-100 */
  l: number;
}

export type Temperature = 'warm' | 'cool';
export type ColorValue = 'light' | 'medium' | 'dark';
export type SaturationLevel = 'vivid' | 'muted' | 'neutral';

export type FashionNeutralName =
  | 'black'
  | 'white'
  | 'gray'
  | 'navy'
  | 'beige'
  | 'camel'
  | 'brown'
  | 'cream'
  | 'khaki'
  | 'olive'
  | 'charcoal';

export interface ColorAnalysis {
  hex: string;
  hsl: HslColor;
  /** 0-11 on the Itten wheel */
  huePosition: number;
  /** Arabic name: the wheel hue for chromatic colors, the neutral's name for neutrals */
  hueName: string;
  temperature: Temperature;
  value: ColorValue;
  saturation: SaturationLevel;
  isNeutral: boolean;
  /** Set when the color is recognised as a fashion neutral */
  neutralName?: FashionNeutralName;
}

export interface IttenHue {
  position: number;
  name: string;
  nameAr: string;
  hue: number;
  temperature: Temperature;
}

export const ITTEN_WHEEL: readonly IttenHue[] = [
  { position: 0, name: 'Yellow', nameAr: 'أصفر', hue: 60, temperature: 'warm' },
  { position: 1, name: 'Yellow-Orange', nameAr: 'أصفر برتقالي', hue: 45, temperature: 'warm' },
  { position: 2, name: 'Orange', nameAr: 'برتقالي', hue: 30, temperature: 'warm' },
  { position: 3, name: 'Red-Orange', nameAr: 'أحمر برتقالي', hue: 15, temperature: 'warm' },
  { position: 4, name: 'Red', nameAr: 'أحمر', hue: 0, temperature: 'warm' },
  { position: 5, name: 'Red-Violet', nameAr: 'أحمر بنفسجي', hue: 330, temperature: 'cool' },
  { position: 6, name: 'Violet', nameAr: 'بنفسجي', hue: 300, temperature: 'cool' },
  { position: 7, name: 'Blue-Violet', nameAr: 'أزرق بنفسجي', hue: 270, temperature: 'cool' },
  { position: 8, name: 'Blue', nameAr: 'أزرق', hue: 240, temperature: 'cool' },
  { position: 9, name: 'Blue-Green', nameAr: 'أزرق أخضر', hue: 180, temperature: 'cool' },
  { position: 10, name: 'Green', nameAr: 'أخضر', hue: 120, temperature: 'cool' },
  { position: 11, name: 'Yellow-Green', nameAr: 'أصفر أخضر', hue: 90, temperature: 'warm' },
];

export interface FashionNeutral {
  name: FashionNeutralName;
  nameAr: string;
  hex: string;
  hsl: HslColor;
  temperature: Temperature;
}

const NEUTRAL_DEFS: ReadonlyArray<[FashionNeutralName, string, string, Temperature]> = [
  ['black', 'أسود', '#000000', 'cool'],
  ['white', 'أبيض', '#FFFFFF', 'cool'],
  ['gray', 'رمادي', '#808080', 'cool'],
  ['navy', 'كحلي', '#000080', 'cool'],
  ['beige', 'بيج', '#F5F5DC', 'warm'],
  ['camel', 'جملي', '#C19A6B', 'warm'],
  ['brown', 'بني', '#6F4E37', 'warm'],
  ['cream', 'كريمي', '#FFFDD0', 'warm'],
  ['khaki', 'كاكي', '#C3B091', 'warm'],
  ['olive', 'زيتوني', '#808000', 'warm'],
  ['charcoal', 'فحمي', '#36454F', 'cool'],
];

const round1 = (n: number): number => Math.round(n * 10) / 10;

/** Normalises "#abc", "abc", "#AABBCC" → "#AABBCC". Throws on invalid input. */
export function normalizeHex(hex: string): string {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) {
    throw new Error(`Invalid hex color: "${hex}"`);
  }
  let value = match[1];
  if (value.length === 3) {
    value = value
      .split('')
      .map((c) => c + c)
      .join('');
  }
  return `#${value.toUpperCase()}`;
}

export function hexToHsl(hex: string): HslColor {
  const n = normalizeHex(hex);
  const r = parseInt(n.slice(1, 3), 16) / 255;
  const g = parseInt(n.slice(3, 5), 16) / 255;
  const b = parseInt(n.slice(5, 7), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;

  let h = 0;
  let s = 0;
  if (d !== 0) {
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }

  return { h: round1(h) % 360, s: round1(s * 100), l: round1(l * 100) };
}

export const FASHION_NEUTRALS: readonly FashionNeutral[] = NEUTRAL_DEFS.map(
  ([name, nameAr, hex, temperature]) => ({ name, nameAr, hex, hsl: hexToHsl(hex), temperature }),
);

/** Angular distance between two hues, 0-180° */
export function hueDistance(h1: number, h2: number): number {
  const d = Math.abs(h1 - h2) % 360;
  return d > 180 ? 360 - d : d;
}

/** Shortest path between two Itten wheel positions, 0-6 */
export function wheelDistance(pos1: number, pos2: number): number {
  const d = (((pos1 - pos2) % 12) + 12) % 12;
  return Math.min(d, 12 - d);
}

/** Nearest Itten wheel position for an HSL color */
export function mapToIttenPosition(hsl: HslColor): number {
  let best = ITTEN_WHEEL[0];
  let bestDist = Infinity;
  for (const slot of ITTEN_WHEEL) {
    const dist = hueDistance(hsl.h, slot.hue);
    if (dist < bestDist) {
      bestDist = dist;
      best = slot;
    }
  }
  return best.position;
}

const inRange = (n: number, min: number, max: number): boolean => n >= min && n <= max;

/**
 * Detects fashion neutrals. A color is neutral if saturation < 15%, lightness > 92%,
 * lightness < 8%, it is a known neutral hex, or it falls in a neutral "family"
 * (dark navy, olive, earth tones: beige/khaki/camel/brown, cream, near-gray tints).
 */
export function detectNeutral(hex: string): FashionNeutralName | undefined {
  const normalized = normalizeHex(hex);
  const exact = FASHION_NEUTRALS.find((n) => n.hex === normalized);
  if (exact) return exact.name;

  const { h, s, l } = hexToHsl(normalized);

  if (l < 8) return 'black';
  if (l > 92) return 'white';

  // Achromatic, plus very pale / very dark low-saturation tints (e.g. light gray with a blue cast)
  if (s < 15 || (s < 20 && (l > 75 || l < 25))) {
    if (l < 15) return 'black';
    if (l < 35) return 'charcoal';
    return 'gray';
  }

  if (inRange(h, 200, 260) && l <= 30) return 'navy';
  if (inRange(h, 45, 80) && inRange(l, 12, 40)) return 'olive';
  if (inRange(h, 30, 65) && l >= 85) return 'cream';
  if (inRange(h, 15, 55) && s <= 65 && l >= 12 && l < 85) {
    if (l >= 70) return 'beige';
    if (l >= 55) return 'khaki';
    if (l >= 45) return 'camel';
    return 'brown';
  }
  if (inRange(h, 10, 45) && l < 35 && s <= 80) return 'brown';

  return undefined;
}

/**
 * Perceived colorfulness (HSL chroma, 0-100). Used instead of raw HSL saturation so
 * pastels (high S, high L) read as muted rather than vivid.
 */
export function chroma(hsl: HslColor): number {
  return hsl.s * (1 - Math.abs((2 * hsl.l) / 100 - 1));
}

export function analyzeColor(hex: string): ColorAnalysis {
  const normalized = normalizeHex(hex);
  const hsl = hexToHsl(normalized);
  const huePosition = mapToIttenPosition(hsl);
  const wheelSlot = ITTEN_WHEEL[huePosition];
  const neutralName = detectNeutral(normalized);
  const neutral = neutralName ? FASHION_NEUTRALS.find((n) => n.name === neutralName) : undefined;
  const isNeutral = neutral !== undefined;

  const value: ColorValue = hsl.l < 35 ? 'dark' : hsl.l > 65 ? 'light' : 'medium';
  const saturation: SaturationLevel = isNeutral ? 'neutral' : chroma(hsl) >= 40 ? 'vivid' : 'muted';

  return {
    hex: normalized,
    hsl,
    huePosition,
    hueName: neutral ? neutral.nameAr : wheelSlot.nameAr,
    temperature: neutral ? neutral.temperature : wheelSlot.temperature,
    value,
    saturation,
    isNeutral,
    ...(neutral ? { neutralName: neutral.name } : {}),
  };
}
