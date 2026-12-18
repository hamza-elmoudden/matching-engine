// ============================================
// Non-color compatibility rules: formality, season, style, pattern, slots
// ============================================

export type ClothingCategory =
  | "TOP"
  | "BOTTOM"
  | "SHOES"
  | "OUTERWEAR"
  | "ACCESSORY"
  | "DRESS"
  | "BAG";

export type Occasion =
  | "DAILY"
  | "WORK"
  | "CASUAL_OUTING"
  | "DATE"
  | "PARTY"
  | "WEDDING"
  | "TRAVEL"
  | "GYM"
  | "INTERVIEW";

export type Season = "SPRING" | "SUMMER" | "FALL" | "WINTER" | "ALL_SEASON";

export type Formality =
  | "VERY_CASUAL"
  | "CASUAL"
  | "SMART_CASUAL"
  | "BUSINESS_CASUAL"
  | "FORMAL"
  | "BLACK_TIE";

export type StyleTag =
  | "CASUAL"
  | "FORMAL"
  | "STREETWEAR"
  | "MINIMALIST"
  | "CLASSIC"
  | "SPORTY"
  | "BOHEMIAN"
  | "ELEGANT";

export type PatternType =
  | "SOLID"
  | "STRIPES"
  | "PLAID"
  | "FLORAL"
  | "GEOMETRIC"
  | "ANIMAL"
  | "GRAPHIC"
  | "ABSTRACT";

export type SubCategory =
  // Tops
  | "T_SHIRT"
  | "POLO"
  | "DRESS_SHIRT"
  | "BLOUSE"
  | "HOODIE"
  | "SWEATER"
  | "TANK_TOP"
  | "CROP_TOP"
  | "HENLEY"
  | "TURTLENECK"
  // Bottoms
  | "JEANS"
  | "CHINOS"
  | "DRESS_PANTS"
  | "JOGGERS"
  | "SHORTS"
  | "CARGO_PANTS"
  | "SWEATPANTS"
  | "LEGGINGS"
  | "SKIRT"
  | "TRACK_PANTS"
  // Shoes
  | "SNEAKERS"
  | "DRESS_SHOES"
  | "LOAFERS"
  | "BOOTS"
  | "SANDALS"
  | "RUNNING_SHOES"
  | "SLIDES"
  | "HEELS"
  | "CHELSEA_BOOTS"
  | "OXFORD"
  // Outerwear
  | "BLAZER"
  | "BOMBER"
  | "DENIM_JACKET"
  | "LEATHER_JACKET"
  | "PARKA"
  | "CARDIGAN"
  | "WINDBREAKER"
  | "TRENCH_COAT"
  | "SPORT_JACKET"
  // General
  | "OTHER";

export interface WardrobeItem {
  id: string;
  category: ClothingCategory;
  /** enables hard blocks and affinity bonuses; items without one are never blocked */
  subcategory?: SubCategory;
  /** hex */
  mainColor: string;
  secondaryColors: string[];
  formality: Formality;
  styles: StyleTag[];
  seasons: Season[];
  patterns: PatternType[];
}

export const OCCASIONS: readonly Occasion[] = [
  "DAILY",
  "WORK",
  "CASUAL_OUTING",
  "DATE",
  "PARTY",
  "WEDDING",
  "TRAVEL",
  "GYM",
  "INTERVIEW",
];

// --------------------------------------------
// 1. Formality
// --------------------------------------------

export const FORMALITY_LEVELS: readonly Formality[] = [
  "VERY_CASUAL",
  "CASUAL",
  "SMART_CASUAL",
  "BUSINESS_CASUAL",
  "FORMAL",
  "BLACK_TIE",
];

export function formalityLevel(formality: Formality): number {
  return FORMALITY_LEVELS.indexOf(formality);
}

/** 1.0 for same level, 0.85 for one step; more than one step is penalised. */
export function formalityCompatibility(a: Formality, b: Formality): number {
  const diff = Math.abs(formalityLevel(a) - formalityLevel(b));
  return [1, 0.85, 0.5, 0.25][diff] ?? 0.1;
}

