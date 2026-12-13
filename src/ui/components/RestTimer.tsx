import { useEffect, useRef, useState } from 'preact/hooks';
import { active, act, now } from '../state';
import { adjustRest, restRemaining, skipRest } from '../../domain/session';
import { DEFAULTS } from '../../domain/types';
import { beep } from '../audio';

export function fmt(sec: number): string {
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}

export function RestTimer() {
  const rest = active.value?.rest ?? null;
  const remaining = restRemaining(rest, now.value);
  const wasRunning = useRef(false);
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    if (remaining > 0) { wasRunning.current = true; return; }
    if (wasRunning.current) {
      wasRunning.current = false;
      setFlash(true);
      beep();
      const t = setTimeout(() => setFlash(false), 1600);
      return () => clearTimeout(t);
    }
  }, [remaining, rest?.startedAt]);

  if (!rest && !flash) return null;
  return (
    <>
      {flash && <div class="rest-flash" data-testid="rest-flash" />}
      {rest && (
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
