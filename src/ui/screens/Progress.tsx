import { useState } from 'preact/hooks';
import { exerciseById, finished, now } from '../state';
import { exerciseSeries, exercisesDone, personalRecord, weeklyCounts } from '../../domain/progress';
import { formatKg } from '../../domain/numbers';
import type { Exercise } from '../../domain/types';
import type { SetLike } from '../../domain/records';
import { LineChart, WeekBars } from '../components/charts';
import { fmtDay } from '../format';

export function setLabel(ex: Exercise | undefined, s: SetLike): string {
  const w = s.weightKg ? formatKg(s.weightKg) : null;
  if (ex?.kind === 'bodyweight') return w ? `+${w} kg × ${s.reps}` : `${s.reps} reps`;
  if (ex?.kind === 'assisted') return `assistance ${w ?? 0} kg × ${s.reps}`;
  return `${w ?? 0} kg × ${s.reps}`;
}

export function Progress() {
  const [openId, setOpenId] = useState<string | null>(null);
  const sessions = finished.value;
  if (openId) return <ExerciseProgress exerciseId={openId} onBack={() => setOpenId(null)} />;

  if (!sessions.length) {
    return (<section><h1>Progrès</h1><p class="muted">Termine une séance pour voir tes progrès.</p></section>);
  }
  const counts = weeklyCounts(sessions, now.value, 12);
  const avg = counts.reduce((a, b) => a + b, 0) / counts.length;
  const done = exercisesDone(sessions);

  return (
    <section>
      <h1>Progrès</h1>
      <div class="card">
        <div class="row between"><h2>Régularité</h2><span class="muted small">{formatKg(Math.round(avg * 10) / 10)} / semaine en moyenne</span></div>
        <WeekBars counts={counts} />
      </div>
      <h2 class="section-gap">Exercices</h2>
      <div class="stack">
        {done.map((d) => {
          const ex = exerciseById.value.get(d.exerciseId);
          const rec = ex ? personalRecord(d.exerciseId, ex.kind, sessions) : null;
          return (
            <button key={d.exerciseId} class="card-button" onClick={() => setOpenId(d.exerciseId)}>
              <span class="title">{ex?.name ?? 'Exercice supprimé'}</span>
              {rec && <span class="muted small">Record : {setLabel(ex, rec.set)}</span>}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function ExerciseProgress({ exerciseId, onBack }: { exerciseId: string; onBack: () => void }) {
  const ex = exerciseById.value.get(exerciseId);
  const sessions = finished.value;
  const kind = ex?.kind ?? 'load';
  const { metric, points } = exerciseSeries(exerciseId, kind, sessions);
  const rec = personalRecord(exerciseId, kind, sessions);
  const unit = metric === 'reps' ? 'reps' : kind === 'assisted' ? 'kg d’assistance' : 'kg';
  const fmtShort = (t: number) => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });

  return (
    <section>
      <button class="ghost" onClick={onBack}>‹ Retour</button>
      <h1>{ex?.name ?? 'Exercice supprimé'}</h1>
      {rec && <p class="record">🏆 {setLabel(ex, rec.set)} <span class="muted small">· {fmtDay(rec.at)}</span></p>}
      {points.length === 0 ? <p class="muted">Pas encore de séance pour cet exercice.</p> : (
        <div class="card">
          <LineChart points={points.map((p) => ({ x: p.at, y: p.value }))} invert={kind === 'assisted' && metric === 'weight'}
            yLabel={unit} formatY={(v) => `${formatKg(Math.round(v * 10) / 10)} ${metric === 'reps' ? '' : 'kg'}`.trim()} formatX={fmtShort} />
          {kind === 'assisted' && <p class="muted small">Moins d’assistance = plus haut sur la courbe.</p>}
        </div>
      )}
      <h2 class="section-gap">Séances</h2>
      <div class="stack">
        {[...points].reverse().map((p) => (
          <div key={p.sessionId} class="row between list-line">
            <span class="muted">{fmtDay(p.at)}</span><span>{setLabel(ex, p.set)}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