export interface FormalityRange {
  min: Formality;
  max: Formality;
  ideal: Formality;
}

const OCCASION_FORMALITY: Record<Occasion, FormalityRange> = {
  DAILY: { min: "VERY_CASUAL", max: "BUSINESS_CASUAL", ideal: "CASUAL" },
  WORK: { min: "SMART_CASUAL", max: "FORMAL", ideal: "BUSINESS_CASUAL" },
  CASUAL_OUTING: { min: "VERY_CASUAL", max: "SMART_CASUAL", ideal: "CASUAL" },
  DATE: { min: "CASUAL", max: "FORMAL", ideal: "SMART_CASUAL" },
  PARTY: { min: "CASUAL", max: "BLACK_TIE", ideal: "SMART_CASUAL" },
  WEDDING: { min: "BUSINESS_CASUAL", max: "BLACK_TIE", ideal: "FORMAL" },
  TRAVEL: { min: "VERY_CASUAL", max: "SMART_CASUAL", ideal: "CASUAL" },
  GYM: { min: "VERY_CASUAL", max: "CASUAL", ideal: "VERY_CASUAL" },
  INTERVIEW: { min: "BUSINESS_CASUAL", max: "BLACK_TIE", ideal: "FORMAL" },
};

export function occasionFormality(occasion: Occasion): FormalityRange {
  return OCCASION_FORMALITY[occasion];
}

/** How well a single item's formality suits the occasion, 0.1-1. */
export function occasionFormalityFit(
  formality: Formality,
  occasion: Occasion,
): number {
  const { min, max, ideal } = OCCASION_FORMALITY[occasion];
  const level = formalityLevel(formality);
  let score = 1 - 0.15 * Math.abs(level - formalityLevel(ideal));
  if (level < formalityLevel(min) || level > formalityLevel(max)) score -= 0.2;
  return Math.max(0.1, score);
}

/** Whether an item may be used for the occasion (range widened by `tolerance` steps). */
export function isFormalityAllowed(
  formality: Formality,
  occasion: Occasion,
  tolerance = 1,
): boolean {
  const { min, max } = OCCASION_FORMALITY[occasion];
  const level = formalityLevel(formality);
  return (
    level >= formalityLevel(min) - tolerance &&
    level <= formalityLevel(max) + tolerance
  );
}

// --------------------------------------------
// 2. Season
// --------------------------------------------

const ADJACENT_SEASONS = new Set([
  "SPRING|SUMMER",
  "SUMMER|SPRING",
  "FALL|WINTER",
  "WINTER|FALL",
]);
const OPPOSITE_SEASONS = new Set(["SUMMER|WINTER", "WINTER|SUMMER"]);

/**
 * exact = 1.0, ALL_SEASON = 1.0, adjacent (spring↔summer, fall↔winter) = 0.6,
 * opposite (summer↔winter) = 0.2, transitional (spring↔fall/winter, summer↔fall) = 0.4.
 */
export function seasonCompatibility(a: Season, b: Season): number {
  if (a === b || a === "ALL_SEASON" || b === "ALL_SEASON") return 1;
  const key = `${a}|${b}`;
  if (ADJACENT_SEASONS.has(key)) return 0.6;
  if (OPPOSITE_SEASONS.has(key)) return 0.2;
  return 0.4;
}

/** Best match between an item's seasons and the target season. Items with no seasons count as all-season. */
export function itemSeasonScore(seasons: Season[], target: Season): number {
  if (seasons.length === 0) return 1;
  return Math.max(...seasons.map((s) => seasonCompatibility(s, target)));
}

// --------------------------------------------
// 3. Style compatibility matrix
// --------------------------------------------

