import { render, screen, within } from '@testing-library/preact';
import { describe, it, expect } from 'vitest';
import { App } from '../../src/ui/App';

describe('App', () => {
  it('affiche la barre d’onglets', () => {
    render(<App />);
    const nav = within(screen.getByRole('navigation'));
    expect(nav.getByText('Démarrer')).toBeTruthy();
    expect(nav.getByText('Séances')).toBeTruthy();
    expect(nav.getByText('Réglages')).toBeTruthy();
  });
});
