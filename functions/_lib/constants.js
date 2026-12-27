// Backend constants — the authoritative validation lists for the API.
// Keep in sync with src/lib/config.js.

export const LANGUAGES = ['en', 'es', 'fr', 'de', 'it', 'pt', 'ja', 'ko', 'zh', 'nl', 'ru', 'ar'];

export const LANGUAGE_NAMES = {
  en: 'English', es: 'Spanish', fr: 'French', de: 'German', it: 'Italian',
  pt: 'Portuguese', ja: 'Japanese', ko: 'Korean', zh: 'Chinese',
  nl: 'Dutch', ru: 'Russian', ar: 'Arabic',
};

export const CEFR_LEVELS = [
  'A0-', 'A0', 'A0+', 'A1', 'A1+', 'A2', 'A2+', 'B1', 'B1+',
  'B2', 'B2+', 'C1', 'C1+', 'C2-', 'C2', 'C2+', 'C3', 'C3+',
];

export const CEFR_ORDER = {
  'A0-': 0, A0: 1, 'A0+': 2, A1: 3, 'A1+': 4, A2: 5, 'A2+': 6,
  B1: 7, 'B1+': 8, B2: 9, 'B2+': 10, C1: 11, 'C1+': 12,
  'C2-': 13, C2: 14, 'C2+': 15, C3: 16, 'C3+': 17,
};

export const CEFR_DESCRIPTIONS = {
  'A0-': 'Pre-Beginner — extremely easy: isolated words, labels, pictures; single-word responses; no full sentences.',
  A0: 'Absolute Beginner — extremely easy: single words and very short phrases, present tense only, heavy cognate use.',
  'A0+': 'Novice Starter — very easy: two-to-four-word phrases, formulaic chunks, heavy repetition.',
  A1: 'Beginner — very easy: basic vocabulary, short sentences, simple present and past.',
  'A1+': 'Elementary Plus — easy: slightly longer sentences, common expressions, basic connectors.',
  A2: 'Elementary — easy to moderate: everyday language, common expressions, basic past and future tenses.',
  'A2+': 'Pre-Intermediate — moderate: connected sentences, frequent phrases, some complex structures.',
  B1: 'Intermediate — moderate: more complex narratives, descriptions, opinions, varied grammar.',
  'B1+': 'Upper-Basic — moderate to challenging: richer vocabulary, hypothesis language, fewer supports.',
  B2: 'Upper Intermediate — challenging: detailed stories, idiomatic expressions, nuanced vocabulary.',
  'B2+': 'Advanced-Basic — challenging plus: complex syntax, abstract topics, precise word choice.',
  C1: 'Advanced — hard: sophisticated narratives, advanced vocabulary, literary expressions.',
  'C1+': 'Proficient Plus — very hard: subtle meaning, stylistic devices, near-fluent complexity.',
  'C2-': 'Upper-Proficient — very hard: sophisticated control with only rare non-native slips; complex argumentation.',
  C2: 'Proficient — extremely hard: near-native complexity, subtle meanings, stylistic nuance.',
  'C2+': 'Near-Native Expert — extremely hard plus: literary mastery, rare vocabulary, implicit meaning, stylistic virtuosity.',
  C3: 'Native Mastery — beyond benchmark: native-level idiom, register control, pragmatic nuance, stylistic range.',
  'C3+': 'Virtuoso — ultimate: literary experimentation, archaic or rare registers, rhetorical mastery beyond native benchmarks.',
};

export const GENRES = [
  'Adventure', 'Mystery', 'Fantasy', 'Science fiction', 'Comedy', 'Drama',
  'Historical fiction', 'Everyday life', 'Travel', 'Educational', 'Horror',
];

export const STORY_LENGTHS = ['short', 'medium', 'long'];

export const LENGTH_WORDS = {
  short: 'approximately 300-500 words',
  medium: 'approximately 600-900 words',
  long: 'approximately 1000-1500 words',
};

export const ASSESSMENT_CATEGORIES = [
  'comprehension', 'grammar', 'vocabulary',
  'sentence_structure', 'completeness', 'cefr_appropriateness',
];

export const CATEGORY_WEIGHTS = {
  comprehension: 25,
  grammar: 20,
  vocabulary: 15,
  sentence_structure: 15,
  completeness: 15,
  cefr_appropriateness: 10,
};
