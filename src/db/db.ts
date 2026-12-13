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

export async function initDb(): Promise<void> {
  await db.transaction('rw', db.exercises, async () => {
    if ((await db.exercises.count()) === 0) await db.exercises.bulkAdd(LIBRARY.map((e) => ({ ...e })));
  });
  try { await navigator.storage?.persist?.(); } catch { /* indisponible */ }
}
