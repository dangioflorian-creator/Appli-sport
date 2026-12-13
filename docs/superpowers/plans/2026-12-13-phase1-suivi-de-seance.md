# Appli muscu — Phase 1 : suivi de séance — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Une PWA installable sur iPhone, hors ligne, qui permet de créer librement ses modèles de séance, de suivre une séance en direct (séries pré-remplies, validation en un tap, minuteur de repos, flash, 🏆) et de sauvegarder/restaurer ses données.

**Architecture:** Application 100 % client. La logique métier est en fonctions pures et immuables (`src/domain`), testées unitairement. La persistance passe par une couche fine Dexie/IndexedDB (`src/db`). L'interface Preact (`src/ui`) lit l'état via `@preact/signals` et appelle domain puis db. Un service worker (vite-plugin-pwa) met tout en cache pour le hors ligne.

**Tech Stack:** Vite, TypeScript (strict), Preact 10 + @preact/signals, Dexie 4, vite-plugin-pwa, Vitest + fake-indexeddb + @testing-library/preact (jsdom), Playwright (Chromium pré-installé, émulation `iPhone 13`).

**Spec:** `docs/superpowers/specs/2026-12-13-appli-muscu-design.md`

**Découpage en phases** (un plan par phase, chacune livre une appli utilisable) :
1. **Ce plan** : modèles libres, bibliothèque, séance en cours, minuteur, records 🏆, sauvegarde/import, PWA.
2. Plan suivant : Historique (liste, détail, modification, suppression), Progrès (courbe par exercice, records, régularité).
3. Plan suivant : fiches d'exercice (exécution), muscles ciblés et barre de complétion des modèles, redondance/complémentarité, hub « Semaine » comme écran d'accueil.

Les données de la phase 1 portent déjà muscles et schéma de mouvement, pour que la phase 3 n'ait pas de migration à faire.

## Global Constraints

- iPhone, Safari, appli web installée sur l'écran d'accueil, mode `standalone`. Hors ligne complet après la première ouverture.
- Données locales uniquement (IndexedDB), aucun appel réseau à l'exécution.
- Interface en français, charges en kg. Les saisies décimales acceptent la virgule (`62,5`).
- Style épuré, sombre, sobre, très lisible, gros boutons (cibles tactiles ≥ 44 px), peu d'éléments par écran.
- Aucun modèle de séance imposé : premier lancement = écran vide avec « Créer une séance » et « Séance vide ».
- Types d'exercice : `load` (Charge, progrès = charge plus lourde), `bodyweight` (Poids du corps, lest optionnel, progrès = lest plus lourd puis plus de répétitions), `assisted` (Assisté, progrès = **moins** d'assistance puis plus de répétitions). Égalité départagée par le plus de répétitions.
- Haltères : la charge saisie est celle d'**un** haltère, le champ l'indique (« kg / haltère »).
- Valeurs par défaut : 3 séries, 120 s de repos, pas de ±2,5 kg, ±1 répétition, minuteur ±15 s.
- Fin du repos : flash plein écran + tentative de son. Pas de vibration. Aucune alerte promise écran verrouillé.
- Les modifications pendant une séance ne changent pas le modèle sauf action explicite « Mettre à jour le modèle » à la fin.
- Séries non validées non enregistrées à la fin.
- Import = remplacement après confirmation, précédé d'un export automatique. Rappel si dernière sauvegarde > 30 jours.
- Build indépendant de l'hébergeur : `base: './'`, chemins relatifs, scope du service worker relatif.
- Identifiants de code en anglais, textes d'interface en français.

## Review Focus

1. **Appli tuée ou téléphone verrouillé en pleine séance** : à la réouverture, la séance reprend telle quelle et le minuteur affiche le temps réellement restant (ou est terminé). → test dans Task 3 (`restRemaining`) et Task 5 (`resume active session`).
2. **Saisie « 62,5 » ou champ vidé** : la virgule est acceptée, un champ vide reste vide (pas de `NaN`, pas de 0 silencieux). → test dans Task 2 (`parseDecimal`).
3. **Exercice supprimé de la bibliothèque mais présent dans d'anciennes séances ou modèles** : il est archivé, pas effacé ; l'historique garde son nom. → test dans Task 4 (`archiveExercise`).
4. **Fichier d'import invalide, d'une autre appli ou tronqué** : refus avec message, données actuelles intactes. → test dans Task 8 (`importAll rejects`).
5. **« Terminer » sans aucune série validée** : rien n'est enregistré dans l'historique, l'appli demande confirmation d'abandon. → test dans Task 3 (`finishSession returns null`).

