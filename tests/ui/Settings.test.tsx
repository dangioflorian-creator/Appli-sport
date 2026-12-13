import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/preact';

const shareMock = vi.fn();
vi.mock('../../src/ui/share', () => ({ shareBackup: (...a: unknown[]) => shareMock(...a) }));

import { db, initDb } from '../../src/db/db';
import * as st from '../../src/ui/state';
import { Settings } from '../../src/ui/screens/Settings';
import { BackupReminder } from '../../src/ui/components/BackupReminder';
import { listTemplates, saveSession, saveTemplate } from '../../src/db/repo';
import { exportAll } from '../../src/db/backup';
import { startSession } from '../../src/domain/session';

beforeEach(async () => {
  await db.delete(); await db.open();
  await st.boot();
  shareMock.mockReset();
});

async function pickFile(content: string) {
  const input = document.querySelector('input[type=file]') as HTMLInputElement;
  const file = new File([content], 'b.json', { type: 'application/json' });
  Object.defineProperty(input, 'files', { value: [file], configurable: true });
  fireEvent.change(input);
}

async function otherBackup(): Promise<string> {
  await initDb();
  const b = await exportAll(1);
  return JSON.stringify({ ...b, templates: [{ id: 'imp', name: 'Importée', order: 0, createdAt: 0, targets: [], exercises: [] }] });
}

describe('Réglages', () => {
  it('exporte puis affiche la date seulement si le partage a abouti', async () => {
    shareMock.mockResolvedValue('shared');
    render(<Settings />);
    await waitFor(() => expect(screen.getByText(/Dernière sauvegarde : jamais/)).toBeTruthy());
    fireEvent.click(screen.getByText('Exporter une sauvegarde'));
    await waitFor(() => expect(screen.queryByText(/jamais/)).toBeNull());
    expect((await db.meta.get('lastBackupAt'))?.value).toBeTypeOf('number');
  });
  it('un partage annulé ne compte pas comme sauvegarde', async () => {
    shareMock.mockResolvedValue('cancelled');
    render(<Settings />);
    fireEvent.click(screen.getByText('Exporter une sauvegarde'));
    await waitFor(() => expect(shareMock).toHaveBeenCalled());
    expect(await db.meta.get('lastBackupAt')).toBeUndefined();
    expect(screen.getByText(/Dernière sauvegarde : jamais/)).toBeTruthy();
  });
  it('import : la copie est partagée AVANT le remplacement', async () => {
    const raw = await otherBackup();
    await saveTemplate({ id: 'mine', name: 'À moi', order: 0, createdAt: 0, targets: [], exercises: [] });
    let templatesAtShare: string[] = [];
    shareMock.mockImplementation(async () => { templatesAtShare = (await listTemplates()).map((t) => t.id); return 'shared'; });
    render(<Settings />);
    await pickFile(raw);
    fireEvent.click(await screen.findByText('Remplacer mes données'));
    await waitFor(async () => expect((await listTemplates()).map((t) => t.id)).toEqual(['imp']));
    expect(templatesAtShare).toEqual(['mine']);
    expect(shareMock.mock.calls[0][0].templates.map((t: { id: string }) => t.id)).toEqual(['mine']);
  });
  it('import : copie annulée → rien n’est remplacé sans confirmation', async () => {
    const raw = await otherBackup();
    await saveTemplate({ id: 'mine', name: 'À moi', order: 0, createdAt: 0, targets: [], exercises: [] });
    shareMock.mockResolvedValue('cancelled');
    render(<Settings />);
    await pickFile(raw);
    fireEvent.click(await screen.findByText('Remplacer mes données'));
    await screen.findByText('La copie de tes données actuelles n’a pas été enregistrée. Remplacer quand même ?');
    expect((await listTemplates()).map((t) => t.id)).toEqual(['mine']);
    fireEvent.click(screen.getByText('Annuler'));
    expect((await listTemplates()).map((t) => t.id)).toEqual(['mine']);
  });
  it('import : fichier invalide refusé avant toute copie', async () => {
    render(<Settings />);
    await pickFile('pas du json');
    await screen.findByText(/n’est pas une sauvegarde valide/);
    expect(shareMock).not.toHaveBeenCalled();
    expect(screen.queryByText('Remplacer mes données')).toBeNull();
  });
  it('rappel affiché quand une sauvegarde est due', async () => {
    await saveSession({ ...startSession(null, 1, []), endedAt: 2 });
    render(<BackupReminder onOpen={() => {}} />);
    await waitFor(() => expect(screen.getByText(/Pense à sauvegarder/)).toBeTruthy());
  });
});
