import type { Exercise } from './types';
import { CATALOG } from './catalog';

export const LIBRARY: readonly Exercise[] = CATALOG.map(({ steps: _s, mistakes: _m, ...e }) => ({
  ...e, custom: false, archived: false,
}));
