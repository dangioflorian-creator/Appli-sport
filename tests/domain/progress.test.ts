import { describe, it, expect } from 'vitest';
import { exerciseSeries, personalRecord, exercisesDone, weeklyCounts, metricFor } from '../../src/domain/progress';
import type { Session, SetEntry } from '../../src/domain/types';

const DAY = 86_400_000;
const set = (w: number | null, r: number): SetEntry => ({ weightKg: w, reps: r, done: true, doneAt: 1 });
function sess(id: string, at: number, exerciseId: string, sets: SetEntry[], ended = true): Session {
  return { id, name: id, templateId: null, startedAt: at, endedAt: ended ? at + 1 : null, rest: null, exercises: [{ exerciseId, restSec: 120, sets }] };
}

describe('exerciseSeries', () => {
  it('un point par séance, trié par date, meilleure série', () => {
    const s = [sess('b', 2 * DAY, 'dc', [set(62.5, 5)]), sess('a', DAY, 'dc', [set(60, 8), set(57.5, 10)]), sess('c', 3 * DAY, 'dc', [set(62.5, 6)])];
    const { metric, points } = exerciseSeries('dc', 'load', s);
    expect(metric).toBe('weight');
    expect(points.map((p) => p.value)).toEqual([60, 62.5, 62.5]);
    expect(points.map((p) => p.sessionId)).toEqual(['a', 'b', 'c']);
  });
  it('ignore les séances en cours', () => {
    expect(exerciseSeries('dc', 'load', [sess('x', 1, 'dc', [set(99, 1)], false)]).points).toEqual([]);
  });
  it('poids du corps : reps sans lest, poids avec lest', () => {
    expect(metricFor('bodyweight', [sess('a', 1, 'tr', [set(null, 10)])], 'tr')).toBe('reps');
    const s = [sess('a', 1, 'tr', [set(null, 10)]), sess('b', 2, 'tr', [set(5, 6)])];
    expect(metricFor('bodyweight', s, 'tr')).toBe('weight');
    expect(exerciseSeries('tr', 'bodyweight', [sess('a', 1, 'tr', [set(null, 10), set(null, 12)])]).points[0].value).toBe(12);
  });
  it('assisté : valeur = assistance', () => {
    const { points } = exerciseSeries('ta', 'assisted', [sess('a', 1, 'ta', [set(30, 8), set(25, 6)])]);
    expect(points[0].value).toBe(25);
  });
});

describe('personalRecord', () => {
  it('assisté : la plus faible assistance', () => {
    const r = personalRecord('ta', 'assisted', [sess('a', 1, 'ta', [set(30, 8)]), sess('b', 5, 'ta', [set(20, 6)])]);
    expect(r).toEqual({ set: expect.objectContaining({ weightKg: 20, reps: 6 }), at: 5 });
  });
  it('null si jamais fait', () => {
    expect(personalRecord('zz', 'load', [])).toBeNull();
    expect(exerciseSeries('zz', 'load', []).points).toEqual([]);
  });
});

describe('exercisesDone', () => {
  it('trie par dernière date', () => {
    const r = exercisesDone([sess('a', 1, 'x', [set(1, 1)]), sess('b', 5, 'y', [set(1, 1)]), sess('c', 3, 'x', [set(1, 1)])]);
    expect(r).toEqual([{ exerciseId: 'y', lastAt: 5, count: 1 }, { exerciseId: 'x', lastAt: 3, count: 2 }]);
  });
});

describe('weeklyCounts', () => {
  it('fenêtres glissantes de 7 jours', () => {
    const now = 100 * DAY;
    const s = [0, 6, 7, 20].map((d, i) => sess(String(i), now - d * DAY, 'x', [set(1, 1)]));
    expect(weeklyCounts(s, now, 3)).toEqual([1, 1, 2]);
  });
});
