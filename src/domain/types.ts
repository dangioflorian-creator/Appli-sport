import type { MUSCLES, PATTERNS } from './muscles';

export type ExerciseKind = 'load' | 'bodyweight' | 'assisted';
export type MuscleId = (typeof MUSCLES)[number]['id'];
export type PatternId = (typeof PATTERNS)[number]['id'];

export interface Exercise {
  id: string;
  name: string;
  kind: ExerciseKind;
  primary: MuscleId[];
  secondary: MuscleId[];
  pattern: PatternId | null;
  dumbbell: boolean;
  custom: boolean;
  archived: boolean;
  notes?: string;
}
export interface TemplateExercise { exerciseId: string; sets: number; restSec: number }
export interface Template { id: string; name: string; targets: MuscleId[]; exercises: TemplateExercise[]; order: number; createdAt: number }
/** weightKg = charge (load), lest (bodyweight, null/0 = sans lest), assistance (assisted) */
export interface SetEntry { weightKg: number | null; reps: number | null; done: boolean; doneAt?: number }
export interface SessionExercise { exerciseId: string; restSec: number; sets: SetEntry[] }
export interface RestState { startedAt: number; durationSec: number }
export interface Session {
  id: string;
  name: string;
  templateId: string | null;
  startedAt: number;
  endedAt: number | null;
  exercises: SessionExercise[];
  rest: RestState | null;
}

export const DEFAULTS = { sets: 3, restSec: 120, weightStep: 2.5, restStep: 15 } as const;
