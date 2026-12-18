import { describe, expect, it } from 'vitest';
import {
  HARMONY_BONUSES,
  OCCASIONS,
  OCCASION_WEIGHTS,
  analyzeColor,
  gradeScore,
  identifyHarmony,
  scoreColorPair,
  scoreOutfitColors,
} from '../src/index.js';
import { ARABIC } from './fixtures.js';

const WHITE = '#FFFFFF';
const CHARCOAL = '#2D3436';
const RED = '#C0392B';
const GREEN = '#27AE60';

describe('occasion weight profiles', () => {
  it('exist for every occasion and sum to 1', () => {
    for (const occasion of OCCASIONS) {
      const sum = Object.values(OCCASION_WEIGHTS[occasion]).reduce((a, b) => a + b, 0);
      expect(sum).toBeCloseTo(1, 5);
    }
  });

  it('work/interview lean on neutrals, party on hue + complements', () => {
    expect(OCCASION_WEIGHTS.WORK.neutral).toBeGreaterThanOrEqual(0.25);
    expect(OCCASION_WEIGHTS.INTERVIEW.neutral).toBeGreaterThanOrEqual(0.25);
    expect(OCCASION_WEIGHTS.PARTY.hue).toBe(0.2);
    expect(OCCASION_WEIGHTS.PARTY.complementary).toBe(0.2);
    expect(OCCASION_WEIGHTS.PARTY.neutral).toBeLessThan(OCCASION_WEIGHTS.WORK.neutral);
  });
});

describe('scoreColorPair — occasion differences', () => {
  it('work prefers neutral pairs over bold pairs', () => {
    expect(scoreColorPair(WHITE, CHARCOAL, 'WORK').score).toBeGreaterThan(
      scoreColorPair(RED, GREEN, 'WORK').score,
    );
  });

  it('party prefers bold pairs over neutral pairs', () => {
    expect(scoreColorPair(RED, GREEN, 'PARTY').score).toBeGreaterThan(
      scoreColorPair(WHITE, CHARCOAL, 'PARTY').score,
    );
  });

  it('a neutral pair scores higher at work than at a party', () => {
    expect(scoreColorPair(WHITE, CHARCOAL, 'WORK').score).toBeGreaterThan(
      scoreColorPair(WHITE, CHARCOAL, 'PARTY').score,
    );
  });

  it('a complementary pair scores higher at a party than at work', () => {
    expect(scoreColorPair(RED, GREEN, 'PARTY').score).toBeGreaterThan(
      scoreColorPair(RED, GREEN, 'WORK').score,
    );
  });
});

describe('harmony identification', () => {
  const c = analyzeColor;
  it.each([
    ['#FFFFFF', '#000000', 'neutral'],
    ['#FFFFFF', '#FF0000', 'neutral-accent'],
    ['#FF0000', '#8B0000', 'monochromatic'],
    ['#FF0000', '#FF8000', 'analogous'],
    ['#FF0000', '#00FF00', 'complementary'],
    ['#FF0000', '#FFFF00', 'triadic'],
  ])('%s + %s → %s', (a, b, harmony) => {
    expect(identifyHarmony(c(a), c(b))).toBe(harmony);
    expect(scoreColorPair(a, b, 'DAILY').harmony).toBe(harmony);
  });
});

describe('harmony bonuses', () => {
  it('interview gives +0.15 for neutral pairs', () => {
    expect(scoreColorPair(WHITE, CHARCOAL, 'INTERVIEW').bonus).toBe(0.15);
  });
  it('party gives +0.10 for complementary pairs', () => {
    expect(scoreColorPair(RED, GREEN, 'PARTY').bonus).toBe(0.1);
  });
  it('no bonus when the occasion does not reward the harmony', () => {
    expect(HARMONY_BONUSES.PARTY.neutral).toBeUndefined();
    expect(scoreColorPair(WHITE, CHARCOAL, 'PARTY').bonus).toBe(0);
  });
});

