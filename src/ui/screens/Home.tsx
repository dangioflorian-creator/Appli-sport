import { active, start, templates } from '../state';

interface Props { onCreate: () => void; onOpenSession: () => void }

export function Home({ onCreate, onOpenSession }: Props) {
  const running = active.value;
  const list = templates.value;
  const go = async (id: string | null) => { await start(id); onOpenSession(); };

  return (
    <section class="section-gap">
      <h2>Démarrer</h2>
      {running && (
        <button class="banner" onClick={onOpenSession}>
          <span>Séance en cours · {running.name}</span><span>Reprendre ›</span>
        </button>
      )}
      {list.length === 0 ? (
        <div class="empty stack">
          <p class="muted">Crée tes propres séances, ou lance-toi directement.</p>
          <button class="primary" onClick={onCreate} disabled={!!running}>Créer une séance</button>
          <button onClick={() => go(null)} disabled={!!running}>Séance vide</button>
        </div>
      ) : (
        <div class="stack">
          {list.map((t) => (
            <button key={t.id} class="card-button" disabled={!!running} onClick={() => go(t.id)}>
              <span class="title">{t.name}</span>
              <span class="muted small">{t.exercises.length} exercice{t.exercises.length > 1 ? 's' : ''}</span>
            </button>
          ))}
          <button class="ghost" onClick={() => go(null)} disabled={!!running}>+ Séance vide</button>
        </div>
      )}
    </section>
  );
}