---

## File Structure

```
index.html
vite.config.ts                  PWA manifest + base './'
src/main.tsx                    point d'entrée
src/domain/types.ts             types partagés
src/domain/muscles.ts           liste fixe des muscles et schémas de mouvement
src/domain/library.ts           bibliothèque d'exercices fournie (données)
src/domain/numbers.ts           parseDecimal, formatKg
src/domain/records.ts           compareSets, bestSet, isRecord
src/domain/session.ts           opérations pures sur une séance
src/db/db.ts                    schéma Dexie
src/db/repo.ts                  lecture/écriture exercices, modèles, séances
src/db/backup.ts                export / import / rappel
src/ui/state.ts                 signals globaux + actions (domain → db)
src/ui/App.tsx                  coque + onglets
src/ui/styles.css               thème épuré sombre
src/ui/screens/Home.tsx         démarrer (modèles + séance vide + reprise)
src/ui/screens/Templates.tsx    liste et édition de modèles
src/ui/screens/ActiveSession.tsx séance en cours
src/ui/screens/Settings.tsx     sauvegarde / import
src/ui/components/ExercisePicker.tsx  recherche + création d'exercice
src/ui/components/Stepper.tsx   champ numérique ± 
src/ui/components/RestTimer.tsx minuteur + flash + son
tests/…                         miroir de src/
e2e/smoke.spec.ts               parcours complet sur iPhone émulé
```

---

### Task 1: Socle du projet (Vite + Preact + PWA + tests)

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.tsx`, `src/ui/App.tsx`, `src/ui/styles.css`, `public/icon-192.png`, `public/icon-512.png`, `public/apple-touch-icon.png`, `vitest.config.ts`, `playwright.config.ts`, `tests/setup.ts`, `tests/ui/App.test.tsx`, `.gitignore`

**Interfaces:**
- Produces: `npm test` (Vitest, jsdom, `fake-indexeddb/auto` chargé dans `tests/setup.ts`), `npm run build`, `npm run e2e` (Playwright, `devices['iPhone 13']`, serveur `vite preview`), composant `App`.

- [ ] **Step 1:** Installer : `preact@10 @preact/signals dexie` et en dev `vite @preact/preset-vite vite-plugin-pwa typescript vitest jsdom fake-indexeddb @testing-library/preact @playwright/test`. Si `vite-plugin-pwa` refuse la version de Vite, prendre la plus récente version de Vite qu'il accepte. `@playwright/test` doit correspondre à la version de Playwright pré-installée (`node -e "console.log(require('playwright/package.json').version)"`).
- [ ] **Step 2: Test qui échoue** `tests/ui/App.test.tsx` : `render(<App/>)` puis `expect(screen.getByRole('navigation')).toBeTruthy()` et `getByText('Démarrer')`, `getByText('Séances')`, `getByText('Réglages')`.
- [ ] **Step 3:** `npm test` → FAIL (App absent).
- [ ] **Step 4:** `App` avec une barre d'onglets en bas (`<nav>`) : Démarrer / Séances / Réglages (écrans vides pour l'instant). `vite.config.ts` : `base: './'`, VitePWA `registerType: 'autoUpdate'`, manifest `{ name: 'Muscu', short_name: 'Muscu', lang: 'fr', display: 'standalone', background_color: '#0b0b0c', theme_color: '#0b0b0c', start_url: '.', scope: '.' }`, `workbox.globPatterns: ['**/*.{js,css,html,png,svg}']`. `index.html` : `lang="fr"`, `<meta name="apple-mobile-web-app-capable" content="yes">`, `apple-mobile-web-app-status-bar-style` `black-translucent`, viewport avec `viewport-fit=cover`, lien `apple-touch-icon`. `styles.css` : fond `#0b0b0c`, texte `#f2f2f2`, un seul accent, police système, marges `env(safe-area-inset-*)`. Icônes : un monogramme simple généré (script ou SVG converti).
- [ ] **Step 5:** `npm test` → PASS ; `npm run build` → `dist/manifest.webmanifest` et `dist/sw.js` présents.
- [ ] **Step 6:** `git init` si besoin, commit `chore: socle Vite + Preact + PWA`.

