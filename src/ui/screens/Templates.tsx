import { useEffect, useRef, useState } from 'preact/hooks';
import { exerciseById, nextOrder, removeTemplate, templates, upsertTemplate } from '../state';
import { newId } from '../../domain/session';
import { DEFAULTS, type Template } from '../../domain/types';
import { ExercisePicker } from '../components/ExercisePicker';
import { ExerciseSheet } from '../components/ExerciseSheet';
import { Stepper } from '../components/Stepper';
import { completion, exerciseTags, TARGET_PRESETS, type Tag } from '../../domain/coverage';
import { GROUPS, MUSCLES } from '../../domain/muscles';
import type { Exercise, MuscleId } from '../../domain/types';

const muscleLabel = (id: MuscleId) => MUSCLES.find((m) => m.id === id)?.label ?? id;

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
  const [showMuscles, setShowMuscles] = useState(false);
  const [reveal, setReveal] = useState<number | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (reveal === null || picking) return;
    listRef.current?.querySelectorAll('[data-tpl-ex]')[reveal]?.scrollIntoView?.({ block: 'center' });
    setReveal(null);
  }, [reveal, picking]);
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
  const exs = t.exercises.map((e) => exerciseById.value.get(e.exerciseId)).filter((e): e is Exercise => !!e);
  const tagList = exerciseTags(t.targets, exs);
  if (picking) {
    return (
      <>
        <ExercisePicker onClose={() => setPicking(false)} onInfo={setInfo}
          onPick={(id) => { setT({ ...t, exercises: [...t.exercises, { exerciseId: id, sets: DEFAULTS.sets, restSec: DEFAULTS.restSec }] }); setReveal(t.exercises.length); setPicking(false); }} />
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
      <Targets t={t} setT={setT} open={showMuscles} setOpen={setShowMuscles} />
      <div class="stack" ref={listRef}>
        {t.exercises.map((e, i) => (
          <div key={i} class="card" data-tpl-ex>
            <div class="row between">
              <span class="title">{exerciseById.value.get(e.exerciseId)?.name ?? '?'}</span>
              <span>
                <button class="ghost icon" aria-label={`Fiche ${exerciseById.value.get(e.exerciseId)?.name ?? ''}`} onClick={() => setInfo(e.exerciseId)}>ⓘ</button>
                <button class="ghost icon" aria-label="Monter" onClick={() => moveEx(i, -1)}>↑</button>
                <button class="ghost icon" aria-label="Descendre" onClick={() => moveEx(i, 1)}>↓</button>
                <button class="ghost icon" aria-label="Retirer" onClick={() => setT({ ...t, exercises: t.exercises.filter((_, j) => j !== i) })}>✕</button>
              </span>
            </div>
            <TagLine tag={tagIndex(t, exs, tagList, i)} />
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

/** Étiquette de l'exercice n° i du modèle (les exercices introuvables n'ont pas d'étiquette). */
function tagIndex(t: Template, exs: Exercise[], tags: Tag[], i: number): Tag {
  const id = t.exercises[i].exerciseId;
  const before = t.exercises.slice(0, i).filter((e) => exerciseById.value.has(e.exerciseId)).length;
  return exs[before]?.id === id ? tags[before] : null;
}

function TagLine({ tag }: { tag: Tag }) {
  if (!tag) return null;
  if (tag.kind === 'redundant') return <p class="tag warn small">⚠ redondant avec {exerciseById.value.get(tag.withId)?.name ?? '?'}</p>;
  if (tag.kind === 'complement') return <p class="tag good small">✓ complète : {tag.muscles.map(muscleLabel).join(', ')}</p>;
  return <p class="tag small muted">muscles non renseignés</p>;
}

function Targets({ t, setT, open, setOpen }: { t: Template; setT: (t: Template) => void; open: boolean; setOpen: (o: boolean) => void }) {
  const targets = t.targets;
  const exs = t.exercises.map((e) => exerciseById.value.get(e.exerciseId)).filter((e): e is Exercise => !!e);
  const toggle = (m: MuscleId) => setT({ ...t, targets: targets.includes(m) ? targets.filter((x) => x !== m) : [...targets, m] });
  const same = (a: MuscleId[]) => a.length === targets.length && a.every((m) => targets.includes(m));
  const c = completion(targets, exs);
  const pct = Math.round(c.ratio * 100);
  return (
    <div class="card targets">
      <p class="small muted">Muscles ciblés</p>
      <div class="chips">
        {TARGET_PRESETS.map((p) => (
          <button key={p.id} class={same(p.muscles) ? 'chip on' : 'chip'} aria-pressed={same(p.muscles)}
            onClick={() => setT({ ...t, targets: [...p.muscles] })}>{p.label}</button>
        ))}
      </div>
      <button class="ghost small" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? 'Masquer le détail' : 'Ajuster muscle par muscle'}
      </button>
      {open && GROUPS.map((g) => (
        <div key={g.id}>
          <p class="small muted">{g.label}</p>
          <div class="chips">
            {MUSCLES.filter((m) => m.group === g.id).map((m) => (
              <button key={m.id} class={targets.includes(m.id) ? 'chip on' : 'chip'} aria-pressed={targets.includes(m.id)}
                onClick={() => toggle(m.id)}>{m.label}</button>
            ))}
          </div>
        </div>
      ))}
      {targets.length ? (
        <div class="completion">
          <div class="row between small"><span>Complétion</span><span>{pct} %</span></div>
          <div class="meter" role="progressbar" aria-label="Complétion de la séance" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
            <div class="meter-fill" style={{ width: `${pct}%` }} />
          </div>
          {c.missing.length > 0 && <p class="small muted">Manque : {c.missing.map(muscleLabel).join(', ')}</p>}
          {c.partial.length > 0 && <p class="small muted">Partiel : {c.partial.map(muscleLabel).join(', ')}</p>}
        </div>
      ) : (
        <p class="small muted">Choisis les muscles ciblés pour voir la complétion</p>
      )}
    </div>
  );
}
