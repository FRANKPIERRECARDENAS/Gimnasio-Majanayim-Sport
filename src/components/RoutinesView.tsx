import { FormEvent, useState } from 'react';
import { Play, Plus, Trash2, X } from 'lucide-react';
import {
  DAYS_ORDER,
  DayOfWeek,
  Exercise,
  FIELD_LIMITS,
  MuscleGroup,
  Routine,
  SPLIT_OPTIONS,
  SplitType,
} from '../types/gym';
import { buildExercisesForSplit, EXERCISE_CATALOG } from '../data/seedData';
import { getTodayDayOfWeek, sanitizeText } from '../utils/gymLogic';
import { BrandCrest } from './BrandCrest';
import { MuscleDiagram } from './MuscleDiagram';

interface RoutinesViewProps {
  ownerId: string;
  routines: Routine[];
  onSaveRoutine: (routine: Routine) => Promise<void>;
  onStartWorkout: (routine: Routine) => void;
}

const MUSCLE_GROUPS: MuscleGroup[] = [
  'Pecho',
  'Hombros',
  'Tríceps',
  'Espalda',
  'Bíceps',
  'Cuádriceps',
  'Femoral',
  'Glúteos',
  'Core',
  'Cuerpo completo',
];

export function RoutinesView({
  ownerId,
  routines,
  onSaveRoutine,
  onStartWorkout,
}: RoutinesViewProps) {
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>(getTodayDayOfWeek());
  const [showAddModal, setShowAddModal] = useState(false);

  const [newExName, setNewExName] = useState('');
  const [newExMuscle, setNewExMuscle] = useState<MuscleGroup>('Pecho');
  const [newExSets, setNewExSets] = useState('3');
  const [newExReps, setNewExReps] = useState('10');
  const [newExRest, setNewExRest] = useState('90');
  const [formError, setFormError] = useState('');

  const activeRoutine = routines.find((r) => r.dayOfWeek === selectedDay) ?? null;

  const toAsciiSlug = (val: string) =>
    val
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-');

  const handleAssignSplit = async (split: SplitType) => {
    const baseName = SPLIT_OPTIONS.find((s) => s.value === split)?.value ?? split;
    const nextRoutine: Routine = activeRoutine
      ? {
          ...activeRoutine,
          split,
          name: `${baseName} ${selectedDay}`,
          exercises: buildExercisesForSplit(split),
          updatedAt: new Date().toISOString(),
        }
      : {
          id: `routine-${toAsciiSlug(split)}-${toAsciiSlug(selectedDay)}`,
          ownerId,
          name: `${baseName} ${selectedDay}`,
          split,
          dayOfWeek: selectedDay,
          exercises: buildExercisesForSplit(split),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
    await onSaveRoutine(nextRoutine);
  };

  const handleRemoveExercise = async (exerciseId: string) => {
    if (!activeRoutine) return;
    const updated: Routine = {
      ...activeRoutine,
      exercises: activeRoutine.exercises.filter((ex) => ex.id !== exerciseId),
      updatedAt: new Date().toISOString(),
    };
    await onSaveRoutine(updated);
  };

  const handleAddExercise = async (e: FormEvent) => {
    e.preventDefault();
    const cleanName = sanitizeText(newExName, 60);
    if (!cleanName) {
      setFormError('Escribe el nombre del ejercicio');
      return;
    }
    const setsNum = Math.min(10, Math.max(1, Number(newExSets) || 3));
    const restNum = Math.min(300, Math.max(15, Number(newExRest) || 60));

    const targetRoutine: Routine = activeRoutine ?? {
      id: `routine-custom-${toAsciiSlug(selectedDay)}`,
      ownerId,
      name: `Rutina ${selectedDay}`,
      split: 'Full Body',
      dayOfWeek: selectedDay,
      exercises: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (targetRoutine.exercises.length >= FIELD_LIMITS.MAX_EXERCISES_PER_ROUTINE) {
      setFormError('Máximo 12 ejercicios por rutina');
      return;
    }

    const newExercise: Exercise = {
      id: `ex-${Date.now()}`,
      name: cleanName,
      muscleGroup: newExMuscle,
      sets: setsNum,
      reps: sanitizeText(newExReps || '10', 15),
      restSeconds: restNum,
    };

    await onSaveRoutine({
      ...targetRoutine,
      exercises: [...targetRoutine.exercises, newExercise],
      updatedAt: new Date().toISOString(),
    });

    setNewExName('');
    setFormError('');
    setShowAddModal(false);
  };

  const handleQuickAddCatalog = async (item: (typeof EXERCISE_CATALOG)[number]) => {
    if (!activeRoutine) return;
    if (activeRoutine.exercises.length >= FIELD_LIMITS.MAX_EXERCISES_PER_ROUTINE) return;
    const ex: Exercise = {
      id: `ex-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: item.name,
      muscleGroup: item.muscleGroup,
      sets: item.sets,
      reps: item.reps,
      restSeconds: item.restSeconds,
    };
    await onSaveRoutine({
      ...activeRoutine,
      exercises: [...activeRoutine.exercises, ex],
      updatedAt: new Date().toISOString(),
    });
    setShowAddModal(false);
  };

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="lg:hidden">
            <BrandCrest size="sm" showWordmark={false} />
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl font-display font-extrabold text-white">
              Mis Rutinas
            </h1>
            <p className="text-xs text-[#B3B3B3]">Planificación semanal personalizable</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="min-h-[44px] px-3.5 rounded-xl bg-[#121212] hover:bg-[#1C1C1E] border border-white/15 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#FF0000]" aria-hidden="true" />
          <span>Agregar</span>
        </button>
      </header>

      {/* Weekly Day Selector */}
      <div className="grid grid-cols-7 gap-1.5" role="tablist" aria-label="Días de la semana">
        {DAYS_ORDER.map((day) => {
          const active = selectedDay === day;
          const hasRoutine = routines.some((r) => r.dayOfWeek === day);
          return (
            <button
              key={day}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedDay(day)}
              className={`min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#FF0000] text-white'
                  : 'bg-[#121212] text-[#B3B3B3] border border-white/10 hover:text-white'
              }`}
            >
              <span>{day}</span>
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  hasRoutine ? (active ? 'bg-white' : 'bg-[#FFD700]') : 'bg-transparent'
                }`}
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>

      {/* Split Selector */}
      <div className="space-y-2">
        <p className="text-xs text-[#B3B3B3]">División para {selectedDay}</p>
        <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-2">
          {SPLIT_OPTIONS.map((opt) => {
            const active = activeRoutine?.split === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => handleAssignSplit(opt.value)}
                className={`min-h-[42px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#FFD700] text-black'
                    : 'bg-[#121212] text-[#B3B3B3] border border-white/10 hover:text-white'
                }`}
              >
                {opt.value}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Day Routine Content */}
      {activeRoutine && activeRoutine.exercises.length > 0 ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3 bg-[#121212] border border-white/10 rounded-2xl p-4">
            <div>
              <h2 className="text-lg font-display font-bold text-white">
                {activeRoutine.name}
              </h2>
              <p className="text-xs text-[#B3B3B3] tabular-nums">
                {activeRoutine.split} · {activeRoutine.exercises.length} ejercicios
              </p>
            </div>
            <button
              type="button"
              onClick={() => onStartWorkout(activeRoutine)}
              className="min-h-[46px] px-5 bg-[#FF0000] hover:bg-[#E60000] text-white font-display font-bold text-sm rounded-xl flex items-center gap-2 transition-colors cursor-pointer shrink-0"
            >
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>Entrenar</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {activeRoutine.exercises.map((ex) => {
              const repsLabel = ex.reps.trim().endsWith('s')
                ? ex.reps
                : `${ex.reps} reps`;
              return (
                <div
                  key={ex.id}
                  className="bg-[#121212] border border-white/10 rounded-2xl p-4 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <MuscleDiagram muscleGroup={ex.muscleGroup} />
                    <div className="min-w-0">
                      <h3 className="text-sm font-display font-bold text-white truncate">
                        {ex.name}
                      </h3>
                      <p className="text-xs text-[#B3B3B3] mt-0.5 tabular-nums">
                        {ex.sets} series · {repsLabel} · {ex.restSeconds}s
                      </p>
                      <p className="text-[11px] text-[#FFD700] mt-0.5">{ex.muscleGroup}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveExercise(ex.id)}
                    aria-label={`Quitar ${ex.name}`}
                    className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-[#B3B3B3] hover:text-[#FF0000] hover:bg-white/[0.04] transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="bg-[#121212] border border-white/10 rounded-2xl p-6 text-center space-y-3">
          <p className="text-base font-display font-bold text-white">
            Día libre o sin rutina
          </p>
          <p className="text-xs text-[#B3B3B3]">
            Elige una división arriba o agrega ejercicios.
          </p>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="min-h-[44px] px-5 bg-[#FF0000] hover:bg-[#E60000] text-white text-sm font-semibold rounded-xl inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Agregar ejercicio</span>
          </button>
        </div>
      )}

      {/* Add Exercise Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-ex-title"
        >
          <div className="w-full sm:max-w-lg bg-[#121212] border-t sm:border border-white/15 rounded-t-3xl sm:rounded-2xl p-6 space-y-5 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 id="add-ex-title" className="text-lg font-display font-bold text-white">
                Agregar ejercicio
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="Cerrar"
                className="min-w-[44px] min-h-[44px] rounded-xl bg-[#1C1C1E] flex items-center justify-center text-[#B3B3B3] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddExercise} className="space-y-4">
              <div>
                <label htmlFor="ex-name" className="block text-xs text-[#B3B3B3] mb-1">
                  Nombre del ejercicio
                </label>
                <input
                  id="ex-name"
                  type="text"
                  value={newExName}
                  onChange={(e) => setNewExName(e.target.value)}
                  placeholder="Ej. Press inclinado"
                  className="w-full min-h-[44px] bg-black border border-white/15 focus:border-[#FF0000] rounded-xl px-3.5 text-sm text-white outline-none"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="col-span-2 sm:col-span-1">
                  <label htmlFor="ex-muscle" className="block text-xs text-[#B3B3B3] mb-1">
                    Músculo
                  </label>
                  <select
                    id="ex-muscle"
                    value={newExMuscle}
                    onChange={(e) => setNewExMuscle(e.target.value as MuscleGroup)}
                    className="w-full min-h-[44px] bg-black border border-white/15 rounded-xl px-2.5 text-xs text-white outline-none"
                  >
                    {MUSCLE_GROUPS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="ex-sets" className="block text-xs text-[#B3B3B3] mb-1">
                    Series
                  </label>
                  <input
                    id="ex-sets"
                    type="number"
                    min={1}
                    max={10}
                    value={newExSets}
                    onChange={(e) => setNewExSets(e.target.value)}
                    className="w-full min-h-[44px] bg-black border border-white/15 rounded-xl px-3 text-sm text-white tabular-nums outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="ex-reps" className="block text-xs text-[#B3B3B3] mb-1">
                    Reps
                  </label>
                  <input
                    id="ex-reps"
                    type="text"
                    value={newExReps}
                    onChange={(e) => setNewExReps(e.target.value)}
                    className="w-full min-h-[44px] bg-black border border-white/15 rounded-xl px-3 text-sm text-white tabular-nums outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="ex-rest" className="block text-xs text-[#B3B3B3] mb-1">
                    Descanso (s)
                  </label>
                  <input
                    id="ex-rest"
                    type="number"
                    min={15}
                    max={300}
                    value={newExRest}
                    onChange={(e) => setNewExRest(e.target.value)}
                    className="w-full min-h-[44px] bg-black border border-white/15 rounded-xl px-3 text-sm text-white tabular-nums outline-none"
                  />
                </div>
              </div>

              {formError && (
                <p className="text-xs text-[#FF0000]" role="alert">
                  {formError}
                </p>
              )}

              <button
                type="submit"
                className="w-full min-h-[48px] bg-[#FF0000] hover:bg-[#E60000] text-white font-semibold text-sm rounded-xl cursor-pointer"
              >
                Guardar ejercicio
              </button>
            </form>

            {activeRoutine && (
              <div className="border-t border-white/10 pt-4 space-y-2.5">
                <p className="text-xs font-semibold text-[#B3B3B3]">
                  Catálogo rápido
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {EXERCISE_CATALOG.slice(0, 6).map((item) => (
                    <button
                      key={item.name}
                      type="button"
                      onClick={() => handleQuickAddCatalog(item)}
                      className="min-h-[44px] px-3 py-2 bg-black hover:bg-[#1C1C1E] border border-white/10 rounded-xl text-left flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="text-xs font-medium text-white truncate">
                        {item.name}
                      </span>
                      <Plus className="w-4 h-4 text-[#FFD700] shrink-0" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
