import { describe, it, expect } from 'vitest';
import { completion, exerciseTags, muscleCoverage, groupCoverage, TARGET_PRESETS, weekSummary, suggestTemplate } from '../../src/domain/coverage';
import { LIBRARY } from '../../src/domain/library';
import { MUSCLES } from '../../src/domain/muscles';
import type { Exercise, Session, Template } from '../../src/domain/types';

const byId = new Map(LIBRARY.map((e) => [e.id, e]));
const ex = (id: string) => byId.get(id)!;
const preset = (id: string) => TARGET_PRESETS.find((p) => p.id === id)!.muscles;
const DAY = 86_400_000;
const NOW = 100 * DAY;
const tpl = (name: string, ids: string[]): Template => ({ id: name, name, targets: [], order: 0, createdAt: 0, exercises: ids.map((exerciseId) => ({ exerciseId, sets: 3, restSec: 90 })) });
const sess = (id: string, at: number, ids: string[], ended = true): Session => ({
  id, name: id, templateId: null, startedAt: at, endedAt: ended ? at + 1 : null, rest: null,
  exercises: ids.map((exerciseId) => ({ exerciseId, restSec: 90, sets: [{ weightKg: 10, reps: 8, done: true }] })),
});

describe('couverture', () => {
  it('principal = 1, secondaire seul = 0,5', () => {
    const c = muscleCoverage([ex('developpe-couche')]);
    expect(c.get('pecs-milieu')).toBe(1);
    expect(c.get('triceps')).toBe(0.5);
    expect(c.has('biceps')).toBe(false);
    expect(groupCoverage(c).get('pecs')).toBe(1);
    expect(groupCoverage(c).get('bras')).toBe(0.5);
    expect(groupCoverage(c).get('dos')).toBe(0);
  });
  it('couché + incliné sur cibles push → 60 %', () => {
    const r = completion(preset('push'), [ex('developpe-couche'), ex('developpe-incline')]);
    expect(r.ratio).toBeCloseTo(0.6);
    expect(r.missing).toEqual(['delt-lateral']);
    expect(r.partial).toEqual(['delt-avant', 'triceps']);
  });
  it('aucune cible → 0', () => {
    expect(completion([], [ex('developpe-couche')]).ratio).toBe(0);
  });
  it('presets', () => {
    expect(preset('haut')).toEqual([...preset('push'), ...preset('pull')]);
    expect(preset('bas')).toEqual([...preset('jambes'), 'lombaires', 'abdos']);
    expect(preset('full').length).toBe(MUSCLES.length);
  });
});

describe('étiquettes', () => {
  it('redondant', () => {
    const t = exerciseTags(preset('push'), [ex('developpe-couche'), ex('developpe-couche-halteres')]);
    expect(t[1]).toEqual({ kind: 'redundant', withId: 'developpe-couche' });
  });
  it('complément', () => {
    const t = exerciseTags(preset('push'), [ex('developpe-couche'), ex('developpe-incline')]);
    expect(t[0]).toEqual({ kind: 'complement', muscles: ['pecs-milieu'] });
    expect(t[1]).toEqual({ kind: 'complement', muscles: ['pecs-haut'] });
  });
  it('sans muscles', () => {
    const perso: Exercise = { id: 'p', name: 'Perso', kind: 'load', primary: [], secondary: [], pattern: null, dumbbell: false, custom: true, archived: false };
    expect(exerciseTags(preset('push'), [perso])[0]).toEqual({ kind: 'no-muscles' });
  });
  it('rien de neuf → null', () => {
    const t = exerciseTags(preset('push'), [ex('developpe-couche'), ex('pec-deck')]);
    expect(t[1]).toBeNull();
  });
});

describe('semaine', () => {
  const push = ['developpe-couche', 'developpe-incline', 'elevations-laterales', 'tractions', 'rowing-barre'];
  it('ignore J-8 et la séance en cours', () => {
    const w = weekSummary([sess('old', NOW - 8 * DAY, ['squat']), sess('cur', NOW - DAY, ['squat'], false), sess('ok', NOW - DAY, ['developpe-couche'])], byId, NOW);
    expect(w.sessions.map((s) => s.id)).toEqual(['ok']);
    expect(w.groups.get('jambes-avant')).toBe(0);
    expect(w.groups.get('pecs')).toBe(1);
    expect(w.ratio).toBeGreaterThan(0);
  });
  it('suggère Legs si seules les jambes manquent', () => {
    const w = weekSummary([sess('a', NOW - DAY, [...push, 'crunch', 'curl-barre', 'extensions-lombaires'])], byId, NOW);
    const legs = tpl('Legs', ['squat', 'leg-curl', 'mollets-debout', 'souleve-de-terre-roumain']);
    expect(suggestTemplate([tpl('Push', push), legs], byId, w.groups)?.name).toBe('Legs');
  });
  it('null si tout est couvert', () => {
    const groups = new Map(['pecs', 'epaules', 'bras', 'dos', 'tronc', 'jambes-avant', 'jambes-arriere', 'mollets'].map((g) => [g, 1] as const));
    expect(suggestTemplate([tpl('Push', push)], byId, groups as never)).toBeNull();
  });
});
