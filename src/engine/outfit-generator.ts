// ============================================
// Outfit generator: filter → combine → score → rank
// ============================================

import { type ColorAnalysis, analyzeColor } from '../color/color-wheel.js';
import {
  type Grade,
  type HarmonyType,
  gradeScore,
  scoreColorPair,
  scoreOutfitColors,
} from '../color/compatibility-scorer.js';
import {
  type Language,
  type TipCode,
  LANGUAGES,
  renderExplanation,
  renderTip,
} from '../i18n.js';
import {
  type ClothingCategory,
  type Occasion,
  type OutfitRole,
  type OutfitSlot,
  type Season,
  type StyleTag,
  type WardrobeItem,
  bestStyleMatch,
  findBlockedPair,
  getDressSlots,
  getRequiredSlots,
  isFormalityAllowed,
  itemSeasonScore,
  occasionFormalityFit,
  outfitAffinityBonus,
  scoreStylePair,
} from '../style/style-rules.js';

export const MAX_COMBINATIONS = 200;
export const DEFAULT_MAX_RESULTS = 3;

const COLOR_WEIGHT = 0.55;
const STYLE_WEIGHT = 0.45;
/** Minimum quick color score for an optional piece (outerwear/accessory/bag) to be added */
const OPTIONAL_SLOT_THRESHOLD = 0.6;
const MIN_SEASON_SCORE = 0.6;
const MIN_PREFERRED_STYLE_MATCH = 0.5;
const PRE_GENERATION_OCCASIONS: readonly Occasion[] = ['DAILY', 'WORK', 'CASUAL_OUTING'];

export interface GenerateOutfitRequest {
  userId: string;
  wardrobe: WardrobeItem[];
  occasion: Occasion;
  season: Season;
  preferredStyle?: StyleTag;
  /** must include these items */
  lockedItems?: string[];
  /** skip these */
  excludeItems?: string[];
  /** default 3 */
  maxResults?: number;
  /** hex, for Albers simultaneous contrast */
  skinTone?: string;
}

export interface GeneratedOutfitItem {
  item: WardrobeItem;
  role: OutfitRole;
  colorAnalysis: ColorAnalysis;
}

export interface GeneratedOutfit {
  occasion: Occasion;
  items: GeneratedOutfitItem[];
  scores: { color: number; style: number; overall: number };
  grade: Grade;
  harmony: HarmonyType;
  /** Arabic */
  explanation: string;
  /** Arabic */
  tips: string[];
  /** `explanation` and `tips` in every supported language */
  translations: Record<Language, { explanation: string; tips: string[] }>;
}

interface Candidate {
  item: WardrobeItem;
  color: ColorAnalysis;
  quality: number;
}

/** Categories where only one piece can be worn (ACCESSORY allows several). */
const SINGLE_SLOT_CATEGORIES: ReadonlySet<ClothingCategory> = new Set([
  'TOP',
  'BOTTOM',
  'DRESS',
  'SHOES',
  'OUTERWEAR',
  'BAG',
]);

const CATEGORIES: readonly ClothingCategory[] = [
  'TOP',
  'BOTTOM',
  'DRESS',
  'SHOES',
  'OUTERWEAR',
  'ACCESSORY',
  'BAG',
];

const round3 = (n: number): number => Math.round(n * 1000) / 1000;

function safeAnalyze(hex: string): ColorAnalysis | undefined {
  try {
    return analyzeColor(hex);
  } catch {
    return undefined;
  }
}

function itemQuality(item: WardrobeItem, req: GenerateOutfitRequest): number {
  const styleMatch = req.preferredStyle ? bestStyleMatch(item.styles, req.preferredStyle) : 1;
  return (
    0.5 * occasionFormalityFit(item.formality, req.occasion) +
    0.3 * itemSeasonScore(item.seasons, req.season) +
    0.2 * styleMatch
  );
}

const isWearable = (candidates: Candidate[]): boolean =>
  findBlockedPair(candidates.map((c) => c.item)) === null;

