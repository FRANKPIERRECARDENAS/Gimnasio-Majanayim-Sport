import { Exercise, MuscleGroup, Routine, SplitType } from '../types/gym';

export const BRAND_ASSETS = {
  welcomeHero: '/src/assets/images/welcome_hero_athlete_1795809214209.jpg',
  goldCrest: '/assets/aistudio/image_b13dcfd6__1__3c70f890.png',
} as const;

export const EXERCISE_CATALOG: {
  name: string;
  muscleGroup: MuscleGroup;
  split: SplitType;
  sets: number;
  reps: string;
  restSeconds: number;
}[] = [
  // Push
  { name: 'Press de banca', muscleGroup: 'Pecho', split: 'Push', sets: 4, reps: '8-10', restSeconds: 90 },
  { name: 'Press militar', muscleGroup: 'Hombros', split: 'Push', sets: 3, reps: '8-12', restSeconds: 90 },
  { name: 'Aperturas con mancuernas', muscleGroup: 'Pecho', split: 'Push', sets: 3, reps: '12', restSeconds: 60 },
  { name: 'Elevaciones laterales', muscleGroup: 'Hombros', split: 'Push', sets: 3, reps: '12-15', restSeconds: 60 },
  { name: 'Fondos o extensión tríceps', muscleGroup: 'Tríceps', split: 'Push', sets: 3, reps: '10-12', restSeconds: 60 },
  // Pull
  { name: 'Dominadas o jalón al pecho', muscleGroup: 'Espalda', split: 'Pull', sets: 4, reps: '8-10', restSeconds: 90 },
  { name: 'Remo con barra', muscleGroup: 'Espalda', split: 'Pull', sets: 4, reps: '8-10', restSeconds: 90 },
  { name: 'Face pull en polea', muscleGroup: 'Hombros', split: 'Pull', sets: 3, reps: '15', restSeconds: 60 },
  { name: 'Curl con barra Z', muscleGroup: 'Bíceps', split: 'Pull', sets: 3, reps: '10-12', restSeconds: 60 },
  // Legs
  { name: 'Sentadilla con barra', muscleGroup: 'Cuádriceps', split: 'Legs', sets: 4, reps: '6-8', restSeconds: 120 },
  { name: 'Peso muerto rumano', muscleGroup: 'Femoral', split: 'Legs', sets: 4, reps: '8-10', restSeconds: 90 },
  { name: 'Prensa de piernas', muscleGroup: 'Cuádriceps', split: 'Legs', sets: 3, reps: '10-12', restSeconds: 90 },
  { name: 'Hip thrust con barra', muscleGroup: 'Glúteos', split: 'Legs', sets: 3, reps: '10-12', restSeconds: 90 },
  // Upper
  { name: 'Press inclinado mancuernas', muscleGroup: 'Pecho', split: 'Upper', sets: 4, reps: '8-10', restSeconds: 90 },
  { name: 'Remo en máquina', muscleGroup: 'Espalda', split: 'Upper', sets: 4, reps: '10', restSeconds: 90 },
  { name: 'Curl martillo', muscleGroup: 'Bíceps', split: 'Upper', sets: 3, reps: '12', restSeconds: 60 },
  // Lower
  { name: 'Zancadas búlgaras', muscleGroup: 'Cuádriceps', split: 'Lower', sets: 3, reps: '10', restSeconds: 90 },
  { name: 'Curl femoral acostado', muscleGroup: 'Femoral', split: 'Lower', sets: 3, reps: '12', restSeconds: 60 },
  { name: 'Plancha abdominal con peso', muscleGroup: 'Core', split: 'Lower', sets: 3, reps: '45s', restSeconds: 45 },
  // Full Body
  { name: 'Peso muerto convencional', muscleGroup: 'Cuerpo completo', split: 'Full Body', sets: 3, reps: '5', restSeconds: 120 },
  { name: 'Press de pecho en banco', muscleGroup: 'Pecho', split: 'Full Body', sets: 3, reps: '10', restSeconds: 90 },
  { name: 'Remo con mancuerna', muscleGroup: 'Espalda', split: 'Full Body', sets: 3, reps: '10', restSeconds: 75 },
  { name: 'Sentadilla goblet', muscleGroup: 'Cuádriceps', split: 'Full Body', sets: 3, reps: '12', restSeconds: 75 },
];

export function buildExercisesForSplit(split: SplitType): Exercise[] {
  return EXERCISE_CATALOG.filter((item) => item.split === split).map((item, idx) => ({
    id: `${split.toLowerCase().replace(/\s+/g, '-')}-${idx + 1}`,
    name: item.name,
    muscleGroup: item.muscleGroup,
    sets: item.sets,
    reps: item.reps,
    restSeconds: item.restSeconds,
  }));
}

export function createStarterRoutines(ownerId: string): Routine[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'routine-push-lun',
      ownerId,
      name: 'Empuje Fuerza',
      split: 'Push',
      dayOfWeek: 'Lun',
      exercises: buildExercisesForSplit('Push'),
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'routine-pull-mar',
      ownerId,
      name: 'Tracción Espalda',
      split: 'Pull',
      dayOfWeek: 'Mar',
      exercises: buildExercisesForSplit('Pull'),
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'routine-legs-mie',
      ownerId,
      name: 'Pierna Base',
      split: 'Legs',
      dayOfWeek: 'Mié',
      exercises: buildExercisesForSplit('Legs'),
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'routine-upper-jue',
      ownerId,
      name: 'Tren Superior',
      split: 'Upper',
      dayOfWeek: 'Jue',
      exercises: buildExercisesForSplit('Upper'),
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'routine-lower-vie',
      ownerId,
      name: 'Tren Inferior',
      split: 'Lower',
      dayOfWeek: 'Vie',
      exercises: buildExercisesForSplit('Lower'),
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'routine-full-sab',
      ownerId,
      name: 'Cuerpo Completo',
      split: 'Full Body',
      dayOfWeek: 'Sáb',
      exercises: buildExercisesForSplit('Full Body'),
      createdAt: now,
      updatedAt: now,
    },
  ];
}
