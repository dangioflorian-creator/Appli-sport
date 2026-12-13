# Appli de suivi de musculation — Design

Date : 2026-12-13

## Intention

Une application personnelle, pour un seul utilisateur, qui pratique la musculation en salle (Basic-Fit) sur un split **PPL** (Push / Pull / Legs). Aujourd'hui, il ne note rien. Il veut une appli **simple et intuitive** qui rende sa pratique plus simple : suivre une séance en direct (exercice, charge, répétitions, temps de repos, tout au même endroit) et voir ses progrès de charge dans le temps.

Critère de succès : à la salle, téléphone en main entre deux séries, noter une série prend quelques secondes (idéalement un seul tap), et après quelques semaines il voit d'un coup d'œil qu'il monte en charge.

## Objectifs

- Suivre une séance en direct : exercices, séries (charge × répétitions), minuteur de repos, sur un seul écran.
- Créer librement ses propres modèles de séance, quel que soit le découpage (PPL, full body, haut/bas, autre), et les modifier pendant la séance.
- Montrer les progrès : une courbe par exercice, les records, l'historique et la régularité.
- Aider à **construire des séances complètes** : fiches d'exercice (exécution, muscles), barre de complétion par séance, détection des exercices redondants ou complémentaires.
- Un **hub « Semaine »** qui montre si les 7 derniers jours d'entraînement ont fait travailler tout le corps.
- Fonctionner sans réseau, données stockées uniquement sur l'iPhone.

## Non-objectifs