const STYLE_PAIRS: ReadonlyArray<[StyleTag, StyleTag, number]> = [
  ["CASUAL", "FORMAL", 0.3],
  ["CASUAL", "STREETWEAR", 0.8],
  ["CASUAL", "MINIMALIST", 0.7],
  ["CASUAL", "CLASSIC", 0.6],
  ["CASUAL", "SPORTY", 0.75],
  ["CASUAL", "BOHEMIAN", 0.7],
  ["CASUAL", "ELEGANT", 0.4],
  ["FORMAL", "STREETWEAR", 0.1],
  ["FORMAL", "MINIMALIST", 0.7],
  ["FORMAL", "CLASSIC", 0.85],
  ["FORMAL", "SPORTY", 0.1],
  ["FORMAL", "BOHEMIAN", 0.2],
  ["FORMAL", "ELEGANT", 0.9],
  ["STREETWEAR", "MINIMALIST", 0.6],
  ["STREETWEAR", "CLASSIC", 0.3],
  ["STREETWEAR", "SPORTY", 0.8],
  ["STREETWEAR", "BOHEMIAN", 0.4],
  ["STREETWEAR", "ELEGANT", 0.2],
  ["MINIMALIST", "CLASSIC", 0.8],
  ["MINIMALIST", "SPORTY", 0.5],
  ["MINIMALIST", "BOHEMIAN", 0.3],
  ["MINIMALIST", "ELEGANT", 0.8],
  ["CLASSIC", "SPORTY", 0.2],
  ["CLASSIC", "BOHEMIAN", 0.4],
  ["CLASSIC", "ELEGANT", 0.85],
  ["SPORTY", "BOHEMIAN", 0.2],
  ["SPORTY", "ELEGANT", 0.1],
  ["BOHEMIAN", "ELEGANT", 0.5],
];

const STYLE_MATRIX = new Map<string, number>();
for (const [a, b, score] of STYLE_PAIRS) {
  STYLE_MATRIX.set(`${a}|${b}`, score);
  STYLE_MATRIX.set(`${b}|${a}`, score);
}

export function styleTagCompatibility(a: StyleTag, b: StyleTag): number {
  if (a === b) return 1;
  return STYLE_MATRIX.get(`${a}|${b}`) ?? 0.5;
}

/** Best compatibility of a tag against a set of tags. */
export function bestStyleMatch(tags: StyleTag[], target: StyleTag): number {
  if (tags.length === 0) return 0.6;
  return Math.max(...tags.map((t) => styleTagCompatibility(t, target)));
}

/** For every tag on each side, take its best match on the other side, then average. */
export function styleCompatibility(a: StyleTag[], b: StyleTag[]): number {
  if (a.length === 0 || b.length === 0) return 0.6;
  const side = (from: StyleTag[], to: StyleTag[]): number =>
    from.reduce((sum, tag) => sum + bestStyleMatch(to, tag), 0) / from.length;
  return (side(a, b) + side(b, a)) / 2;
}

// --------------------------------------------
// 3.5 Subcategory hard blocks: never worn together
// --------------------------------------------

const INCOMPATIBLE_SUBCATEGORIES: ReadonlyArray<[SubCategory, SubCategory]> = [
  // Sporty bottoms + formal/classic shoes
  ["JOGGERS", "DRESS_SHOES"],
  ["JOGGERS", "LOAFERS"],
  ["JOGGERS", "OXFORD"],
  ["JOGGERS", "HEELS"],
  ["SWEATPANTS", "DRESS_SHOES"],
  ["SWEATPANTS", "LOAFERS"],
  ["SWEATPANTS", "OXFORD"],
  ["SWEATPANTS", "HEELS"],
  ["TRACK_PANTS", "DRESS_SHOES"],
  ["TRACK_PANTS", "LOAFERS"],
  ["TRACK_PANTS", "OXFORD"],
  ["TRACK_PANTS", "HEELS"],
  ["LEGGINGS", "DRESS_SHOES"],
  ["LEGGINGS", "OXFORD"],
  // Formal bottoms + sporty shoes
  ["DRESS_PANTS", "RUNNING_SHOES"],
  ["DRESS_PANTS", "SLIDES"],
  // Formal tops + sporty bottoms
  ["DRESS_SHIRT", "JOGGERS"],
  ["DRESS_SHIRT", "SWEATPANTS"],
  ["DRESS_SHIRT", "TRACK_PANTS"],
  ["BLOUSE", "JOGGERS"],
  ["BLOUSE", "SWEATPANTS"],
  ["TURTLENECK", "TRACK_PANTS"],
  // Sporty tops + formal bottoms/shoes
  ["HOODIE", "DRESS_PANTS"],
  ["HOODIE", "DRESS_SHOES"],
  ["HOODIE", "OXFORD"],
  ["TANK_TOP", "DRESS_PANTS"],
  ["TANK_TOP", "DRESS_SHOES"],
  ["TANK_TOP", "BLAZER"],
  // Outerwear clashes
  ["BLAZER", "JOGGERS"],
  ["BLAZER", "SWEATPANTS"],
  ["BLAZER", "RUNNING_SHOES"],
  ["BLAZER", "SLIDES"],
  ["TRENCH_COAT", "JOGGERS"],
  ["TRENCH_COAT", "RUNNING_SHOES"],
  ["SPORT_JACKET", "DRESS_PANTS"],
  ["WINDBREAKER", "DRESS_PANTS"],
  ["WINDBREAKER", "DRESS_SHOES"],
  // Sandals/slides limits
  ["SLIDES", "BLAZER"],
  ["SLIDES", "DRESS_SHIRT"],
  ["SLIDES", "TRENCH_COAT"],
  ["SANDALS", "DRESS_PANTS"],
  ["SANDALS", "BLAZER"],
];

