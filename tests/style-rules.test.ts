import { describe, expect, it } from 'vitest';
import {
  FORMALITY_LEVELS,
  OCCASIONS,
  type SubCategory,
  type WardrobeItem,
  findBlockedPair,
  getDressSlots,
  getRequiredSlots,
  isSubcategoryBlocked,
  occasionFormality,
  outfitAffinityBonus,
  scoreStylePair,
  subcategoryAffinity,
} from '../src/index.js';
import {
  formalityCompatibility,
  formalityLevel,
  isFormalityAllowed,
  itemSeasonScore,
  occasionFormalityFit,
  patternCompatibility,
  patternsCompatibility,
  seasonCompatibility,
  styleCompatibility,
  styleTagCompatibility,
} from '../src/style/style-rules.js';
import { mockWardrobe } from './fixtures.js';

const item = (id: string): WardrobeItem => mockWardrobe.find((i) => i.id === id)!;

describe('formality', () => {
  it('has a 6-level ordered scale', () => {
    expect(FORMALITY_LEVELS).toHaveLength(6);
    expect(formalityLevel('VERY_CASUAL')).toBe(0);
    expect(formalityLevel('BLACK_TIE')).toBe(5);
  });

  it('penalises gaps of more than one step', () => {
    expect(formalityCompatibility('CASUAL', 'CASUAL')).toBe(1);
    expect(formalityCompatibility('CASUAL', 'SMART_CASUAL')).toBe(0.85);
    expect(formalityCompatibility('CASUAL', 'BUSINESS_CASUAL')).toBe(0.5);
    expect(formalityCompatibility('VERY_CASUAL', 'BLACK_TIE')).toBe(0.1);
  });

  it('defines a min ≤ ideal ≤ max range for every occasion', () => {
    for (const occasion of OCCASIONS) {
      const { min, max, ideal } = occasionFormality(occasion);
      expect(formalityLevel(min)).toBeLessThanOrEqual(formalityLevel(ideal));
      expect(formalityLevel(ideal)).toBeLessThanOrEqual(formalityLevel(max));
    }
    expect(occasionFormality('INTERVIEW').ideal).toBe('FORMAL');
    expect(occasionFormality('GYM').ideal).toBe('VERY_CASUAL');
  });

  it('fits items to occasions', () => {
    expect(occasionFormalityFit('FORMAL', 'INTERVIEW')).toBe(1);
    expect(occasionFormalityFit('VERY_CASUAL', 'INTERVIEW')).toBeLessThan(0.5);
    expect(isFormalityAllowed('BLACK_TIE', 'GYM')).toBe(false);
    expect(isFormalityAllowed('SMART_CASUAL', 'INTERVIEW')).toBe(true); // within 1-step tolerance
    expect(isFormalityAllowed('SMART_CASUAL', 'INTERVIEW', 0)).toBe(false);
  });
});

describe('season', () => {
  it('scores exact, adjacent and opposite seasons', () => {
    expect(seasonCompatibility('SUMMER', 'SUMMER')).toBe(1);
    expect(seasonCompatibility('SPRING', 'SUMMER')).toBe(0.6);
    expect(seasonCompatibility('WINTER', 'FALL')).toBe(0.6);
    expect(seasonCompatibility('SUMMER', 'WINTER')).toBe(0.2);
    expect(seasonCompatibility('SPRING', 'FALL')).toBe(0.4); // transitional
  });

  it('ALL_SEASON always matches', () => {
    expect(seasonCompatibility('ALL_SEASON', 'WINTER')).toBe(1);
    expect(seasonCompatibility('SUMMER', 'ALL_SEASON')).toBe(1);
  });

  it('uses the best of an item’s seasons', () => {
    expect(itemSeasonScore(['SPRING', 'SUMMER'], 'SUMMER')).toBe(1);
    expect(itemSeasonScore(['FALL', 'WINTER'], 'SUMMER')).toBe(0.4);
    expect(itemSeasonScore([], 'WINTER')).toBe(1);
  });
});

describe('style matrix', () => {
  it('has the documented pairs and is symmetric', () => {
    expect(styleTagCompatibility('CASUAL', 'STREETWEAR')).toBe(0.8);
    expect(styleTagCompatibility('CASUAL', 'MINIMALIST')).toBe(0.7);
    expect(styleTagCompatibility('FORMAL', 'ELEGANT')).toBe(0.9);
    expect(styleTagCompatibility('STREETWEAR', 'FORMAL')).toBe(0.1);
    expect(styleTagCompatibility('ELEGANT', 'FORMAL')).toBe(0.9);
    expect(styleTagCompatibility('SPORTY', 'SPORTY')).toBe(1);
  });

  it('compares tag sets by best match', () => {
    expect(styleCompatibility(['CLASSIC', 'FORMAL'], ['FORMAL'])).toBeGreaterThan(0.9);
    expect(styleCompatibility(['STREETWEAR'], ['FORMAL'])).toBe(0.1);
    expect(styleCompatibility([], ['FORMAL'])).toBe(0.6);
  });
});

