import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/preact';
import { db } from '../../src/db/db';
import * as st from '../../src/ui/state';
import { Home } from '../../src/ui/screens/Home';

beforeEach(async () => {
  await db.delete(); await db.open();
  st.active.value = null; st.finished.value = []; st.templates.value = [];
  await st.boot();
});

describe('Home', () => {
  it('premier lancement : créer ou séance vide', async () => {
    render(<Home onCreate={() => {}} onOpenSession={() => {}} />);
    expect(screen.getByText('Créer une séance')).toBeTruthy();
    fireEvent.click(screen.getByText('Séance vide'));
    await waitFor(() => expect(st.active.value).not.toBeNull());
  });
  it('liste les modèles et démarre en un tap', async () => {
    await st.upsertTemplate({ id: 't1', name: 'Push', order: 0, createdAt: 0, targets: [],
      exercises: [{ exerciseId: 'developpe-couche', sets: 3, restSec: 120 }] });
    render(<Home onCreate={() => {}} onOpenSession={() => {}} />);
    fireEvent.click(screen.getByText('Push'));
    await waitFor(() => expect(st.active.value?.name).toBe('Push'));
  });
});

describe('Créer une séance pendant une séance en cours', () => {
  it('le bouton reste actif', async () => {
    await st.start(null);
    render(<Home onCreate={() => {}} onOpenSession={() => {}} />);
    expect((screen.getByText('Créer une séance') as HTMLButtonElement).disabled).toBe(false);
  });
});
