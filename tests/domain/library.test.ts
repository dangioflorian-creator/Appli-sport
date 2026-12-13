import { describe, it, expect } from 'vitest';
import { LIBRARY } from '../../src/domain/library';
import { MUSCLES, PATTERNS } from '../../src/domain/muscles';

const muscleIds = new Set(MUSCLES.map((m) => m.id as string));
const patternIds = new Set(PATTERNS.map((p) => p.id as string));

describe('bibliothèque', () => {
  it('a des ids uniques', () => {
    expect(new Set(LIBRARY.map((e) => e.id)).size).toBe(LIBRARY.length);
  });
  it('référence uniquement des muscles et schémas connus', () => {
    for (const e of LIBRARY) {
      for (const m of [...e.primary, ...e.secondary]) expect(muscleIds.has(m), `${e.id}:${m}`).toBe(true);
      if (e.pattern) expect(patternIds.has(e.pattern), `${e.id}:${e.pattern}`).toBe(true);
      expect(e.primary.length, e.id).toBeGreaterThan(0);
      expect(e.custom).toBe(false);
      expect(e.archived).toBe(false);
    }
  });
  it('couvre chaque muscle comme muscle principal', () => {
    const covered = new Set(LIBRARY.flatMap((e) => e.primary as string[]));
    for (const m of muscleIds) expect(covered.has(m), m).toBe(true);
  });
  it('contient des exercices au poids du corps et assistés', () => {
    expect(LIBRARY.find((e) => e.id === 'tractions')?.kind).toBe('bodyweight');
    expect(LIBRARY.find((e) => e.id === 'tractions-assistees')?.kind).toBe('assisted');
  });
});

import { GUIDES } from '../../src/domain/guides';
import { categoryOf } from '../../src/domain/categories';
import { GROUPS } from '../../src/domain/muscles';

const PHASE1_IDS: string[] = ["developpe-couche","developpe-couche-halteres","developpe-incline","developpe-incline-halteres","chest-press","pec-deck","ecarte-poulie","ecarte-halteres","pompes","dips","dips-assistes","developpe-militaire","developpe-epaules-halteres","shoulder-press","elevations-laterales","elevations-laterales-poulie","oiseau","reverse-pec-deck","face-pull","shrug","tractions","tractions-assistees","tirage-vertical","tirage-horizontal","rowing-barre","rowing-haltere","rowing-machine","pullover-poulie","souleve-de-terre","curl-barre","curl-halteres","curl-marteau","curl-poulie","extension-triceps-poulie","extension-triceps-nuque","barre-front","squat","presse-cuisses","hack-squat","fentes","squat-bulgare","leg-extension","leg-curl","souleve-de-terre-roumain","hip-thrust","adducteurs-machine","abducteurs-machine","mollets-debout","mollets-assis","crunch","crunch-poulie","releve-de-jambes","extensions-lombaires"];

describe('bibliothèque étendue', () => {
  it('contient au moins 150 exercices', () => {
    expect(LIBRARY.length).toBeGreaterThanOrEqual(150);
  });
  it('garde tous les ids de la phase 1', () => {
    const ids = new Set(LIBRARY.map((e) => e.id));
    for (const id of PHASE1_IDS) expect(ids.has(id), id).toBe(true);
  });
  it('a une fiche complète pour chaque exercice', () => {
    for (const e of LIBRARY) {
      const g = GUIDES[e.id];
      expect(g, e.id).toBeTruthy();
      expect(g.steps.length, e.id).toBeGreaterThanOrEqual(2);
      expect(g.mistakes.length, e.id).toBeGreaterThanOrEqual(1);
    }
    const ids = new Set(LIBRARY.map((e) => e.id));
    for (const k of Object.keys(GUIDES)) expect(ids.has(k), k).toBe(true);
  });
  it('remplit chaque catégorie', () => {
    for (const g of GROUPS) {
      expect(LIBRARY.filter((e) => categoryOf(e) === g.id).length, g.id).toBeGreaterThanOrEqual(8);
    }
  });
});

describe('categoryOf', () => {
  it('prend le groupe du premier muscle principal', () => {
    expect(categoryOf(LIBRARY.find((e) => e.id === 'squat')!)).toBe('jambes-avant');
    expect(categoryOf({ ...LIBRARY[0], primary: [] })).toBeNull();
  });
});