const BLOCK_SET = new Set<string>();
for (const [a, b] of INCOMPATIBLE_SUBCATEGORIES) {
  BLOCK_SET.add(`${a}|${b}`);
  BLOCK_SET.add(`${b}|${a}`);
}

/** Whether two subcategories must never be in the same outfit. Unknown subcategories never block. */
export function isSubcategoryBlocked(
  a?: SubCategory,
  b?: SubCategory,
): boolean {
  if (!a || !b) return false;
  return BLOCK_SET.has(`${a}|${b}`);
}

/** The first blocked pair among the items, or null if all clear. */
export function findBlockedPair(
  items: WardrobeItem[],
): [WardrobeItem, WardrobeItem] | null {
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      if (isSubcategoryBlocked(items[i].subcategory, items[j].subcategory)) {
        return [items[i], items[j]];
      }
    }
  }
  return null;
}

// --------------------------------------------
// 3.6 Subcategory affinity: bonus for good combos
// --------------------------------------------

const MAX_AFFINITY_BONUS = 0.3;

const SUBCATEGORY_AFFINITY: ReadonlyArray<[SubCategory, SubCategory, number]> =
  [
    // Classic combos
    ["DRESS_SHIRT", "CHINOS", 0.2],
    ["DRESS_SHIRT", "DRESS_PANTS", 0.25],
    ["POLO", "CHINOS", 0.2],
    ["POLO", "LOAFERS", 0.15],
    ["BLAZER", "CHINOS", 0.2],
    ["BLAZER", "DRESS_PANTS", 0.25],
    ["BLAZER", "DRESS_SHOES", 0.2],
    ["BLAZER", "CHELSEA_BOOTS", 0.15],
    ["BLAZER", "LOAFERS", 0.2],
    ["TURTLENECK", "BLAZER", 0.2],
    ["TURTLENECK", "DRESS_PANTS", 0.15],
    ["TRENCH_COAT", "DRESS_SHOES", 0.15],
    // Casual combos
    ["T_SHIRT", "JEANS", 0.2],
    ["T_SHIRT", "SNEAKERS", 0.2],
    ["T_SHIRT", "SHORTS", 0.15],
    ["HOODIE", "JEANS", 0.15],
    ["HOODIE", "SNEAKERS", 0.2],
    ["SWEATER", "JEANS", 0.15],
    ["SWEATER", "CHINOS", 0.15],
    ["SWEATER", "CHELSEA_BOOTS", 0.1],
    ["DENIM_JACKET", "SNEAKERS", 0.15],
    ["BOMBER", "JEANS", 0.15],
    ["BOMBER", "SNEAKERS", 0.15],
    // Sporty combos
    ["HOODIE", "JOGGERS", 0.2],
    ["HOODIE", "RUNNING_SHOES", 0.15],
    ["T_SHIRT", "JOGGERS", 0.1],
    ["TANK_TOP", "SHORTS", 0.15],
    ["WINDBREAKER", "JOGGERS", 0.15],
    ["WINDBREAKER", "RUNNING_SHOES", 0.15],
    ["SPORT_JACKET", "JOGGERS", 0.1],
    // Smart casual combos
    ["CARDIGAN", "CHINOS", 0.15],
    ["CARDIGAN", "JEANS", 0.1],
    ["HENLEY", "JEANS", 0.15],
    ["HENLEY", "CHINOS", 0.15],
    ["LEATHER_JACKET", "JEANS", 0.2],
    ["LEATHER_JACKET", "BOOTS", 0.2],
    ["LEATHER_JACKET", "CHELSEA_BOOTS", 0.2],
    ["CHELSEA_BOOTS", "JEANS", 0.15],
    ["CHELSEA_BOOTS", "CHINOS", 0.15],
    ["LOAFERS", "CHINOS", 0.15],
  ];

