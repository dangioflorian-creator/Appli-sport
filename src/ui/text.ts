export function normalize(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

export function matches(name: string, query: string): boolean {
  const n = normalize(name);
  return normalize(query).split(/\s+/).filter(Boolean).every((w) => n.includes(w));
}

export const KIND_LABEL = { load: 'Charge', bodyweight: 'Poids du corps', assisted: 'Assisté' } as const;