---

### Task 2: Types, muscles, bibliothèque, nombres

**Files:**
- Create: `src/domain/types.ts`, `src/domain/muscles.ts`, `src/domain/library.ts`, `src/domain/numbers.ts`
- Test: `tests/domain/library.test.ts`, `tests/domain/numbers.test.ts`

**Interfaces:**
- Produces:
```ts
// types.ts
export type ExerciseKind = 'load' | 'bodyweight' | 'assisted';
export type MuscleId = (typeof MUSCLES)[number]['id'];
export type PatternId = (typeof PATTERNS)[number]['id'];
export interface Exercise {
  id: string; name: string; kind: ExerciseKind;
  primary: MuscleId[]; secondary: MuscleId[]; pattern: PatternId | null;
  dumbbell: boolean; custom: boolean; archived: boolean; notes?: string;
}
export interface TemplateExercise { exerciseId: string; sets: number; restSec: number }
export interface Template { id: string; name: string; targets: MuscleId[]; exercises: TemplateExercise[]; order: number; createdAt: number }
export interface SetEntry { weightKg: number | null; reps: number | null; done: boolean; doneAt?: number }
export interface SessionExercise { exerciseId: string; restSec: number; sets: SetEntry[] }
export interface RestState { startedAt: number; durationSec: number }
export interface Session { id: string; name: string; templateId: string | null; startedAt: number; endedAt: number | null; exercises: SessionExercise[]; rest: RestState | null }
// weightKg = charge (load), lest (bodyweight, null/0 = sans lest), assistance (assisted)
export const DEFAULTS = { sets: 3, restSec: 120, weightStep: 2.5, restStep: 15 } as const;
// muscles.ts
export const GROUPS: readonly { id: string; label: string }[];                    // `as const` : pecs, epaules, bras, dos, tronc, jambes-avant, jambes-arriere, mollets
export type GroupId = (typeof GROUPS)[number]['id'];
export const MUSCLES: readonly { id: string; label: string; group: GroupId }[];   // `as const`
export const PATTERNS: readonly { id: string; label: string }[];
// library.ts
export const LIBRARY: readonly Exercise[];   // custom: false, archived: false, ids stables en kebab-case (ex. 'developpe-couche')
// numbers.ts
export function parseDecimal(input: string): number | null;
export function formatKg(n: number | null): string;   // 62.5 → '62,5' ; null → ''
```
- Muscles (ids) : `pecs-haut, pecs-milieu, delt-avant, delt-lateral, delt-arriere, triceps, biceps, avant-bras, dos-largeur, dos-epaisseur, trapezes, lombaires, abdos, quadriceps, ischios, fessiers, adducteurs, mollets`. Schémas : `poussee-horizontale, poussee-inclinee, poussee-verticale, tirage-vertical, tirage-horizontal, flexion-coude, extension-coude, elevation-laterale, ecarte, squat, charniere-hanche, fente, extension-genou, flexion-genou, mollets, gainage, flexion-tronc`.
- Bibliothèque : ~45 exercices courants en salle (barre, haltères, machines, poulies, poids du corps, machines assistées), couvrant tous les muscles ci-dessus.

