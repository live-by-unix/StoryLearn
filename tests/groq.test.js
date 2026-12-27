import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  extractJson, validateStory, validateAssessment,
  computeOverallScore, estimateWritingLevel,
} from '../functions/_lib/groq.js';

describe('extractJson', () => {
  it('parses plain JSON', () => {
    expect(extractJson('{"a":1}')).toEqual({ a: 1 });
  });
  it('parses fenced JSON', () => {
    expect(extractJson('```json\n{"a":2}\n```')).toEqual({ a: 2 });
  });
  it('extracts JSON surrounded by prose', () => {
    expect(extractJson('Here is the result: {"a":3} hope that helps')).toEqual({ a: 3 });
  });
  it('returns null on garbage', () => {
    expect(extractJson('not json at all')).toBeNull();
    expect(extractJson('')).toBeNull();
    expect(extractJson(null)).toBeNull();
  });
});

describe('validateStory', () => {
  const good = {
    title: 'El gato',
    content: 'a'.repeat(300),
    vocabulary: [{ word: 'gato', definition: 'cat', translation: 'cat' }, { bad: true }],
    characters: ['Gato'],
    main_events: ['event1'],
    key_points: ['point1'],
    reference_summary: 'summary',
  };
  it('accepts a valid story and sanitizes vocabulary', () => {
    const s = validateStory(good);
    expect(s.title).toBe('El gato');
    expect(s.vocabulary).toHaveLength(1);
    expect(s.vocabulary[0].word).toBe('gato');
  });
  it('rejects missing title/content', () => {
    expect(validateStory({ ...good, title: '' })).toBeNull();
    expect(validateStory({ ...good, content: 'short' })).toBeNull();
    expect(validateStory(null)).toBeNull();
  });
});

describe('computeOverallScore', () => {
  it('computes weighted score deterministically', () => {
    // all 100 -> 100; all 0 -> 0
    expect(computeOverallScore({
      comprehension: 100, grammar: 100, vocabulary: 100,
      sentence_structure: 100, completeness: 100, cefr_appropriateness: 100,
    })).toBe(100);
    expect(computeOverallScore({})).toBe(0);
    // comprehension 100 (25%) + rest 0 = 25
    expect(computeOverallScore({ comprehension: 100 })).toBe(25);
    // clamps out-of-range values
    expect(computeOverallScore({ comprehension: 500 })).toBe(25);
    expect(computeOverallScore({ comprehension: -10 })).toBe(0);
  });
});

describe('validateAssessment', () => {
  const raw = {
    category_scores: { comprehension: 80, grammar: 90 },
    explanation: 'ok',
    did_well: ['good vocab'],
    missed: ['ending'],
    incorrect_sentences: [{ original: 'bad', corrected: 'good', explanation: 'x', category: 'grammar' }],
    vocabulary_alternatives: ['better'],
    grammar_recommendations: ['use past tense'],
    suggested_exercises: ['write 3 sentences'],
    estimated_cefr: 'B1',
    next_steps: ['read more'],
  };
  it('normalizes and computes overall score', () => {
    const a = validateAssessment(raw);
    expect(a.overall_score).toBe(computeOverallScore({ comprehension: 80, grammar: 90 }));
    expect(a.category_scores.sentence_structure).toBe(0); // missing -> 0
    expect(a.estimated_cefr).toBe('B1');
    expect(a.corrections).toHaveLength(1);
  });
  it('rejects invalid estimated_cefr', () => {
    const a = validateAssessment({ ...raw, estimated_cefr: 'Z9' });
    expect(a.estimated_cefr).toBeNull();
  });
  it('returns null for garbage', () => {
    expect(validateAssessment('nope')).toBeNull();
    expect(validateAssessment(null)).toBeNull();
  });
});

describe('estimateWritingLevel', () => {
  it('requires at least 2 samples', () => {
    expect(estimateWritingLevel(['B1'])).toBeNull();
    expect(estimateWritingLevel([])).toBeNull();
    expect(estimateWritingLevel(null)).toBeNull();
  });
  it('averages recent levels', () => {
    // orders: A2=3, B1=5 -> avg 4 -> 'A2+'
    expect(estimateWritingLevel(['A2', 'B1'])).toBe('A2+');
    // B1=5,B1=5,B2=7 -> avg 5.67 -> 6 -> 'B1+'
    expect(estimateWritingLevel(['B1', 'B1', 'B2'])).toBe('B1+');
    expect(estimateWritingLevel(['A0', 'A0'])).toBe('A0');
  });
});
