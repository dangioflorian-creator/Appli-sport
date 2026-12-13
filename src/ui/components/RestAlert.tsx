import { useEffect, useRef, useState } from 'preact/hooks';
import { active, now } from '../state';
import { restRemaining } from '../../domain/session';
import { beep } from '../audio';

/** Monté une seule fois à la racine : alerte de fin de repos, quel que soit l'écran affiché. */
export function RestAlert() {
  const rest = active.value?.rest ?? null;
  const remaining = restRemaining(rest, now.value);
  const armedFor = useRef<number | null>(null);
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    if (!rest) { armedFor.current = null; return; }
    if (remaining > 0) { armedFor.current = rest.startedAt; return; }
    if (armedFor.current === rest.startedAt) {
      armedFor.current = null;
      setFlash(true);
      beep();
    }
  }, [remaining, rest?.startedAt]);

  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(false), 1600);
    return () => clearTimeout(t);
  }, [flash]);

  return flash ? <div class="rest-flash" data-testid="rest-flash" /> : null;
}
