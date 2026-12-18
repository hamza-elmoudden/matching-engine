// ============================================
// User-facing text in English, Arabic and French
// ============================================

import { FASHION_NEUTRALS, ITTEN_WHEEL } from './color/color-wheel.js';
import type { HarmonyType } from './color/compatibility-scorer.js';
import type { ClothingCategory, Occasion } from './style/style-rules.js';

export type Language = 'en' | 'ar' | 'fr';

export const LANGUAGES: readonly Language[] = ['en', 'ar', 'fr'];

type Text = Record<Language, string>;

/** Outfit tips that don't depend on a category. */
export type FixedTipCode =
  | 'noItems'
  | 'singleItem'
  | 'tooManyColors'
  | 'addNeutral'
  | 'allNeutral'
  | 'noShoes'
  | 'patternClash'
  | 'formalityGap';

export type TipCode = FixedTipCode | `addPiece:${ClothingCategory}`;

const TIPS: Record<FixedTipCode, Text> = {
  noItems: {
    en: 'There are no pieces to score for color',
    ar: 'لا توجد قطع لتقييم ألوانها',
    fr: 'Aucune pièce à évaluer pour les couleurs',
  },
  singleItem: {
    en: 'Add more pieces to get a full color rating',
    ar: 'أضف قطعاً أخرى للحصول على تقييم كامل للألوان',
    fr: 'Ajoutez d’autres pièces pour obtenir une évaluation complète des couleurs',
  },
  tooManyColors: {
    en: 'That is a lot of colors; try to keep to three at most',
    ar: 'عدد الألوان كبير، حاول الاكتفاء بثلاثة ألوان كحد أقصى',
    fr: 'Il y a beaucoup de couleurs, essayez de vous limiter à trois',
  },
  addNeutral: {
    en: 'Add a neutral piece (white, black, navy or beige) to calm the look',
    ar: 'أضف قطعة بلون محايد (أبيض، أسود، كحلي أو بيج) لتهدئة الإطلالة',
    fr: 'Ajoutez une pièce neutre (blanc, noir, bleu marine ou beige) pour adoucir la tenue',
  },
  allNeutral: {
    en: 'The look is entirely neutral; add one touch of color with an accessory or shoes',
    ar: 'الإطلالة محايدة بالكامل، أضف لمسة لون واحدة عبر إكسسوار أو حذاء',
    fr: 'La tenue est entièrement neutre, ajoutez une touche de couleur avec un accessoire ou des chaussures',
  },
  noShoes: {
    en: 'Your wardrobe has no suitable shoes for this look; add a pair to complete it',
    ar: 'لا يوجد حذاء مناسب في خزانتك لهذه الإطلالة، أضف حذاءً يكمل التنسيق',
    fr: 'Aucune chaussure de votre garde-robe ne convient à cette tenue, ajoutez-en une paire pour la compléter',
  },
  patternClash: {
    en: 'Avoid pairing two similar patterns; keep one of the pieces solid',
    ar: 'تجنب الجمع بين نقشتين متشابهتين، واجعل إحدى القطعتين سادة',
    fr: 'Évitez d’associer deux motifs similaires, gardez l’une des pièces unie',
  },
  formalityGap: {
    en: 'The pieces differ a lot in formality; choose ones that are closer',
    ar: 'مستويات الرسمية بين القطع متباعدة، اختر قطعاً أقرب في الرسمية',
    fr: 'Les pièces ont des niveaux de formalité très différents, choisissez-en de plus proches',
  },
};

const CATEGORY_NAMES: Record<ClothingCategory, Text> = {
  TOP: { en: 'top', ar: 'القطعة العلوية', fr: 'haut' },
  BOTTOM: { en: 'bottom', ar: 'القطعة السفلية', fr: 'bas' },
  SHOES: { en: 'shoes', ar: 'الحذاء', fr: 'chaussures' },
  OUTERWEAR: { en: 'outer layer', ar: 'المعطف', fr: 'manteau' },
  ACCESSORY: { en: 'accessory', ar: 'الإكسسوار', fr: 'accessoire' },
  DRESS: { en: 'dress', ar: 'الفستان', fr: 'robe' },
  BAG: { en: 'bag', ar: 'الحقيبة', fr: 'sac' },
};

