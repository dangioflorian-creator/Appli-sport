import { useState } from 'preact/hooks';
import { exercises, reloadExercises } from '../state';
import { archiveExercise, createCustomExercise } from '../../db/repo';
import { GROUPS, MUSCLES } from '../../domain/muscles';
import type { ExerciseKind, MuscleId } from '../../domain/types';
import { KIND_LABEL, matches } from '../text';

interface Props { onPick: (exerciseId: string) => void; onClose: () => void }

export function ExercisePicker({ onPick, onClose }: Props) {
  const [q, setQ] = useState('');
  const [creating, setCreating] = useState(false);
  const list = exercises.value.filter((e) => matches(e.name, q));

  if (creating) return <CreateForm initialName={q.trim()} onCancel={() => setCreating(false)} onCreated={onPick} />;

  return (
    <div class="sheet">
      <div class="sheet-head">
        <input autoFocus placeholder="Rechercher un exercice" value={q} onInput={(e) => setQ(e.currentTarget.value)} />
        <button class="ghost" onClick={onClose}>Fermer</button>
      </div>
      <div class="list">
        {q.trim() && (
          <button class="list-item accent" onClick={() => setCreating(true)}>Créer « {q.trim()} »</button>
        )}
        {list.map((e) => (
          <div class="list-row" key={e.id}>
            <button class="list-item" onClick={() => onPick(e.id)}>
              <span>{e.name}</span>
              {e.kind !== 'load' && <span class="muted small"> · {KIND_LABEL[e.kind]}</span>}
            </button>
            {e.custom && (
              <button class="ghost icon" aria-label={`Supprimer ${e.name}`}
                onClick={async () => { if (confirm(`Supprimer « ${e.name} » de la liste ?`)) { await archiveExercise(e.id); await reloadExercises(); } }}>
                ✕
              </button>
            )}
          </div>
        ))}
        {!list.length && !q.trim() && <p class="muted">Aucun exercice.</p>}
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
