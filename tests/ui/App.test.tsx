import { render, screen } from '@testing-library/preact';
import { describe, it, expect } from 'vitest';
import { App } from '../../src/ui/App';

describe('App', () => {
  it('affiche la barre d’onglets', () => {
    render(<App />);
    const nav = screen.getByRole('navigation');
    expect(nav).toBeTruthy();
    expect(screen.getByText('Démarrer')).toBeTruthy();
    expect(screen.getByText('Séances')).toBeTruthy();
    expect(screen.getByText('Réglages')).toBeTruthy();
  });
});
