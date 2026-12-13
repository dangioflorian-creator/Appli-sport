export function parseDecimal(input: string): number | null {
  const t = input.trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(t)) return null;
  return Number(t);
}

export function formatKg(n: number | null): string {
  if (n === null) return '';
  return String(Math.round(n * 100) / 100).replace('.', ',');
}
