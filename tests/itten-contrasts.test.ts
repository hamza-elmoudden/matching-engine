import { describe, expect, it } from 'vitest';
import { analyzeColor } from '../src/index.js';
import {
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
  skinUndertone,
} from '../src/color/itten-contrasts.js';
import { ARABIC } from './fixtures.js';

const c = analyzeColor;
const red = c('#FF0000');
const orange = c('#FF8000');
const yellow = c('#FFFF00');
const green = c('#00FF00');
const blue = c('#0000FF');
const black = c('#000000');
const white = c('#FFFFFF');
const charcoal = c('#2D3436');
const darkRed = c('#8B0000');
const dustyPink = c('#C08081'); // muted red

describe('1. contrast of hue', () => {
  it('scores by wheel distance', () => {
    expect(contrastOfHue(red, red).score).toBe(0.3); // same
    expect(contrastOfHue(red, orange).score).toBe(0.9); // adjacent (2)
    expect(contrastOfHue(red, yellow).score).toBe(0.7); // dist 4
    expect(contrastOfHue(red, green).score).toBe(0.5); // complementary
  });

  it('returns 0.5 when a neutral is involved', () => {
    expect(contrastOfHue(red, black).score).toBe(0.5);
    expect(contrastOfHue(white, black).score).toBe(0.5);
  });
});

describe('2. contrast of light-dark', () => {
  it('black + white is the maximum contrast', () => {
    const r = contrastOfLightDark(black, white);
    expect(r.strength).toBe('maximum');
    expect(r.score).toBe(0.6);
  });

  it('rewards the 20-60% sweet spot', () => {
    expect(contrastOfLightDark(red, black).score).toBe(0.9); // 50% diff
  });

  it('penalises nearly identical lightness', () => {
    expect(contrastOfLightDark(red, green).score).toBe(0.3); // both l=50
  });

  it('interpolates between bands', () => {
    const r = contrastOfLightDark(c('#808080'), c('#A6A6A6')); // ~15% diff
    expect(r.score).toBeGreaterThan(0.3);
    expect(r.score).toBeLessThan(0.9);
  });
});

describe('3. contrast of warm-cool', () => {
  it('same temperature = unity', () => {
    expect(contrastOfWarmCool(red, orange).score).toBe(0.85);
    expect(contrastOfWarmCool(blue, green).score).toBe(0.85);
  });
  it('warm + cool = mixed', () => {
    expect(contrastOfWarmCool(red, blue).score).toBe(0.75);
  });
  it('both neutral = 0.5', () => {
    expect(contrastOfWarmCool(black, white).score).toBe(0.5);
  });
});

describe('4. contrast of complements', () => {
  it('red + green are complementary', () => {
    const r = contrastOfComplements(red, green);
    expect(r.score).toBe(0.8);
    expect(r.strength).toBe('complementary');
  });
  it('distance 5 is split-complementary', () => {
    expect(contrastOfComplements(orange, c('#8000FF')).score).toBe(0.7); // 2 ↔ 7
  });
  it('non-complements and neutrals score 0', () => {
    expect(contrastOfComplements(red, orange).score).toBe(0);
    expect(contrastOfComplements(red, black).score).toBe(0);
  });
});

describe('5. simultaneous contrast with skin (Albers)', () => {
  const warmSkin = c('#C68642');
  const coolSkin = c('#E8B4B8');

  it('detects undertone', () => {
    expect(skinUndertone(warmSkin)).toBe('warm');
    expect(skinUndertone(coolSkin)).toBe('cool');
  });
  it('warm skin + cool accent enhances', () => {
    expect(simultaneousContrastWithSkin(blue, warmSkin).score).toBe(0.9);
  });
  it('cool skin + warm accent enhances', () => {
    expect(simultaneousContrastWithSkin(orange, coolSkin).score).toBe(0.85);
  });
  it('same temperature blends; neutrals are unaffected', () => {
    expect(simultaneousContrastWithSkin(yellow, warmSkin).score).toBe(0.6);
    expect(simultaneousContrastWithSkin(black, warmSkin).score).toBe(0.6);
  });
  it('a color too close to the skin washes out', () => {
    expect(simultaneousContrastWithSkin(c('#E0A060'), c('#D89858')).score).toBe(0.4);
  });
});

describe('6. contrast of saturation', () => {
  it('vivid + muted is best', () => {
    expect(contrastOfSaturation(red, dustyPink).score).toBe(0.9);
  });
  it('vivid + vivid is bold', () => {
    expect(contrastOfSaturation(red, blue).score).toBe(0.6);
  });
  it('muted + muted is safe', () => {
    expect(contrastOfSaturation(dustyPink, c('#5F8F7A')).score).toBe(0.7);
  });
  it('neutral involved = 0.5', () => {
    expect(contrastOfSaturation(red, white).score).toBe(0.5);
  });
});

describe('7. contrast of extension', () => {
  it('vivid with muted/neutral is balanced', () => {
    expect(contrastOfExtension(red, charcoal).score).toBe(0.85);
    expect(contrastOfExtension(red, dustyPink).score).toBe(0.85);
  });
  it('two vivids are overloaded', () => {
    expect(contrastOfExtension(red, blue).score).toBe(0.5);
  });
});

describe('fashion harmonies', () => {
  it('monochromatic: same hue, different value', () => {
    expect(monochromaticHarmony(red, darkRed).score).toBe(0.85);
    expect(monochromaticHarmony(red, red).score).toBe(0.6); // no value contrast
    expect(monochromaticHarmony(red, blue).score).toBe(0);
  });
  it('analogous: red + orange', () => {
    expect(analogousHarmony(red, orange).score).toBe(0.95);
    expect(analogousHarmony(red, green).score).toBe(0);
    expect(analogousHarmony(red, red).score).toBe(0);
  });
  it('neutral pairing: neutral + anything', () => {
    expect(neutralPairing(black, red).score).toBe(0.9);
    expect(neutralPairing(black, white).score).toBe(0.9);
    expect(neutralPairing(red, blue).score).toBe(0);
  });
});

describe('descriptions', () => {
  it('are in Arabic and scores stay within 0-1', () => {
    const fns = [
      contrastOfHue,
      contrastOfLightDark,
      contrastOfWarmCool,
      contrastOfComplements,
      contrastOfSaturation,
      contrastOfExtension,
      monochromaticHarmony,
      analogousHarmony,
      neutralPairing,
      simultaneousContrastWithSkin,
    ];
    const samples = [red, orange, green, blue, black, white, dustyPink];
    for (const fn of fns) {
      for (const a of samples) {
        for (const b of samples) {
          const r = fn(a, b);
          expect(r.description).toMatch(ARABIC);
          expect(r.score).toBeGreaterThanOrEqual(0);
          expect(r.score).toBeLessThanOrEqual(1);
        }
      }
    }
  });
});
