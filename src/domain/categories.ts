import { GROUPS, MUSCLES, type GroupId } from './muscles';
import type { Exercise } from './types';

export type CategoryId = GroupId | 'recent' | 'custom';

export const CATEGORIES: readonly { id: CategoryId; label: string }[] = [
  { id: 'recent', label: 'Récents' },
  ...GROUPS.map((g) => ({ id: g.id as CategoryId, label: g.label })),
  { id: 'custom', label: 'Mes exercices' },
];

const groupOfMuscle = new Map<string, GroupId>(MUSCLES.map((m) => [m.id, m.group]));

export function categoryOf(e: Exercise): GroupId | null {
  const first = e.primary[0];
  return first ? groupOfMuscle.get(first) ?? null : null;
}
