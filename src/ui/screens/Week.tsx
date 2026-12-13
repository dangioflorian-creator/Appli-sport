import { active, exerciseById, finished, start, templates } from '../state';
import { suggestTemplate, weekSummary, type Level } from '../../domain/coverage';
import { GROUPS } from '../../domain/muscles';
import { fmtShortDay } from '../format';
import { BackupReminder } from '../components/BackupReminder';
import { Home } from './Home';

interface Props { onCreate: () => void; onOpenSession: () => void; onOpenSettings: () => void }

const MARK: Record<Level, { icon: string; label: string; cls: string }> = {
  1: { icon: '✓', label: 'couvert', cls: 'chip on' },
  0.5: { icon: '½', label: 'partiel', cls: 'chip half' },
  0: { icon: '✗', label: 'non travaillé', cls: 'chip off' },
};

export function Week({ onCreate, onOpenSession, onOpenSettings }: Props) {
  const w = weekSummary(finished.value, exerciseById.value, Date.now());
  const pct = Math.round(w.ratio * 100);
  const suggestion = active.value ? null : suggestTemplate(templates.value, exerciseById.value, w.groups);

  return (
    <section>
      <h1>Semaine</h1>
      <BackupReminder onOpen={onOpenSettings} />
      <div class="card stack">
        <div class="row between small"><span>7 derniers jours</span><span>{pct} %</span></div>
        <div class="meter" role="progressbar" aria-label="Complétion de la semaine" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
          <div class="meter-fill" style={{ width: `${pct}%` }} />
        </div>
        <div class="chips">
          {GROUPS.map((g) => {
            const m = MARK[w.groups.get(g.id) ?? 0];
            return <span key={g.id} class={m.cls} role="img" aria-label={`${g.label} : ${m.label}`}>{m.icon} {g.label}</span>;
          })}
        </div>
        {w.sessions.length ? (
          <ul class="plain-list small">
            {[...w.sessions].reverse().map((s) => <li key={s.id}>{fmtShortDay(s.startedAt)} · {s.name}</li>)}
          </ul>
        ) : <p class="muted small">Aucune séance ces 7 derniers jours.</p>}
        {suggestion && (
          <div class="suggest stack">
            <p>Pour compléter ta semaine : {suggestion.name}</p>
            <button class="primary" onClick={async () => { await start(suggestion.id); onOpenSession(); }}>Démarrer {suggestion.name}</button>
          </div>
        )}
      </div>
      <Home onCreate={onCreate} onOpenSession={onOpenSession} />
    </section>
  );
}
