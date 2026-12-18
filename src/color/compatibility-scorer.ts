// ============================================
// Weighted color compatibility scoring per occasion
// ============================================

import { type FixedTipCode, renderTip } from '../i18n.js';
import type { Occasion } from '../style/style-rules.js';
import { type ColorAnalysis, analyzeColor, wheelDistance } from './color-wheel.js';
import {
  type ContrastResult,
  analogousHarmony,
  contrastOfComplements,
  contrastOfExtension,
  contrastOfHue,
  contrastOfLightDark,
  contrastOfSaturation,
  contrastOfWarmCool,
  monochromaticHarmony,
  neutralPairing,
  simultaneousContrastWithSkin,
} from './itten-contrasts.js';

export type ContrastKey =
  | 'hue'
  | 'lightDark'
  | 'warmCool'
  | 'complementary'
  | 'saturation'
  | 'extension'
  | 'monochromatic'
  | 'analogous'
  | 'neutral';

export type ColorWeights = Record<ContrastKey, number>;

export type HarmonyType =
  | 'neutral'
  | 'neutral-accent'
  | 'monochromatic'
  | 'analogous'
  | 'complementary'
  | 'triadic'
  | 'mixed';

export type Grade = 'A' | 'B' | 'C' | 'D' | 'F';

export type ColorInput = string | ColorAnalysis;

export interface ColorScoreOptions {
  /** Skin tone (hex or analysis) for Albers' simultaneous contrast bonus */
  skinTone?: ColorInput;
}

/**
 * Components that only describe a relationship when it exists (score 0 = "not this harmony").
 * They are left out of the weighted average when they don't apply, so a pair isn't
 * punished for not being, say, monochromatic.
 */
const CONDITIONAL_KEYS: ReadonlySet<ContrastKey> = new Set([
  'complementary',
  'monochromatic',
  'analogous',
  'neutral',
]);

// prettier-ignore
export const OCCASION_WEIGHTS: Record<Occasion, ColorWeights> = {
  //              hue   lightDark warmCool complementary saturation extension monochromatic analogous neutral
  WORK:          { hue: 0.04, lightDark: 0.20, warmCool: 0.05, complementary: 0.02, saturation: 0.15, extension: 0.10, monochromatic: 0.06, analogous: 0.08, neutral: 0.30 },
  INTERVIEW:     { hue: 0.04, lightDark: 0.22, warmCool: 0.05, complementary: 0.01, saturation: 0.16, extension: 0.10, monochromatic: 0.06, analogous: 0.06, neutral: 0.30 },
  DAILY:         { hue: 0.12, lightDark: 0.12, warmCool: 0.11, complementary: 0.10, saturation: 0.11, extension: 0.11, monochromatic: 0.10, analogous: 0.11, neutral: 0.12 },
  CASUAL_OUTING: { hue: 0.14, lightDark: 0.11, warmCool: 0.11, complementary: 0.12, saturation: 0.11, extension: 0.10, monochromatic: 0.08, analogous: 0.13, neutral: 0.10 },
  DATE:          { hue: 0.16, lightDark: 0.10, warmCool: 0.15, complementary: 0.15, saturation: 0.10, extension: 0.10, monochromatic: 0.06, analogous: 0.10, neutral: 0.08 },
  PARTY:         { hue: 0.20, lightDark: 0.10, warmCool: 0.10, complementary: 0.20, saturation: 0.10, extension: 0.10, monochromatic: 0.05, analogous: 0.10, neutral: 0.05 },
  WEDDING:       { hue: 0.06, lightDark: 0.12, warmCool: 0.08, complementary: 0.04, saturation: 0.18, extension: 0.12, monochromatic: 0.16, analogous: 0.08, neutral: 0.16 },
  TRAVEL:        { hue: 0.07, lightDark: 0.12, warmCool: 0.08, complementary: 0.05, saturation: 0.12, extension: 0.10, monochromatic: 0.08, analogous: 0.16, neutral: 0.22 },
  GYM:           { hue: 0.18, lightDark: 0.10, warmCool: 0.08, complementary: 0.18, saturation: 0.10, extension: 0.08, monochromatic: 0.16, analogous: 0.07, neutral: 0.05 },
};

export const HARMONY_BONUSES: Record<Occasion, Partial<Record<HarmonyType, number>>> = {
  WORK: { neutral: 0.12, 'neutral-accent': 0.1, monochromatic: 0.05 },
  INTERVIEW: { neutral: 0.15, 'neutral-accent': 0.1 },
  DAILY: { 'neutral-accent': 0.08, analogous: 0.08, neutral: 0.05, monochromatic: 0.05 },
  CASUAL_OUTING: { analogous: 0.08, 'neutral-accent': 0.08, complementary: 0.03 },
  DATE: { complementary: 0.08, analogous: 0.06, 'neutral-accent': 0.06 },
  PARTY: { complementary: 0.1, triadic: 0.06, analogous: 0.04 },
  WEDDING: { monochromatic: 0.1, 'neutral-accent': 0.08, analogous: 0.06 },
  TRAVEL: { neutral: 0.1, 'neutral-accent': 0.08, analogous: 0.06 },
  GYM: { complementary: 0.08, monochromatic: 0.06, triadic: 0.05 },
};

