import { useState } from 'preact/hooks';
import { deleteFinished, exerciseById, finished, historicRecordFlags, saveFinished } from '../state';
import { removeSet, updateSet } from '../../domain/session';
import { formatKg } from '../../domain/numbers';
import { DEFAULTS, type Session } from '../../domain/types';
import { Stepper } from '../components/Stepper';
import { fmtDay, fmtDuration } from '../format';

const countSets = (s: Session) => s.exercises.reduce((n, e) => n + e.sets.filter((x) => x.done).length, 0);

export function History() {
  const [openId, setOpenId] = useState<string | null>(null);
  const list = finished.value;
  const open = list.find((s) => s.id === openId);
  if (open) return <Detail session={open} onBack={() => setOpenId(null)} />;

  return (
    <section>
      <h1>Historique</h1>
      {!list.length && <p class="muted">Aucune séance terminée pour l’instant.</p>}
      <div class="stack">
        {list.map((s) => {
          const n = countSets(s);
          return (
            <button key={s.id} class="card-button" onClick={() => setOpenId(s.id)}>
              <span class="muted small">{fmtDay(s.startedAt)}</span>
              <span class="title">{s.name}</span>
              <span class="muted small">{fmtDuration((s.endedAt ?? s.startedAt) - s.startedAt)} · {n} série{n > 1 ? 's' : ''}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function Detail({ session, onBack }: { session: Session; onBack: () => void }) {
  const [draft, setDraft] = useState<Session | null>(null);
  const s = draft ?? session;
  const flags = historicRecordFlags(session);

  return (
    <section>
      <div class="row between">
        <button class="ghost" onClick={draft ? () => setDraft(null) : onBack}>{draft ? 'Annuler' : '‹ Retour'}</button>
        {draft
          ? <button class="primary" onClick={async () => { await saveFinished(draft); setDraft(null); }}>Enregistrer</button>
          : <button onClick={() => setDraft(session)}>Modifier</button>}
      </div>
      <h1>{s.name}</h1>
      <p class="muted small">{fmtDay(s.startedAt)} · {fmtDuration((s.endedAt ?? s.startedAt) - s.startedAt)}</p>
      <div class="stack">
        {s.exercises.map((e, i) => {
          const ex = exerciseById.value.get(e.exerciseId);
          return (
            <div class="card" key={i}>
              <div class="title">{ex?.name ?? 'Exercice supprimé'}</div>
              <div class="sets">
                {e.sets.map((set, j) => draft ? (
                  <div class="set edit" key={j}>
                    <span class="set-n">{j + 1}</span>
                    <Stepper label={`Poids série ${j + 1}`} decimal step={DEFAULTS.weightStep} value={set.weightKg}
                      onChange={(v) => setDraft((d) => updateSet(d!, i, j, { weightKg: v }))} />
                    <Stepper label={`Répétitions série ${j + 1}`} step={1} value={set.reps}
                      onChange={(v) => { if (v !== null) setDraft((d) => updateSet(d!, i, j, { reps: v })); }} />
                    <button class="ghost icon" aria-label={`Retirer série ${j + 1}`} onClick={() => setDraft((d) => removeSet(d!, i, j))}>✕</button>
                  </div>
                ) : (
                  <div class="set-line" key={j}>
                    <span class="set-n">{flags[i]?.[j] ? '🏆' : j + 1}</span>
                    <span>{set.weightKg !== null ? `${formatKg(set.weightKg)} kg` : '—'} × {set.reps ?? '—'}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      {!draft && (
        <button class="ghost danger-text" onClick={async () => {
          if (confirm('Supprimer définitivement cette séance ?')) { await deleteFinished(session.id); onBack(); }
        }}>Supprimer la séance</button>
      )}
    </section>
  );
}
