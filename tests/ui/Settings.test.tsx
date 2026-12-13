import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/preact';
import { db } from '../../src/db/db';
import * as st from '../../src/ui/state';
import { Settings } from '../../src/ui/screens/Settings';
import { BackupReminder } from '../../src/ui/components/BackupReminder';
import { saveSession } from '../../src/db/repo';
import { startSession } from '../../src/domain/session';

beforeEach(async () => {
  await db.delete(); await db.open();
  await st.boot();
  URL.createObjectURL = () => 'blob:x';
  URL.revokeObjectURL = () => {};
});

describe('Réglages', () => {
  it('exporte et affiche la date', async () => {
    render(<Settings />);
    await waitFor(() => expect(screen.getByText(/Dernière sauvegarde : jamais/)).toBeTruthy());
    fireEvent.click(screen.getByText('Exporter une sauvegarde'));
    await waitFor(() => expect(screen.queryByText(/jamais/)).toBeNull());
    expect((await db.meta.get('lastBackupAt'))?.value).toBeTypeOf('number');
  });
  it('rappel affiché quand une sauvegarde est due', async () => {
    await saveSession({ ...startSession(null, 1, []), endedAt: 2 });
    render(<BackupReminder onOpen={() => {}} />);
    await waitFor(() => expect(screen.getByText(/Pense à sauvegarder/)).toBeTruthy());
  });
});
