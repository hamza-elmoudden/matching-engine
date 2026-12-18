import { describe, expect, it } from 'vitest';
import {
  FASHION_NEUTRALS,
  ITTEN_WHEEL,
  analyzeColor,
  hexToHsl,
  hueDistance,
  mapToIttenPosition,
  wheelDistance,
} from '../src/index.js';
import { chroma, detectNeutral, normalizeHex } from '../src/color/color-wheel.js';

describe('hexToHsl', () => {
  it.each([
    ['#FF0000', { h: 0, s: 100, l: 50 }],
    ['#00FF00', { h: 120, s: 100, l: 50 }],
    ['#0000FF', { h: 240, s: 100, l: 50 }],
    ['#FFFFFF', { h: 0, s: 0, l: 100 }],
    ['#000000', { h: 0, s: 0, l: 0 }],
    ['#808080', { h: 0, s: 0, l: 50.2 }],
  ])('converts %s', (hex, expected) => {
    expect(hexToHsl(hex)).toEqual(expected);
  });

  it('accepts shorthand, lowercase and missing #', () => {
    expect(hexToHsl('#f00')).toEqual(hexToHsl('#FF0000'));
    expect(hexToHsl('ff0000')).toEqual(hexToHsl('#FF0000'));
    expect(normalizeHex(' #abc ')).toBe('#AABBCC');
  });

  it('converts a dark navy', () => {
    expect(hexToHsl('#1A1A2E')).toEqual({ h: 240, s: 27.8, l: 14.1 });
  });

  it('throws on invalid hex', () => {
    expect(() => hexToHsl('#GGGGGG')).toThrow(/Invalid hex/);
    expect(() => hexToHsl('#12345')).toThrow(/Invalid hex/);
    expect(() => hexToHsl('')).toThrow(/Invalid hex/);
  });
});

describe('Itten wheel', () => {
  it('has 12 positions with correct temperatures', () => {
    expect(ITTEN_WHEEL).toHaveLength(12);
    expect(ITTEN_WHEEL.map((w) => w.position)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(ITTEN_WHEEL.filter((w) => w.temperature === 'warm').map((w) => w.position)).toEqual([
      0, 1, 2, 3, 4, 11,
    ]);
  });

  it.each([
    ['#FF0000', 4], // red
    ['#0000FF', 8], // blue
    ['#FFFF00', 0], // yellow
    ['#FF8000', 2], // orange
    ['#00FF00', 10], // green
    ['#00FFFF', 9], // cyan → blue-green
    ['#FF00FF', 6], // magenta → violet
    ['#8000FF', 7], // blue-violet
    ['#FF0080', 5], // red-violet
    ['#80FF00', 11], // yellow-green
  ])('maps %s to position %i', (hex, position) => {
    expect(mapToIttenPosition(hexToHsl(hex))).toBe(position);
  });

  it('wraps hue around 360', () => {
    expect(mapToIttenPosition({ h: 355, s: 100, l: 50 })).toBe(4);
  });
});

describe('distances', () => {
  it('hueDistance is the shortest angular distance (0-180)', () => {
    expect(hueDistance(0, 180)).toBe(180);
    expect(hueDistance(350, 10)).toBe(20);
    expect(hueDistance(10, 350)).toBe(20);
    expect(hueDistance(90, 90)).toBe(0);
  });

  it('wheelDistance is the shortest path on the wheel (0-6)', () => {
    expect(wheelDistance(4, 10)).toBe(6); // red ↔ green
    expect(wheelDistance(0, 11)).toBe(1);
    expect(wheelDistance(11, 0)).toBe(1);
    expect(wheelDistance(3, 3)).toBe(0);
    expect(wheelDistance(2, 7)).toBe(5);
  });
});

describe('neutral detection', () => {
  it('defines the 11 fashion neutrals', () => {
    expect(FASHION_NEUTRALS.map((n) => n.name).sort()).toEqual(
      ['beige', 'black', 'brown', 'camel', 'charcoal', 'cream', 'gray', 'khaki', 'navy', 'olive', 'white'].sort(),
    );
  });

  it.each([
    ['#000000', 'black'],
    ['#FFFFFF', 'white'],
    ['#F5F5DC', 'beige'],
    ['#000080', 'navy'],
    ['#1A1A2E', 'navy'],
    ['#2D3436', 'charcoal'],
    ['#DFE6E9', 'gray'],
    ['#B07D56', 'camel'],
    ['#8E6F47', 'brown'],
    ['#808000', 'olive'],
    ['#FFFDD0', 'cream'],
  ])('%s is the neutral %s', (hex, name) => {
    const analysis = analyzeColor(hex);
    expect(analysis.isNeutral).toBe(true);
    expect(analysis.neutralName).toBe(name);
    expect(analysis.saturation).toBe('neutral');
  });

  it.each(['#FF0000', '#C0392B', '#27AE60', '#0000FF', '#FF8000', '#8E44AD'])(
    '%s is not neutral',
    (hex) => {
      expect(detectNeutral(hex)).toBeUndefined();
      expect(analyzeColor(hex).isNeutral).toBe(false);
    },
  );

  it('uses threshold rules (low saturation, very light, very dark)', () => {
    expect(detectNeutral('#7A7F80')).toBeDefined(); // s < 15
    expect(detectNeutral('#FFF5F8')).toBe('white'); // l > 92
    expect(detectNeutral('#100008')).toBe('black'); // l < 8
  });
});

describe('analyzeColor', () => {
  it('analyzes a vivid red', () => {
    expect(analyzeColor('#c0392b')).toEqual({
      hex: '#C0392B',
      hsl: { h: 5.6, s: 63.4, l: 46.1 },
      huePosition: 4,
      hueName: 'أحمر',
      temperature: 'warm',
      value: 'medium',
      saturation: 'vivid',
      isNeutral: false,
    });
  });

  it('uses the neutral name and temperature for neutrals', () => {
    const navy = analyzeColor('#1A1A2E');
    expect(navy.hueName).toBe('كحلي');
    expect(navy.temperature).toBe('cool');
    expect(navy.value).toBe('dark');
    const camel = analyzeColor('#B07D56');
    expect(camel.temperature).toBe('warm');
  });

  it('classifies value from lightness', () => {
    expect(analyzeColor('#FFFFFF').value).toBe('light');
    expect(analyzeColor('#000000').value).toBe('dark');
    expect(analyzeColor('#FF0000').value).toBe('medium');
  });

  it('treats pastels and dark muted colors as muted, not vivid', () => {
    expect(analyzeColor('#FFB6C1').saturation).toBe('muted'); // light pink
    expect(analyzeColor('#1E5631').saturation).toBe('muted'); // dark forest green
    expect(analyzeColor('#FF0000').saturation).toBe('vivid');
    expect(chroma({ h: 0, s: 100, l: 50 })).toBe(100);
  });

  it('marks cool hues as cool', () => {
    expect(analyzeColor('#0000FF').temperature).toBe('cool');
    expect(analyzeColor('#27AE60').temperature).toBe('cool');
  });
});
