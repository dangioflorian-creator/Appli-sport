import { useState } from 'preact/hooks';
import { exerciseById, nextOrder, removeTemplate, templates, upsertTemplate } from '../state';
import { newId } from '../../domain/session';
import { DEFAULTS, type Template } from '../../domain/types';
import { ExercisePicker } from '../components/ExercisePicker';

export function Templates({ startNew = false }: { startNew?: boolean }) {
  const [editing, setEditing] = useState<Template | null>(startNew ? blank() : null);
  if (editing) return <Editor initial={editing} onDone={() => setEditing(null)} />;

  const list = templates.value;
  const move = async (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= list.length) return;
    await upsertTemplate({ ...list[i], order: list[j].order });
    await upsertTemplate({ ...list[j], order: list[i].order });
  };

  return (
    <section>
      <h1>Séances</h1>
      <div class="stack">
        {list.map((t, i) => (
          <div key={t.id} class="card row">
            <button class="grow left plain" onClick={() => setEditing(t)}>
              <span class="title">{t.name}</span>
              <span class="muted small"> · {t.exercises.length} ex.</span>
            </button>
            <button class="ghost icon" aria-label={`Monter ${t.name}`} onClick={() => move(i, -1)}>↑</button>
            <button class="ghost icon" aria-label={`Descendre ${t.name}`} onClick={() => move(i, 1)}>↓</button>
            <button class="ghost icon" aria-label={`Dupliquer ${t.name}`}
              onClick={() => upsertTemplate({ ...t, id: newId(), name: `${t.name} (copie)`, order: nextOrder(), createdAt: Date.now() })}>⧉</button>
            <button class="ghost icon" aria-label={`Supprimer ${t.name}`}
              onClick={() => { if (confirm(`Supprimer « ${t.name} » ?`)) removeTemplate(t.id); }}>✕</button>
          </div>
        ))}
        <button class="primary" onClick={() => setEditing(blank())}>Nouvelle séance</button>
      </div>
    </section>
  );
}

function blank(): Template {
  return { id: newId(), name: '', targets: [], exercises: [], order: nextOrder(), createdAt: Date.now() };
}

function Editor({ initial, onDone }: { initial: Template; onDone: () => void }) {
  const [t, setT] = useState<Template>(initial);
  const [picking, setPicking] = useState(false);
  const setEx = (i: number, patch: Partial<Template['exercises'][number]>) =>
    setT({ ...t, exercises: t.exercises.map((e, j) => (j === i ? { ...e, ...patch } : e)) });
  const moveEx = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= t.exercises.length) return;
    const list = [...t.exercises];
    [list[i], list[j]] = [list[j], list[i]];
    setT({ ...t, exercises: list });
  };

  if (picking) {
    return (
      <ExercisePicker onClose={() => setPicking(false)}
        onPick={(id) => { setT({ ...t, exercises: [...t.exercises, { exerciseId: id, sets: DEFAULTS.sets, restSec: DEFAULTS.restSec }] }); setPicking(false); }} />
    );
  }

  return (
    <section>
      <div class="row between">
        <button class="ghost" onClick={onDone}>Annuler</button>
        <button class="primary" disabled={!t.name.trim()} onClick={async () => { await upsertTemplate({ ...t, name: t.name.trim() }); onDone(); }}>Enregistrer</button>
      </div>
      <input class="title-input" placeholder="Nom de la séance" value={t.name} onInput={(e) => setT({ ...t, name: e.currentTarget.value })} />
      <div class="stack">
        {t.exercises.map((e, i) => (
          <div key={i} class="card">
            <div class="row between">
              <span class="title">{exerciseById.value.get(e.exerciseId)?.name ?? '?'}</span>
              <span>
                <button class="ghost icon" aria-label="Monter" onClick={() => moveEx(i, -1)}>↑</button>
                <button class="ghost icon" aria-label="Descendre" onClick={() => moveEx(i, 1)}>↓</button>
                <button class="ghost icon" aria-label="Retirer" onClick={() => setT({ ...t, exercises: t.exercises.filter((_, j) => j !== i) })}>✕</button>
              </span>
            </div>
            <div class="row small muted">
              <label class="row">Séries
                <input class="mini" type="number" inputMode="numeric" min={1} value={e.sets}
                  onInput={(ev) => setEx(i, { sets: Math.max(1, Number(ev.currentTarget.value) || 1) })} /></label>
              <label class="row">Repos (s)
                <input class="mini" type="number" inputMode="numeric" min={0} step={15} value={e.restSec}
                  onInput={(ev) => setEx(i, { restSec: Math.max(0, Number(ev.currentTarget.value) || 0) })} /></label>
            </div>
          </div>
        ))}
        <button onClick={() => setPicking(true)}>+ Ajouter un exercice</button>
      </div>
    </section>
  );
}
