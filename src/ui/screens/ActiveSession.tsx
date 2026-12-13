import { useEffect, useState } from 'preact/hooks';
import { act, active, discard, exerciseById, finish, finished, now, recordFlags, templates } from '../state';
import {
  addExercise, addSet, lastSets, moveExercise, removeExercise, removeSet, replaceExercise, unvalidateSet, updateSet, validateSet,
} from '../../domain/session';
import { bestSet } from '../../domain/records';
import { formatKg } from '../../domain/numbers';
import { DEFAULTS, type Exercise, type Session } from '../../domain/types';
import { Stepper } from '../components/Stepper';
import { RestTimer, fmt } from '../components/RestTimer';
import { ExercisePicker } from '../components/ExercisePicker';
import { ExerciseSheet } from '../components/ExerciseSheet';
import { unlockAudio } from '../audio';
import { setLabel } from './Progress';

type Dialog = null | 'empty' | 'update' | 'save';

function weightLabel(e: Exercise | undefined): string {
  if (!e) return 'kg';
  if (e.kind === 'bodyweight') return 'lest kg';
  if (e.kind === 'assisted') return 'assistance kg';
  return e.dumbbell ? 'kg / haltère' : 'kg';
}

function differsFromTemplate(s: Session): boolean {
  const t = templates.value.find((x) => x.id === s.templateId);
  if (!t) return false;
  const done = s.exercises.map((e) => ({ id: e.exerciseId, n: e.sets.filter((x) => x.done).length })).filter((e) => e.n > 0);
  return done.length !== t.exercises.length || done.some((e, i) => e.id !== t.exercises[i].exerciseId || e.n !== t.exercises[i].sets);
}

function useWakeLock() {
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    const req = async () => {
      try { lock = await (navigator as unknown as { wakeLock?: { request: (t: 'screen') => Promise<typeof lock> } }).wakeLock?.request('screen') ?? null; } catch { /* indisponible */ }
    };
    const onVis = () => { if (document.visibilityState === 'visible') void req(); };
    void req();
    document.addEventListener('visibilitychange', onVis);
    return () => { document.removeEventListener('visibilitychange', onVis); void lock?.release().catch(() => {}); };
  }, []);
}

