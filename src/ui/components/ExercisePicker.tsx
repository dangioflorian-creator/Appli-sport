import { useState } from 'preact/hooks';
import { exerciseById, exercises, recentExerciseIds, reloadExercises } from '../state';
import { CATEGORIES, categoryOf, type CategoryId } from '../../domain/categories';
import type { Exercise } from '../../domain/types';
import { archiveExercise, createCustomExercise } from '../../db/repo';
import { GROUPS, MUSCLES } from '../../domain/muscles';
import type { ExerciseKind, MuscleId } from '../../domain/types';
import { KIND_LABEL, matches } from '../text';

interface Props { onPick: (exerciseId: string) => void; onClose: () => void; onInfo?: (exerciseId: string) => void }
type Filter = 'all' | CategoryId;

export function ExercisePicker({ onPick, onClose, onInfo }: Props) {
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [creating, setCreating] = useState(false);

  if (creating) return <CreateForm initialName={q.trim()} onCancel={() => setCreating(false)} onCreated={onPick} />;

  let pool: Exercise[];
  if (filter === 'recent') pool = recentExerciseIds.value.map((id) => exerciseById.value.get(id)).filter((e): e is Exercise => !!e && !e.archived);
  else if (filter === 'custom') pool = exercises.value.filter((e) => e.custom);
  else if (filter === 'all') pool = exercises.value;
  else pool = exercises.value.filter((e) => categoryOf(e) === filter);
  const list = pool.filter((e) => matches(e.name, q));

  const row = (e: Exercise) => (
    <div class="list-row" key={e.id} data-testid="exercise-row">
      <button class="list-item" onClick={() => onPick(e.id)}>
        <span>{e.name}</span>
        {e.kind !== 'load' && <span class="muted small"> · {KIND_LABEL[e.kind]}</span>}
      </button>
      {onInfo && <button class="ghost icon" aria-label={`Fiche ${e.name}`} onClick={() => onInfo(e.id)}>ⓘ</button>}
      {e.custom && (
        <button class="ghost icon" aria-label={`Supprimer ${e.name}`}
          onClick={async () => { if (confirm(`Supprimer « ${e.name} » de la liste ?`)) { await archiveExercise(e.id); await reloadExercises(); } }}>
          ✕
        </button>
      )}
    </div>
  );

  const sectioned = filter === 'all' && !q.trim();
  const empty = filter === 'custom' ? 'Aucun exercice perso' : filter === 'recent' ? 'Aucun exercice récent' : 'Aucun exercice';

  return (
    <div class="sheet">
      <div class="sheet-head">
        <div class="stack grow">
          <div class="row">
            <input autoFocus placeholder="Rechercher un exercice" value={q} onInput={(e) => setQ(e.currentTarget.value)} />
            <button class="ghost" onClick={onClose}>Fermer</button>
          </div>
          <div class="chips scroll" role="tablist">
            {[{ id: 'all' as Filter, label: 'Tous' }, ...CATEGORIES].map((c) => (
              <button key={c.id} role="tab" aria-selected={filter === c.id} class={filter === c.id ? 'chip on' : 'chip'}
                onClick={() => setFilter(c.id)}>{c.label}</button>
            ))}
          </div>
        </div>
      </div>
      <div class="list">
        {q.trim() && (
          <button class="list-item accent" onClick={() => setCreating(true)}>Créer « {q.trim()} »</button>
        )}
        {sectioned
          ? CATEGORIES.filter((c) => c.id !== 'recent' && c.id !== 'custom').map((c) => {
              const items = list.filter((e) => categoryOf(e) === c.id);
              return items.length ? (
                <section key={c.id}>
                  <h3 class="section-title">{c.label}</h3>
                  {items.map(row)}
                </section>
              ) : null;
            }).concat(list.some((e) => categoryOf(e) === null) ? [
              <section key="other"><h3 class="section-title">Autres</h3>{list.filter((e) => categoryOf(e) === null).map(row)}</section>,
            ] : [])
          : list.map(row)}
        {!list.length && !q.trim() && <p class="muted">{empty}</p>}
      </div>
    </div>
  );
}

function CreateForm({ initialName, onCancel, onCreated }: { initialName: string; onCancel: () => void; onCreated: (id: string) => void }) {
  const [name, setName] = useState(initialName);
  const [kind, setKind] = useState<ExerciseKind>('load');
  const [dumbbell, setDumbbell] = useState(false);
  const [primary, setPrimary] = useState<MuscleId[]>([]);
  const toggle = (m: MuscleId) => setPrimary((p) => (p.includes(m) ? p.filter((x) => x !== m) : [...p, m]));

  return (
    <div class="sheet">
      <div class="sheet-head">
        <h2>Nouvel exercice</h2>
        <button class="ghost" onClick={onCancel}>Annuler</button>
      </div>
      <div class="stack">
        <input placeholder="Nom de l’exercice" value={name} onInput={(e) => setName(e.currentTarget.value)} />
        <div class="segmented">
          {(Object.keys(KIND_LABEL) as ExerciseKind[]).map((k) => (
            <button key={k} class={k === kind ? 'on' : ''} onClick={() => setKind(k)}>{KIND_LABEL[k]}</button>
          ))}
        </div>
        {kind === 'load' && (
          <label class="row"><input type="checkbox" class="check" checked={dumbbell} onChange={(e) => setDumbbell(e.currentTarget.checked)} /> Haltères (poids d’un haltère)</label>
        )}
        <p class="muted small">Muscles principaux (facultatif)</p>
        {GROUPS.map((g) => (
          <div key={g.id}>
            <p class="small muted">{g.label}</p>
            <div class="chips">
              {MUSCLES.filter((m) => m.group === g.id).map((m) => (
                <button key={m.id} class={primary.includes(m.id) ? 'chip on' : 'chip'} onClick={() => toggle(m.id)}>{m.label}</button>
              ))}
            </div>
          </div>
        ))}
        <button class="primary" disabled={!name.trim()}
          onClick={async () => {
            const e = await createCustomExercise({ name, kind, dumbbell: kind === 'load' && dumbbell, primary });
            await reloadExercises();
            onCreated(e.id);
          }}>
          Ajouter
        </button>
      </div>
    </div>
  );
}