- Pas de compte, de connexion, de serveur ni de synchronisation entre appareils.
- Pas de partage social, pas de nutrition, pas de cardio ni de suivi du poids du corps.
- Pas de coaching ni de génération automatique de programme (le hub suggère une séance existante, il n'en crée pas).
- Pas de planning par jour (choix de l'utilisateur : la semaine est jugée sur ce qui a été fait, pas sur ce qui était prévu).
- Pas de photos ni de vidéos d'exécution dans cette version (texte uniquement).
- Pas de version Android ou desktop dédiée (elle s'ouvrira dans un navigateur, mais elle est conçue et testée pour iPhone).

## Anti-objectifs (échec même si « ça marche »)

- Noter une série demande plusieurs écrans ou beaucoup de saisie au clavier.
- L'appli devient une usine à statistiques et à réglages.
- Perdre des données de séances sans que l'utilisateur l'ait voulu.
- Dépendre du réseau à la salle.

## Contraintes

- iPhone, Safari, appli web installée sur l'écran d'accueil (« Ajouter à l'écran d'accueil »), en mode plein écran (standalone).
- Hors ligne complet après la première ouverture.
- Données locales uniquement (IndexedDB).
- Interface en français, charges en kg.
- Utilisation à une main, avec de grandes cibles tactiles et un contraste lisible sous l'éclairage de la salle.
- Gratuit : pas de compte développeur Apple, pas de Mac.

## Approches envisagées

| Approche | Avantages | Inconvénients |
|---|---|---|
| **A. Appli web installable (PWA)** — **retenue** | Gratuite, pas de Mac, testable entièrement côté développeur, mises à jour automatiques, hors ligne | Pas d'alerte fiable écran verrouillé pour le repos, pas de vibration sur iOS, données perdues si l'appli est supprimée de l'écran d'accueil |
| B. Appli iOS native (SwiftUI) | Meilleur ressenti, minuteur qui sonne écran verrouillé, Live Activity | Mac + Xcode obligatoires, compte Apple à 99 $/an sinon réinstallation tous les 7 jours, non testable depuis l'environnement de développement |
| C. React Native / Expo | Notifications locales possibles | Cumule les contraintes (ordinateur à proximité ou compte Apple) sans vraie simplification ; écartée |

L'utilisateur a choisi **A**. Il accepte que le minuteur de repos ne prévienne de manière fiable que lorsque l'appli est ouverte au premier plan.

## Ce qui a été décidé

### Modèles de séance
- **Aucun modèle imposé** : l'utilisateur crée les séances qu'il veut, avec le nom et les exercices qu'il veut, sans structure PPL ou autre prédéfinie (demande explicite de l'utilisateur).
- Au premier lancement, l'écran est vide avec un appel clair : « Créer une séance » (ou démarrer une séance vide directement).
- L'utilisateur peut créer, renommer, dupliquer, supprimer et réordonner des modèles et leurs exercices.
- Une séance démarrée vide peut être enregistrée comme nouveau modèle à la fin.
- Chaque exercice d'un modèle a un nombre de séries par défaut (par ex. 3) et un temps de repos par défaut (par ex. 2:00).

### Séance en cours (écran principal)
- Démarrer une séance en un tap depuis un modèle, ou démarrer une **séance vide**.
- Pendant la séance : ajouter un exercice, en retirer un, en remplacer un, réordonner, ajouter ou retirer une série.
- Les modifications faites pendant une séance **ne changent pas le modèle** (sauf action explicite « Mettre à jour le modèle » à la fin, décision du développeur sur l'ergonomie exacte).
- Pour chaque exercice : la performance de la **dernière fois** est affichée (« dernière : 60 kg × 8 »), et les champs de chaque série sont **pré-remplis** avec les valeurs de la série correspondante de la dernière séance où cet exercice a été fait. Sans historique, les champs sont vides.
- Valider une série = un tap. Les valeurs restent modifiables avant et après validation (stepper ±2,5 kg pour la charge, ±1 pour les répétitions, saisie directe aussi possible).
- Valider une série **démarre automatiquement le minuteur de repos** de l'exercice. Le minuteur est visible en permanence sur l'écran de séance, on peut le passer ou ajouter ±15 s.
- Fin du repos : un **flash plein écran bien visible** (signal principal, validé par l'utilisateur), plus une tentative de son, qui peut être muet en mode silencieux. Pas de vibration (non disponible sur iOS pour une appli web). Aucune alerte n'est promise écran verrouillé.
- Quand une série bat le record de l'exercice, elle est marquée 🏆 immédiatement.
- Une séance en cours survit à la fermeture de l'appli ou au verrouillage du téléphone : elle est sauvegardée à chaque action et reprise à la réouverture. Le minuteur est calculé à partir d'heures absolues, pas d'un compteur.
- « Terminer » enregistre la séance (durée, exercices, séries validées). Les séries non validées ne sont pas enregistrées.

### Bibliothèque d'exercices
- Une liste d'exercices de musculation courants est fournie, et l'utilisateur peut créer ses propres exercices.
- L'ajout d'exercice pendant une séance se fait par une recherche rapide dans cette liste.
- Chaque exercice a un **type**, qui définit ce qu'on saisit et ce qu'est un progrès (validé par l'utilisateur) :
  - **Charge** (par défaut) : charge × répétitions. Progrès = charge plus lourde.
  - **Poids du corps** (tractions, dips, pompes…) : répétitions, avec un lest optionnel en kg. Progrès = lest plus lourd, puis plus de répétitions.
  - **Assisté** (machines de traction/dips assistées) : assistance en kg × répétitions. Progrès = **moins** d'assistance, puis plus de répétitions.

### Fiches d'exercice
- Chaque exercice de la bibliothèque fournie a une fiche consultable à la demande (icône ⓘ), jamais affichée d'office :
  - **Exécution** : placement, mouvement, respiration, erreurs courantes. Texte court rédigé par le développeur, exact et prudent (pas de conseil médical).
  - **Muscles** : principaux et secondaires.
  - **Mouvement** : le schéma de mouvement (par ex. poussée horizontale, poussée inclinée, tirage vertical, flexion de hanche…), qui sert à détecter les redondances.
- Pour un exercice créé par l'utilisateur : il choisit ses muscles principaux et secondaires et son schéma de mouvement dans des listes, et peut écrire ses propres notes. Sans muscles renseignés, l'exercice ne compte pas dans les barres de complétion (et l'interface le signale discrètement).
- La liste des muscles est fixe et partagée par toute l'appli. Granularité suffisante pour distinguer les angles utiles (par ex. pectoraux haut/milieu, deltoïdes avant/latéral/arrière, triceps, dos largeur/épaisseur, biceps, avant-bras, abdominaux, lombaires, quadriceps, ischio-jambiers, fessiers, adducteurs, mollets). Liste exacte : choix du développeur.

### Complétion d'une séance (modèle)
- En créant ou modifiant un modèle, l'utilisateur indique les **muscles ciblés** : soit via un raccourci qui pré-coche (Push, Pull, Jambes, Haut du corps, Bas du corps, Full body), soit en cochant lui-même. Les raccourcis ne sont que des pré-sélections : il peut toujours ajuster.
- Une **barre de complétion** indique la part des muscles ciblés couverts par les exercices du modèle, et liste ce qui manque.
- À côté de chaque exercice, une étiquette :
  - **« redondant avec X »** quand il partage le même schéma de mouvement et les mêmes muscles principaux qu'un exercice déjà présent ;
  - **« complète »** quand il couvre au moins un muscle ciblé pas encore couvert.
  Les étiquettes informent, elles n'empêchent rien.
- Règle de couverture (choix du développeur, à garder simple et explicable) : un muscle est couvert s'il est muscle principal d'au moins un exercice ; un muscle seulement secondaire compte pour une couverture partielle.

### Hub « Semaine » (écran d'accueil)
- Fenêtre **glissante des 7 derniers jours** (aujourd'hui inclus), indépendante du jour de la semaine.
- Basé sur les **séances réellement terminées**, pas sur un planning.
- Affiche : une barre de complétion du corps entier sur la fenêtre, la liste des groupes musculaires travaillés et non travaillés, les séances faites (jour + nom).
- **Suggestion** : parmi les modèles de l'utilisateur, celui qui couvre le plus de muscles non travaillés, avec un bouton pour le démarrer. Aucune suggestion s'il n'y a pas de modèle, ou si rien ne manque.
- C'est l'écran d'accueil de l'appli ; une séance en cours y est signalée et reprise en un tap.

### Progrès
1. **Courbe par exercice** : pour chaque séance, la meilleure série au fil du temps, selon le type d'exercice : charge la plus lourde (Charge), lest le plus lourd ou à défaut répétitions max (Poids du corps), assistance la plus faible (Assisté, axe présenté de façon à ce que « monter » = progresser).
2. **Records** : la meilleure série de tous les temps selon la règle du type d'exercice (voir Bibliothèque), à égalité départagée par le plus de répétitions. Affiché sur la fiche de l'exercice avec sa date.
3. **Historique** : la liste des séances passées (date, nom, durée), chacune consultable en détail, modifiable et supprimable.
4. **Régularité** : le nombre de séances par semaine sur les derniers mois.

### Données
- Stockage local IndexedDB.
- **Export** de toutes les données en fichier JSON (via la feuille de partage iOS ou un téléchargement) et **import** de ce fichier pour restaurer. Un rappel discret est affiché si la dernière sauvegarde date de plus de 30 jours.
- Demander le stockage persistant (`navigator.storage.persist()`) lorsque c'est possible.

### Mise en ligne
- Site statique en HTTPS, gratuit (GitHub Pages proposé). L'hébergement exact sera choisi avec l'utilisateur au moment du déploiement.
- Les données sont liées à l'adresse du site : l'adresse choisie doit être **définitive avant la première vraie séance**. Un changement ultérieur passe par export puis import. Le build reste indépendant de l'hébergeur (chemins relatifs).

## Laissé au développeur

- Le framework et les bibliothèques (léger, rapide à charger, compatible avec un fonctionnement hors ligne).
- Le style visuel exact. Ligne directrice validée : **épuré**, sombre, sobre, très lisible, gros boutons ; peu d'éléments par écran, pas de décoration superflue.
- La navigation entre écrans (par ex. onglets en bas : Semaine / Séances (modèles) / Progrès / Historique, avec la séance en cours accessible depuis partout).
- Le contenu précis de la bibliothèque d'exercices fournie.
- L'écran reste allumé pendant une séance (Wake Lock) quand iOS le permet, sinon rien.
- Les valeurs par défaut (séries, temps de repos, pas d'incrément).

## Choix du développeur déjà arrêtés (à vérifier par l'utilisateur)

- Hub « Semaine » : la complétion du corps entier se mesure sur des **grands groupes musculaires** (pecs, épaules, bras, dos, abdos/lombaires, jambes avant, jambes arrière/fessiers, mollets), pas sur chaque muscle fin, pour éviter un « il manque quelque chose » permanent. Même règle de couverture que pour les modèles.
- Import : **remplace** les données actuelles, après confirmation, et un export automatique des données actuelles est fait juste avant.
- Haltères : la charge saisie est celle **d'un haltère**, et le champ l'indique clairement.
- Mise en ligne : il faudra un compte GitHub (ou un autre hébergeur) au moment du déploiement.

## Ajouts du 13/12 (après la mise en ligne de la phase 1)

Demandés par l'utilisateur : « fais toutes les phases », « mets énormément d'exercices possibles, et découpe-les en catégories quand on choisit, pour que ce soit plus rapide ».

- **Bibliothèque étendue** : au moins 150 exercices de salle (barre, haltères, machines, poulies, poids du corps, machines assistées), chacun avec sa fiche (exécution, erreurs courantes, muscles). Les mises à jour de la bibliothèque s'appliquent aux données existantes sans toucher aux exercices perso ni aux exercices archivés.
- **Choix par catégorie** : dans le sélecteur d'exercice, une rangée de catégories (Récents, Pectoraux, Épaules, Bras, Dos, Abdos / lombaires, Avant des jambes, Arrière des jambes / fessiers, Mollets, Mes exercices). Sans recherche, la liste est découpée en sections par catégorie. La catégorie d'un exercice est le groupe de son premier muscle principal.
- **Correctif « Créer une séance »** : retour utilisateur « créer une séance ne fonctionne pas ». Cause la plus probable : le champ du nom ne ressemble pas à un champ et « Enregistrer » est désactivé sans explication tant que le nom est vide. Le nom devient un champ visible, focalisé à la création, et « Enregistrer » sans nom affiche « Donne un nom à ta séance ».
- **Navigation** : 5 onglets : Semaine (accueil : hub + démarrer), Séances, Progrès, Historique, Réglages.
