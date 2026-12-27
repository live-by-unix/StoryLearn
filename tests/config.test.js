import { describe, it, expect } from 'vitest';
import { gradeLabel, gradeColor, languageName, LANGUAGES, CEFR_LEVELS, GENRES } from '../src/lib/config.js';

describe('config constants', () => {
  it('exposes all required languages', () => {
    const codes = LANGUAGES.map((l) => l.code);
    for (const c of ['en', 'es', 'fr', 'de', 'it', 'pt', 'ja', 'ko', 'zh', 'nl', 'ru', 'ar']) {
      expect(codes).toContain(c);
    }
  });

  it('exposes the extended difficulty scale', () => {
    const codes = CEFR_LEVELS.map((l) => l.code);
    expect(codes).toContain('A0-');
    expect(codes).toContain('C3+');
    expect(codes.length).toBe(18);
    expect(codes[0]).toBe('A0-');
    expect(codes[codes.length - 1]).toBe('C3+');
  });

  it('exposes all required genres', () => {
    for (const g of ['Adventure', 'Mystery', 'Fantasy', 'Science fiction', 'Comedy', 'Drama',
      'Historical fiction', 'Everyday life', 'Travel', 'Educational', 'Horror']) {
      expect(GENRES).toContain(g);
    }
  });

  it('maps scores to labels and colors', () => {
    expect(gradeLabel(90)).toBe('Excellent');
    expect(gradeLabel(75)).toBe('Good');
    expect(gradeLabel(60)).toBe('Satisfactory');
    expect(gradeLabel(45)).toBe('Needs work');
    expect(gradeLabel(20)).toBe('Keep practicing');
    expect(gradeColor(90)).not.toBe(gradeColor(40));
  });

  it('resolves language names with fallback', () => {
    expect(languageName('es')).toBe('Spanish');
    expect(languageName('xx')).toBe('xx');
  });
});
