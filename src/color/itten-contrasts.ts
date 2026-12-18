// ============================================
// Itten's 7 contrasts + 3 fashion harmonies
// Scores are 0-1; descriptions are Arabic (user-facing).
// ============================================

import { type ColorAnalysis, hueDistance, wheelDistance } from './color-wheel.js';

export interface ContrastResult {
  score: number;
  strength: string;
  description: string;
}

const result = (score: number, strength: string, description: string): ContrastResult => ({
  score,
  strength,
  description,
});

const anyNeutral = (a: ColorAnalysis, b: ColorAnalysis): boolean => a.isNeutral || b.isNeutral;

// --------------------------------------------
// 1. Contrast of Hue
// --------------------------------------------
export function contrastOfHue(a: ColorAnalysis, b: ColorAnalysis): ContrastResult {
  if (anyNeutral(a, b)) {
    return result(0.5, 'neutral', 'لون محايد في التنسيق، لذلك تباين الصبغة محدود');
  }
  const dist = wheelDistance(a.huePosition, b.huePosition);
  if (dist === 0) return result(0.3, 'none', 'نفس الصبغة، لا يوجد تباين في اللون');
  if (dist <= 2) return result(0.9, 'subtle', 'صبغات متجاورة على دائرة الألوان، تباين هادئ ومتناغم');
  if (dist <= 4) return result(0.7, 'medium', 'صبغات متباعدة بشكل ثلاثي، تباين واضح وحيوي');
  return result(0.5, 'strong', 'صبغات متقابلة على دائرة الألوان، تباين قوي جداً');
}

// --------------------------------------------
// 2. Contrast of Light-Dark
// --------------------------------------------
export function contrastOfLightDark(a: ColorAnalysis, b: ColorAnalysis): ContrastResult {
  const diff = Math.abs(a.hsl.l - b.hsl.l);
  if (diff >= 90) {
    return result(0.6, 'maximum', 'أقصى تباين بين الفاتح والداكن، قوي جداً وقد يكون حاداً');
  }
  if (diff < 10) return result(0.3, 'weak', 'درجة الإضاءة متقاربة جداً، القطع تذوب في بعضها');
  if (diff < 20) {
    const score = 0.3 + ((diff - 10) / 10) * 0.6;
    return result(score, 'low', 'تباين خفيف بين الفاتح والداكن');
  }
  if (diff <= 60) return result(0.9, 'ideal', 'تباين مثالي بين الفاتح والداكن يبرز كل قطعة');
  if (diff <= 70) {
    const score = 0.9 - ((diff - 60) / 10) * 0.3;
    return result(score, 'high', 'تباين قوي بين الفاتح والداكن');
  }
  return result(0.6, 'very-high', 'تباين حاد جداً بين الفاتح والداكن');
}

// --------------------------------------------
// 3. Contrast of Warm-Cool
// --------------------------------------------
export function contrastOfWarmCool(a: ColorAnalysis, b: ColorAnalysis): ContrastResult {
  if (a.isNeutral && b.isNeutral) {
    return result(0.5, 'neutral', 'لونان محايدان، لا يوجد تفاعل حراري');
  }
  if (a.temperature === b.temperature) {
    const label = a.temperature === 'warm' ? 'دافئة' : 'باردة';
    return result(0.85, 'unity', `ألوان ${label} معاً تعطي إحساساً بالوحدة والانسجام`);
  }
  return result(0.75, 'mixed', 'مزج بين الدافئ والبارد يخلق توازناً وحيوية');
}

// --------------------------------------------
// 4. Contrast of Complements
// --------------------------------------------
export function contrastOfComplements(a: ColorAnalysis, b: ColorAnalysis): ContrastResult {
  if (anyNeutral(a, b)) {
    return result(0, 'none', 'لا يوجد تكامل لوني مع الألوان المحايدة');
  }
  const dist = wheelDistance(a.huePosition, b.huePosition);
  if (dist === 6) return result(0.8, 'complementary', 'لونان متكاملان، كل منهما يقوّي الآخر');
  if (dist === 5) return result(0.7, 'split-complementary', 'تكامل منقسم، جريء لكن أكثر ليونة');
  return result(0, 'none', 'اللونان ليسا متكاملين');
}

// --------------------------------------------
// 5. Simultaneous Contrast (Albers) — color against skin tone
// --------------------------------------------

