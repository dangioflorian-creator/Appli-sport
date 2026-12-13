import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/preact';
import { db } from '../../src/db/db';
import * as st from '../../src/ui/state';
import { Progress } from '../../src/ui/screens/Progress';
import { addExercise, updateSet, validateSet } from '../../src/domain/session';

async function doSession(w: number, r: number) {
  await st.start(null);
  await st.act((s) => addExercise(s, 'developpe-couche', st.finished.value));
  await st.act((s) => validateSet(updateSet(s, 0, 0, { weightKg: w, reps: r }), 0, 0, Date.now()));
  await st.finish();
  await new Promise((res) => setTimeout(res, 3));
}

beforeEach(async () => {
  await db.delete(); await db.open();
  st.active.value = null; st.finished.value = [];
  await st.boot();
});

describe('Progrès', () => {
  it('sans séance', () => {
    render(<Progress />);
    expect(screen.getByText('Termine une séance pour voir tes progrès.')).toBeTruthy();
  });
  it('liste et courbe', async () => {
    await doSession(60, 8);
    await doSession(62.5, 6);
    const { container } = render(<Progress />);
    expect(screen.getByText('Développé couché')).toBeTruthy();
    expect(screen.getByText('Record : 62,5 kg × 6')).toBeTruthy();
    fireEvent.click(screen.getByText('Développé couché'));
    expect(screen.getAllByTestId('point')).toHaveLength(2);
    expect(container.innerHTML).not.toContain('NaN');
  });
  it('une seule séance : un point, pas de ligne', async () => {
    await doSession(60, 8);
    const { container } = render(<Progress />);
    fireEvent.click(screen.getByText('Développé couché'));
    expect(screen.getAllByTestId('point')).toHaveLength(1);
    expect(container.querySelector('path.line')).toBeNull();
    expect(container.innerHTML).not.toContain('NaN');
  });
});
