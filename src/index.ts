// Public API — @stylist/matching-engine

export {
  generateOutfits,
  generateOutfitsForNewItem,
  limitCombinations,
  MAX_COMBINATIONS,
  DEFAULT_MAX_RESULTS,
} from './engine/outfit-generator.js';
export type {
  GenerateOutfitRequest,
  GeneratedOutfit,
  GeneratedOutfitItem,
  NewItemOptions,
} from './engine/outfit-generator.js';

export {
  scoreColorPair,
  scoreOutfitColors,
  identifyHarmony,
  gradeScore,
  OCCASION_WEIGHTS,
  HARMONY_BONUSES,
  HARMONY_LABELS_AR,
} from './color/compatibility-scorer.js';
export type {
  ColorInput,
  ColorPairScore,
  ColorScoreOptions,
  ColorWeights,
  ContrastKey,
  Grade,
  HarmonyType,
  OutfitColorScore,
} from './color/compatibility-scorer.js';

export {
  analyzeColor,
  hexToHsl,
  mapToIttenPosition,
  hueDistance,
  wheelDistance,
  ITTEN_WHEEL,
  FASHION_NEUTRALS,
} from './color/color-wheel.js';
export type {
  ColorAnalysis,
  ColorValue,
  FashionNeutral,
  FashionNeutralName,
  HslColor,
  IttenHue,
  SaturationLevel,
  Temperature,
} from './color/color-wheel.js';

export type { ContrastResult } from './color/itten-contrasts.js';

export {
  scoreStylePair,
  occasionFormality,
  getRequiredSlots,
  getDressSlots,
  isSubcategoryBlocked,
  findBlockedPair,
  subcategoryAffinity,
  outfitAffinityBonus,
  OCCASIONS,
  FORMALITY_LEVELS,
} from './style/style-rules.js';
export type {
  ClothingCategory,
  Formality,
  FormalityRange,
  Occasion,
  OutfitRole,
  OutfitSlot,
  PatternType,
  Season,
  StylePairScore,
  StyleTag,
  SubCategory,
  WardrobeItem,
} from './style/style-rules.js';

export { LANGUAGES, COLOR_NAMES, colorName, renderTip, renderExplanation } from './i18n.js';
export type { Language, TipCode, FixedTipCode, ExplanationInput } from './i18n.js';
