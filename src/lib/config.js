// Shared constants for StoryLearn.
// Keep this file dependency-free so both the frontend and tests can import it.

export const SITE_URL = 'https://storylearn-now.pages.dev';
export const GITHUB_URL = 'https://github.com/live-by-unix/StoryLearn';

export const LANGUAGES = [
  { code: 'en', name: 'English', native: 'English' },
  { code: 'es', name: 'Spanish', native: 'Español' },
  { code: 'fr', name: 'French', native: 'Français' },
  { code: 'de', name: 'German', native: 'Deutsch' },
  { code: 'it', name: 'Italian', native: 'Italiano' },
  { code: 'pt', name: 'Portuguese', native: 'Português' },
  { code: 'ja', name: 'Japanese', native: '日本語' },
  { code: 'ko', name: 'Korean', native: '한국어' },
  { code: 'zh', name: 'Chinese', native: '中文' },
  { code: 'nl', name: 'Dutch', native: 'Nederlands' },
  { code: 'ru', name: 'Russian', native: 'Русский' },
  { code: 'ar', name: 'Arabic', native: 'العربية' },
];

export const languageName = (code) => LANGUAGES.find((l) => l.code === code)?.name ?? code;

export const CEFR_LEVELS = [
  { code: 'A1', name: 'Beginner', description: 'Basic vocabulary, short sentences, simple grammar.' },
  { code: 'A2', name: 'Elementary', description: 'Everyday language, common expressions, basic past and future tenses.' },
  { code: 'B1', name: 'Intermediate', description: 'More complex narratives, descriptions, opinions, varied grammar.' },
  { code: 'B2', name: 'Upper Intermediate', description: 'Detailed stories, idiomatic expressions, nuanced vocabulary.' },
  { code: 'C1', name: 'Advanced', description: 'Sophisticated narratives, advanced vocabulary, literary expressions.' },
  { code: 'C2', name: 'Proficient', description: 'Near-native complexity, subtle meanings, stylistic nuance.' },
];

export const GENRES = [
  'Adventure',
  'Mystery',
  'Fantasy',
  'Science fiction',
  'Comedy',
  'Drama',
  'Historical fiction',
  'Everyday life',
  'Travel',
  'Educational',
  'Horror',
];

export const STORY_LENGTHS = [
  { code: 'short', label: 'Short', words: '~300–500 words' },
  { code: 'medium', label: 'Medium', words: '~600–900 words' },
  { code: 'long', label: 'Long', words: '~1,000–1,500 words' },
];

export const lengthLabel = (code) => STORY_LENGTHS.find((l) => l.code === code)?.label ?? code;

export const ASSESSMENT_CATEGORIES = [
  { key: 'comprehension', label: 'Reading comprehension', weight: 25 },
  { key: 'grammar', label: 'Grammar', weight: 20 },
  { key: 'vocabulary', label: 'Vocabulary', weight: 15 },
  { key: 'sentence_structure', label: 'Sentence structure', weight: 15 },
  { key: 'completeness', label: 'Summary completeness', weight: 15 },
  { key: 'cefr_appropriateness', label: 'CEFR appropriateness', weight: 10 },
];

export const GRADE_COLORS = {
  excellent: '#16a34a',
  good: '#65a30d',
  fair: '#d97706',
  poor: '#dc2626',
};

export function gradeLabel(score) {
  if (score >= 85) return 'Excellent';
  if (score >= 70) return 'Good';
  if (score >= 55) return 'Satisfactory';
  if (score >= 40) return 'Needs work';
  return 'Keep practicing';
}

export function gradeColor(score) {
  if (score >= 85) return GRADE_COLORS.excellent;
  if (score >= 70) return GRADE_COLORS.good;
  if (score >= 55) return GRADE_COLORS.fair;
  return GRADE_COLORS.poor;
}
