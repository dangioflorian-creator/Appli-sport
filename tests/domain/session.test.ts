import { describe, it, expect } from 'vitest';
import {
  startSession, addExercise, removeExercise, replaceExercise, moveExercise, addSet, removeSet,
  updateSet, validateSet, adjustRest, skipRest, restRemaining, finishSession, toTemplate, lastSets,
} from '../../src/domain/session';
import type { Session, Template } from '../../src/domain/types';

function deepFreeze<T>(o: T): T {
  if (o && typeof o === 'object') { Object.values(o).forEach(deepFreeze); Object.freeze(o); }
  return o;
}

const tpl: Template = {
  id: 't1', name: 'Push', targets: [], order: 0, createdAt: 0,
  exercises: [
    { exerciseId: 'developpe-couche', sets: 3, restSec: 120 },
    { exerciseId: 'dips', sets: 3, restSec: 90 },
  ],
};

function done(w: number, r: number) { return { weightKg: w, reps: r, done: true, doneAt: 1 }; }
const past: Session = {
  id: 'p1', name: 'Push', templateId: 't1', startedAt: 0, endedAt: 10, rest: null,
  exercises: [{ exerciseId: 'developpe-couche', restSec: 120, sets: [done(60, 8), done(60, 8), done(60, 7)] }],
};

describe('startSession', () => {
  it('crée une séance vide depuis un modèle sans historique', () => {
    const s = startSession(tpl, 1000, []);
    expect(s.exercises).toHaveLength(2);
    expect(s.exercises[0].sets).toHaveLength(3);
    expect(s.exercises[0].sets[0]).toEqual({ weightKg: null, reps: null, done: false });
    expect(s.exercises[1].restSec).toBe(90);
    expect(s.endedAt).toBeNull();
    expect(s.rest).toBeNull();
    expect(s.name).toBe('Push');
    expect(s.startedAt).toBe(1000);
  });
  it('séance libre sans modèle', () => {
    const s = startSession(null, 0, []);
    expect(s.name).toBe('Séance libre');
    expect(s.exercises).toEqual([]);
    expect(s.templateId).toBeNull();
  });
  it('pré-remplit avec la dernière séance', () => {
    const s = startSession(tpl, 1000, [past]);
    expect(s.exercises[0].sets.map((x) => [x.weightKg, x.reps, x.done])).toEqual([[60, 8, false], [60, 8, false], [60, 7, false]]);
  });
  it('une série en plus reprend la dernière valeur connue', () => {
    const t4 = { ...tpl, exercises: [{ exerciseId: 'developpe-couche', sets: 4, restSec: 120 }] };
    const s = startSession(t4, 1000, [past]);
    expect(s.exercises[0].sets[3]).toEqual({ weightKg: 60, reps: 7, done: false });
  });
});

describe('lastSets', () => {
  it('ignore les séances en cours et prend la plus récente', () => {
    const newer: Session = { ...past, id: 'p2', startedAt: 50, endedAt: 60, exercises: [{ exerciseId: 'developpe-couche', restSec: 120, sets: [done(62.5, 6)] }] };
    const running: Session = { ...past, id: 'p3', startedAt: 100, endedAt: null, exercises: [{ exerciseId: 'developpe-couche', restSec: 120, sets: [done(99, 1)] }] };
    expect(lastSets('developpe-couche', [past, running, newer])?.[0].weightKg).toBe(62.5);
    expect(lastSets('squat', [past])).toBeNull();
  });
});

describe('opérations', () => {
  const base = deepFreeze(startSession(tpl, 0, [past]));

  it('valide une série et démarre le repos', () => {
    const s = validateSet(base, 0, 0, 1000);
    expect(s.exercises[0].sets[0].done).toBe(true);
    expect(s.exercises[0].sets[0].doneAt).toBe(1000);
    expect(s.rest).toEqual({ startedAt: 1000, durationSec: 120 });
  });
  it('ajuste et passe le repos', () => {
    const s = validateSet(base, 0, 0, 0);
    expect(adjustRest(s, 15).rest?.durationSec).toBe(135);
    expect(adjustRest(s, -200).rest?.durationSec).toBe(0);
    expect(skipRest(s).rest).toBeNull();
  });
  it('ajoute, retire, déplace et remplace des exercices', () => {
    const a = addExercise(base, 'squat', []);
    expect(a.exercises[2].exerciseId).toBe('squat');
    expect(a.exercises[2].sets).toHaveLength(3);
    expect(a.exercises[2].restSec).toBe(120);
    expect(removeExercise(a, 0).exercises.map((e) => e.exerciseId)).toEqual(['dips', 'squat']);
    expect(moveExercise(a, 2, 0).exercises.map((e) => e.exerciseId)).toEqual(['squat', 'developpe-couche', 'dips']);
    const r = replaceExercise(startSession(tpl, 0, []), 1, 'developpe-couche', [past]);
    expect(r.exercises[1].exerciseId).toBe('developpe-couche');
    expect(r.exercises[1].sets[0].weightKg).toBe(60);
  });
  it('ajoute, modifie et retire des séries', () => {
    const a = addSet(base, 0);
    expect(a.exercises[0].sets).toHaveLength(4);
    expect(a.exercises[0].sets[3]).toEqual({ weightKg: 60, reps: 7, done: false });
    const u = updateSet(a, 0, 0, { weightKg: 62.5 });
    expect(u.exercises[0].sets[0].weightKg).toBe(62.5);
    expect(removeSet(u, 0, 3).exercises[0].sets).toHaveLength(3);
  });
});

describe('restRemaining', () => {
  it('calcule à partir d’heures absolues', () => {
    expect(restRemaining({ startedAt: 0, durationSec: 120 }, 30_500)).toBe(90);
    expect(restRemaining({ startedAt: 0, durationSec: 120 }, 200_000)).toBe(0);
    expect(restRemaining(null, 5)).toBe(0);
  });
});

describe('finishSession', () => {
  it('renvoie null sans série validée', () => {
    expect(finishSession(deepFreeze(startSession(tpl, 0, [past])), 99)).toBeNull();
  });
  it('garde seulement les séries validées', () => {
    let s = startSession(tpl, 0, [past]);
    s = validateSet(s, 0, 0, 5);
    s = validateSet(s, 0, 1, 6);
    const f = finishSession(deepFreeze(s), 99)!;
    expect(f.endedAt).toBe(99);
    expect(f.rest).toBeNull();
    expect(f.exercises).toHaveLength(1);
    expect(f.exercises[0].sets).toHaveLength(2);
  });
});

describe('toTemplate', () => {
  it('transforme une séance en modèle', () => {
    let s = startSession(null, 0, []);
    s = addExercise(s, 'squat', []);
    const t = toTemplate(s, 'Jambes', 2, 77);
    expect(t.name).toBe('Jambes');
    expect(t.order).toBe(2);
    expect(t.createdAt).toBe(77);
    expect(t.targets).toEqual([]);
    expect(t.exercises).toEqual([{ exerciseId: 'squat', sets: 3, restSec: 120 }]);
  });
});

import { unvalidateSet } from '../../src/domain/session';
describe('unvalidateSet', () => {
  it('remet une série validée à faire, sans la supprimer', () => {
    let s = startSession(tpl, 0, [past]);
    s = validateSet(s, 0, 0, 5);
    const u = unvalidateSet(deepFreeze(s), 0, 0);
    expect(u.exercises[0].sets).toHaveLength(3);
    expect(u.exercises[0].sets[0]).toEqual({ weightKg: 60, reps: 8, done: false });
  });
});
