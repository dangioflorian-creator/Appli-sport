import { describe, it, expect } from 'vitest';
import { compareSets, bestSet, isRecord } from '../../src/domain/records';

describe('compareSets', () => {
  it('charge : plus lourd gagne, puis plus de reps', () => {
    expect(compareSets('load', { weightKg: 62.5, reps: 6 }, { weightKg: 60, reps: 10 })).toBeGreaterThan(0);
    expect(compareSets('load', { weightKg: 60, reps: 9 }, { weightKg: 60, reps: 8 })).toBeGreaterThan(0);
  });
  it('assisté : moins d’assistance gagne', () => {
    expect(compareSets('assisted', { weightKg: 20, reps: 8 }, { weightKg: 30, reps: 8 })).toBeGreaterThan(0);
  });
  it('poids du corps : lest d’abord, puis reps', () => {
    expect(compareSets('bodyweight', { weightKg: null, reps: 12 }, { weightKg: null, reps: 10 })).toBeGreaterThan(0);
    expect(compareSets('bodyweight', { weightKg: 5, reps: 6 }, { weightKg: null, reps: 12 })).toBeGreaterThan(0);
  });
  it('une série sans reps n’est jamais meilleure', () => {
    expect(compareSets('load', { weightKg: 100, reps: null }, { weightKg: 60, reps: 8 })).toBeLessThan(0);
  });
});

describe('bestSet / isRecord', () => {
  it('trouve la meilleure série', () => {
    expect(bestSet('load', [{ weightKg: 60, reps: 8 }, { weightKg: 62.5, reps: 5 }])).toEqual({ weightKg: 62.5, reps: 5 });
    expect(bestSet('load', [])).toBeNull();
  });
  it('un record doit battre strictement l’historique', () => {
    expect(isRecord('load', { weightKg: 70, reps: 6 }, [{ weightKg: 70, reps: 6 }])).toBe(false);
    expect(isRecord('load', { weightKg: 70, reps: 7 }, [{ weightKg: 70, reps: 6 }])).toBe(true);
    expect(isRecord('load', { weightKg: 70, reps: 6 }, [])).toBe(false);
  });
});
