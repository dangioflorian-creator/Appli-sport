import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/preact';
import { db } from '../../src/db/db';
import * as st from '../../src/ui/state';
import { ExercisePicker } from '../../src/ui/components/ExercisePicker';

beforeEach(async () => { await db.delete(); await db.open(); st.active.value = null; st.finished.value = []; await st.boot(); });

describe('ExercisePicker', () => {
  it('recherche sans accents ni casse', () => {
    const onPick = vi.fn();
    render(<ExercisePicker onPick={onPick} onClose={() => {}} />);
    fireEvent.input(screen.getByPlaceholderText('Rechercher un exercice'), { target: { value: 'developpe COUCHE' } });
    fireEvent.click(screen.getByText('Développé couché'));
    expect(onPick).toHaveBeenCalledWith('developpe-couche');
  });
  it('crée un exercice perso', async () => {
    const onPick = vi.fn();
    render(<ExercisePicker onPick={onPick} onClose={() => {}} />);
    fireEvent.input(screen.getByPlaceholderText('Rechercher un exercice'), { target: { value: 'Hip thrust machine' } });
    fireEvent.click(screen.getByText('Créer « Hip thrust machine »'));
    fireEvent.click(screen.getByText('Ajouter'));
    await waitFor(() => expect(onPick).toHaveBeenCalled());
    const created = st.exercises.value.find((e) => e.name === 'Hip thrust machine');
    expect(created?.custom).toBe(true);
    expect(onPick).toHaveBeenCalledWith(created!.id);
  });
});

import { within } from '@testing-library/preact';
import { addExercise, updateSet, validateSet } from '../../src/domain/session';

describe('ExercisePicker — catégories', () => {
  it('affiche les sections par défaut', () => {
    render(<ExercisePicker onPick={() => {}} onClose={() => {}} />);
    expect(screen.getByRole('heading', { name: 'Pectoraux' })).toBeTruthy();
  });
  it('filtre par catégorie', () => {
    render(<ExercisePicker onPick={() => {}} onClose={() => {}} />);
    fireEvent.click(within(screen.getByRole('tablist')).getByText('Dos'));
    expect(screen.getByText('Tractions')).toBeTruthy();
    expect(screen.queryByText('Développé couché')).toBeNull();
  });
  it('« Mes exercices » vide', () => {
    render(<ExercisePicker onPick={() => {}} onClose={() => {}} />);
    fireEvent.click(within(screen.getByRole('tablist')).getByText('Mes exercices'));
    expect(screen.getByText('Aucun exercice perso')).toBeTruthy();
  });
  it('« Récents » montre les derniers exercices faits', async () => {
    await st.start(null);
    await st.act((s) => addExercise(s, 'squat', []));
    await st.act((s) => validateSet(updateSet(s, 0, 0, { weightKg: 80, reps: 5 }), 0, 0, 1));
    await st.finish();
    render(<ExercisePicker onPick={() => {}} onClose={() => {}} />);
    fireEvent.click(within(screen.getByRole('tablist')).getByText('Récents'));
    const items = screen.getAllByTestId('exercise-row');
    expect(items[0].textContent).toContain('Squat');
  });
});
