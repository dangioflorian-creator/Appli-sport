import { describe, it, expect, beforeEach } from 'vitest';
import { db, initDb } from '../../src/db/db';
import {
  listExercises, getExercise, createCustomExercise, archiveExercise, listTemplates, saveTemplate,
  deleteTemplate, getActiveSession, saveSession, listFinishedSessions, deleteSession, getMeta, setMeta,
} from '../../src/db/repo';
import { LIBRARY } from '../../src/domain/library';
import { startSession } from '../../src/domain/session';
import type { Template } from '../../src/domain/types';

beforeEach(async () => { await db.delete(); await db.open(); });

describe('repo', () => {
  it('initDb ajoute la bibliothèque une seule fois', async () => {
    await initDb();
    await initDb();
    expect(await listExercises()).toHaveLength(LIBRARY.length);
  });
  it('crée un exercice perso', async () => {
    const e = await createCustomExercise({ name: 'Hip thrust machine', kind: 'load', dumbbell: false });
    expect(e).toMatchObject({ name: 'Hip thrust machine', custom: true, archived: false, primary: [], secondary: [], pattern: null });
    expect(await getExercise(e.id)).toEqual(e);
  });
  it('archiveExercise garde l’exercice pour l’historique', async () => {
    await initDb();
    await archiveExercise('squat');
    expect((await listExercises()).some((e) => e.id === 'squat')).toBe(false);
    expect((await listExercises({ includeArchived: true })).some((e) => e.id === 'squat')).toBe(true);
    expect((await getExercise('squat'))?.name).toBe('Squat');
  });
  it('séance active puis terminée', async () => {
    const s = startSession(null, 1, []);
    await saveSession(s);
    expect((await getActiveSession())?.id).toBe(s.id);
    await saveSession({ ...s, endedAt: 2 });
    expect(await getActiveSession()).toBeNull();
    expect((await listFinishedSessions()).map((x) => x.id)).toEqual([s.id]);
    await deleteSession(s.id);
    expect(await listFinishedSessions()).toEqual([]);
  });
  it('modèles triés par order', async () => {
    const t = (id: string, order: number): Template => ({ id, name: id, order, targets: [], exercises: [], createdAt: 0 });
    await saveTemplate(t('b', 1));
    await saveTemplate(t('a', 0));
    expect((await listTemplates()).map((x) => x.id)).toEqual(['a', 'b']);
    await deleteTemplate('a');
    expect((await listTemplates()).map((x) => x.id)).toEqual(['b']);
  });
  it('meta', async () => {
    await setMeta('lastBackupAt', 5);
    expect(await getMeta<number>('lastBackupAt')).toBe(5);
    expect(await getMeta('x')).toBeUndefined();
  });
});

describe('syncLibrary', () => {
  it('ajoute les nouveaux exercices sans toucher aux perso ni aux archivés', async () => {
    const old = LIBRARY.slice(0, 3);
    await db.exercises.bulkAdd([...old.map((e) => ({ ...e })), { ...LIBRARY.find((e) => e.id === 'squat')!, archived: true }]);
    const perso = await createCustomExercise({ name: 'Perso', kind: 'load', dumbbell: false });
    await initDb();
    const all = await listExercises({ includeArchived: true });
    expect(all.length).toBe(LIBRARY.length + 1);
    expect((await getExercise('squat'))?.archived).toBe(true);
    expect(await getExercise(perso.id)).toEqual(perso);
    await initDb();
    expect((await listExercises({ includeArchived: true })).length).toBe(LIBRARY.length + 1);
  });
});
