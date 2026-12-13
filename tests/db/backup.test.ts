import { describe, it, expect, beforeEach } from 'vitest';
import { db, initDb } from '../../src/db/db';
import { exportAll, importAll, validateBackup, backupReminderDue, backupFileName, markBackedUp, parseBackup } from '../../src/db/backup';
import { createCustomExercise, listExercises, listFinishedSessions, listTemplates, saveSession, saveTemplate, setMeta } from '../../src/db/repo';
import { startSession } from '../../src/domain/session';

const DAY = 86_400_000;

async function seed() {
  await initDb();
  await createCustomExercise({ name: 'Perso', kind: 'load', dumbbell: false });
  await saveTemplate({ id: 't1', name: 'Push', order: 0, createdAt: 0, targets: [], exercises: [{ exerciseId: 'squat', sets: 3, restSec: 120 }] });
  await saveSession({ ...startSession(null, 1, []), id: 's1', endedAt: 2 });
}

beforeEach(async () => { await db.delete(); await db.open(); });

describe('sauvegarde', () => {
  it('aller-retour complet', async () => {
    await seed();
    const b = await exportAll(100);
    expect(b.app).toBe('muscu');
    expect(b.version).toBe(1);
    await db.delete(); await db.open();
    await importAll(JSON.stringify(b), 200);
    expect((await listExercises()).some((e) => e.name === 'Perso')).toBe(true);
    expect((await listTemplates()).map((t) => t.id)).toEqual(['t1']);
    expect((await listFinishedSessions()).map((s) => s.id)).toEqual(['s1']);
  });

  it.each([
    ['{}'],
    ['pas du json'],
    [JSON.stringify({ app: 'autre', version: 1, exportedAt: 1, exercises: [], templates: [], sessions: [] })],
    [JSON.stringify({ app: 'muscu', version: 2, exportedAt: 1, exercises: [], templates: [], sessions: [] })],
    [JSON.stringify({ app: 'muscu', version: 1, exportedAt: 1, exercises: [{ id: 1 }], templates: [], sessions: [] })],
  ])('importAll rejette un fichier invalide sans toucher aux données (%#)', async (raw) => {
    await seed();
    await expect(importAll(raw, 5)).rejects.toThrow(/sauvegarde/i);
    expect((await listTemplates()).map((t) => t.id)).toEqual(['t1']);
    expect((await listFinishedSessions()).map((s) => s.id)).toEqual(['s1']);
  });

  it('rejette un fichier tronqué', async () => {
    await seed();
    const raw = JSON.stringify(await exportAll(1));
    await expect(importAll(raw.slice(0, raw.length / 2), 5)).rejects.toThrow(/sauvegarde/i);
  });

  it('parseBackup valide sans rien écrire', async () => {
    await seed();
    const b = parseBackup(JSON.stringify(await exportAll(1)));
    expect(b.templates).toHaveLength(1);
    expect(() => parseBackup('{}')).toThrow(/sauvegarde/i);
  });

  it('validateBackup', () => {
    expect(validateBackup(null)).toBe(false);
    expect(validateBackup({ app: 'muscu', version: 1, exportedAt: 1, exercises: [], templates: [], sessions: [] })).toBe(true);
  });

  it('nom de fichier', () => {
    expect(backupFileName(Date.UTC(2026, 11, 13, 12))).toBe('muscu-sauvegarde-2026-12-13.json');
  });

  it('rappel de sauvegarde', async () => {
    const now = 100 * DAY;
    expect(await backupReminderDue(now)).toBe(false);
    await saveSession({ ...startSession(null, 1, []), endedAt: 2 });
    expect(await backupReminderDue(now)).toBe(true);
    await markBackedUp(now - 29 * DAY);
    expect(await backupReminderDue(now)).toBe(false);
    await setMeta('lastBackupAt', now - 31 * DAY);
    expect(await backupReminderDue(now)).toBe(true);
  });

  it('exportAll ne marque pas la sauvegarde comme faite (elle n’a pas encore quitté le téléphone)', async () => {
    await exportAll(42);
    expect(await db.meta.get('lastBackupAt')).toBeUndefined();
  });
  it('importAll n’écrit pas la date de sauvegarde', async () => {
    await seed();
    await importAll(JSON.stringify(await exportAll(1)), 5);
    expect(await db.meta.get('lastBackupAt')).toBeUndefined();
  });
});

describe('import d’une sauvegarde ancienne', () => {
  it('la bibliothèque complète revient au démarrage suivant, perso et archivés conservés', async () => {
    await seed();
    await db.exercises.update('squat', { archived: true });
    const old = await exportAll(1);
    old.exercises = old.exercises.filter((e) => e.custom || ['squat', 'developpe-couche'].includes(e.id));
    await importAll(JSON.stringify(old), 5);
    await initDb();
    const all = await listExercises({ includeArchived: true });
    expect(all.length).toBeGreaterThanOrEqual(150);
    expect(all.find((e) => e.id === 'squat')!.archived).toBe(true);
    expect(all.find((e) => e.name === 'Perso')!.custom).toBe(true);
  });
});
