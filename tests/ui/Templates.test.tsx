import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/preact';
import { db } from '../../src/db/db';
import * as st from '../../src/ui/state';
import { Templates } from '../../src/ui/screens/Templates';

beforeEach(async () => {
  await db.delete(); await db.open();
  st.templates.value = [];
  await st.boot();
});

describe('Templates', () => {
  it('crée un modèle avec un exercice', async () => {
    render(<Templates />);
    fireEvent.click(screen.getByText('Nouvelle séance'));
    fireEvent.input(screen.getByLabelText('Nom de la séance'), { target: { value: 'Push' } });
    fireEvent.click(screen.getByText('+ Ajouter un exercice'));
    fireEvent.input(screen.getByPlaceholderText('Rechercher un exercice'), { target: { value: 'developpe couche' } });
    fireEvent.click(screen.getByText('Développé couché'));
    fireEvent.click(screen.getByText('Enregistrer'));
    await waitFor(() => expect(st.templates.value).toHaveLength(1));
    const t = st.templates.value[0];
    expect(t.name).toBe('Push');
    expect(t.exercises[0]).toEqual({ exerciseId: 'developpe-couche', sets: 3, restSec: 120 });
  });
  it('duplique et supprime', async () => {
    await st.upsertTemplate({ id: 't1', name: 'Push', order: 0, createdAt: 0, targets: [], exercises: [] });
    render(<Templates />);
    fireEvent.click(screen.getByLabelText('Dupliquer Push'));
    await waitFor(() => expect(st.templates.value.map((t) => t.name)).toEqual(['Push', 'Push (copie)']));
    window.confirm = () => true;
    fireEvent.click(screen.getByLabelText('Supprimer Push (copie)'));
    await waitFor(() => expect(st.templates.value).toHaveLength(1));
  });
  it('vider puis retaper le nombre de séries donne la bonne valeur', async () => {
    await st.upsertTemplate({ id: 't1', name: 'Push', order: 0, createdAt: 0, targets: [],
      exercises: [{ exerciseId: 'squat', sets: 3, restSec: 120 }] });
    render(<Templates />);
    fireEvent.click(screen.getByText('Push'));
    const sets = screen.getByLabelText('Séries') as HTMLInputElement;
    fireEvent.focus(sets);
    fireEvent.input(sets, { target: { value: '' } });
    expect(sets.value).toBe('');
    fireEvent.input(sets, { target: { value: '4' } });
    const rest = screen.getByLabelText('Repos (s)') as HTMLInputElement;
    fireEvent.focus(rest);
    fireEvent.input(rest, { target: { value: '' } });
    expect(rest.value).toBe('');
    fireEvent.blur(rest);
    fireEvent.click(screen.getByText('Enregistrer'));
    await waitFor(() => expect(st.templates.value[0].exercises[0]).toEqual({ exerciseId: 'squat', sets: 4, restSec: 120 }));
  });
  it('Enregistrer sans nom affiche un message', async () => {
    render(<Templates />);
    fireEvent.click(screen.getByText('Nouvelle séance'));
    fireEvent.click(screen.getByText('Enregistrer'));
    expect(screen.getByText('Donne un nom à ta séance')).toBeTruthy();
    expect(st.templates.value).toHaveLength(0);
  });
  it('le champ du nom a une étiquette visible', () => {
    render(<Templates />);
    fireEvent.click(screen.getByText('Nouvelle séance'));
    expect(screen.getByLabelText('Nom de la séance').tagName).toBe('INPUT');
  });
});
