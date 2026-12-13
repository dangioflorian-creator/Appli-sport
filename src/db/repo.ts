import { db } from './db';
import { newId } from '../domain/session';
import type { Exercise, Session, Template } from '../domain/types';

const byName = (a: Exercise, b: Exercise) => a.name.localeCompare(b.name, 'fr');

export async function listExercises(opts?: { includeArchived?: boolean }): Promise<Exercise[]> {
  const all = await db.exercises.toArray();
  return all.filter((e) => opts?.includeArchived || !e.archived).sort(byName);
}

export function getExercise(id: string): Promise<Exercise | undefined> {
  return db.exercises.get(id);
}

export async function createCustomExercise(
  input: Pick<Exercise, 'name' | 'kind' | 'dumbbell'> & Partial<Pick<Exercise, 'primary' | 'secondary' | 'pattern' | 'notes'>>,
): Promise<Exercise> {
  const e: Exercise = {
    id: newId(), name: input.name.trim(), kind: input.kind, dumbbell: input.dumbbell,
    primary: input.primary ?? [], secondary: input.secondary ?? [], pattern: input.pattern ?? null,
    custom: true, archived: false, ...(input.notes ? { notes: input.notes } : {}),
  };
  await db.exercises.add(e);
  return e;
}

export async function archiveExercise(id: string): Promise<void> {
  await db.exercises.update(id, { archived: true });
}

export function listTemplates(): Promise<Template[]> {
  return db.templates.orderBy('order').toArray();
}

export async function saveTemplate(t: Template): Promise<void> {
  await db.templates.put(t);
}

export async function deleteTemplate(id: string): Promise<void> {
  await db.templates.delete(id);
}

export async function getActiveSession(): Promise<Session | null> {
  return (await db.sessions.filter((s) => s.endedAt === null).first()) ?? null;
}

export async function saveSession(s: Session): Promise<void> {
  await db.sessions.put(s);
}

export async function deleteSession(id: string): Promise<void> {
  await db.sessions.delete(id);
}

export async function listFinishedSessions(): Promise<Session[]> {
  const all = await db.sessions.filter((s) => s.endedAt !== null).toArray();
  return all.sort((a, b) => b.startedAt - a.startedAt);
}

export async function getMeta<T>(key: string): Promise<T | undefined> {
  return (await db.meta.get(key))?.value as T | undefined;
}

export async function setMeta(key: string, value: unknown): Promise<void> {
  await db.meta.put({ key, value });
}

export type ExercisePatch = Partial<Pick<Exercise, 'name' | 'kind' | 'dumbbell' | 'primary' | 'secondary' | 'pattern' | 'notes'>>;

/** Modifie un exercice perso. Les exercices de la bibliothèque ne sont jamais modifiés. */
export async function updateExercise(id: string, patch: ExercisePatch): Promise<void> {
  const e = await db.exercises.get(id);
  if (!e) throw new Error(`Exercice inconnu : ${id}`);
  if (!e.custom) throw new Error('Seuls les exercices perso sont modifiables');
  await db.exercises.put({ ...e, ...patch, id, custom: true });
}
