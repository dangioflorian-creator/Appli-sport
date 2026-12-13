import { bestSet, type SetLike } from './records';
import type { ExerciseKind, Session } from './types';

export interface Point { at: number; sessionId: string; value: number; set: SetLike }
export type Metric = 'weight' | 'reps';

const WEEK = 7 * 86_400_000;

function doneSetsBySession(exerciseId: string, sessions: Session[]): { s: Session; sets: SetLike[] }[] {
  return sessions
    .filter((s) => s.endedAt !== null)
    .map((s) => ({ s, sets: s.exercises.filter((e) => e.exerciseId === exerciseId).flatMap((e) => e.sets.filter((x) => x.done)) }))
    .filter((x) => x.sets.length > 0)
    .sort((a, b) => a.s.startedAt - b.s.startedAt);
}

export function metricFor(kind: ExerciseKind, sessions: Session[], exerciseId: string): Metric {
  if (kind !== 'bodyweight') return 'weight';
  const anyLoad = doneSetsBySession(exerciseId, sessions).some((x) => x.sets.some((s) => (s.weightKg ?? 0) > 0));
  return anyLoad ? 'weight' : 'reps';
}

export function exerciseSeries(exerciseId: string, kind: ExerciseKind, sessions: Session[]): { metric: Metric; points: Point[] } {
  const metric = metricFor(kind, sessions, exerciseId);
  const points: Point[] = [];
  for (const { s, sets } of doneSetsBySession(exerciseId, sessions)) {
    const best = bestSet(kind, sets);
    if (!best) continue;
    points.push({ at: s.startedAt, sessionId: s.id, set: best, value: metric === 'reps' ? best.reps ?? 0 : best.weightKg ?? 0 });
  }
  return { metric, points };
}

export function personalRecord(exerciseId: string, kind: ExerciseKind, sessions: Session[]): { set: SetLike; at: number } | null {
  let best: SetLike | null = null;
  let at = 0;
  for (const { s, sets } of doneSetsBySession(exerciseId, sessions)) {
    const pool: SetLike[] = best ? [best, ...sets] : sets;
    const b: SetLike | null = bestSet<SetLike>(kind, pool);
    if (b && b !== best) { best = b; at = s.startedAt; }
  }
  return best ? { set: best, at } : null;
}

export function exercisesDone(sessions: Session[]): { exerciseId: string; lastAt: number; count: number }[] {
  const map = new Map<string, { exerciseId: string; lastAt: number; count: number }>();
  for (const s of sessions) {
    if (s.endedAt === null) continue;
    const ids = new Set(s.exercises.filter((e) => e.sets.some((x) => x.done)).map((e) => e.exerciseId));
    for (const id of ids) {
      const cur = map.get(id) ?? { exerciseId: id, lastAt: 0, count: 0 };
      cur.count += 1;
      cur.lastAt = Math.max(cur.lastAt, s.startedAt);
      map.set(id, cur);
    }
  }
  return [...map.values()].sort((a, b) => b.lastAt - a.lastAt);
}

export function weeklyCounts(sessions: Session[], now: number, weeks: number): number[] {
  const out = new Array<number>(weeks).fill(0);
  for (const s of sessions) {
    if (s.endedAt === null || s.startedAt > now) continue;
    const k = Math.floor((now - s.startedAt) / WEEK);
    if (k >= 0 && k < weeks) out[weeks - 1 - k] += 1;
  }
  return out;
}
