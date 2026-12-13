import { useState } from 'preact/hooks';
import { exerciseById, reloadExercises } from '../state';
import { updateExercise } from '../../db/repo';
import { GUIDES } from '../../domain/guides';
import { GROUPS, MUSCLES, PATTERNS } from '../../domain/muscles';
import type { Exercise, MuscleId, PatternId } from '../../domain/types';
import { KIND_LABEL } from '../text';

const muscleLabel = (id: MuscleId) => MUSCLES.find((m) => m.id === id)?.label ?? id;
const patternLabel = (id: PatternId | null) => (id ? PATTERNS.find((p) => p.id === id)?.label ?? id : null);

export function ExerciseSheet({ exerciseId, onClose }: { exerciseId: string; onClose: () => void }) {
  const ex = exerciseById.value.get(exerciseId);
  if (!ex) {
    return (
      <div class="sheet" role="dialog" aria-label="Fiche">
        <div class="sheet-head"><h2>Fiche</h2><button class="ghost" onClick={onClose}>Fermer</button></div>
        <p class="muted">Exercice introuvable.</p>
      </div>
    );
  }
  return ex.custom ? <CustomSheet ex={ex} onClose={onClose} /> : <LibrarySheet ex={ex} onClose={onClose} />;
}

function Head({ ex, onClose, children }: { ex: Exercise; onClose: () => void; children?: preact.ComponentChildren }) {
  return (
    <div class="sheet-head">
      <div>
        <h2>{ex.name}</h2>
        <div class="muted small">
          {KIND_LABEL[ex.kind]}{ex.dumbbell ? ' · haltères (poids d’un haltère)' : ''}
          {patternLabel(ex.pattern) ? ` · ${patternLabel(ex.pattern)}` : ''}
        </div>
      </div>
      <div class="row">{children}<button class="ghost" onClick={onClose}>Fermer</button></div>
    </div>
  );
}

function LibrarySheet({ ex, onClose }: { ex: Exercise; onClose: () => void }) {
  const g = GUIDES[ex.id];
  return (
    <div class="sheet" role="dialog" aria-label={`Fiche ${ex.name}`}>
      <Head ex={ex} onClose={onClose} />
      <div class="stack">
        <div class="card">
          <p class="small muted">Muscles principaux</p>
          <p>{ex.primary.map(muscleLabel).join(', ') || '—'}</p>
          {ex.secondary.length > 0 && <>
            <p class="small muted">Muscles secondaires</p>
            <p>{ex.secondary.map(muscleLabel).join(', ')}</p>
          </>}
        </div>
        {g && <>
          <div class="card">
            <h3>Exécution</h3>
            <ol class="guide">{g.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
          </div>
          <div class="card">
            <h3>Erreurs courantes</h3>
            <ul class="guide">{g.mistakes.map((s, i) => <li key={i}>{s}</li>)}</ul>
          </div>
        </>}
        <p class="muted small">Conseils généraux : en cas de douleur, arrête l’exercice et demande l’avis d’un professionnel.</p>
      </div>
    </div>
  );
}

type Role = 'none' | 'primary' | 'secondary';

function CustomSheet({ ex, onClose }: { ex: Exercise; onClose: () => void }) {
  const [primary, setPrimary] = useState<MuscleId[]>(ex.primary);
  const [secondary, setSecondary] = useState<MuscleId[]>(ex.secondary);
  const [pattern, setPattern] = useState<PatternId | null>(ex.pattern);
  const [notes, setNotes] = useState(ex.notes ?? '');
  const [saving, setSaving] = useState(false);

  const roleOf = (m: MuscleId): Role => (primary.includes(m) ? 'primary' : secondary.includes(m) ? 'secondary' : 'none');
  const setRole = (m: MuscleId, r: Role) => {
    setPrimary((p) => (r === 'primary' ? [...p.filter((x) => x !== m), m] : p.filter((x) => x !== m)));
    setSecondary((s) => (r === 'secondary' ? [...s.filter((x) => x !== m), m] : s.filter((x) => x !== m)));
  };

  const save = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await updateExercise(ex.id, { primary, secondary, pattern, notes: notes.trim() || undefined });
      await reloadExercises();
      onClose();
    } finally { setSaving(false); }
  };

  return (
    <div class="sheet" role="dialog" aria-label={`Fiche ${ex.name}`}>
      <Head ex={ex} onClose={onClose}>
        <button class="primary" disabled={saving} onClick={save}>Enregistrer</button>
      </Head>
      <div class="stack">
        <p class="muted small">Exercice perso : indique les muscles travaillés pour la complétion des séances.</p>
        <label class="field">
          <span class="small muted">Schéma de mouvement</span>
          <select value={pattern ?? ''} onChange={(e) => setPattern((e.currentTarget.value || null) as PatternId | null)}>
            <option value="">Non renseigné</option>
            {PATTERNS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
          </select>
        </label>
        <div class="card">
          <div class="muscle-grid head small muted"><span>Muscle</span><span>Principal</span><span>Secondaire</span></div>
          {GROUPS.map((g) => (
            <div key={g.id}>
              <p class="small muted section-title">{g.label}</p>
              {MUSCLES.filter((m) => m.group === g.id).map((m) => {
                const r = roleOf(m.id);
                return (
                  <div class="muscle-grid" key={m.id}>
                    <span>{m.label}</span>
                    <input type="checkbox" class="check" aria-label={`${m.label} principal`} checked={r === 'primary'}
                      onChange={(e) => setRole(m.id, e.currentTarget.checked ? 'primary' : 'none')} />
                    <input type="checkbox" class="check" aria-label={`${m.label} secondaire`} checked={r === 'secondary'}
                      onChange={(e) => setRole(m.id, e.currentTarget.checked ? 'secondary' : 'none')} />
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        <label class="field">
          <span class="small muted">Notes</span>
          <textarea rows={3} value={notes} onInput={(e) => setNotes(e.currentTarget.value)} placeholder="Réglages de la machine, consignes…" />
        </label>
      </div>
    </div>
  );
}
