import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/preact';
import { db } from '../../src/db/db';
import * as st from '../../src/ui/state';
import { addExercise, updateSet, validateSet } from '../../src/domain/session';
import { ActiveSession } from '../../src/ui/screens/ActiveSession';

async function withHistory() {
  await st.start(null);
  await st.act((s) => addExercise(s, 'developpe-couche', []));
  await st.act((s) => validateSet(updateSet(s, 0, 0, { weightKg: 60, reps: 8 }), 0, 0, 1));
  await st.finish();
  await st.start(null);
  await st.act((s) => addExercise(s, 'developpe-couche', st.finished.value));
}

beforeEach(async () => {
  await db.delete(); await db.open();
  st.active.value = null; st.finished.value = []; st.templates.value = [];
  await st.boot();
});

describe('ActiveSession', () => {
  it('pré-remplit, valide et lance le repos', async () => {
    await withHistory();
    render(<ActiveSession onMinimize={() => {}} />);
    expect(screen.getByText('dernière : 60 kg × 8')).toBeTruthy();
    fireEvent.click(screen.getAllByText('Valider')[0]);
    await waitFor(() => expect(st.active.value!.exercises[0].sets[0].done).toBe(true));
    expect(screen.getByTestId('rest-remaining').textContent).toBe('2:00');
  });
  it('accepte la virgule et le champ vide', async () => {
    await withHistory();
    render(<ActiveSession onMinimize={() => {}} />);
    const input = screen.getByLabelText('Poids série 1') as HTMLInputElement;
    fireEvent.input(input, { target: { value: '62,5' } });
    await waitFor(() => expect(st.active.value!.exercises[0].sets[0].weightKg).toBe(62.5));
    fireEvent.input(input, { target: { value: '' } });
    await waitFor(() => expect(st.active.value!.exercises[0].sets[0].weightKg).toBeNull());
  });
  it('affiche 🏆 sur un record', async () => {
    await withHistory();
    render(<ActiveSession onMinimize={() => {}} />);
    fireEvent.input(screen.getByLabelText('Poids série 1'), { target: { value: '62,5' } });
    fireEvent.input(screen.getByLabelText('Répétitions série 1'), { target: { value: '6' } });
    fireEvent.click(screen.getAllByText('Valider')[0]);
    await waitFor(() => expect(within(screen.getByTestId('set-0-0')).getByText('🏆')).toBeTruthy());
    expect(within(screen.getByTestId('set-0-1')).queryByText('🏆')).toBeNull();
  });
  it('terminer sans série validée propose d’abandonner', async () => {
    await st.start(null);
    render(<ActiveSession onMinimize={() => {}} />);
    fireEvent.click(screen.getByText('Terminer'));
    await waitFor(() => expect(screen.getByText('Aucune série validée. Abandonner la séance ?')).toBeTruthy());
    fireEvent.click(screen.getByText('Abandonner'));
    await waitFor(() => expect(st.active.value).toBeNull());
  });
  it('toucher ✓ dé-valide la série au lieu de la supprimer', async () => {
    await withHistory();
    render(<ActiveSession onMinimize={() => {}} />);
    fireEvent.click(screen.getAllByText('Valider')[0]);
    await waitFor(() => expect(st.active.value!.exercises[0].sets[0].done).toBe(true));
    fireEvent.click(screen.getByLabelText('Annuler la validation série 1'));
    await waitFor(() => expect(st.active.value!.exercises[0].sets[0].done).toBe(false));
    expect(st.active.value!.exercises[0].sets).toHaveLength(3);
  });
  it('« − Série » retire la dernière série, même non validée', async () => {
    await withHistory();
    render(<ActiveSession onMinimize={() => {}} />);
    fireEvent.click(screen.getByText('− Série'));
    await waitFor(() => expect(st.active.value!.exercises[0].sets).toHaveLength(2));
  });
});