- [ ] **Step 1: Tests qui échouent.**
  - `numbers.test.ts` : `parseDecimal('62,5') === 62.5`, `parseDecimal('62.5') === 62.5`, `parseDecimal(' 8 ') === 8`, `parseDecimal('') === null`, `parseDecimal('abc') === null`, `parseDecimal('-5') === null`, `formatKg(62.5) === '62,5'`, `formatKg(60) === '60'`, `formatKg(null) === ''`.
  - `library.test.ts` : ids uniques ; chaque `primary`/`secondary`/`pattern` existe dans `MUSCLES`/`PATTERNS` ; chaque exercice a ≥ 1 muscle principal ; chaque muscle de `MUSCLES` est principal d'au moins un exercice ; il existe au moins un exercice `bodyweight` (`tractions`) et un `assisted` (`tractions-assistees`).
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implémenter les quatre fichiers.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat: types, muscles et bibliothèque d'exercices`.

---

### Task 3: Logique pure — records, pré-remplissage, minuteur, opérations de séance

**Files:**
- Create: `src/domain/records.ts`, `src/domain/session.ts`
- Test: `tests/domain/records.test.ts`, `tests/domain/session.test.ts`

**Interfaces:**
- Consumes: types de Task 2.
- Produces:
```ts
// records.ts
export type SetLike = { weightKg: number | null; reps: number | null };
export function compareSets(kind: ExerciseKind, a: SetLike, b: SetLike): number; // > 0 si a meilleur
export function bestSet<T extends SetLike>(kind: ExerciseKind, sets: T[]): T | null;
export function isRecord(kind: ExerciseKind, candidate: SetLike, previous: SetLike[]): boolean; // strictement meilleur que tout l'historique ; false si historique vide
// session.ts
export function newId(): string;   // crypto.randomUUID()
export function lastSets(exerciseId: string, finished: Session[]): SetEntry[] | null; // séries validées de la séance terminée la plus récente qui contient l'exercice
export function startSession(t: Template | null, now: number, finished: Session[]): Session;
export function addExercise(s: Session, exerciseId: string, finished: Session[]): Session;
export function removeExercise(s: Session, index: number): Session;
export function replaceExercise(s: Session, index: number, exerciseId: string, finished: Session[]): Session;
export function moveExercise(s: Session, from: number, to: number): Session;
export function addSet(s: Session, exIndex: number): Session;          // copie les valeurs de la dernière série de l'exercice
export function removeSet(s: Session, exIndex: number, setIndex: number): Session;
export function updateSet(s: Session, exIndex: number, setIndex: number, patch: Partial<Pick<SetEntry,'weightKg'|'reps'>>): Session;
export function validateSet(s: Session, exIndex: number, setIndex: number, now: number): Session; // done = true, doneAt = now, rest = { startedAt: now, durationSec: restSec de l'exercice }
export function adjustRest(s: Session, deltaSec: number): Session;
export function skipRest(s: Session): Session;                          // rest = null
export function restRemaining(rest: RestState | null, now: number): number; // secondes restantes, min 0, arrondi au supérieur
export function finishSession(s: Session, now: number): Session | null; // retire séries non validées et exercices vides ; null si rien de validé
export function toTemplate(s: Session, name: string, order: number, now: number): Template;
```
- Règles `compareSets` : `load` et `bodyweight` → poids le plus haut gagne (null compte 0), puis reps ; `assisted` → poids le plus **bas** gagne, puis reps. Une série sans reps n'est jamais meilleure.
- Pré-remplissage (`startSession`/`addExercise`) : nombre de séries = `template.sets` (ou `DEFAULTS.sets`), restSec = template ou `DEFAULTS.restSec` ; série *i* = valeurs de `lastSets[i]` sinon de la dernière série de `lastSets`, sinon `{ weightKg: null, reps: null }` ; `done: false`. Nom de la séance = nom du modèle, ou `'Séance libre'`.

- [ ] **Step 1: Tests qui échouent** (`records.test.ts`) :
  - `compareSets('load', {weightKg:62.5,reps:6}, {weightKg:60,reps:10}) > 0`
  - `compareSets('load', {weightKg:60,reps:9}, {weightKg:60,reps:8}) > 0`
  - `compareSets('assisted', {weightKg:20,reps:8}, {weightKg:30,reps:8}) > 0`
  - `compareSets('bodyweight', {weightKg:null,reps:12}, {weightKg:null,reps:10}) > 0` et `{weightKg:5,reps:6}` bat `{weightKg:null,reps:12}`
  - `isRecord('load', {weightKg:70,reps:6}, [{weightKg:70,reps:6}]) === false` ; `isRecord('load', x, []) === false`