const AFFINITY_MAP = new Map<string, number>();
for (const [a, b, bonus] of SUBCATEGORY_AFFINITY) {
  AFFINITY_MAP.set(`${a}|${b}`, bonus);
  AFFINITY_MAP.set(`${b}|${a}`, bonus);
}

/** Bonus (0-0.3) for two subcategories that go particularly well together. */
export function subcategoryAffinity(a?: SubCategory, b?: SubCategory): number {
  if (!a || !b) return 0;
  return AFFINITY_MAP.get(`${a}|${b}`) ?? 0;
}

/** Sum of all pair affinities in the outfit, capped at 0.3. */
export function outfitAffinityBonus(items: WardrobeItem[]): number {
  let total = 0;
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      total += subcategoryAffinity(items[i].subcategory, items[j].subcategory);
    }
  }
  return Math.min(total, MAX_AFFINITY_BONUS);
}

// --------------------------------------------
// 4. Pattern mixing
// --------------------------------------------

const PATTERN_PAIRS: ReadonlyArray<[PatternType, PatternType, number]> = [
  ["STRIPES", "STRIPES", 0.3],
  ["PLAID", "PLAID", 0.2],
  ["FLORAL", "FLORAL", 0.25],
  ["GEOMETRIC", "GEOMETRIC", 0.3],
  ["ANIMAL", "ANIMAL", 0.1],
  ["GRAPHIC", "GRAPHIC", 0.15],
  ["ABSTRACT", "ABSTRACT", 0.25],
  ["STRIPES", "FLORAL", 0.4],
  ["STRIPES", "PLAID", 0.3],
  ["STRIPES", "GEOMETRIC", 0.35],
  ["STRIPES", "ANIMAL", 0.45],
  ["STRIPES", "GRAPHIC", 0.35],
  ["STRIPES", "ABSTRACT", 0.35],
  ["PLAID", "FLORAL", 0.25],
  ["PLAID", "GEOMETRIC", 0.25],
  ["PLAID", "ANIMAL", 0.2],
  ["PLAID", "GRAPHIC", 0.2],
  ["PLAID", "ABSTRACT", 0.2],
  ["FLORAL", "GEOMETRIC", 0.3],
  ["FLORAL", "ANIMAL", 0.2],
  ["FLORAL", "GRAPHIC", 0.2],
  ["FLORAL", "ABSTRACT", 0.3],
  ["GEOMETRIC", "ANIMAL", 0.2],
  ["GEOMETRIC", "GRAPHIC", 0.25],
  ["GEOMETRIC", "ABSTRACT", 0.35],
  ["ANIMAL", "GRAPHIC", 0.15],
  ["ANIMAL", "ABSTRACT", 0.2],
  ["GRAPHIC", "ABSTRACT", 0.25],
];

const PATTERN_MATRIX = new Map<string, number>();
for (const [a, b, score] of PATTERN_PAIRS) {
  PATTERN_MATRIX.set(`${a}|${b}`, score);
  PATTERN_MATRIX.set(`${b}|${a}`, score);
}

/** SOLID + anything is safe (0.9); two busy patterns usually clash. */
export function patternCompatibility(a: PatternType, b: PatternType): number {
  if (a === "SOLID" || b === "SOLID") return 0.9;
  return PATTERN_MATRIX.get(`${a}|${b}`) ?? 0.4;
}

