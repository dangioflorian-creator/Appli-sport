import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/preact';
import { db } from '../../src/db/db';
import * as st from '../../src/ui/state';
import { RestTimer } from '../../src/ui/components/RestTimer';
import { RestAlert } from '../../src/ui/components/RestAlert';

beforeEach(async () => {
  await db.delete(); await db.open();
  st.active.value = null; st.finished.value = [];
  await st.boot();
  await st.start(null);
  await st.act((s) => ({ ...s, rest: { startedAt: 1_000_000, durationSec: 120 } }));
});

describe('RestTimer', () => {
  it('affiche le temps restant et ajuste', async () => {
    st.now.value = 1_030_000;
    render(<RestTimer />);
    expect(screen.getByTestId('rest-remaining').textContent).toBe('1:30');
    fireEvent.click(screen.getByText('+15 s'));
    await waitFor(() => expect(st.active.value!.rest!.durationSec).toBe(135));
  });
  it('flash une fois à la fin du repos', async () => {
    st.now.value = 1_030_000;
    render(<><RestTimer /><RestAlert /></>);
    expect(screen.queryByTestId('rest-flash')).toBeNull();
    act(() => { st.now.value = 1_200_000; });
    expect(screen.getAllByTestId('rest-flash')).toHaveLength(1);
  });
  it('pas de flash si le repos était déjà fini à l’ouverture', () => {
    st.now.value = 1_500_000;
    render(<><RestTimer /><RestAlert /></>);
    expect(screen.queryByTestId('rest-flash')).toBeNull();
  });
  it('Passer arrête le repos', async () => {
    st.now.value = 1_030_000;
    render(<RestTimer />);
    fireEvent.click(screen.getByText('Passer'));
    await waitFor(() => expect(st.active.value!.rest).toBeNull());
  });
});