/** Depth-first search for up to `cap` wearable combos, pruning blocked pairs early. */
function searchWearable(lists: Candidate[][], fixed: Candidate[], cap: number): Candidate[][] {
  const found: Candidate[][] = [];
  const visit = (combo: Candidate[]): void => {
    if (combo.length === lists.length) {
      found.push(combo);
      return;
    }
    for (const next of lists[combo.length]) {
      if (found.length >= cap) return;
      if (isWearable([...fixed, ...combo, next])) visit([...combo, next]);
    }
  };
  visit([]);
  return found;
}

/**
 * Best-first core combos with no blocked pair, either among themselves or with the `fixed`
 * pieces. If trimming left only blocked combos, the full lists are searched instead.
 */
function coreCombinations(lists: Candidate[][], fixed: Candidate[], cap: number): Candidate[][] {
  const combos = limitCombinations(lists, cap).filter((combo) => isWearable([...fixed, ...combo]));
  return combos.length > 0 ? combos : searchWearable(lists, fixed, cap);
}

/**
 * Trims lists (longest first) until their cartesian product fits `cap`, then returns the
 * product. Lists are expected to be pre-sorted best-first so trimming drops the weakest items.
 */
export function limitCombinations<T>(lists: T[][], cap: number = MAX_COMBINATIONS): T[][] {
  if (lists.length === 0 || lists.some((l) => l.length === 0)) return [];
  const lengths = lists.map((l) => l.length);
  const product = (): number => lengths.reduce((p, n) => p * n, 1);
  while (product() > cap) {
    const longest = lengths.indexOf(Math.max(...lengths));
    if (lengths[longest] <= 1) break;
    lengths[longest]--;
  }
  let combos: T[][] = [[]];
  lists.forEach((list, i) => {
    const trimmed = list.slice(0, lengths[i]);
    combos = combos.flatMap((combo) => trimmed.map((x) => [...combo, x]));
  });
  return combos.slice(0, cap);
}

function quickColorScore(candidate: Candidate, core: Candidate[], occasion: Occasion): number {
  if (core.length === 0) return 1;
  const total = core.reduce(
    (sum, c) => sum + scoreColorPair(candidate.color, c.color, occasion).score,
    0,
  );
  return total / core.length;
}

function scoreOutfit(
  members: { candidate: Candidate; role: OutfitRole }[],
  req: GenerateOutfitRequest,
  skinTone: ColorAnalysis | undefined,
  extraTips: TipCode[],
): GeneratedOutfit {
  const items: GeneratedOutfitItem[] = members.map(({ candidate, role }) => ({
    item: candidate.item,
    role,
    colorAnalysis: candidate.color,
  }));

  const colorResult = scoreOutfitColors(
    items.map((i) => i.colorAnalysis),
    req.occasion,
    skinTone ? { skinTone } : {},
  );

  const tipCodes: TipCode[] = [...colorResult.tipCodes, ...extraTips];
  let styleTotal = 0;
  let pairCount = 0;
  let patternClash = false;
  let formalityGap = false;
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const pair = scoreStylePair(items[i].item, items[j].item, req.occasion, req.season);
      styleTotal += pair.score;
      pairCount++;
      if (pair.pattern < 0.4) patternClash = true;
      if (pair.formality < 0.6) formalityGap = true;
    }
  }
  const pairStyle = pairCount > 0 ? styleTotal / pairCount : 0.7;
  const style = Math.min(1, pairStyle + outfitAffinityBonus(items.map((i) => i.item)));
  if (patternClash) tipCodes.push('patternClash');
  if (formalityGap) tipCodes.push('formalityGap');

  const color = colorResult.score;
  const overall = round3(COLOR_WEIGHT * color + STYLE_WEIGHT * style);

  const explained = {
    items: items.map((i) => ({ role: i.role, hueName: i.colorAnalysis.hueName })),
    occasion: req.occasion,
    harmony: colorResult.harmony,
    style,
  };
  const translations = Object.fromEntries(
    LANGUAGES.map((lang) => [
      lang,
      {
        explanation: renderExplanation(explained, lang),
        tips: tipCodes.map((code) => renderTip(code, lang)),
      },
    ]),
  ) as GeneratedOutfit['translations'];

  return {
    occasion: req.occasion,
    items,
    scores: { color: round3(color), style: round3(style), overall },
    grade: gradeScore(overall),
    harmony: colorResult.harmony,
    explanation: translations.ar.explanation,
    tips: translations.ar.tips,
    translations,
  };
}