/** Worst clash between the two items' patterns (items without patterns count as SOLID). */
export function patternsCompatibility(
  a: PatternType[],
  b: PatternType[],
): number {
  const pa = a.length ? a : (["SOLID"] as PatternType[]);
  const pb = b.length ? b : (["SOLID"] as PatternType[]);
  let worst = 1;
  for (const x of pa)
    for (const y of pb) worst = Math.min(worst, patternCompatibility(x, y));
  return worst;
}

// --------------------------------------------
// 5. Outfit slots
// --------------------------------------------

export type OutfitRole = ClothingCategory;

export interface OutfitSlot {
  role: OutfitRole;
  category: ClothingCategory;
  required: boolean;
}

const slot = (category: ClothingCategory, required: boolean): OutfitSlot => ({
  role: category,
  category,
  required,
});

const BAG_OCCASIONS = new Set<Occasion>([
  "WORK",
  "TRAVEL",
  "DATE",
  "PARTY",
  "WEDDING",
  "INTERVIEW",
]);

function extraSlots(occasion: Occasion, season: Season): OutfitSlot[] {
  const slots: OutfitSlot[] = [];
  if (season === "WINTER") slots.push(slot("OUTERWEAR", true));
  else if (season !== "SUMMER" && occasion !== "GYM")
    slots.push(slot("OUTERWEAR", false));
  if (occasion !== "GYM") slots.push(slot("ACCESSORY", false));
  if (BAG_OCCASIONS.has(occasion)) slots.push(slot("BAG", false));
  return slots;
}

/** Slots for a separates outfit (top + bottom + shoes + extras). */
export function getRequiredSlots(
  occasion: Occasion,
  season: Season,
): OutfitSlot[] {
  return [
    slot("TOP", true),
    slot("BOTTOM", true),
    slot("SHOES", true),
    ...extraSlots(occasion, season),
  ];
}

/** Slots for a dress-based outfit (dress replaces top + bottom). */
export function getDressSlots(
  occasion: Occasion = "DAILY",
  season: Season = "ALL_SEASON",
): OutfitSlot[] {
  return [
    slot("DRESS", true),
    slot("SHOES", true),
    ...extraSlots(occasion, season),
  ];
}

// --------------------------------------------
// Pair scoring
// --------------------------------------------

export interface StylePairScore {
  score: number;
  formality: number;
  style: number;
  season: number;
  pattern: number;
  subcategory: number;
  blocked: boolean;
}

const round3 = (n: number): number => Math.round(n * 1000) / 1000;

/** formality 25% + style 25% + season 15% + pattern 15% + subcategory 20%. Blocked pairs score 0. */
export function scoreStylePair(
  a: WardrobeItem,
  b: WardrobeItem,
  occasion: Occasion,
  season: Season,
): StylePairScore {
  if (isSubcategoryBlocked(a.subcategory, b.subcategory)) {
    return {
      score: 0,
      formality: 0,
      style: 0,
      season: 0,
      pattern: 0,
      subcategory: 0,
      blocked: true,
    };
  }

  const occasionFit =
    (occasionFormalityFit(a.formality, occasion) +
      occasionFormalityFit(b.formality, occasion)) /
    2;
  const formality =
    0.6 * formalityCompatibility(a.formality, b.formality) + 0.4 * occasionFit;
  const style = styleCompatibility(a.styles, b.styles);
  const seasonScore =
    (itemSeasonScore(a.seasons, season) + itemSeasonScore(b.seasons, season)) /
    2;
  const pattern = patternsCompatibility(a.patterns, b.patterns);

  // Style is the base, boosted by affinity
  const subcategory = Math.min(
    1,
    style + subcategoryAffinity(a.subcategory, b.subcategory),
  );

  return {
    score: round3(
      0.25 * formality +
        0.25 * style +
        0.15 * seasonScore +
        0.15 * pattern +
        0.2 * subcategory,
    ),
    formality: round3(formality),
    style: round3(style),
    season: round3(seasonScore),
    pattern: round3(pattern),
    subcategory: round3(subcategory),
    blocked: false,
  };
}
