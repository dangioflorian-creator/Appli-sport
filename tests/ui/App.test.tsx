import { render, screen, within } from '@testing-library/preact';
import { describe, it, expect } from 'vitest';
import { App } from '../../src/ui/App';

describe('App', () => {
  it('affiche les 5 onglets', () => {
    render(<App />);
    const nav = within(screen.getByRole('navigation'));
    expect(nav.getAllByRole('button').map((b) => b.textContent)).toEqual(['Semaine', 'Séances', 'Progrès', 'Historique', 'Réglages']);
  });
});
