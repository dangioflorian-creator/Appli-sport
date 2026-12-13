import { describe, it, expect } from 'vitest';
import { LIBRARY } from '../../src/domain/library';
import { MUSCLES, PATTERNS } from '../../src/domain/muscles';

const muscleIds = new Set(MUSCLES.map((m) => m.id as string));
const patternIds = new Set(PATTERNS.map((p) => p.id as string));

describe('bibliothèque', () => {
  it('a des ids uniques', () => {
    expect(new Set(LIBRARY.map((e) => e.id)).size).toBe(LIBRARY.length);
  });
  it('référence uniquement des muscles et schémas connus', () => {
    for (const e of LIBRARY) {
      for (const m of [...e.primary, ...e.secondary]) expect(muscleIds.has(m), `${e.id}:${m}`).toBe(true);
      if (e.pattern) expect(patternIds.has(e.pattern), `${e.id}:${e.pattern}`).toBe(true);
      expect(e.primary.length, e.id).toBeGreaterThan(0);
      expect(e.custom).toBe(false);
      expect(e.archived).toBe(false);
    }
  });
  it('couvre chaque muscle comme muscle principal', () => {
    const covered = new Set(LIBRARY.flatMap((e) => e.primary as string[]));
    for (const m of muscleIds) expect(covered.has(m), m).toBe(true);
  });
  it('contient des exercices au poids du corps et assistés', () => {
    expect(LIBRARY.find((e) => e.id === 'tractions')?.kind).toBe('bodyweight');
    expect(LIBRARY.find((e) => e.id === 'tractions-assistees')?.kind).toBe('assisted');
  });
});