const OCCASION_NAMES: Record<Occasion, Text> = {
  DAILY: { en: 'everyday wear', ar: 'الاستخدام اليومي', fr: 'le quotidien' },
  WORK: { en: 'work', ar: 'العمل', fr: 'le travail' },
  CASUAL_OUTING: { en: 'a casual outing', ar: 'النزهة', fr: 'une sortie décontractée' },
  DATE: { en: 'a date', ar: 'الموعد', fr: 'un rendez-vous' },
  PARTY: { en: 'a party', ar: 'الحفلة', fr: 'une fête' },
  WEDDING: { en: 'a wedding', ar: 'العرس', fr: 'un mariage' },
  TRAVEL: { en: 'travel', ar: 'السفر', fr: 'un voyage' },
  GYM: { en: 'the gym', ar: 'الرياضة', fr: 'le sport' },
  INTERVIEW: { en: 'a job interview', ar: 'مقابلة العمل', fr: 'un entretien d’embauche' },
};

const HARMONY_NAMES: Record<HarmonyType, Text> = {
  neutral: { en: 'Neutral palette', ar: 'تنسيق محايد', fr: 'Palette neutre' },
  'neutral-accent': { en: 'Neutrals with an accent', ar: 'محايد مع لون مميز', fr: 'Neutres avec une touche de couleur' },
  monochromatic: { en: 'Monochrome', ar: 'تنسيق أحادي اللون', fr: 'Monochrome' },
  analogous: { en: 'Analogous colors', ar: 'ألوان متجاورة', fr: 'Couleurs voisines' },
  complementary: { en: 'Complementary colors', ar: 'ألوان متكاملة', fr: 'Couleurs complémentaires' },
  triadic: { en: 'Triadic palette', ar: 'تنسيق ثلاثي', fr: 'Palette triadique' },
  mixed: { en: 'Mixed colors', ar: 'ألوان متنوعة', fr: 'Couleurs variées' },
};

const HARMONY_REASONS: Record<HarmonyType, Text> = {
  neutral: {
    en: 'neutrals give a balanced, elegant look that is easy to style',
    ar: 'الألوان المحايدة تمنح إطلالة متوازنة وأنيقة يسهل تنسيقها',
    fr: 'les neutres donnent une allure équilibrée et élégante, facile à assortir',
  },
  'neutral-accent': {
    en: 'the neutrals frame the accent color and make it the focal point',
    ar: 'الألوان المحايدة تحتضن اللون المميز وتجعله نقطة الجذب',
    fr: 'les neutres mettent en valeur la couleur d’accent et en font le point fort',
  },
  monochromatic: {
    en: 'shades of one color give a cohesive, refined appearance',
    ar: 'درجات اللون الواحد تعطي مظهراً متماسكاً وراقياً',
    fr: 'les nuances d’une même couleur créent une allure cohérente et raffinée',
  },
  analogous: {
    en: 'neighbouring colors on the color wheel blend naturally',
    ar: 'الألوان المتجاورة على دائرة الألوان تنسجم بشكل طبيعي',
    fr: 'les couleurs voisines sur le cercle chromatique s’accordent naturellement',
  },
  complementary: {
    en: 'complementary colors strengthen each other and bring the look to life',
    ar: 'الألوان المتكاملة تقوّي بعضها وتمنح الإطلالة حيوية',
    fr: 'les couleurs complémentaires se renforcent et dynamisent la tenue',
  },
  triadic: {
    en: 'the three-way scheme creates a lively balance between colors',
    ar: 'التنسيق الثلاثي يعطي توازناً حيوياً بين الألوان',
    fr: 'l’accord triadique crée un équilibre vivant entre les couleurs',
  },
  mixed: {
    en: 'this color mix is bold and needs confidence to wear',
    ar: 'مزيج الألوان جريء ويحتاج إلى ثقة في ارتدائه',
    fr: 'ce mélange de couleurs est audacieux et demande de l’assurance',
  },
};