/** Skin with golden/yellow undertone (hue ~18-70°) is warm; pink/red/olive-blue undertones are cool. */
export function skinUndertone(skinTone: ColorAnalysis): 'warm' | 'cool' {
  return skinTone.hsl.h >= 18 && skinTone.hsl.h <= 70 ? 'warm' : 'cool';
}

export function simultaneousContrastWithSkin(
  color: ColorAnalysis,
  skinTone: ColorAnalysis,
): ContrastResult {
  if (color.isNeutral) {
    return result(0.6, 'neutral', 'اللون المحايد لا يغيّر كثيراً من مظهر البشرة');
  }
  const tooClose =
    hueDistance(color.hsl.h, skinTone.hsl.h) < 15 && Math.abs(color.hsl.l - skinTone.hsl.l) < 10;
  if (tooClose) {
    return result(0.4, 'washed-out', 'اللون قريب جداً من لون البشرة فيبدو باهتاً عليها');
  }
  const skin = skinUndertone(skinTone);
  if (skin === 'warm' && color.temperature === 'cool') {
    return result(0.9, 'enhancing', 'لون بارد يبرز دفء البشرة ويمنحها إشراقة');
  }
  if (skin === 'cool' && color.temperature === 'warm') {
    return result(0.85, 'enhancing', 'لون دافئ يضيف حيوية للبشرة ذات الطابع البارد');
  }
  return result(0.6, 'blending', 'اللون من نفس طابع البشرة، تأثير هادئ');
}

// --------------------------------------------
// 6. Contrast of Saturation
// --------------------------------------------
export function contrastOfSaturation(a: ColorAnalysis, b: ColorAnalysis): ContrastResult {
  if (anyNeutral(a, b)) {
    return result(0.5, 'neutral', 'وجود لون محايد يخفف تباين التشبع');
  }
  if (a.saturation !== b.saturation) {
    return result(0.9, 'balanced', 'لون مشبع مع لون هادئ، توازن ممتاز');
  }
  if (a.saturation === 'vivid') {
    return result(0.6, 'bold', 'لونان مشبعان معاً، إطلالة جريئة');
  }
  return result(0.7, 'safe', 'لونان هادئان معاً، إطلالة آمنة وناعمة');
}

// --------------------------------------------
// 7. Contrast of Extension (proportion)
// --------------------------------------------
export function contrastOfExtension(a: ColorAnalysis, b: ColorAnalysis): ContrastResult {
  const aVivid = a.saturation === 'vivid';
  const bVivid = b.saturation === 'vivid';
  if (aVivid && bVivid) {
    return result(0.5, 'overloaded', 'لونان قويان يتنافسان على المساحة، يفضّل تقليل أحدهما');
  }
  if (aVivid || bVivid) {
    return result(0.85, 'balanced', 'اللون القوي في مساحة أصغر مع لون هادئ، توزيع متوازن');
  }
  return result(0.7, 'calm', 'ألوان هادئة بمساحات متقاربة، توزيع مريح');
}

// --------------------------------------------
// Fashion harmonies
// --------------------------------------------
export function monochromaticHarmony(a: ColorAnalysis, b: ColorAnalysis): ContrastResult {
  if (anyNeutral(a, b) || a.huePosition !== b.huePosition) {
    return result(0, 'none', 'ليس تنسيقاً أحادي اللون');
  }
  if (Math.abs(a.hsl.l - b.hsl.l) > 15) {
    return result(0.85, 'monochromatic', 'تنسيق أحادي اللون بدرجات مختلفة، أنيق ومتماسك');
  }
  return result(0.6, 'flat', 'نفس اللون بدرجات متقاربة جداً، يحتاج تبايناً في الإضاءة');
}

export function analogousHarmony(a: ColorAnalysis, b: ColorAnalysis): ContrastResult {
  if (anyNeutral(a, b)) return result(0, 'none', 'ليس تنسيقاً متجاوراً');
  const dist = wheelDistance(a.huePosition, b.huePosition);
  if (dist >= 1 && dist <= 3) {
    return result(0.95, 'analogous', 'ألوان متجاورة على الدائرة، الخيار الأكثر أماناً في الموضة');
  }
  return result(0, 'none', 'ليس تنسيقاً متجاوراً');
}

export function neutralPairing(a: ColorAnalysis, b: ColorAnalysis): ContrastResult {
  if (anyNeutral(a, b)) {
    return result(0.9, 'neutral', 'لون محايد ينسجم مع أي لون آخر');
  }
  return result(0, 'none', 'لا يوجد لون محايد في هذا الزوج');
}