describe('pattern mixing', () => {
  it('solid + anything is safe', () => {
    for (const p of ['SOLID', 'STRIPES', 'PLAID', 'FLORAL', 'ANIMAL', 'GRAPHIC'] as const) {
      expect(patternCompatibility('SOLID', p)).toBe(0.9);
      expect(patternCompatibility(p, 'SOLID')).toBe(0.9);
    }
  });

  it('same busy pattern twice is usually bad', () => {
    expect(patternCompatibility('STRIPES', 'STRIPES')).toBe(0.3);
    expect(patternCompatibility('PLAID', 'PLAID')).toBe(0.2);
    expect(patternCompatibility('GRAPHIC', 'GRAPHIC')).toBe(0.15);
  });

  it('mixes are scored symmetrically', () => {
    expect(patternCompatibility('STRIPES', 'FLORAL')).toBe(0.4);
    expect(patternCompatibility('FLORAL', 'STRIPES')).toBe(0.4);
  });

  it('multi-pattern items use the worst clash; empty counts as solid', () => {
    expect(patternsCompatibility(['SOLID', 'PLAID'], ['PLAID'])).toBe(0.2);
    expect(patternsCompatibility([], ['PLAID'])).toBe(0.9);
  });
});

describe('outfit slots', () => {
  it('always requires top, bottom and shoes', () => {
    const slots = getRequiredSlots('DAILY', 'SUMMER');
    expect(slots.filter((s) => s.required).map((s) => s.role)).toEqual(['TOP', 'BOTTOM', 'SHOES']);
    expect(slots.some((s) => s.role === 'OUTERWEAR')).toBe(false);
  });

  it('requires outerwear in winter, optional in fall', () => {
    expect(getRequiredSlots('WORK', 'WINTER').find((s) => s.role === 'OUTERWEAR')?.required).toBe(true);
    expect(getRequiredSlots('WORK', 'FALL').find((s) => s.role === 'OUTERWEAR')?.required).toBe(false);
  });

  it('gym has no accessory or bag; work offers a bag', () => {
    const gym = getRequiredSlots('GYM', 'SUMMER').map((s) => s.role);
    expect(gym).not.toContain('ACCESSORY');
    expect(gym).not.toContain('BAG');
    expect(getRequiredSlots('WORK', 'SUMMER').map((s) => s.role)).toContain('BAG');
  });

  it('dress slots replace top + bottom', () => {
    const roles = getDressSlots().map((s) => s.role);
    expect(roles).toContain('DRESS');
    expect(roles).toContain('SHOES');
    expect(roles).not.toContain('TOP');
    expect(roles).not.toContain('BOTTOM');
  });
});

describe('scoreStylePair', () => {
  it('weights formality 25% + style 25% + season 15% + pattern 15% + subcategory 20%', () => {
    const r = scoreStylePair(item('2'), item('3'), 'WORK', 'WINTER');
    expect(r.score).toBeCloseTo(0.25 * r.formality + 0.25 * r.style + 0.15 * r.season + 0.15 * r.pattern + 0.2 * r.subcategory,
      2,);
  });

  it('a classic shirt + charcoal pants beats a streetwear tee + formal shoes at work', () => {
    const good = scoreStylePair(item('2'), item('3'), 'WORK', 'ALL_SEASON');
    const bad = scoreStylePair(item('8'), item('5'), 'WORK', 'ALL_SEASON');
    expect(good.score).toBeGreaterThan(bad.score);
  });

  it('out-of-season items lower the season component', () => {
    const r = scoreStylePair(item('4'), item('1'), 'DAILY', 'WINTER');
    expect(r.season).toBeLessThan(1);
    expect(scoreStylePair(item('4'), item('1'), 'DAILY', 'SUMMER').season).toBe(1);
  });
});

describe('subcategories', () => {
  const as = (id: string, subcategory: SubCategory): WardrobeItem => ({ ...item(id), subcategory });

  it('blocks symmetrically and never blocks unknown subcategories', () => {
    expect(isSubcategoryBlocked('JOGGERS', 'DRESS_SHOES')).toBe(true);
    expect(isSubcategoryBlocked('DRESS_SHOES', 'JOGGERS')).toBe(true);
    expect(isSubcategoryBlocked('JOGGERS', 'SNEAKERS')).toBe(false);
    expect(isSubcategoryBlocked(undefined, 'DRESS_SHOES')).toBe(false);
  });

  it('finds the blocked pair in an outfit', () => {
    const joggers = as('3', 'JOGGERS');
    const shoes = as('5', 'DRESS_SHOES');
    expect(findBlockedPair([item('1'), joggers, shoes])).toEqual([joggers, shoes]);
    expect(findBlockedPair([item('1'), joggers])).toBeNull();
  });

  it('scores a blocked pair as zero', () => {
    const r = scoreStylePair(as('3', 'JOGGERS'), as('5', 'DRESS_SHOES'), 'DAILY', 'ALL_SEASON');
    expect(r).toMatchObject({ score: 0, blocked: true });
  });

  it('rewards affinity, capped at 0.3 per outfit', () => {
    expect(subcategoryAffinity('JEANS', 'T_SHIRT')).toBe(0.2);
    expect(subcategoryAffinity('JEANS', undefined)).toBe(0);
    const outfit = [as('1', 'T_SHIRT'), as('4', 'JEANS'), as('6', 'SNEAKERS')];
    expect(outfitAffinityBonus(outfit)).toBe(0.3);
  });
});