const FORMAL_OCCASIONS: ReadonlySet<Occasion> = new Set(['WORK', 'INTERVIEW', 'WEDDING']);

export const HARMONY_LABELS_AR: Record<HarmonyType, string> = {
  neutral: 'تنسيق محايد',
  'neutral-accent': 'محايد مع لون مميز',
  monochromatic: 'تنسيق أحادي اللون',
  analogous: 'ألوان متجاورة',
  complementary: 'ألوان متكاملة',
  triadic: 'تنسيق ثلاثي',
  mixed: 'ألوان متنوعة',
};

const HARMONY_PRIORITY: readonly HarmonyType[] = [
  'neutral',
  'neutral-accent',
  'monochromatic',
  'analogous',
  'complementary',
  'triadic',
  'mixed',
];

const round3 = (n: number): number => Math.round(n * 1000) / 1000;
const clamp01 = (n: number): number => Math.min(1, Math.max(0, n));

export function toColorAnalysis(input: ColorInput): ColorAnalysis {
  return typeof input === 'string' ? analyzeColor(input) : input;
}

export function gradeScore(score: number): Grade {
  if (score >= 0.85) return 'A';
  if (score >= 0.7) return 'B';
  if (score >= 0.55) return 'C';
  if (score >= 0.4) return 'D';
  return 'F';
}

/** Priority: neutral > neutral-accent > monochromatic > analogous > complementary > triadic > mixed */
export function identifyHarmony(a: ColorAnalysis, b: ColorAnalysis): HarmonyType {
  if (a.isNeutral && b.isNeutral) return 'neutral';
  if (a.isNeutral || b.isNeutral) return 'neutral-accent';
  const dist = wheelDistance(a.huePosition, b.huePosition);
  if (dist === 0) return 'monochromatic';
  if (dist <= 3) return 'analogous';
  if (dist >= 5) return 'complementary';
  if (dist === 4) return 'triadic';
  return 'mixed';
}

export interface ColorPairScore {
  score: number;
  grade: Grade;
  harmony: HarmonyType;
  contrasts: Record<ContrastKey, ContrastResult>;
  /** Weighted contrast score before bonus/penalties */
  baseScore: number;
  bonus: number;
  skinBonus: number;
  penalty: number;
  /** Arabic reasons for each penalty applied */
  penalties: string[];
}

export function scoreColorPair(
  aInput: ColorInput,
  bInput: ColorInput,
  occasion: Occasion,
  options: ColorScoreOptions = {},
): ColorPairScore {
  const a = toColorAnalysis(aInput);
  const b = toColorAnalysis(bInput);

  // 1. All contrast scores
  const contrasts: Record<ContrastKey, ContrastResult> = {
    hue: contrastOfHue(a, b),
    lightDark: contrastOfLightDark(a, b),
    warmCool: contrastOfWarmCool(a, b),
    complementary: contrastOfComplements(a, b),
    saturation: contrastOfSaturation(a, b),
    extension: contrastOfExtension(a, b),
    monochromatic: monochromaticHarmony(a, b),
    analogous: analogousHarmony(a, b),
    neutral: neutralPairing(a, b),
  };

  // 2. Harmony type
  const harmony = identifyHarmony(a, b);

  // 3. Weighted average over the applicable components
  const weights = OCCASION_WEIGHTS[occasion];
  let weighted = 0;
  let totalWeight = 0;
  for (const key of Object.keys(weights) as ContrastKey[]) {
    const score = contrasts[key].score;
    if (CONDITIONAL_KEYS.has(key) && score === 0) continue;
    weighted += weights[key] * score;
    totalWeight += weights[key];
  }
  const baseScore = totalWeight > 0 ? weighted / totalWeight : 0;

  // 4. Harmony bonus
  const bonus = HARMONY_BONUSES[occasion][harmony] ?? 0;

  // Optional Albers simultaneous contrast against skin tone
  let skinBonus = 0;
  if (options.skinTone !== undefined) {
    const skin = toColorAnalysis(options.skinTone);
    const avg =
      (simultaneousContrastWithSkin(a, skin).score + simultaneousContrastWithSkin(b, skin).score) / 2;
    skinBonus = (avg - 0.6) * 0.1;
  }

  // 5. Penalties
  let penalty = 0;
  const penalties: string[] = [];
  const bothVivid =
    !a.isNeutral && !b.isNeutral && a.saturation === 'vivid' && b.saturation === 'vivid';
  if (bothVivid && FORMAL_OCCASIONS.has(occasion)) {
    penalty += 0.15;
    penalties.push('لونان صارخان معاً لا يناسبان المناسبات الرسمية');
  }
  const dist = wheelDistance(a.huePosition, b.huePosition);
  if (bothVivid && a.temperature === 'warm' && b.temperature === 'warm' && dist >= 1 && dist <= 2) {
    penalty += 0.1;
    penalties.push('لونان دافئان صارخان ومتقاربان يتصادمان بصرياً');
  }

  // 6. Final score + grade
  const score = round3(clamp01(baseScore + bonus + skinBonus - penalty));
  return {
    score,
    grade: gradeScore(score),
    harmony,
    contrasts,
    baseScore: round3(baseScore),
    bonus,
    skinBonus: round3(skinBonus),
    penalty: round3(penalty),
    penalties,
  };
}

