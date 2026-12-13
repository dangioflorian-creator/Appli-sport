import { db } from './db';
import { getMeta, listFinishedSessions, setMeta } from './repo';
import type { Exercise, Session, Template } from '../domain/types';

export interface BackupFile {
  app: 'muscu'; version: 1; exportedAt: number;
  exercises: Exercise[]; templates: Template[]; sessions: Session[];
}

const INVALID = 'Ce fichier n’est pas une sauvegarde valide de l’appli.';
const KINDS = ['load', 'bodyweight', 'assisted'];

export async function exportAll(now: number): Promise<BackupFile> {
  const [exercises, templates, sessions] = await Promise.all([db.exercises.toArray(), db.templates.toArray(), db.sessions.toArray()]);
  return { app: 'muscu', version: 1, exportedAt: now, exercises, templates, sessions };
}

export function backupFileName(now: number): string {
  return `muscu-sauvegarde-${new Date(now).toISOString().slice(0, 10)}.json`;
}

export function backupBlob(b: BackupFile): Blob {
  return new Blob([JSON.stringify(b)], { type: 'application/json' });
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null;
const isStr = (x: unknown) => typeof x === 'string';
const isNum = (x: unknown) => typeof x === 'number' && Number.isFinite(x);

function validExercise(x: unknown): boolean {
  return isObj(x) && isStr(x.id) && isStr(x.name) && KINDS.includes(x.kind as string)
    && Array.isArray(x.primary) && Array.isArray(x.secondary) && typeof x.archived === 'boolean';
}
function validTemplate(x: unknown): boolean {
  return isObj(x) && isStr(x.id) && isStr(x.name) && isNum(x.order) && Array.isArray(x.exercises) && Array.isArray(x.targets)
    && x.exercises.every((e) => isObj(e) && isStr(e.exerciseId) && isNum(e.sets) && isNum(e.restSec));
}
function validSession(x: unknown): boolean {
  return isObj(x) && isStr(x.id) && isStr(x.name) && isNum(x.startedAt) && (x.endedAt === null || isNum(x.endedAt))
    && Array.isArray(x.exercises)
    && x.exercises.every((e) => isObj(e) && isStr(e.exerciseId) && Array.isArray(e.sets) && e.sets.every((s) => isObj(s) && typeof s.done === 'boolean'));
}

export function validateBackup(x: unknown): x is BackupFile {
  return isObj(x) && x.app === 'muscu' && x.version === 1 && isNum(x.exportedAt)
    && Array.isArray(x.exercises) && x.exercises.every(validExercise)
    && Array.isArray(x.templates) && x.templates.every(validTemplate)
    && Array.isArray(x.sessions) && x.sessions.every(validSession);
}

/** À appeler seulement quand la sauvegarde a vraiment quitté le téléphone. */
export async function markBackedUp(now: number): Promise<void> {
  await setMeta('lastBackupAt', now);
}

/** Lit et valide un fichier de sauvegarde, sans rien écrire. */
export function parseBackup(raw: string): BackupFile {
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { throw new Error(INVALID); }
  if (!validateBackup(parsed)) throw new Error(INVALID);
  return parsed;
}

/** Remplace toutes les données. La copie de l'existant doit être faite AVANT par l'appelant. */
export async function importAll(raw: string, _now: number): Promise<void> {
  const parsed = parseBackup(raw);
  await db.transaction('rw', [db.exercises, db.templates, db.sessions, db.meta], async () => {
    await Promise.all([db.exercises.clear(), db.templates.clear(), db.sessions.clear()]);
    // La sauvegarde peut dater d'une bibliothèque plus ancienne : la resynchroniser au prochain démarrage.
    await db.meta.delete('libraryVersion');
    await db.exercises.bulkPut(parsed.exercises);
    await db.templates.bulkPut(parsed.templates);
    await db.sessions.bulkPut(parsed.sessions);
  });
}

export async function backupReminderDue(now: number): Promise<boolean> {
  if (!(await listFinishedSessions()).length) return false;
  const last = await getMeta<number>('lastBackupAt');
  return last === undefined || now - last > 30 * 86_400_000;
}