const outfitKey = (outfit: GeneratedOutfit): string =>
  outfit.items
    .map((i) => i.item.id)
    .sort()
    .join(',');

function rankAndDedupe(outfits: GeneratedOutfit[], limit: number): GeneratedOutfit[] {
  const best = new Map<string, GeneratedOutfit>();
  for (const outfit of outfits) {
    const key = outfitKey(outfit);
    const existing = best.get(key);
    if (!existing || outfit.scores.overall > existing.scores.overall) best.set(key, outfit);
  }
  return [...best.entries()]
    .sort(([ka, a], [kb, b]) => b.scores.overall - a.scores.overall || ka.localeCompare(kb))
    .slice(0, limit)
    .map(([, outfit]) => outfit);
}

export function generateOutfits(request: GenerateOutfitRequest): GeneratedOutfit[] {
  const maxResults = request.maxResults ?? DEFAULT_MAX_RESULTS;
  if (maxResults <= 0) return [];

  const excluded = new Set(request.excludeItems ?? []);
  const locked = new Set((request.lockedItems ?? []).filter((id) => !excluded.has(id)));
  // An invalid skin tone is ignored rather than failing the whole generation
  const skinTone = request.skinTone ? safeAnalyze(request.skinTone) : undefined;

  // 1. Pre-analyze colors (items with an invalid hex are skipped)
  const analyzed: Candidate[] = [];
  for (const item of request.wardrobe) {
    if (excluded.has(item.id)) continue;
    const color = safeAnalyze(item.mainColor);
    if (!color) continue;
    analyzed.push({ item, color, quality: itemQuality(item, request) });
  }

  const lockedCandidates = analyzed.filter((c) => locked.has(c.item.id));
  if (lockedCandidates.length !== locked.size) return []; // a locked item is missing/invalid/excluded

  const lockedByCategory = new Map<ClothingCategory, Candidate[]>();
  for (const c of lockedCandidates) {
    lockedByCategory.set(c.item.category, [...(lockedByCategory.get(c.item.category) ?? []), c]);
  }
  for (const [category, list] of lockedByCategory) {
    if (SINGLE_SLOT_CATEGORIES.has(category) && list.length > 1) return []; // impossible lock
  }
  const lockedDress = lockedByCategory.has('DRESS');
  if (lockedDress && (lockedByCategory.has('TOP') || lockedByCategory.has('BOTTOM'))) return [];
  if (!isWearable(lockedCandidates)) return []; // locked pieces that must never be combined

  // 2. Filter: season, formality range, preferred style (locked items bypass filters)
  const base = analyzed.filter(
    (c) =>
      locked.has(c.item.id) ||
      (itemSeasonScore(c.item.seasons, request.season) >= MIN_SEASON_SCORE &&
        isFormalityAllowed(c.item.formality, request.occasion)),
  );
  const matchesStyle = (c: Candidate): boolean =>
    !request.preferredStyle ||
    bestStyleMatch(c.item.styles, request.preferredStyle) >= MIN_PREFERRED_STYLE_MATCH;

  // 3. Group by category (fall back to the unfiltered-by-style list if the style filter empties it)
  const groups = new Map<ClothingCategory, Candidate[]>();
  for (const category of CATEGORIES) {
    const lockedHere = lockedByCategory.get(category);
    if (lockedHere) {
      groups.set(category, lockedHere);
      continue;
    }
    const inCategory = base.filter((c) => c.item.category === category);
    const styled = inCategory.filter(matchesStyle);
    const chosen = styled.length > 0 ? styled : inCategory;
    chosen.sort((a, b) => b.quality - a.quality || a.item.id.localeCompare(b.item.id));
    groups.set(category, chosen);
  }
  const group = (category: ClothingCategory): Candidate[] => groups.get(category) ?? [];

  // 4. Core combinations
  const shoes = group('SHOES');
  const templates: { roles: OutfitRole[]; slots: OutfitSlot[] }[] = [];
  const canSeparates = !lockedDress && group('TOP').length > 0 && group('BOTTOM').length > 0;
  const canDress =
    !lockedByCategory.has('TOP') && !lockedByCategory.has('BOTTOM') && group('DRESS').length > 0;
  if (canSeparates) {
    templates.push({
      roles: shoes.length ? ['TOP', 'BOTTOM', 'SHOES'] : ['TOP', 'BOTTOM'],
      slots: getRequiredSlots(request.occasion, request.season),
    });
  }
  if (canDress) {
    templates.push({
      roles: shoes.length ? ['DRESS', 'SHOES'] : ['DRESS'],
      slots: getDressSlots(request.occasion, request.season),
    });
  }
  if (templates.length === 0) return [];

  const capPerTemplate = Math.floor(MAX_COMBINATIONS / templates.length);
  const outfits: GeneratedOutfit[] = [];

  for (const template of templates) {
    // Locked extras are always worn, so the core has to be compatible with them
    const lockedExtras = lockedCandidates.filter((c) => !template.roles.includes(c.item.category));
    const combos = coreCombinations(
      template.roles.map((role) => group(role)),
      lockedExtras,
      capPerTemplate,
    );

    for (const combo of combos) {
      const members = combo.map((candidate, i) => ({ candidate, role: template.roles[i] }));
      const tips: TipCode[] = [];
      if (!shoes.length) tips.push('noShoes');

      // Extras: outerwear / accessory / bag, picked by quick color scoring against the core
      for (const slot of template.slots) {
        if (template.roles.includes(slot.role)) continue;
        const lockedHere = lockedByCategory.get(slot.category);
        if (lockedHere) {
          for (const candidate of lockedHere) members.push({ candidate, role: slot.role });
          continue;
        }
        const worn = [...members.map((m) => m.candidate), ...lockedExtras];
        const options = group(slot.category).filter((option) => isWearable([...worn, option]));
        if (options.length === 0) {
          if (slot.required) tips.push(`addPiece:${slot.category}`);
          continue;
        }
        let best = options[0];
        let bestScore = -1;
        for (const option of options) {
          const s = quickColorScore(option, combo, request.occasion);
          if (s > bestScore) {
            bestScore = s;
            best = option;
          }
        }
        if (slot.required || bestScore >= OPTIONAL_SLOT_THRESHOLD) {
          members.push({ candidate: best, role: slot.role });
        }
      }

      // Locked pieces whose category has no slot here (e.g. a coat in SUMMER) are still included
      for (const [category, lockedHere] of lockedByCategory) {
        const placed = members.some((m) => m.candidate.item.category === category);
        if (!placed) for (const candidate of lockedHere) members.push({ candidate, role: category });
      }

      // 5. Score
      outfits.push(scoreOutfit(members, request, skinTone, tips));
    }
  }

  // 6-7. Sort, dedupe, top N
  return rankAndDedupe(outfits, maxResults);
}

export interface NewItemOptions {
  userId?: string;
  season?: Season;
  skinTone?: string;
}

/**
 * Pre-generation on item upload: tries DAILY, WORK and CASUAL_OUTING with the new item
 * locked in every combination and returns the best `count` outfits overall.
 */
export function generateOutfitsForNewItem(
  newItem: WardrobeItem,
  wardrobe: WardrobeItem[],
  count = DEFAULT_MAX_RESULTS,
  options: NewItemOptions = {},
): GeneratedOutfit[] {
  const pool = wardrobe.some((i) => i.id === newItem.id)
    ? wardrobe.map((i) => (i.id === newItem.id ? newItem : i))
    : [...wardrobe, newItem];

  const all = PRE_GENERATION_OCCASIONS.flatMap((occasion) =>
    generateOutfits({
      userId: options.userId ?? '',
      wardrobe: pool,
      occasion,
      season: options.season ?? 'ALL_SEASON',
      lockedItems: [newItem.id],
      maxResults: count,
      ...(options.skinTone ? { skinTone: options.skinTone } : {}),
    }),
  );
  return rankAndDedupe(all, count);
}