/**
 * Overall outfit harmony: all neutral → neutral; one colored piece among neutrals →
 * neutral-accent; >3 hues → mixed; otherwise the most common relationship between the
 * colored pieces (ties broken by HARMONY_PRIORITY).
 */
function outfitHarmony(colors: ColorAnalysis[], nonNeutralCount: number): HarmonyType {
  const chromatic = colors.filter((c) => !c.isNeutral);
  if (chromatic.length === 0) return 'neutral';
  if (nonNeutralCount > 3) return 'mixed';
  if (chromatic.length === 1) return 'neutral-accent';
  const counts = new Map<HarmonyType, number>();
  for (let i = 0; i < chromatic.length; i++) {
    for (let j = i + 1; j < chromatic.length; j++) {
      const h = identifyHarmony(chromatic[i], chromatic[j]);
      counts.set(h, (counts.get(h) ?? 0) + 1);
    }
  }
  return [...HARMONY_PRIORITY].sort((x, y) => (counts.get(y) ?? 0) - (counts.get(x) ?? 0))[0];
}

export interface OutfitColorScore {
  score: number;
  grade: Grade;
  harmony: HarmonyType;
  pairs: ColorPairScore[];
  /** Number of distinct non-neutral hues (by wheel position) */
  nonNeutralCount: number;
  penalty: number;
  /** Arabic styling tips */
  tips: string[];
  /** Language-independent form of `tips`, for `renderTip()` */
  tipCodes: FixedTipCode[];
}

export function scoreOutfitColors(
  items: ColorInput[],
  occasion: Occasion,
  options: ColorScoreOptions = {},
): OutfitColorScore {
  const colors = items.map(toColorAnalysis);

  if (colors.length === 0) {
    return {
      score: 0,
      grade: 'F',
      harmony: 'mixed',
      pairs: [],
      nonNeutralCount: 0,
      penalty: 0,
      tips: [renderTip('noItems', 'ar')],
      tipCodes: ['noItems'],
    };
  }

  const nonNeutralCount = new Set(colors.filter((c) => !c.isNeutral).map((c) => c.huePosition)).size;
  const neutralCount = colors.filter((c) => c.isNeutral).length;

  if (colors.length === 1) {
    const only = colors[0];
    return {
      score: 0.7,
      grade: gradeScore(0.7),
      harmony: only.isNeutral ? 'neutral' : 'monochromatic',
      pairs: [],
      nonNeutralCount,
      penalty: 0,
      tips: [renderTip('singleItem', 'ar')],
      tipCodes: ['singleItem'],
    };
  }

  const pairs: ColorPairScore[] = [];
  for (let i = 0; i < colors.length; i++) {
    for (let j = i + 1; j < colors.length; j++) {
      pairs.push(scoreColorPair(colors[i], colors[j], occasion, options));
    }
  }
  const average = pairs.reduce((sum, p) => sum + p.score, 0) / pairs.length;

  const tipCodes: FixedTipCode[] = [];
  let penalty = 0;
  if (nonNeutralCount > 3) {
    penalty = 0.1 * (nonNeutralCount - 3);
    tipCodes.push('tooManyColors');
  }
  if (neutralCount === 0) {
    tipCodes.push('addNeutral');
  }
  if (neutralCount === colors.length && occasion !== 'WORK' && occasion !== 'INTERVIEW') {
    tipCodes.push('allNeutral');
  }

  const harmony = outfitHarmony(colors, nonNeutralCount);

  const score = round3(clamp01(average - penalty));
  return {
    score,
    grade: gradeScore(score),
    harmony,
    pairs,
    nonNeutralCount,
    penalty: round3(penalty),
    tips: tipCodes.map((c) => renderTip(c, 'ar')),
    tipCodes,
  };
}
