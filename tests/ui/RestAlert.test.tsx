import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/preact';
import { db } from '../../src/db/db';
import * as st from '../../src/ui/state';
import { App } from '../../src/ui/App';

beforeEach(async () => {
  await db.delete(); await db.open();
  st.active.value = null; st.finished.value = [];
  await st.boot();
  await st.start(null);
  await st.act((s) => ({ ...s, rest: { startedAt: 1_000_000, durationSec: 120 } }));
  st.now.value = 1_030_000;
});

describe('alerte de fin de repos', () => {
  it('flashe même si la séance est réduite', () => {
    render(<App />);
    fireEvent.click(screen.getByLabelText('Réduire'));
    expect(screen.getByRole('navigation')).toBeTruthy();
    act(() => { st.now.value = 1_200_000; });
    expect(screen.getAllByTestId('rest-flash')).toHaveLength(1);
  });
  it('flashe même pendant la recherche d’un exercice', () => {
    render(<App />);
    fireEvent.click(screen.getByText('+ Ajouter un exercice'));
    expect(screen.getByPlaceholderText('Rechercher un exercice')).toBeTruthy();
    act(() => { st.now.value = 1_200_000; });
    expect(screen.getAllByTestId('rest-flash')).toHaveLength(1);
  });
});