- [ ] **Step 2: Tests qui échouent** (`session.test.ts`) :
  - `startSession(template 2 exos × 3 séries, now, [])` → 2 exercices, 3 séries vides chacun, `endedAt === null`, `rest === null`.
  - avec une séance terminée contenant `developpe-couche` sets `[60×8, 60×8, 60×7]` → nouvelles séries pré-remplies `60×8, 60×8, 60×7`, `done:false`.
  - template à 4 séries et historique à 3 → la 4e reprend `60×7`.
  - `validateSet(s,0,0,1000)` → `sets[0].done === true`, `rest` = `{startedAt:1000,durationSec:120}`.
  - `restRemaining({startedAt:0,durationSec:120}, 30_500) === 90` ; `restRemaining(…, 200_000) === 0` ; `restRemaining(null, x) === 0`.
  - `adjustRest(+15)` → `durationSec === 135` ; `adjustRest(-200)` → `durationSec` ≥ 0.
  - `finishSession` d'une séance sans série validée → `null`.
  - `finishSession` garde seulement les séries `done`, retire un exercice sans série validée, pose `endedAt = now`.
  - `replaceExercise` garde la position et pré-remplit avec l'historique du nouvel exercice.
  - Toutes les opérations ne mutent pas l'entrée (`Object.freeze` profond de l'entrée dans les tests).
- [ ] **Step 3:** `npm test` → FAIL.
- [ ] **Step 4:** Implémenter `records.ts` et `session.ts`.
- [ ] **Step 5:** `npm test` → PASS.
- [ ] **Step 6:** Commit `feat: logique de séance, records et minuteur`.

---

### Task 4: Persistance (Dexie)

**Files:**
- Create: `src/db/db.ts`, `src/db/repo.ts`
- Test: `tests/db/repo.test.ts`

**Interfaces:**
- Consumes: types (Task 2), `LIBRARY`, `newId`.
- Produces:
```ts
// db.ts — base 'muscu', version 1
// tables : exercises 'id, name, archived' ; templates 'id, order' ; sessions 'id, startedAt, endedAt' ; meta 'key'
export const db: MuscuDB;
export async function initDb(): Promise<void>; // ajoute LIBRARY si la table exercises est vide ; appelle navigator.storage?.persist?.()
// repo.ts
export async function listExercises(opts?: { includeArchived?: boolean }): Promise<Exercise[]>; // triés par name (localeCompare 'fr')
export async function getExercise(id: string): Promise<Exercise | undefined>;
export async function createCustomExercise(input: Pick<Exercise,'name'|'kind'|'dumbbell'> & Partial<Pick<Exercise,'primary'|'secondary'|'pattern'|'notes'>>): Promise<Exercise>;
export async function archiveExercise(id: string): Promise<void>;
export async function listTemplates(): Promise<Template[]>;  // triés par order
export async function saveTemplate(t: Template): Promise<void>;
export async function deleteTemplate(id: string): Promise<void>;
export async function getActiveSession(): Promise<Session | null>; // endedAt === null
export async function saveSession(s: Session): Promise<void>;
export async function deleteSession(id: string): Promise<void>;
export async function listFinishedSessions(): Promise<Session[]>; // plus récentes d'abord
export async function getMeta<T>(key: string): Promise<T | undefined>;
export async function setMeta(key: string, value: unknown): Promise<void>;
```
- Les exercices ne sont jamais effacés : la suppression dans l'interface = `archiveExercise`.

