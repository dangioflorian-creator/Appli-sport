import { describe, it, expect, beforeEach } from 'vitest';
import { db } from '../../src/db/db';
import * as st from '../../src/ui/state';
import { addExercise, validateSet, updateSet } from '../../src/domain/session';
import type { Template } from '../../src/domain/types';

beforeEach(async () => {
  await db.delete(); await db.open();
  st.active.value = null; st.finished.value = []; st.templates.value = []; st.exercises.value = [];
  await st.boot();
});

const tpl: Template = { id: 't1', name: 'Push', order: 0, createdAt: 0, targets: ['pecs-milieu'],
  exercises: [{ exerciseId: 'developpe-couche', sets: 3, restSec: 120 }] };

describe('state', () => {
  it('reprend la séance active après redémarrage', async () => {
    await st.start(null);
    await st.act((s) => addExercise(s, 'squat', []));
    await st.act((s) => validateSet(s, 0, 0, Date.now()));
    st.active.value = null;
    await st.boot();
    expect(st.active.value!.exercises).toHaveLength(1);
    expect(st.active.value!.exercises[0].sets[0].done).toBe(true);
    expect(st.active.value!.rest).not.toBeNull();
  });
  it('refuse de démarrer une seconde séance', async () => {
    await st.start(null);
    const id = st.active.value!.id;
    await expect(st.start(null)).rejects.toThrow();
    expect(st.active.value!.id).toBe(id);
  });
  it('finish sans série validée ne sauvegarde rien', async () => {
    await st.start(null);
    await st.act((s) => addExercise(s, 'squat', []));
    expect(await st.finish()).toBe('empty');
    expect(st.finished.value).toHaveLength(0);
    expect(st.active.value).not.toBeNull();
  });
  it('finish met à jour le modèle si demandé', async () => {
    await st.upsertTemplate(tpl);
    await st.start('t1');
    await st.act((s) => addExercise(s, 'dips', []));
    await st.act((s) => validateSet(updateSet(s, 0, 0, { weightKg: 60, reps: 8 }), 0, 0, 1));
    await st.act((s) => validateSet(updateSet(s, 1, 0, { weightKg: null, reps: 10 }), 1, 0, 2));
    expect(await st.finish({ updateTemplate: true })).toBe('saved');
    const t = st.templates.value.find((x) => x.id === 't1')!;
    expect(t.exercises.map((e) => e.exerciseId)).toEqual(['developpe-couche', 'dips']);
    expect(t.exercises[0].sets).toBe(1);
    expect(t.targets).toEqual(['pecs-milieu']);
    expect(st.active.value).toBeNull();
    expect(st.finished.value).toHaveLength(1);
  });
  it('enregistre une séance libre comme modèle', async () => {
    await st.start(null);
    await st.act((s) => addExercise(s, 'squat', []));
    await st.act((s) => validateSet(updateSet(s, 0, 0, { weightKg: 80, reps: 5 }), 0, 0, 1));
    await st.finish({ saveAsTemplateName: 'Haut A' });
    expect(st.templates.value.map((t) => t.name)).toEqual(['Haut A']);
  });
  it('recordFlags marque les records', async () => {
    await st.start(null);
    await st.act((s) => addExercise(s, 'developpe-couche', []));
    await st.act((s) => validateSet(updateSet(s, 0, 0, { weightKg: 60, reps: 8 }), 0, 0, 1));
    await st.finish();
    await st.start(null);
    await st.act((s) => addExercise(s, 'developpe-couche', st.finished.value));
    await st.act((s) => validateSet(updateSet(s, 0, 0, { weightKg: 62.5, reps: 6 }), 0, 0, 2));
    await st.act((s) => validateSet(updateSet(s, 0, 1, { weightKg: 60, reps: 8 }), 0, 1, 3));
    expect(st.recordFlags(st.active.value!)[0]).toEqual([true, false, false]);
  });
});

import { personalRecord } from '../../src/domain/progress';
import { lastSets } from '../../src/domain/session';
describe('historique (state)', () => {
  async function doSession(w: number, r: number) {
    await st.start(null);
    await st.act((s) => addExercise(s, 'developpe-couche', st.finished.value));
    await st.act((s) => validateSet(updateSet(s, 0, 0, { weightKg: w, reps: r }), 0, 0, Date.now()));
    await st.finish();
  }
  it('supprimer une séance met à jour les records', async () => {
    await doSession(60, 8);
    await new Promise((r) => setTimeout(r, 5));
    await doSession(70, 5);
    const newest = st.finished.value[0];
    await st.deleteFinished(newest.id);
    expect(personalRecord('developpe-couche', 'load', st.finished.value)?.set).toMatchObject({ weightKg: 60, reps: 8 });
    expect(lastSets('developpe-couche', st.finished.value)?.[0]).toMatchObject({ weightKg: 60, reps: 8 });
    st.finished.value = [];
    await st.boot();
    expect(st.finished.value).toHaveLength(1);
  });
  it('saveFinished remplace la séance et retire les exercices vides', async () => {
    await doSession(60, 8);
    const s = st.finished.value[0];
    await st.saveFinished({ ...s, exercises: [{ ...s.exercises[0], sets: [{ ...s.exercises[0].sets[0], weightKg: 65 }] }, { exerciseId: 'squat', restSec: 120, sets: [] }] });
    st.finished.value = [];
    await st.boot();
    expect(st.finished.value[0].exercises).toHaveLength(1);
    expect(st.finished.value[0].exercises[0].sets[0].weightKg).toBe(65);
  });
});
