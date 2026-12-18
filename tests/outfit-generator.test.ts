import { describe, expect, it } from 'vitest';
import {
  MAX_COMBINATIONS,
  type ClothingCategory,
  type Formality,
  type GeneratedOutfit,
  type Season,
  type SubCategory,
  type WardrobeItem,
  generateOutfits,
  generateOutfitsForNewItem,
  limitCombinations,
} from '../src/index.js';
import { ARABIC, mockWardrobe } from './fixtures.js';

const ids = (o: GeneratedOutfit): string[] => o.items.map((i) => i.item.id);
const roles = (o: GeneratedOutfit): string[] => o.items.map((i) => i.role);

const base = { userId: 'user-1', wardrobe: mockWardrobe } as const;

describe('generateOutfits — basics', () => {
  const outfits = generateOutfits({ ...base, occasion: 'DAILY', season: 'ALL_SEASON' });

  it('returns 3 outfits by default', () => {
    expect(outfits).toHaveLength(3);
  });

  it('each outfit has a top, bottom and shoes in the right categories', () => {
    for (const outfit of outfits) {
      expect(roles(outfit)).toEqual(expect.arrayContaining(['TOP', 'BOTTOM', 'SHOES']));
      for (const { item, role, colorAnalysis } of outfit.items) {
        expect(item.category).toBe(role);
        expect(colorAnalysis.hex).toBe(item.mainColor.toUpperCase());
      }
    }
  });

  it('overall = 55% color + 45% style, and outfits are sorted best-first', () => {
    for (const { scores } of outfits) {
      expect(scores.overall).toBeCloseTo(0.55 * scores.color + 0.45 * scores.style, 2);
      for (const s of Object.values(scores)) {
        expect(s).toBeGreaterThanOrEqual(0);
        expect(s).toBeLessThanOrEqual(1);
      }
    }
    const overall = outfits.map((o) => o.scores.overall);
    expect(overall).toEqual([...overall].sort((a, b) => b - a));
  });

  it('has no duplicate item sets', () => {
    const keys = outfits.map((o) => ids(o).sort().join(','));
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('includes grade, harmony and an Arabic explanation', () => {
    for (const outfit of outfits) {
      expect(['A', 'B', 'C', 'D', 'F']).toContain(outfit.grade);
      expect(outfit.harmony).toBeTruthy();
      expect(outfit.explanation).toMatch(ARABIC);
      expect(outfit.occasion).toBe('DAILY');
      for (const tip of outfit.tips) expect(tip).toMatch(ARABIC);
    }
  });

  it('is deterministic', () => {
    expect(generateOutfits({ ...base, occasion: 'DAILY', season: 'ALL_SEASON' })).toEqual(outfits);
  });
});

describe('generateOutfits — options', () => {
  it('respects locked items', () => {
    const outfits = generateOutfits({ ...base, occasion: 'DAILY', season: 'ALL_SEASON', lockedItems: ['8', '4'] });
    expect(outfits.length).toBeGreaterThan(0);
    for (const o of outfits) expect(ids(o)).toEqual(expect.arrayContaining(['8', '4']));
  });

  it('includes a locked item even if it is out of season', () => {
    const outfits = generateOutfits({ ...base, occasion: 'DAILY', season: 'SUMMER', lockedItems: ['7'] });
    expect(outfits.length).toBeGreaterThan(0);
    for (const o of outfits) expect(ids(o)).toContain('7');
  });

  it('skips excluded items', () => {
    const outfits = generateOutfits({ ...base, occasion: 'DAILY', season: 'ALL_SEASON', excludeItems: ['1', '2', '9'] });
    expect(outfits.length).toBeGreaterThan(0);
    for (const o of outfits) {
      expect(ids(o)).not.toContain('1');
      expect(ids(o)).not.toContain('2');
      expect(ids(o)).not.toContain('9');
      expect(ids(o)).toContain('8'); // the only remaining top
    }
  });

  it('respects maxResults', () => {
    expect(generateOutfits({ ...base, occasion: 'DAILY', season: 'ALL_SEASON', maxResults: 1 })).toHaveLength(1);
    expect(generateOutfits({ ...base, occasion: 'DAILY', season: 'ALL_SEASON', maxResults: 5 })).toHaveLength(5);
    expect(generateOutfits({ ...base, occasion: 'DAILY', season: 'ALL_SEASON', maxResults: 0 })).toHaveLength(0);
    // 3 tops × 2 bottoms × 2 shoes = 12 possible outfits
    expect(generateOutfits({ ...base, occasion: 'DAILY', season: 'ALL_SEASON', maxResults: 100 })).toHaveLength(12);
  });

  it('filters by season and requires outerwear in winter', () => {
    for (const o of generateOutfits({ ...base, occasion: 'WORK', season: 'WINTER', maxResults: 10 })) {
      expect(ids(o)).toContain('7'); // camel coat
      expect(ids(o)).not.toContain('4'); // summer jeans
      expect(ids(o)).not.toContain('6'); // summer sneakers
    }
    for (const o of generateOutfits({ ...base, occasion: 'DAILY', season: 'SUMMER', maxResults: 10 })) {
      expect(ids(o)).not.toContain('7');
    }
  });

  it('prefers neutral, classic outfits for an interview', () => {
    const [best] = generateOutfits({ ...base, occasion: 'INTERVIEW', season: 'ALL_SEASON' });
    expect(ids(best)).not.toContain('8'); // red streetwear tee
    expect(ids(best)).toContain('5'); // formal black shoes
  });

  it('honours preferredStyle', () => {
    const [best] = generateOutfits({ ...base, occasion: 'DAILY', season: 'ALL_SEASON', preferredStyle: 'STREETWEAR' });
    expect(ids(best)).toContain('8');
  });

  it('accepts a skin tone, and ignores an invalid one', () => {
    expect(generateOutfits({ ...base, occasion: 'DATE', season: 'ALL_SEASON', skinTone: '#C68642' })).toHaveLength(3);
    expect(generateOutfits({ ...base, occasion: 'DATE', season: 'ALL_SEASON', skinTone: 'nope' })).toHaveLength(3);
  });

  it('returns nothing when a locked item does not exist or locks conflict', () => {
    expect(generateOutfits({ ...base, occasion: 'DAILY', season: 'ALL_SEASON', lockedItems: ['missing'] })).toEqual([]);
    expect(generateOutfits({ ...base, occasion: 'DAILY', season: 'ALL_SEASON', lockedItems: ['1', '2'] })).toEqual([]);
  });

  it('returns nothing for an empty wardrobe', () => {
    expect(generateOutfits({ userId: 'u', wardrobe: [], occasion: 'DAILY', season: 'ALL_SEASON' })).toEqual([]);
  });

  it('builds dress outfits', () => {
    const dress: WardrobeItem = {
      id: 'd1', category: 'DRESS', mainColor: '#1F3A93', secondaryColors: [], formality: 'SMART_CASUAL',
      styles: ['ELEGANT'], seasons: ['ALL_SEASON'], patterns: ['SOLID'],
    };
    const outfits = generateOutfits({ ...base, wardrobe: [...mockWardrobe, dress], occasion: 'DATE', season: 'ALL_SEASON', lockedItems: ['d1'] });
    expect(outfits.length).toBeGreaterThan(0);
    for (const o of outfits) {
      expect(roles(o)).toContain('DRESS');
      expect(roles(o)).not.toContain('TOP');
      expect(roles(o)).not.toContain('BOTTOM');
    }
  });
});

describe('combination cap', () => {
  it('limitCombinations never exceeds the cap', () => {
    const list = Array.from({ length: 20 }, (_, i) => i);
    const combos = limitCombinations([list, list, list], MAX_COMBINATIONS);
    expect(MAX_COMBINATIONS).toBe(200);
    expect(combos.length).toBeLessThanOrEqual(200);
    expect(combos.length).toBeGreaterThan(100);
    expect(limitCombinations([[1, 2], [3, 4]])).toEqual([[1, 3], [1, 4], [2, 3], [2, 4]]);
    expect(limitCombinations([[1], []])).toEqual([]);
  });

  it('handles a large wardrobe quickly', () => {
    const big: WardrobeItem[] = [];
    const colors = ['#FFFFFF', '#000000', '#1A1A2E', '#C0392B', '#27AE60', '#F5F5DC', '#2D3436', '#8E44AD'];
    for (let i = 0; i < 30; i++) {
      for (const category of ['TOP', 'BOTTOM', 'SHOES'] as const) {
        big.push({
          id: `${category}-${i}`, category, mainColor: colors[i % colors.length], secondaryColors: [],
          formality: 'CASUAL', styles: ['CASUAL'], seasons: ['ALL_SEASON'], patterns: ['SOLID'],
        });
      }
    }
    const start = performance.now();
    const outfits = generateOutfits({ userId: 'u', wardrobe: big, occasion: 'DAILY', season: 'ALL_SEASON', maxResults: 1000 });
    expect(performance.now() - start).toBeLessThan(2000);
    expect(outfits.length).toBeLessThanOrEqual(MAX_COMBINATIONS);
    expect(outfits.length).toBeGreaterThan(0);
  });
});

describe('generateOutfitsForNewItem', () => {
  const newPants: WardrobeItem = {
    id: 'new', category: 'BOTTOM', mainColor: '#2C3E50', secondaryColors: [], formality: 'SMART_CASUAL',
    styles: ['CLASSIC'], seasons: ['ALL_SEASON'], patterns: ['SOLID'],
  };

  it('returns outfits that all contain the new item', () => {
    const outfits = generateOutfitsForNewItem(newPants, mockWardrobe);
    expect(outfits).toHaveLength(3);
    for (const o of outfits) {
      expect(ids(o)).toContain('new');
      expect(['DAILY', 'WORK', 'CASUAL_OUTING']).toContain(o.occasion);
    }
  });

  it('respects count and has no duplicates', () => {
    const outfits = generateOutfitsForNewItem(newPants, mockWardrobe, 5);
    expect(outfits).toHaveLength(5);
    const keys = outfits.map((o) => ids(o).sort().join(','));
    expect(new Set(keys).size).toBe(5);
    expect(generateOutfitsForNewItem(newPants, mockWardrobe, 1)).toHaveLength(1);
  });

  it('works when the new item is already in the wardrobe', () => {
    const coat = mockWardrobe.find((i) => i.id === '7')!;
    const outfits = generateOutfitsForNewItem(coat, mockWardrobe);
    expect(outfits.length).toBeGreaterThan(0);
    for (const o of outfits) expect(ids(o).filter((id) => id === '7')).toHaveLength(1);
  });

  it('works for an accessory', () => {
    const watch: WardrobeItem = {
      id: 'watch', category: 'ACCESSORY', mainColor: '#C0C0C0', secondaryColors: [], formality: 'BUSINESS_CASUAL',
      styles: ['CLASSIC', 'ELEGANT'], seasons: ['ALL_SEASON'], patterns: ['SOLID'],
    };
    for (const o of generateOutfitsForNewItem(watch, mockWardrobe)) expect(ids(o)).toContain('watch');
  });
});

describe('subcategory hard blocks', () => {
  const piece = (
    id: string,
    category: ClothingCategory,
    subcategory: SubCategory,
    formality: Formality = 'CASUAL',
  ): WardrobeItem => ({
    id, category, subcategory, formality, mainColor: '#000000', secondaryColors: [],
    styles: ['CASUAL'], seasons: ['ALL_SEASON'], patterns: ['SOLID'],
  });
  const tee = piece('tee', 'TOP', 'T_SHIRT');
  const joggers = piece('joggers', 'BOTTOM', 'JOGGERS');
  const sneakers = piece('sneakers', 'SHOES', 'SNEAKERS');
  const dressShoes = piece('dress-shoes', 'SHOES', 'DRESS_SHOES', 'SMART_CASUAL');
  const blazer = piece('blazer', 'OUTERWEAR', 'BLAZER', 'SMART_CASUAL');

  const run = (wardrobe: WardrobeItem[], lockedItems: string[] = [], season: Season = 'ALL_SEASON') =>
    generateOutfits({ userId: 'u', wardrobe, occasion: 'DAILY', season, lockedItems, maxResults: 50 });

  it('never puts a blocked pair in an outfit, including extras', () => {
    const outfits = run([tee, joggers, sneakers, dressShoes, blazer], [], 'WINTER');
    expect(outfits).toHaveLength(1);
    expect(ids(outfits[0]).sort()).toEqual(['joggers', 'sneakers', 'tee']);
  });

  it('returns nothing when every combination or the locks are blocked', () => {
    expect(run([tee, joggers, dressShoes])).toEqual([]);
    expect(run([tee, joggers, sneakers, dressShoes], ['joggers', 'dress-shoes'])).toEqual([]);
  });

  it('builds the core around a locked extra', () => {
    const jeans = piece('jeans', 'BOTTOM', 'JEANS');
    const outfits = run([tee, joggers, jeans, sneakers, blazer], ['blazer']);
    expect(outfits).toHaveLength(1);
    expect(ids(outfits[0])).toEqual(expect.arrayContaining(['blazer', 'jeans']));
  });

  it('finds a wearable combo even if the trimmed lists are all blocked', () => {
    const many = Array.from({ length: 30 }, (_, i) => [
      piece(`t${i}`, 'TOP', 'T_SHIRT'),
      piece(`b${i}`, 'BOTTOM', 'JOGGERS'),
      piece(`s${i}`, 'SHOES', 'DRESS_SHOES'),
    ]).flat();
    const last = piece('zz-sneakers', 'SHOES', 'SNEAKERS', 'BUSINESS_CASUAL');
    const outfits = run([...many, last]);
    expect(outfits.length).toBeGreaterThan(0);
    for (const o of outfits) expect(ids(o)).toContain('zz-sneakers');
  });
});