- [ ] **Step 1: Tests qui échouent** (base fraîche par test : `await db.delete(); await db.open()`) :
  - `initDb()` deux fois → `listExercises()` a `LIBRARY.length` éléments (pas de doublon).
  - `createCustomExercise({name:'Hip thrust machine',kind:'load',dumbbell:false})` → `custom:true, archived:false, primary:[]`.
  - `archiveExercise(id)` → absent de `listExercises()`, présent avec `{includeArchived:true}`, `getExercise(id)` le renvoie toujours.
  - `saveSession` d'une séance `endedAt:null` → `getActiveSession()` la renvoie ; après `endedAt` posé → `getActiveSession() === null` et `listFinishedSessions()` la contient.
  - `listTemplates()` respecte `order`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implémenter.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat: persistance IndexedDB`.

---

### Task 5: État de l'appli et actions

**Files:**
- Create: `src/ui/state.ts`
- Test: `tests/ui/state.test.ts`

**Interfaces:**
- Consumes: domain (Tasks 2–3), repo (Task 4).
- Produces:
```ts
export const exercises: Signal<Exercise[]>;      // non archivés
export const exerciseById: ReadonlySignal<Map<string, Exercise>>; // inclut les archivés
export const templates: Signal<Template[]>;
export const active: Signal<Session | null>;
export const finished: Signal<Session[]>;
export const now: Signal<number>;               // mis à jour chaque seconde tant qu'une séance est active
export async function boot(): Promise<void>;    // initDb + chargement de tout
export async function act(op: (s: Session) => Session): Promise<void>; // applique sur active, sauvegarde aussitôt
export async function start(templateId: string | null): Promise<void>; // refuse si une séance est déjà active
export async function finish(opts?: { updateTemplate?: boolean; saveAsTemplateName?: string }): Promise<'saved' | 'empty'>;
export async function discard(): Promise<void>;
export async function upsertTemplate(t: Template): Promise<void>;
export async function removeTemplate(id: string): Promise<void>;
export function recordFlags(s: Session): boolean[][];  // [exIndex][setIndex] : série validée qui est un record vs `finished`
```
- `finish({updateTemplate:true})` remplace les exercices du modèle d'origine par ceux de la séance (séries = nombre validé, restSec conservés), sans toucher à `targets`.
- `finish` renvoie `'empty'` et ne sauvegarde rien si `finishSession` renvoie `null` (l'UI propose alors « Abandonner la séance »).

- [ ] **Step 1: Tests qui échouent** :
  - **resume active session** : `start(null)`, `act(s => addExercise(...))`, `act(s => validateSet(s,0,0,Date.now()))`, puis réinitialiser les signals et `boot()` → `active.value` a 1 exercice, série 0 `done`, `rest` non null.
  - `start` pendant une séance active → rejette, la séance active est inchangée.
  - `finish()` avec 0 série validée → `'empty'`, `finished.value.length === 0`, `active.value` toujours présent.
  - `finish({updateTemplate:true})` → le modèle contient les exercices de la séance dans le même ordre.
  - `finish({saveAsTemplateName:'Haut A'})` d'une séance vide → nouveau modèle `'Haut A'`.
  - `recordFlags` : historique `60×8` puis série validée `62,5×6` → `true` ; `60×8` → `false`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implémenter.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat: état de l'appli et actions`.

---

### Task 6: Écrans Démarrer et Séances (modèles) + sélecteur d'exercice

**Files:**
- Create: `src/ui/screens/Home.tsx`, `src/ui/screens/Templates.tsx`, `src/ui/components/ExercisePicker.tsx`
- Modify: `src/ui/App.tsx`, `src/ui/styles.css`
- Test: `tests/ui/Home.test.tsx`, `tests/ui/Templates.test.tsx`, `tests/ui/ExercisePicker.test.tsx`

**Interfaces:**
- Consumes: `state.ts` (Task 5).
- Produces: `<ExercisePicker onPick={(exerciseId: string) => void} onClose={() => void} />` (réutilisé par Task 7).

Comportement :
- **Démarrer** : sans modèle → message court + boutons « Créer une séance » (va à l'éditeur) et « Séance vide ». Avec modèles → une ligne par modèle (nom + nombre d'exercices), tap = démarrer. Séance active → bandeau « Séance en cours · reprendre » en haut, et les boutons de démarrage sont désactivés.
- **Séances** : liste des modèles ; créer, renommer, dupliquer (« (copie) »), supprimer (confirmation), réordonner (boutons ↑/↓). Éditeur : nom, liste d'exercices (séries, repos en secondes, retirer, ↑/↓), « + Ajouter un exercice ».
- **ExercisePicker** : champ de recherche (insensible aux accents et à la casse), liste filtrée ; « Créer “<texte>” » ouvre un mini-formulaire nom + type (Charge / Poids du corps / Assisté) + case « Haltères » + muscles principaux (facultatif, liste à cocher groupée par `GROUPS`). Un exercice personnalisé se supprime par appui long → archivage.

