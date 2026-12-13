import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/preact';
import { db } from '../../src/db/db';
import * as st from '../../src/ui/state';
import { ExercisePicker } from '../../src/ui/components/ExercisePicker';

beforeEach(async () => { await db.delete(); await db.open(); await st.boot(); });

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