const STYLE_SENTENCES: Record<'high' | 'medium' | 'low', Text> = {
  high: {
    en: 'Formality and style are consistent across all pieces.',
    ar: 'مستوى الرسمية والأسلوب متناسقان بين جميع القطع.',
    fr: 'La formalité et le style sont cohérents entre toutes les pièces.',
  },
  medium: {
    en: 'The styles of the pieces are reasonably compatible.',
    ar: 'الأسلوب متوافق بشكل مقبول بين القطع.',
    fr: 'Les styles des pièces sont plutôt compatibles.',
  },
  low: {
    en: 'There is a clear difference in style between the pieces.',
    ar: 'هناك اختلاف واضح في الأسلوب بين القطع.',
    fr: 'Il y a une nette différence de style entre les pièces.',
  },
};

const FRENCH_COLORS: Record<string, string> = {
  Yellow: 'jaune',
  'Yellow-Orange': 'jaune orangé',
  Orange: 'orange',
  'Red-Orange': 'rouge orangé',
  Red: 'rouge',
  'Red-Violet': 'rouge violacé',
  Violet: 'violet',
  'Blue-Violet': 'bleu violet',
  Blue: 'bleu',
  'Blue-Green': 'bleu vert',
  Green: 'vert',
  'Yellow-Green': 'vert jaune',
  black: 'noir',
  white: 'blanc',
  gray: 'gris',
  navy: 'bleu marine',
  beige: 'beige',
  camel: 'camel',
  brown: 'marron',
  cream: 'crème',
  khaki: 'kaki',
  olive: 'olive',
  charcoal: 'anthracite',
};

/** Color names in every language, keyed by the Arabic `ColorAnalysis.hueName`. */
export const COLOR_NAMES: ReadonlyMap<string, Text> = new Map(
  [...ITTEN_WHEEL, ...FASHION_NEUTRALS].map(({ name, nameAr }) => [
    nameAr,
    { en: name.toLowerCase(), ar: nameAr, fr: FRENCH_COLORS[name] },
  ]),
);

/** Translates an Arabic hue name; unknown names are returned unchanged. */
export function colorName(hueName: string, lang: Language): string {
  return COLOR_NAMES.get(hueName)?.[lang] ?? hueName;
}

export function renderTip(code: TipCode, lang: Language): string {
  if (!code.startsWith('addPiece:')) return TIPS[code as FixedTipCode][lang];
  const category = CATEGORY_NAMES[code.slice('addPiece:'.length) as ClothingCategory][lang];
  return {
    en: `We suggest adding a suitable ${category} for this season`,
    ar: `ننصح بإضافة ${category} مناسب لهذا الموسم`,
    fr: `Nous vous conseillons d’ajouter un ${category} adapté à cette saison`,
  }[lang];
}

function joinList(parts: string[], lang: Language): string {
  if (parts.length <= 1) return parts.join('');
  const head = parts.slice(0, -1).join(lang === 'ar' ? '، ' : ', ');
  const and = { en: ' and ', ar: ' و', fr: ' et ' }[lang];
  return `${head}${and}${parts[parts.length - 1]}`;
}

export interface ExplanationInput {
  items: { role: ClothingCategory; hueName: string }[];
  occasion: Occasion;
  harmony: HarmonyType;
  /** 0-1 style score */
  style: number;
}

export function renderExplanation(input: ExplanationInput, lang: Language): string {
  const pieces = joinList(
    input.items.map((i) => `${CATEGORY_NAMES[i.role][lang]} (${colorName(i.hueName, lang)})`),
    lang,
  );
  const occasion = OCCASION_NAMES[input.occasion][lang];
  const harmony = HARMONY_NAMES[input.harmony][lang];
  const reason = HARMONY_REASONS[input.harmony][lang];
  const level = input.style >= 0.8 ? 'high' : input.style >= 0.6 ? 'medium' : 'low';
  const sentence = STYLE_SENTENCES[level][lang];
  return {
    en: `For ${occasion}, we picked: ${pieces}. ${harmony}: ${reason}. ${sentence}`,
    ar: `اخترنا ${pieces} لمناسبة ${occasion}، بتنسيق "${harmony}": ${reason}. ${sentence}`,
    fr: `Pour ${occasion}, nous avons choisi : ${pieces}. ${harmony} : ${reason}. ${sentence}`,
  }[lang];
}
