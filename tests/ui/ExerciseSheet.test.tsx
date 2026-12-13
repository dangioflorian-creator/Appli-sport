import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/preact';
import { db } from '../../src/db/db';
import * as st from '../../src/ui/state';
import { createCustomExercise, updateExercise } from '../../src/db/repo';
import { ExerciseSheet } from '../../src/ui/components/ExerciseSheet';

beforeEach(async () => {
  await db.delete(); await db.open();
  st.active.value = null; st.finished.value = [];
  await st.boot();
});

describe('Fiche d’exercice', () => {
  it('affiche la fiche d’un exercice de la bibliothèque', () => {
    const { container } = render(<ExerciseSheet exerciseId="developpe-couche" onClose={() => {}} />);
    expect(screen.getByText('Exécution')).toBeTruthy();
    expect(screen.getByText('Erreurs courantes')).toBeTruthy();
    expect(container.querySelectorAll('ol li').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText(/Pectoraux \(milieu\)/)).toBeTruthy();
    expect(screen.queryByText('Enregistrer')).toBeNull();
  });

  it('édite les muscles d’un exercice perso', async () => {
    const e = await createCustomExercise({ name: 'Machine maison', kind: 'load', dumbbell: false });
    await st.reloadExercises();
    render(<ExerciseSheet exerciseId={e.id} onClose={() => {}} />);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Fessiers principal' }));
    fireEvent.click(screen.getByText('Enregistrer'));
    await waitFor(() => expect(st.exerciseById.value.get(e.id)!.primary).toContain('fessiers'));
  });

  it('refuse de modifier un exercice de la bibliothèque', async () => {
    await expect(updateExercise('squat', { name: 'x' })).rejects.toThrow();
  });
});

describe('Accès à la fiche', () => {
  it('depuis le menu ⋯ en séance', async () => {
    const { ActiveSession } = await import('../../src/ui/screens/ActiveSession');
    const { addExercise } = await import('../../src/domain/session');
    await st.start(null);
    await st.act((s) => addExercise(s, 'developpe-couche', []));
    render(<ActiveSession onMinimize={() => {}} />);
    fireEvent.click(screen.getByLabelText(/^Options /));
    fireEvent.click(screen.getByText('Fiche'));
    expect(screen.getByText('Exécution')).toBeTruthy();
  });
});
