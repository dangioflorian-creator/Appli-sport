import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/preact';
import { db } from '../../src/db/db';
import * as st from '../../src/ui/state';
import { History } from '../../src/ui/screens/History';
import { addExercise, updateSet, validateSet } from '../../src/domain/session';

beforeEach(async () => {
  await db.delete(); await db.open();
  st.active.value = null; st.finished.value = [];
  await st.boot();
  await st.upsertTemplate({ id: 't', name: 'Push', order: 0, createdAt: 0, targets: [], exercises: [{ exerciseId: 'developpe-couche', sets: 2, restSec: 120 }] });
  await st.start('t');
  await st.act((s) => validateSet(updateSet(s, 0, 0, { weightKg: 60, reps: 8 }), 0, 0, 1));
  await st.act((s) => validateSet(updateSet(s, 0, 1, { weightKg: 60, reps: 7 }), 0, 1, 2));
  await st.finish();
});

describe('Historique', () => {
  it('liste les séances avec le nombre de séries', () => {
    render(<History />);
    expect(screen.getByText('Push')).toBeTruthy();
    expect(screen.getByText(/2 séries/)).toBeTruthy();
  });
  it('modifie une série', async () => {
    render(<History />);
    fireEvent.click(screen.getByText('Push'));
    expect(screen.getByText('Développé couché')).toBeTruthy();
    fireEvent.click(screen.getByText('Modifier'));
    fireEvent.input(screen.getByLabelText('Poids série 1'), { target: { value: '62,5' } });
    fireEvent.click(screen.getByText('Enregistrer'));
    await waitFor(() => expect(st.finished.value[0].exercises[0].sets[0].weightKg).toBe(62.5));
  });
  it('supprime une séance', async () => {
    window.confirm = () => true;
    render(<History />);
    fireEvent.click(screen.getByText('Push'));
    fireEvent.click(screen.getByText('Supprimer la séance'));
    await waitFor(() => expect(st.finished.value).toHaveLength(0));
    expect(screen.getByText('Aucune séance terminée pour l’instant.')).toBeTruthy();
  });
});
