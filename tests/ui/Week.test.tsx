import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/preact';
import { db } from '../../src/db/db';
import * as st from '../../src/ui/state';
import { Week } from '../../src/ui/screens/Week';
import type { Session } from '../../src/domain/types';

const DAY = 86_400_000;
const done = (ids: string[], daysAgo: number, name: string): Session => {
  const t = Date.now() - daysAgo * DAY;
  return { id: `${name}-${daysAgo}`, name, templateId: null, startedAt: t, endedAt: t + 3_600_000, rest: null,
    exercises: ids.map((exerciseId) => ({ exerciseId, restSec: 90, sets: [{ weightKg: 40, reps: 8, done: true, doneAt: t }] })) };
};
const PUSH = ['developpe-couche', 'developpe-incline', 'elevations-laterales', 'tractions', 'rowing-barre', 'curl-barre', 'crunch', 'extensions-lombaires'];

beforeEach(async () => {
  await db.delete(); await db.open();
  st.active.value = null; st.finished.value = []; st.templates.value = [];
  await st.boot();
});
const props = { onCreate: () => {}, onOpenSession: () => {}, onOpenSettings: () => {} };

describe('Semaine', () => {
  it('aucune séance : 0 % et tous les groupes ✗', () => {
    render(<Week {...props} />);
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('0');
    expect(screen.getAllByLabelText(/: non travaillé$/)).toHaveLength(8);
    expect(screen.getByText('Aucune séance ces 7 derniers jours.')).toBeTruthy();
  });

  it('suggère le modèle qui complète la semaine et le démarre', async () => {
    await db.sessions.put(done(PUSH, 1, 'Push'));
    await st.upsertTemplate({ id: 'legs', name: 'Legs', order: 0, createdAt: 0, targets: [],
      exercises: ['squat', 'leg-curl', 'mollets-debout'].map((exerciseId) => ({ exerciseId, sets: 3, restSec: 120 })) });
    await st.boot();
    render(<Week {...props} />);
    expect(screen.getByText(/· Push$/)).toBeTruthy();
    expect(screen.getByLabelText('Pectoraux : couvert')).toBeTruthy();
    expect(screen.getByText('Pour compléter ta semaine : Legs')).toBeTruthy();
    fireEvent.click(screen.getByText('Démarrer Legs'));
    await waitFor(() => expect(st.active.value?.name).toBe('Legs'));
  });

  it('ignore une séance d’il y a 8 jours', async () => {
    await db.sessions.put(done(PUSH, 8, 'Push'));
    await st.boot();
    render(<Week {...props} />);
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('0');
    expect(screen.queryByText(/· Push$/)).toBeNull();
  });
});
