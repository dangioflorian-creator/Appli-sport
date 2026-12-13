import type { Exercise, ExerciseKind, MuscleId, PatternId } from './types';

function ex(
  id: string, name: string, kind: ExerciseKind, pattern: PatternId,
  primary: MuscleId[], secondary: MuscleId[] = [], dumbbell = false,
): Exercise {
  return { id, name, kind, pattern, primary, secondary, dumbbell, custom: false, archived: false };
}

export const LIBRARY: readonly Exercise[] = [
  // Pectoraux
  ex('developpe-couche', 'Développé couché', 'load', 'poussee-horizontale', ['pecs-milieu'], ['delt-avant', 'triceps']),
  ex('developpe-couche-halteres', 'Développé couché haltères', 'load', 'poussee-horizontale', ['pecs-milieu'], ['delt-avant', 'triceps'], true),
  ex('developpe-incline', 'Développé incliné', 'load', 'poussee-inclinee', ['pecs-haut'], ['delt-avant', 'triceps']),
  ex('developpe-incline-halteres', 'Développé incliné haltères', 'load', 'poussee-inclinee', ['pecs-haut'], ['delt-avant', 'triceps'], true),
  ex('chest-press', 'Chest press (machine)', 'load', 'poussee-horizontale', ['pecs-milieu'], ['delt-avant', 'triceps']),
  ex('pec-deck', 'Pec deck (machine)', 'load', 'ecarte', ['pecs-milieu'], ['delt-avant']),
  ex('ecarte-poulie', 'Écarté à la poulie', 'load', 'ecarte', ['pecs-milieu'], ['pecs-haut']),
  ex('ecarte-halteres', 'Écarté haltères', 'load', 'ecarte', ['pecs-milieu'], [], true),
  ex('pompes', 'Pompes', 'bodyweight', 'poussee-horizontale', ['pecs-milieu'], ['delt-avant', 'triceps', 'abdos']),
  ex('dips', 'Dips', 'bodyweight', 'poussee-inclinee', ['pecs-milieu', 'triceps'], ['delt-avant']),
  ex('dips-assistes', 'Dips assistés (machine)', 'assisted', 'poussee-inclinee', ['pecs-milieu', 'triceps'], ['delt-avant']),
  // Épaules
  ex('developpe-militaire', 'Développé militaire', 'load', 'poussee-verticale', ['delt-avant'], ['delt-lateral', 'triceps']),
  ex('developpe-epaules-halteres', 'Développé épaules haltères', 'load', 'poussee-verticale', ['delt-avant'], ['delt-lateral', 'triceps'], true),
  ex('shoulder-press', 'Shoulder press (machine)', 'load', 'poussee-verticale', ['delt-avant'], ['delt-lateral', 'triceps']),
  ex('elevations-laterales', 'Élévations latérales haltères', 'load', 'elevation-laterale', ['delt-lateral'], ['trapezes'], true),
  ex('elevations-laterales-poulie', 'Élévations latérales poulie', 'load', 'elevation-laterale', ['delt-lateral'], []),
  ex('oiseau', 'Oiseau haltères', 'load', 'ecarte', ['delt-arriere'], ['trapezes', 'dos-epaisseur'], true),
  ex('reverse-pec-deck', 'Reverse pec deck (machine)', 'load', 'ecarte', ['delt-arriere'], ['trapezes']),
  ex('face-pull', 'Face pull', 'load', 'tirage-horizontal', ['delt-arriere'], ['trapezes', 'dos-epaisseur']),
  ex('shrug', 'Shrug haltères', 'load', 'elevation-laterale', ['trapezes'], ['avant-bras'], true),
  // Dos
  ex('tractions', 'Tractions', 'bodyweight', 'tirage-vertical', ['dos-largeur'], ['biceps', 'avant-bras']),
  ex('tractions-assistees', 'Tractions assistées (machine)', 'assisted', 'tirage-vertical', ['dos-largeur'], ['biceps']),
  ex('tirage-vertical', 'Tirage vertical (lat pulldown)', 'load', 'tirage-vertical', ['dos-largeur'], ['biceps', 'delt-arriere']),
  ex('tirage-horizontal', 'Tirage horizontal (poulie basse)', 'load', 'tirage-horizontal', ['dos-epaisseur'], ['dos-largeur', 'biceps', 'delt-arriere']),
  ex('rowing-barre', 'Rowing barre', 'load', 'tirage-horizontal', ['dos-epaisseur'], ['dos-largeur', 'biceps', 'lombaires']),
  ex('rowing-haltere', 'Rowing haltère un bras', 'load', 'tirage-horizontal', ['dos-epaisseur', 'dos-largeur'], ['biceps', 'delt-arriere'], true),
  ex('rowing-machine', 'Rowing (machine)', 'load', 'tirage-horizontal', ['dos-epaisseur'], ['biceps', 'delt-arriere']),
  ex('pullover-poulie', 'Pull-over poulie', 'load', 'tirage-vertical', ['dos-largeur'], ['pecs-milieu']),
  ex('souleve-de-terre', 'Soulevé de terre', 'load', 'charniere-hanche', ['lombaires', 'fessiers', 'ischios'], ['dos-epaisseur', 'trapezes', 'avant-bras', 'quadriceps']),
  // Bras
  ex('curl-barre', 'Curl barre', 'load', 'flexion-coude', ['biceps'], ['avant-bras']),
  ex('curl-halteres', 'Curl haltères', 'load', 'flexion-coude', ['biceps'], ['avant-bras'], true),
  ex('curl-marteau', 'Curl marteau', 'load', 'flexion-coude', ['avant-bras', 'biceps'], [], true),
  ex('curl-poulie', 'Curl à la poulie', 'load', 'flexion-coude', ['biceps'], ['avant-bras']),
  ex('extension-triceps-poulie', 'Extension triceps poulie', 'load', 'extension-coude', ['triceps'], []),
  ex('extension-triceps-nuque', 'Extension triceps au-dessus de la tête', 'load', 'extension-coude', ['triceps'], []),
  ex('barre-front', 'Barre au front', 'load', 'extension-coude', ['triceps'], []),
  // Jambes
  ex('squat', 'Squat', 'load', 'squat', ['quadriceps', 'fessiers'], ['adducteurs', 'lombaires', 'ischios']),
  ex('presse-cuisses', 'Presse à cuisses', 'load', 'squat', ['quadriceps', 'fessiers'], ['adducteurs']),
  ex('hack-squat', 'Hack squat (machine)', 'load', 'squat', ['quadriceps'], ['fessiers']),
  ex('fentes', 'Fentes haltères', 'load', 'fente', ['quadriceps', 'fessiers'], ['adducteurs', 'ischios'], true),
  ex('squat-bulgare', 'Squat bulgare', 'load', 'fente', ['quadriceps', 'fessiers'], ['adducteurs'], true),
  ex('leg-extension', 'Leg extension (machine)', 'load', 'extension-genou', ['quadriceps'], []),
  ex('leg-curl', 'Leg curl (machine)', 'load', 'flexion-genou', ['ischios'], ['mollets']),
  ex('souleve-de-terre-roumain', 'Soulevé de terre roumain', 'load', 'charniere-hanche', ['ischios', 'fessiers'], ['lombaires', 'avant-bras']),
  ex('hip-thrust', 'Hip thrust', 'load', 'charniere-hanche', ['fessiers'], ['ischios']),
  ex('adducteurs-machine', 'Adducteurs (machine)', 'load', 'ecarte', ['adducteurs'], []),
  ex('abducteurs-machine', 'Abducteurs (machine)', 'load', 'ecarte', ['fessiers'], []),
  ex('mollets-debout', 'Mollets debout', 'load', 'mollets', ['mollets'], []),
  ex('mollets-assis', 'Mollets assis', 'load', 'mollets', ['mollets'], []),
  // Tronc
  ex('crunch', 'Crunch', 'bodyweight', 'flexion-tronc', ['abdos'], []),
  ex('crunch-poulie', 'Crunch à la poulie', 'load', 'flexion-tronc', ['abdos'], []),
  ex('releve-de-jambes', 'Relevé de jambes suspendu', 'bodyweight', 'flexion-tronc', ['abdos'], ['avant-bras']),
  ex('extensions-lombaires', 'Extensions lombaires', 'bodyweight', 'charniere-hanche', ['lombaires'], ['fessiers', 'ischios']),
];
