import { active, act, now } from '../state';
import { adjustRest, restRemaining, skipRest } from '../../domain/session';
import { DEFAULTS } from '../../domain/types';

export function fmt(sec: number): string {
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}

export function RestTimer() {
  const rest = active.value?.rest ?? null;
  const remaining = restRemaining(rest, now.value);
  if (!rest) return null;
  return (
    <>
      {(
        <div class={remaining === 0 ? 'rest-bar over' : 'rest-bar'}>
          <button class="ghost" onClick={() => act((s) => adjustRest(s, -DEFAULTS.restStep))}>−15 s</button>
          <div class="rest-time">
            <span data-testid="rest-remaining">{fmt(remaining)}</span>
            <span class="muted small"> / {fmt(rest.durationSec)}</span>
          </div>
          <button class="ghost" onClick={() => act((s) => adjustRest(s, DEFAULTS.restStep))}>+15 s</button>
          <button onClick={() => act(skipRest)}>Passer</button>
        </div>
      )}
    </>
  );
}
