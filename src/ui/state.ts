import { signal, computed } from '@preact/signals';
import { initDb } from '../db/db';
import * as repo from '../db/repo';
import { finishSession, startSession, toTemplate } from '../domain/session';
import { isRecord, type SetLike } from '../domain/records';
import type { Exercise, Session, Template } from '../domain/types';

export const exercises = signal<Exercise[]>([]);
const allExercises = signal<Exercise[]>([]);
export const exerciseById = computed(() => new Map(allExercises.value.map((e) => [e.id, e])));
export const templates = signal<Template[]>([]);
export const active = signal<Session | null>(null);
export const finished = signal<Session[]>([]);
export const now = signal<number>(Date.now());

/** Au plus 15 exercices distincts, du plus récent au plus ancien. */
export const recentExerciseIds = computed(() => {
  const out: string[] = [];
  const sorted = [...finished.value].sort((a, b) => b.startedAt - a.startedAt);
  for (const s of sorted) for (const e of s.exercises) {
    if (!out.includes(e.exerciseId)) out.push(e.exerciseId);
    if (out.length >= 15) return out;
  }
  return out;
});

let ticker: ReturnType<typeof setInterval> | null = null;
function syncTicker() {
  if (active.value && !ticker) ticker = setInterval(() => { now.value = Date.now(); }, 1000);
  if (!active.value && ticker) { clearInterval(ticker); ticker = null; }
}

export async function reloadExercises(): Promise<void> {
  allExercises.value = await repo.listExercises({ includeArchived: true });
  exercises.value = allExercises.value.filter((e) => !e.archived);
}

export async function boot(): Promise<void> {
  await initDb();
  await reloadExercises();
  templates.value = await repo.listTemplates();
  finished.value = await repo.listFinishedSessions();
  active.value = await repo.getActiveSession();
  now.value = Date.now();
  syncTicker();
}

export async function act(op: (s: Session) => Session): Promise<void> {
  if (!active.value) return;
  const next = op(active.value);
  active.value = next;
  await repo.saveSession(next);
}

export async function start(templateId: string | null): Promise<void> {
  if (active.value) throw new Error('Une séance est déjà en cours.');
  const t = templateId ? templates.value.find((x) => x.id === templateId) ?? null : null;
  const s = startSession(t, Date.now(), finished.value);
  await repo.saveSession(s);
  active.value = s;
  now.value = Date.now();
  syncTicker();
}

export async function finish(opts?: { updateTemplate?: boolean; saveAsTemplateName?: string }): Promise<'saved' | 'empty'> {
  const s = active.value;
  if (!s) return 'empty';
  const done = finishSession(s, Date.now());
  if (!done) return 'empty';
  await repo.saveSession(done);
  if (opts?.updateTemplate && done.templateId) {
    const t = templates.value.find((x) => x.id === done.templateId);
    if (t) {
      const fromSession = toTemplate(done, t.name, t.order, t.createdAt);
      await upsertTemplate({ ...t, exercises: fromSession.exercises });
    }
  }
  if (opts?.saveAsTemplateName?.trim()) {
    await upsertTemplate(toTemplate(done, opts.saveAsTemplateName.trim(), nextOrder(), Date.now()));
  }
  active.value = null;
  finished.value = [done, ...finished.value];
  syncTicker();
  return 'saved';
}

export async function discard(): Promise<void> {
  if (!active.value) return;
  await repo.deleteSession(active.value.id);
  active.value = null;
  syncTicker();
}

export function nextOrder(): number {
  return templates.value.reduce((m, t) => Math.max(m, t.order + 1), 0);
}

export async function upsertTemplate(t: Template): Promise<void> {
  await repo.saveTemplate(t);
  templates.value = await repo.listTemplates();
}

export async function removeTemplate(id: string): Promise<void> {
  await repo.deleteTemplate(id);
  templates.value = await repo.listTemplates();
}

/** [exIndex][setIndex] : vrai si la série validée bat tout ce qui précède. */
export function recordFlags(s: Session): boolean[][] {
  return s.exercises.map((e) => {
    const kind = exerciseById.value.get(e.exerciseId)?.kind ?? 'load';
    const history: SetLike[] = finished.value
      .filter((f) => f.id !== s.id)
      .flatMap((f) => f.exercises.filter((x) => x.exerciseId === e.exerciseId).flatMap((x) => x.sets));
    return e.sets.map((set) => {
      if (!set.done) return false;
      const flag = isRecord(kind, set, history);
      history.push(set);
      return flag;
    });
  });
}

export async function saveFinished(s: Session): Promise<void> {
  const cleaned: Session = { ...s, exercises: s.exercises.filter((e) => e.sets.length > 0) };
  await repo.saveSession(cleaned);
  finished.value = finished.value.map((f) => (f.id === s.id ? cleaned : f));
}

export async function deleteFinished(id: string): Promise<void> {
  await repo.deleteSession(id);
  finished.value = finished.value.filter((f) => f.id !== id);
}

/** Records « de l'époque » : la série bat tout ce qui a été fait avant cette séance. */
export function historicRecordFlags(s: Session): boolean[][] {
  const before = finished.value.filter((f) => f.startedAt < s.startedAt);
  return s.exercises.map((e) => {
    const kind = exerciseById.value.get(e.exerciseId)?.kind ?? 'load';
    const history: SetLike[] = before.flatMap((f) => f.exercises.filter((x) => x.exerciseId === e.exerciseId).flatMap((x) => x.sets));
    return e.sets.map((set) => {
      const flag = set.done && isRecord(kind, set, history);
      history.push(set);
      return flag;
    });
  });
}
