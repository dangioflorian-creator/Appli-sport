import { useEffect, useState } from 'preact/hooks';
import { formatKg, parseDecimal } from '../../domain/numbers';

interface Props { value: number | null; step: number; onChange: (v: number | null) => void; label: string; decimal?: boolean }

export function Stepper({ value, step, onChange, label, decimal = false }: Props) {
  const [text, setText] = useState(formatKg(value));
  const [focused, setFocused] = useState(false);
  useEffect(() => { if (!focused) setText(formatKg(value)); }, [value, focused]);

  const bump = (d: number) => {
    const v = Math.max(0, Math.round(((value ?? 0) + d) * 100) / 100);
    setText(formatKg(v));
    onChange(v);
  };

  return (
    <div class="stepper">
      <button class="ghost step" aria-label={`Moins ${label}`} onClick={() => bump(-step)}>−</button>
      <input
        aria-label={label}
        inputMode={decimal ? 'decimal' : 'numeric'}
        value={text}
        onFocus={(e) => { setFocused(true); e.currentTarget.select(); }}
        onBlur={() => { setFocused(false); setText(formatKg(value)); }}
        onInput={(e) => {
          const t = e.currentTarget.value;
          setText(t);
          if (t.trim() === '') onChange(null);
          else {
            const v = parseDecimal(t);
            if (v !== null) onChange(decimal ? v : Math.round(v));
          }
        }}
      />
      <button class="ghost step" aria-label={`Plus ${label}`} onClick={() => bump(step)}>+</button>
    </div>
  );
}
