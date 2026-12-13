import type { ExerciseKind } from './types';

export type SetLike = { weightKg: number | null; reps: number | null };

/** > 0 si a est meilleure que b. */
export function compareSets(kind: ExerciseKind, a: SetLike, b: SetLike): number {
  const aOk = a.reps !== null && a.reps > 0;
  const bOk = b.reps !== null && b.reps > 0;
  if (aOk !== bOk) return aOk ? 1 : -1;
  if (!aOk) return 0;
  const wa = a.weightKg ?? 0;
  const wb = b.weightKg ?? 0;
  if (wa !== wb) return kind === 'assisted' ? wb - wa : wa - wb;
  return (a.reps ?? 0) - (b.reps ?? 0);
}

export function bestSet<T extends SetLike>(kind: ExerciseKind, sets: T[]): T | null {
  let best: T | null = null;
  for (const s of sets) if (s.reps && (!best || compareSets(kind, s, best) > 0)) best = s;
  return best;
}

export function isRecord(kind: ExerciseKind, candidate: SetLike, previous: SetLike[]): boolean {
  const best = bestSet(kind, previous);
  return best !== null && compareSets(kind, candidate, best) > 0;
}