export function ActiveSession({ onMinimize }: { onMinimize: () => void }) {
  const s = active.value;
  const [picker, setPicker] = useState<null | { replace: number | null }>(null);
  const [menu, setMenu] = useState<number | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [tplName, setTplName] = useState('');
  useWakeLock();
  if (!s) return null;

  const flags = recordFlags(s);
  const history = finished.value;

  const sheet = info && <ExerciseSheet exerciseId={info} onClose={() => setInfo(null)} />;
  if (picker) {
    return (
      <>
        <ExercisePicker onClose={() => setPicker(null)} onInfo={setInfo} onPick={async (id) => {
          await act((x) => (picker.replace === null ? addExercise(x, id, history) : replaceExercise(x, picker.replace, id, history)));
          setPicker(null);
        }} />
        {sheet}
      </>
    );
  }

  const onFinish = async () => {
    if (!s.exercises.some((e) => e.sets.some((x) => x.done))) return setDialog('empty');
    if (s.templateId && differsFromTemplate(s)) return setDialog('update');
    if (!s.templateId) return setDialog('save');
    await finish();
  };

  return (
    <div class="session">
      <header class="session-head">
        <button class="ghost" onClick={onMinimize} aria-label="Réduire">⌄</button>
        <div class="center">
          <div class="title">{s.name}</div>
          <div class="muted small">{fmt(Math.max(0, Math.floor((now.value - s.startedAt) / 1000)))}</div>
        </div>
        <button class="primary" onClick={onFinish}>Terminer</button>
      </header>

      <div class="stack">
        {s.exercises.map((e, i) => {
          const ex = exerciseById.value.get(e.exerciseId);
          const last = lastSets(e.exerciseId, history.filter((h) => h.id !== s.id));
          const best = last && ex ? bestSet(ex.kind, last) : null;
          return (
            <div class="card" key={`${e.exerciseId}-${i}`}>
              <div class="row between">
                <div>
                  <div class="title">{ex?.name ?? '?'}</div>
                  {best && <div class="muted small">dernière : {setLabel(ex, best)}</div>}
                </div>
                <button class="ghost icon" aria-label={`Options ${ex?.name ?? ''}`} onClick={() => setMenu(menu === i ? null : i)}>⋯</button>
              </div>
              {menu === i && (
                <div class="row wrap menu">
                  <button onClick={() => { setMenu(null); setInfo(e.exerciseId); }}>Fiche</button>
                  <button onClick={() => { setMenu(null); setPicker({ replace: i }); }}>Remplacer</button>
                  <button onClick={() => { setMenu(null); void act((x) => removeExercise(x, i)); }}>Retirer</button>
                  <button onClick={() => { setMenu(null); void act((x) => moveExercise(x, i, i - 1)); }}>Monter</button>
                  <button onClick={() => { setMenu(null); void act((x) => moveExercise(x, i, i + 1)); }}>Descendre</button>
                </div>
              )}
              <div class="sets">
                <div class="set-head muted small"><span /><span>{weightLabel(ex)}</span><span>reps</span><span /></div>
                {e.sets.map((set, j) => (
                  <div class={set.done ? 'set done' : 'set'} key={j} data-testid={`set-${i}-${j}`}>
                    <span class="set-n">{flags[i][j] ? '🏆' : j + 1}</span>
                    <Stepper label={`Poids série ${j + 1}`} decimal step={DEFAULTS.weightStep} value={set.weightKg}
                      onChange={(v) => act((x) => updateSet(x, i, j, { weightKg: v }))} />
                    <Stepper label={`Répétitions série ${j + 1}`} step={1} value={set.reps}
                      onChange={(v) => act((x) => updateSet(x, i, j, { reps: v }))} />
                    {set.done ? (
                      <button class="ghost icon" aria-label={`Annuler la validation série ${j + 1}`} onClick={() => act((x) => unvalidateSet(x, i, j))}>✓</button>
                    ) : (
                      <button class="validate" disabled={!set.reps}
                        onClick={() => { unlockAudio(); const t = Date.now(); now.value = t; void act((x) => validateSet(x, i, j, t)); }}>
                        Valider
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <div class="row">
                <button class="ghost" onClick={() => act((x) => addSet(x, i))}>+ Série</button>
                {e.sets.length > 0 && (
                  <button class="ghost" onClick={() => {
                    const lastDone = e.sets[e.sets.length - 1].done;
                    if (!lastDone || confirm('Retirer la dernière série (déjà validée) ?')) void act((x) => removeSet(x, i, e.sets.length - 1));
                  }}>− Série</button>
                )}
              </div>
            </div>
          );
        })}
        <button onClick={() => setPicker({ replace: null })}>+ Ajouter un exercice</button>
      </div>

      <RestTimer />
      {sheet}

      {dialog && (
        <div class="dialog-backdrop">
          <div class="dialog stack">
            {dialog === 'empty' && (<>
              <p>Aucune série validée. Abandonner la séance ?</p>
              <button class="danger" onClick={async () => { await discard(); setDialog(null); }}>Abandonner</button>
              <button class="ghost" onClick={() => setDialog(null)}>Continuer la séance</button>
            </>)}
            {dialog === 'update' && (<>
              <p>Ta séance diffère du modèle « {s.name} ».</p>
              <button class="primary" onClick={() => finish({ updateTemplate: true })}>Mettre à jour le modèle</button>
              <button onClick={() => finish()}>Garder le modèle tel quel</button>
              <button class="ghost" onClick={() => setDialog(null)}>Retour</button>
            </>)}
            {dialog === 'save' && (<>
              <p>Enregistrer cette séance comme modèle ?</p>
              <input placeholder="Nom du modèle" value={tplName} onInput={(e) => setTplName(e.currentTarget.value)} />
              <button class="primary" disabled={!tplName.trim()} onClick={() => finish({ saveAsTemplateName: tplName })}>Enregistrer comme modèle</button>
              <button onClick={() => finish()}>Non merci</button>
              <button class="ghost" onClick={() => setDialog(null)}>Retour</button>
            </>)}
          </div>
        </div>
      )}
    </div>
  );
}
