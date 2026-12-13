import Dexie, { type Table } from 'dexie';
import type { Exercise, Session, Template } from '../domain/types';
import { LIBRARY } from '../domain/library';

export interface MetaRow { key: string; value: unknown }

export class MuscuDB extends Dexie {
  exercises!: Table<Exercise, string>;
  templates!: Table<Template, string>;
  sessions!: Table<Session, string>;
  meta!: Table<MetaRow, string>;
  constructor() {
    super('muscu');
    this.version(1).stores({
      exercises: 'id, name, archived',
      templates: 'id, order',
      sessions: 'id, startedAt, endedAt',
      meta: 'key',
    });
  }
}

export const db = new MuscuDB();

export const LIBRARY_VERSION = 2;

/** Ajoute ou met à jour les exercices fournis, sans toucher aux exercices perso ni au drapeau « archivé ». */
export async function syncLibrary(): Promise<void> {
  await db.transaction('rw', db.exercises, db.meta, async () => {
    const v = (await db.meta.get('libraryVersion'))?.value as number | undefined;
    if (v !== undefined && v >= LIBRARY_VERSION) return;
    const existing = new Map((await db.exercises.toArray()).map((e) => [e.id, e]));
    const rows = LIBRARY.filter((e) => !existing.get(e.id)?.custom)
      .map((e) => ({ ...e, archived: existing.get(e.id)?.archived ?? false }));
    await db.exercises.bulkPut(rows);
    await db.meta.put({ key: 'libraryVersion', value: LIBRARY_VERSION });
  });
}

export async function initDb(): Promise<void> {
  await syncLibrary();
  try { await navigator.storage?.persist?.(); } catch { /* indisponible */ }
}
