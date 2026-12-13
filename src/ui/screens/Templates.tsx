import { useRef, useState } from 'preact/hooks';
import { exerciseById, nextOrder, removeTemplate, templates, upsertTemplate } from '../state';
import { newId } from '../../domain/session';
import { DEFAULTS, type Template } from '../../domain/types';
import { ExercisePicker } from '../components/ExercisePicker';
import { ExerciseSheet } from '../components/ExerciseSheet';
import { Stepper } from '../components/Stepper';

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
  const [nameError, setNameError] = useState(false);
  const [info, setInfo] = useState<string | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const setEx = (i: number, patch: Partial<Template['exercises'][number]>) =>
    setT({ ...t, exercises: t.exercises.map((e, j) => (j === i ? { ...e, ...patch } : e)) });
  const moveEx = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= t.exercises.length) return;
    const list = [...t.exercises];
    [list[i], list[j]] = [list[j], list[i]];
    setT({ ...t, exercises: list });
  };

  const sheet = info && <ExerciseSheet exerciseId={info} onClose={() => setInfo(null)} />;
  if (picking) {
    return (
      <>
        <ExercisePicker onClose={() => setPicking(false)} onInfo={setInfo}
          onPick={(id) => { setT({ ...t, exercises: [...t.exercises, { exerciseId: id, sets: DEFAULTS.sets, restSec: DEFAULTS.restSec }] }); setPicking(false); }} />
        {sheet}
      </>
    );
  }

  return (
    <section>
      <div class="row between">
        <button class="ghost" onClick={onDone}>Annuler</button>
        <button class="primary" onClick={async () => {
          if (!t.name.trim()) { setNameError(true); nameRef.current?.focus(); return; }
          await upsertTemplate({ ...t, name: t.name.trim() }); onDone();
        }}>Enregistrer</button>
      </div>
      <label class="field">
        <span class="small muted">Nom de la séance</span>
        <input ref={nameRef} autoFocus={!initial.name} placeholder="Ex. Push, Haut A, Full body…" value={t.name}
          onInput={(e) => { setT({ ...t, name: e.currentTarget.value }); setNameError(false); }} />
      </label>
      {nameError && <p class="error small">Donne un nom à ta séance</p>}
      <div class="stack">
        {t.exercises.map((e, i) => (
          <div key={i} class="card">
            <div class="row between">
              <span class="title">{exerciseById.value.get(e.exerciseId)?.name ?? '?'}</span>
              <span>
                <button class="ghost icon" aria-label={`Fiche ${exerciseById.value.get(e.exerciseId)?.name ?? ''}`} onClick={() => setInfo(e.exerciseId)}>ⓘ</button>
                <button class="ghost icon" aria-label="Monter" onClick={() => moveEx(i, -1)}>↑</button>
                <button class="ghost icon" aria-label="Descendre" onClick={() => moveEx(i, 1)}>↓</button>
                <button class="ghost icon" aria-label="Retirer" onClick={() => setT({ ...t, exercises: t.exercises.filter((_, j) => j !== i) })}>✕</button>
              </span>
            </div>
            <div class="tpl-fields small muted">
              <span>Séries</span>
              <Stepper label="Séries" step={1} value={e.sets} onChange={(v) => { if (v !== null) setEx(i, { sets: Math.max(1, v) }); }} />
              <span>Repos (s)</span>
              <Stepper label="Repos (s)" step={DEFAULTS.restStep} value={e.restSec} onChange={(v) => { if (v !== null) setEx(i, { restSec: v }); }} />
            </div>
          </div>
        ))}
        <button onClick={() => setPicking(true)}>+ Ajouter un exercice</button>
      </div>
      {sheet}
    </section>
  );
}
