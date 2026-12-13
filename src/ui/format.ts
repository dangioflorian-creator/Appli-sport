export const fmtDay = (t: number) => new Date(t).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
export const fmtShortDay = (t: number) => new Date(t).toLocaleDateString('fr-FR', { weekday: 'short' });
export function fmtDuration(ms: number): string {
  const min = Math.max(0, Math.round(ms / 60000));
  return min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')}`;
}
