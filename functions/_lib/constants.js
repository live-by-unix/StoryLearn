// Backend constants — the authoritative validation lists for the API.
// Keep in sync with src/lib/config.js.

export const LANGUAGES = ['en', 'es', 'fr', 'de', 'it', 'pt', 'ja', 'ko', 'zh', 'nl', 'ru', 'ar'];

export const LANGUAGE_NAMES = {
  en: 'English', es: 'Spanish', fr: 'French', de: 'German', it: 'Italian',
  pt: 'Portuguese', ja: 'Japanese', ko: 'Korean', zh: 'Chinese',
  nl: 'Dutch', ru: 'Russian', ar: 'Arabic',
};

export const CEFR_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export const CEFR_ORDER = { A1: 1, A2: 2, B1: 3, B2: 4, C1: 5, C2: 6 };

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
