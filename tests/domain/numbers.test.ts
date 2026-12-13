import { describe, it, expect } from 'vitest';
import { parseDecimal, formatKg } from '../../src/domain/numbers';

describe('parseDecimal', () => {
  it('accepte la virgule et le point', () => {
    expect(parseDecimal('62,5')).toBe(62.5);
    expect(parseDecimal('62.5')).toBe(62.5);
    expect(parseDecimal(' 8 ')).toBe(8);
  });
  it('renvoie null pour une saisie vide ou invalide', () => {
    expect(parseDecimal('')).toBeNull();
    expect(parseDecimal('abc')).toBeNull();
    expect(parseDecimal('-5')).toBeNull();
  });
});

describe('formatKg', () => {
  it('formate à la française', () => {
    expect(formatKg(62.5)).toBe('62,5');
    expect(formatKg(60)).toBe('60');
    expect(formatKg(null)).toBe('');
  });
});
