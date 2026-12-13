import { CATALOG } from './catalog';

export interface Guide { steps: string[]; mistakes: string[] }

export const GUIDES: Readonly<Record<string, Guide>> = Object.fromEntries(
  CATALOG.map((e) => [e.id, { steps: e.steps, mistakes: e.mistakes }]),
);