- [ ] **Step 1: Tests qui échouent** :
  - Home sans modèle : affiche `Créer une séance` et `Séance vide` ; clic « Séance vide » → `active.value` non null.
  - Templates : créer « Push », ajouter `Développé couché` via le picker, enregistrer → `templates.value[0].exercises[0].exerciseId === 'developpe-couche'`, `sets === 3`, `restSec === 120`.
  - Picker : taper `developpe` trouve « Développé couché » ; taper `Hip thrust machine` puis « Créer » → nouvel exercice `custom:true` sélectionné.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implémenter.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat: écrans Démarrer, Séances et sélecteur d'exercice`.

---

### Task 7: Écran de séance en cours

**Files:**
- Create: `src/ui/screens/ActiveSession.tsx`, `src/ui/components/Stepper.tsx`, `src/ui/components/RestTimer.tsx`
- Modify: `src/ui/App.tsx` (une séance active s'affiche par-dessus les onglets, avec un bouton pour la réduire), `src/ui/styles.css`
- Test: `tests/ui/ActiveSession.test.tsx`, `tests/ui/RestTimer.test.tsx`

**Interfaces:**
- Consumes: `state.ts`, `ExercisePicker`, `parseDecimal`/`formatKg`.
- Produces: `<Stepper value: number|null step: number onChange(v: number|null) label: string />`, `<RestTimer />` (lit `active` et `now`).

Comportement (copie fixée par la spec) :
- En-tête : nom de la séance, durée écoulée, bouton « Terminer ».
- Par exercice : nom, sous-titre « dernière : 60 kg × 8 » (ou rien sans historique), libellé du poids selon le type : « kg », « kg / haltère », « lest kg », « assistance kg ». Menu ⋯ : Remplacer, Retirer, Monter, Descendre.
- Par série : steppers poids (±2,5) et reps (±1), saisie directe au clavier décimal (`inputmode="decimal"` / `"numeric"`), bouton « Valider » ; une série validée reste modifiable ; 🏆 si `recordFlags` vrai. « + Série » sous les séries.
- « + Ajouter un exercice » en bas.
- **RestTimer** : barre fixe en bas, `m:ss` restant / durée, boutons −15 s, +15 s, « Passer ». À 0 : flash plein écran (overlay plein écran animé deux fois, couleur d'accent, sans bloquer le tap) + son court généré par Web Audio (`AudioContext` créé/repris lors du tap « Valider », pour respecter la règle iOS du geste utilisateur). Le flash ne se rejoue pas à la réouverture si le repos était déjà terminé avant.
- Wake Lock : `navigator.wakeLock?.request('screen')` pendant la séance, redemandé au retour de `visibilitychange` ; échec silencieux.
- « Terminer » : si `'empty'` → dialogue « Aucune série validée. Abandonner la séance ? » ; sinon, si la séance vient d'un modèle et diffère de lui → proposer « Mettre à jour le modèle » / « Garder le modèle tel quel » ; si séance vide → proposer « Enregistrer comme modèle » (nom) / « Non merci ».

- [ ] **Step 1: Tests qui échouent** :
  - Séance pré-remplie `60×8` : clic « Valider » sur la série 1 → la série est marquée faite et `RestTimer` affiche `2:00`.
  - Saisir `62,5` dans le poids → `active.value…weightKg === 62.5` ; vider le champ → `null`.
  - Avec historique `60×8`, valider `62,5×6` → 🏆 visible sur cette série.
  - `RestTimer` avec `now` simulé au-delà de la fin → élément `data-testid="rest-flash"` présent une fois ; « Passer » → `rest === null`.
  - « Terminer » sans série validée → texte « Abandonner la séance ? ».
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implémenter.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat: écran de séance en cours et minuteur de repos`.

---


### Task 8: Sauvegarde, import et rappel

**Files:**
- Create: `src/db/backup.ts`, `src/ui/screens/Settings.tsx`
- Modify: `src/ui/App.tsx` (onglet Réglages + bandeau de rappel sur Démarrer)
- Test: `tests/db/backup.test.ts`

**Interfaces:**
- Consumes: `db`, `repo`.
- Produces:
```ts
export interface BackupFile { app: 'muscu'; version: 1; exportedAt: number; exercises: Exercise[]; templates: Template[]; sessions: Session[] }
export async function exportAll(now: number): Promise<BackupFile>;   // pose meta 'lastBackupAt' = now
export function backupBlob(b: BackupFile): Blob;                     // JSON, nom 'muscu-sauvegarde-AAAA-MM-JJ.json'
export async function importAll(raw: string, now: number): Promise<BackupFile>; // valide, exporte d'abord l'existant, remplace tout dans une transaction unique, renvoie l'ancien export pour que l'UI le propose au téléchargement
export function validateBackup(x: unknown): x is BackupFile;
export async function backupReminderDue(now: number): Promise<boolean>; // vrai si au moins une séance terminée et (jamais sauvegardé ou > 30 jours)
```
- Partage : `navigator.share({ files: [new File([blob], name)] })` si `navigator.canShare?.({files})`, sinon lien de téléchargement.

- [ ] **Step 1: Tests qui échouent** :
  - aller-retour : données A → `exportAll` → effacer → `importAll(JSON)` → mêmes exercices, modèles, séances.
  - **importAll rejects** : `'{}'`, `'pas du json'`, `{app:'autre',…}`, un fichier `version: 2`, un fichier tronqué → rejet avec `Error` dont le message est en français, et les données existantes sont inchangées.
  - `backupReminderDue` : aucune séance → `false` ; séance + jamais sauvegardé → `true` ; sauvegarde il y a 29 j → `false` ; 31 j → `true`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implémenter `backup.ts` puis l'écran Réglages : « Exporter une sauvegarde », « Importer une sauvegarde » (sélecteur de fichier `.json`, dialogue de confirmation « Tes données actuelles seront remplacées. Une copie va d'abord être exportée. »), date de dernière sauvegarde. Bandeau discret sur Démarrer quand le rappel est dû.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat: sauvegarde, import et rappel`.

---

### Task 9: Parcours complet sur iPhone émulé + hors ligne

**Files:**
- Create: `e2e/smoke.spec.ts`

**Interfaces:**
- Consumes: l'appli construite (`npm run build && vite preview`).

- [ ] **Step 1: Écrire le test** (projet Playwright `iPhone 13`, `--trace off`) :
  1. Premier lancement → « Créer une séance » visible.
  2. Créer le modèle « Haut A » avec Développé couché + Tractions assistées.
  3. Le démarrer, saisir `60` × `8`, Valider → minuteur `2:00` visible.
  4. Recharger la page → la séance est toujours là, la série validée aussi.
  5. Terminer → retour sur Démarrer, aucune séance en cours.
  6. Redémarrer « Haut A » → la série 1 est pré-remplie `60` / `8` et « dernière : 60 kg × 8 » visible.
  7. Hors ligne : attendre l'activation du service worker, `context.setOffline(true)`, recharger → l'appli s'affiche.
- [ ] **Step 2:** `npm run e2e` → PASS (corriger l'appli, pas le test, si un pas échoue).
- [ ] **Step 3:** Capture d'écran (`deviceScaleFactor` de l'appareil) de l'écran de séance pour la relecture visuelle, enregistrée hors du dépôt.
- [ ] **Step 4:** Commit `test: parcours complet sur iPhone émulé`.

---

## Après ce plan

- Déploiement (avec l'utilisateur) : choisir l'hébergeur et l'adresse **définitive**, publier `dist/`, installer sur l'iPhone via Safari › Partager › « Sur l'écran d'accueil ».
- Écrire le plan de la phase 2 (Historique + Progrès), puis de la phase 3 (fiches, complétion, hub Semaine).