describe('penalties', () => {
  it('two vivid colors in a formal setting lose 0.15', () => {
    const r = scoreColorPair(RED, GREEN, 'WORK');
    expect(r.penalty).toBe(0.15);
    expect(r.penalties).toHaveLength(1);
    expect(r.penalties[0]).toMatch(ARABIC);
    expect(scoreColorPair(RED, GREEN, 'DAILY').penalty).toBe(0);
  });

  it('clashing warm vivids (wheel distance ≤ 2) lose 0.10', () => {
    const r = scoreColorPair('#FF0000', '#FF8000', 'DAILY');
    expect(r.penalty).toBe(0.1);
    // a muted partner does not clash
    expect(scoreColorPair('#FF0000', '#C08081', 'DAILY').penalty).toBe(0);
  });

  it('both penalties stack at formal occasions', () => {
    expect(scoreColorPair('#FF0000', '#FF8000', 'INTERVIEW').penalty).toBe(0.25);
  });

  it('final score = base + bonus + skin - penalty, clamped to [0,1]', () => {
    for (const occasion of OCCASIONS) {
      const r = scoreColorPair(RED, GREEN, occasion);
      expect(r.score).toBeCloseTo(
        Math.min(1, Math.max(0, r.baseScore + r.bonus + r.skinBonus - r.penalty)),
        2,
      );
      expect(r.score).toBeGreaterThanOrEqual(0);
      expect(r.score).toBeLessThanOrEqual(1);
    }
  });
});

describe('skin tone (simultaneous contrast)', () => {
  it('a cool color gets a bonus against warm skin', () => {
    const r = scoreColorPair('#0000FF', WHITE, 'DAILY', { skinTone: '#C68642' });
    expect(r.skinBonus).toBeGreaterThan(0);
  });
  it('is 0 when no skin tone is given', () => {
    expect(scoreColorPair('#0000FF', WHITE, 'DAILY').skinBonus).toBe(0);
  });
});

describe('inputs', () => {
  it('accepts hex strings or analyses interchangeably', () => {
    expect(scoreColorPair(RED, WHITE, 'DATE')).toEqual(
      scoreColorPair(analyzeColor(RED), analyzeColor(WHITE), 'DATE'),
    );
  });
  it('is symmetric', () => {
    expect(scoreColorPair(RED, GREEN, 'DATE').score).toBe(scoreColorPair(GREEN, RED, 'DATE').score);
  });
});

describe('gradeScore boundaries', () => {
  it.each([
    [1, 'A'],
    [0.85, 'A'],
    [0.8499, 'B'],
    [0.7, 'B'],
    [0.6999, 'C'],
    [0.55, 'C'],
    [0.5499, 'D'],
    [0.4, 'D'],
    [0.3999, 'F'],
    [0, 'F'],
  ])('%f → %s', (score, grade) => {
    expect(gradeScore(score)).toBe(grade);
  });
});

describe('scoreOutfitColors', () => {
  it('averages every pair', () => {
    const r = scoreOutfitColors([WHITE, CHARCOAL, '#000000'], 'WORK');
    expect(r.pairs).toHaveLength(3);
    const avg = r.pairs.reduce((s, p) => s + p.score, 0) / 3;
    expect(r.score).toBeCloseTo(avg, 2);
    expect(r.harmony).toBe('neutral');
  });

  it('labels one accent among neutrals as neutral-accent', () => {
    expect(scoreOutfitColors([RED, CHARCOAL, WHITE], 'DAILY').harmony).toBe('neutral-accent');
  });

  it('penalises more than 3 non-neutral colors by 0.10 each', () => {
    const r = scoreOutfitColors(['#FF0000', '#FFFF00', '#0000FF', '#00FF00', '#FF00FF'], 'DAILY');
    expect(r.nonNeutralCount).toBe(5);
    expect(r.penalty).toBeCloseTo(0.2, 5);
    expect(r.harmony).toBe('mixed');
    expect(r.tips.some((t) => t.includes('ثلاثة ألوان'))).toBe(true);
  });

  it('suggests a neutral when there is none', () => {
    const r = scoreOutfitColors(['#FF0000', '#0000FF'], 'DAILY');
    expect(r.tips.some((t) => t.includes('محايد'))).toBe(true);
  });

  it('suggests an accent when everything is neutral (not for work/interview)', () => {
    expect(scoreOutfitColors([WHITE, CHARCOAL], 'DATE').tips.some((t) => t.includes('لمسة لون'))).toBe(true);
    expect(scoreOutfitColors([WHITE, CHARCOAL], 'INTERVIEW').tips).toHaveLength(0);
  });

  it('a neutral work outfit beats a loud one', () => {
    const calm = scoreOutfitColors([WHITE, CHARCOAL, '#000000'], 'WORK');
    const loud = scoreOutfitColors(['#FF0000', '#00FF00', '#0000FF'], 'WORK');
    expect(calm.score).toBeGreaterThan(loud.score);
    expect(calm.grade).not.toBe('F');
  });

  it('handles empty and single-item inputs', () => {
    expect(scoreOutfitColors([], 'DAILY')).toMatchObject({ score: 0, grade: 'F' });
    expect(scoreOutfitColors([RED], 'DAILY').pairs).toHaveLength(0);
  });
});
