import { GROUPS, MUSCLES, type GroupId } from './muscles';
import type { Exercise, MuscleId, Session, Template } from './types';

export type Level = 0 | 0.5 | 1;
export type Coverage = Map<MuscleId, 0.5 | 1>;

const WEEK = 7 * 86_400_000;
const groupOf = new Map<MuscleId, GroupId>(MUSCLES.map((m) => [m.id, m.group]));

/** Principal d'au moins un exercice = 1 ; seulement secondaire = 0,5. */
export function muscleCoverage(exs: Exercise[]): Coverage {
  const c: Coverage = new Map();
  for (const e of exs) for (const m of e.secondary) if (!c.has(m)) c.set(m, 0.5);
  for (const e of exs) for (const m of e.primary) c.set(m, 1);
  return c;
}

/** Un groupe prend la meilleure valeur de ses muscles. */
export function groupCoverage(cov: Coverage): Map<GroupId, Level> {
  const out = new Map<GroupId, Level>(GROUPS.map((g) => [g.id, 0]));
  for (const [m, v] of cov) {
    const g = groupOf.get(m);
    if (g && v > (out.get(g) ?? 0)) out.set(g, v);
  }
  return out;
}

export function completion(targets: MuscleId[], exs: Exercise[]): { ratio: number; missing: MuscleId[]; partial: MuscleId[] } {
  if (!targets.length) return { ratio: 0, missing: [], partial: [] };
  const c = muscleCoverage(exs);
  const missing = targets.filter((m) => !c.has(m));
  const partial = targets.filter((m) => c.get(m) === 0.5);
  const sum = targets.reduce((a, m) => a + (c.get(m) ?? 0), 0);
  return { ratio: sum / targets.length, missing, partial };
}

export type Tag =
  | { kind: 'redundant'; withId: string }
  | { kind: 'complement'; muscles: MuscleId[] }
  | { kind: 'no-muscles' }
  | null;

const sameSet = (a: MuscleId[], b: MuscleId[]) => a.length === b.length && a.every((m) => b.includes(m));

export function exerciseTags(targets: MuscleId[], exs: Exercise[]): Tag[] {
  const covered = new Set<MuscleId>();
  return exs.map((e, i) => {
    let tag: Tag = null;
    if (!e.primary.length) tag = { kind: 'no-muscles' };
    else {
      const twin = e.pattern ? exs.slice(0, i).find((p) => p.pattern === e.pattern && sameSet(p.primary, e.primary)) : undefined;
      if (twin) tag = { kind: 'redundant', withId: twin.id };
      else {
        const fresh = e.primary.filter((m) => targets.includes(m) && !covered.has(m));
        if (fresh.length) tag = { kind: 'complement', muscles: fresh };
      }
    }
    for (const m of e.primary) covered.add(m);
    return tag;
  });
}

const PUSH: MuscleId[] = ['pecs-haut', 'pecs-milieu', 'delt-avant', 'delt-lateral', 'triceps'];
const PULL: MuscleId[] = ['dos-largeur', 'dos-epaisseur', 'trapezes', 'delt-arriere', 'biceps', 'avant-bras'];
const LEGS: MuscleId[] = ['quadriceps', 'ischios', 'fessiers', 'adducteurs', 'mollets'];

export const TARGET_PRESETS: readonly { id: string; label: string; muscles: MuscleId[] }[] = [
  { id: 'push', label: 'Push', muscles: PUSH },
  { id: 'pull', label: 'Pull', muscles: PULL },
  { id: 'jambes', label: 'Jambes', muscles: LEGS },
  { id: 'haut', label: 'Haut du corps', muscles: [...PUSH, ...PULL] },
  { id: 'bas', label: 'Bas du corps', muscles: [...LEGS, 'lombaires', 'abdos'] },
  { id: 'full', label: 'Full body', muscles: MUSCLES.map((m) => m.id) },
];

const lookup = (ids: string[], byId: Map<string, Exercise>) =>
  ids.map((id) => byId.get(id)).filter((e): e is Exercise => !!e);

/** Séances terminées des 7 derniers jours (fenêtre glissante) et couverture des 8 groupes. */
export function weekSummary(sessions: Session[], byId: Map<string, Exercise>, now: number): { ratio: number; groups: Map<GroupId, Level>; sessions: Session[] } {
  const recent = sessions
    .filter((s) => s.endedAt !== null && s.startedAt > now - WEEK && s.startedAt <= now)
    .sort((a, b) => a.startedAt - b.startedAt);
  const ids = recent.flatMap((s) => s.exercises.filter((e) => e.sets.some((x) => x.done)).map((e) => e.exerciseId));
  const groups = groupCoverage(muscleCoverage(lookup(ids, byId)));
  const ratio = [...groups.values()].reduce<number>((a, v) => a + v, 0) / GROUPS.length;
  return { ratio, groups, sessions: recent };
}

/** Le modèle qui porte à 1 le plus de groupes encore incomplets ; null si aucun n'apporte rien. */
export function suggestTemplate(templates: Template[], byId: Map<string, Exercise>, groups: Map<GroupId, Level>): Template | null {
  let best: Template | null = null;
  let bestGain = 0;
  for (const t of templates) {
    const g = groupCoverage(muscleCoverage(lookup(t.exercises.map((e) => e.exerciseId), byId)));
    let gain = 0;
    for (const [id, v] of g) if (v === 1 && (groups.get(id) ?? 0) < 1) gain++;
    if (gain > bestGain) { best = t; bestGain = gain; }
  }
  return best;
}
