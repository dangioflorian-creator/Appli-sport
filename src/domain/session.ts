import { DEFAULTS, type RestState, type Session, type SessionExercise, type SetEntry, type Template } from './types';

export function newId(): string {
  return crypto.randomUUID();
}

export function lastSets(exerciseId: string, finished: Session[]): SetEntry[] | null {
  let found: { at: number; sets: SetEntry[] } | null = null;
  for (const s of finished) {
    if (s.endedAt === null) continue;
    const ex = s.exercises.find((e) => e.exerciseId === exerciseId);
    const sets = ex?.sets.filter((x) => x.done) ?? [];
    if (sets.length && (!found || s.startedAt > found.at)) found = { at: s.startedAt, sets };
  }
  return found?.sets ?? null;
}

function prefill(exerciseId: string, count: number, restSec: number, finished: Session[]): SessionExercise {
  const last = lastSets(exerciseId, finished);
  const sets: SetEntry[] = Array.from({ length: count }, (_, i) => {
    const src = last ? last[Math.min(i, last.length - 1)] : null;
    return { weightKg: src?.weightKg ?? null, reps: src?.reps ?? null, done: false };
  });
  return { exerciseId, restSec, sets };
}

export function startSession(t: Template | null, now: number, finished: Session[]): Session {
  return {
    id: newId(),
    name: t?.name ?? 'Séance libre',
    templateId: t?.id ?? null,
    startedAt: now,
    endedAt: null,
    rest: null,
    exercises: (t?.exercises ?? []).map((e) => prefill(e.exerciseId, e.sets, e.restSec, finished)),
  };
}

function withExercises(s: Session, exercises: SessionExercise[]): Session {
  return { ...s, exercises };
}

function mapExercise(s: Session, i: number, f: (e: SessionExercise) => SessionExercise): Session {
  return withExercises(s, s.exercises.map((e, j) => (j === i ? f(e) : e)));
}

export function addExercise(s: Session, exerciseId: string, finished: Session[]): Session {
  return withExercises(s, [...s.exercises, prefill(exerciseId, DEFAULTS.sets, DEFAULTS.restSec, finished)]);
}

export function removeExercise(s: Session, index: number): Session {
  return withExercises(s, s.exercises.filter((_, j) => j !== index));
}

export function replaceExercise(s: Session, index: number, exerciseId: string, finished: Session[]): Session {
  return mapExercise(s, index, (e) => prefill(exerciseId, e.sets.length || DEFAULTS.sets, e.restSec, finished));
}

export function moveExercise(s: Session, from: number, to: number): Session {
  if (to < 0 || to >= s.exercises.length) return s;
  const list = [...s.exercises];
  const [item] = list.splice(from, 1);
  list.splice(to, 0, item);
  return withExercises(s, list);
}

export function addSet(s: Session, exIndex: number): Session {
  return mapExercise(s, exIndex, (e) => {
    const last = e.sets[e.sets.length - 1];
    return { ...e, sets: [...e.sets, { weightKg: last?.weightKg ?? null, reps: last?.reps ?? null, done: false }] };
  });
}

export function removeSet(s: Session, exIndex: number, setIndex: number): Session {
  return mapExercise(s, exIndex, (e) => ({ ...e, sets: e.sets.filter((_, j) => j !== setIndex) }));
}

export function updateSet(
  s: Session, exIndex: number, setIndex: number, patch: Partial<Pick<SetEntry, 'weightKg' | 'reps'>>,
): Session {
  return mapExercise(s, exIndex, (e) => ({ ...e, sets: e.sets.map((x, j) => (j === setIndex ? { ...x, ...patch } : x)) }));
}

export function validateSet(s: Session, exIndex: number, setIndex: number, now: number): Session {
  const next = mapExercise(s, exIndex, (e) => ({
    ...e, sets: e.sets.map((x, j) => (j === setIndex ? { ...x, done: true, doneAt: now } : x)),
  }));
  return { ...next, rest: { startedAt: now, durationSec: s.exercises[exIndex].restSec } };
}

export function adjustRest(s: Session, deltaSec: number): Session {
  if (!s.rest) return s;
  return { ...s, rest: { ...s.rest, durationSec: Math.max(0, s.rest.durationSec + deltaSec) } };
}

export function skipRest(s: Session): Session {
  return { ...s, rest: null };
}

export function restRemaining(rest: RestState | null, now: number): number {
  if (!rest) return 0;
  return Math.max(0, Math.ceil(rest.durationSec - (now - rest.startedAt) / 1000));
}

export function finishSession(s: Session, now: number): Session | null {
  const exercises = s.exercises
    .map((e) => ({ ...e, sets: e.sets.filter((x) => x.done) }))
    .filter((e) => e.sets.length > 0);
  if (!exercises.length) return null;
  return { ...s, exercises, endedAt: now, rest: null };
}

export function toTemplate(s: Session, name: string, order: number, now: number): Template {
  return {
    id: newId(), name, order, createdAt: now, targets: [],
    exercises: s.exercises.map((e) => ({ exerciseId: e.exerciseId, sets: e.sets.length || DEFAULTS.sets, restSec: e.restSec })),
  };
}

export function unvalidateSet(s: Session, exIndex: number, setIndex: number): Session {
  return mapExercise(s, exIndex, (e) => ({
    ...e, sets: e.sets.map((x, j) => (j === setIndex ? { weightKg: x.weightKg, reps: x.reps, done: false } : x)),
  }));
}
