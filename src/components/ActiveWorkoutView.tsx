import { useEffect, useState } from 'react';
import { Check, Minus, Plus, Timer, X } from 'lucide-react';
import {
  Routine,
  WorkoutEntryLog,
  WorkoutLog,
  WorkoutSetLog,
} from '../types/gym';
import {
  calculateWorkoutVolume,
  formatDurationCompact,
  getTodayDateKey,
} from '../utils/gymLogic';
import { BrandCrest, BrandLoader } from './BrandCrest';
import { MuscleDiagram } from './MuscleDiagram';

interface ActiveWorkoutViewProps {
  routine: Routine;
  ownerId: string;
  onFinish: (workout: WorkoutLog) => Promise<void>;
  onCancel: () => void;
}

export function ActiveWorkoutView({
  routine,
  ownerId,
  onFinish,
  onCancel,
}: ActiveWorkoutViewProps) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [restRemaining, setRestRemaining] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const [entries, setEntries] = useState<WorkoutEntryLog[]>(() =>
    routine.exercises.map((ex) => ({
      exerciseId: ex.id,
      exerciseName: ex.name,
      muscleGroup: ex.muscleGroup,
      sets: Array.from({ length: ex.sets }, (_, idx) => ({
        setNumber: idx + 1,
        weightKg: 20,
        reps: parseInt(ex.reps, 10) || 10,
        completed: false,
      })),
    })),
  );

  // Elapsed workout clock
  useEffect(() => {
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Rest countdown timer
  useEffect(() => {
    if (restRemaining === null || restRemaining <= 0) return;
    const id = window.setTimeout(() => {
      setRestRemaining((prev) => (prev !== null && prev > 1 ? prev - 1 : null));
    }, 1000);
    return () => window.clearTimeout(id);
  }, [restRemaining]);

  const updateSetField = (
    exIdx: number,
    setIdx: number,
    patch: Partial<WorkoutSetLog>,
    defaultRest: number,
  ) => {
    setEntries((prev) =>
      prev.map((entry, i) => {
        if (i !== exIdx) return entry;
        return {
          ...entry,
          sets: entry.sets.map((s, j) => {
            if (j !== setIdx) return s;
            const next = { ...s, ...patch };
            if (patch.completed === true && !s.completed) {
              setRestRemaining(defaultRest);
            }
            return next;
          }),
        };
      }),
    );
  };

  const completedSetsCount = entries.reduce(
    (sum, e) => sum + e.sets.filter((s) => s.completed).length,
    0,
  );
  const totalSetsCount = entries.reduce((sum, e) => sum + e.sets.length, 0);
  const currentVolume = calculateWorkoutVolume(entries);

  const handleFinishSession = async () => {
    setSaving(true);
    try {
      const log: WorkoutLog = {
        id: `workout-${Date.now()}`,
        ownerId,
        routineId: routine.id,
        routineName: routine.name,
        split: routine.split,
        durationSeconds: elapsedSeconds,
        totalVolumeKg: currentVolume,
        completedDateKey: getTodayDateKey(),
        entries,
        createdAt: new Date().toISOString(),
      };
      await onFinish(log);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white pb-28">
      {/* Sticky Active Header */}
      <header className="sticky top-0 z-30 bg-black/95 backdrop-blur-md border-b border-white/10 px-4 py-3.5">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <BrandCrest size="sm" showWordmark={false} />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#FFD700] tabular-nums">
                {routine.split} · {formatDurationCompact(elapsedSeconds)}
              </p>
              <h1 className="text-lg font-display font-extrabold text-white truncate">
                {routine.name}
              </h1>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Salir de sesión"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#121212] border border-white/10 flex items-center justify-center text-[#B3B3B3] hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Rest Timer Strip */}
        {restRemaining !== null && (
          <div className="max-w-3xl mx-auto mt-3 bg-[#1A1A1A] border border-[#FF0000]/50 rounded-xl px-4 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-white tabular-nums">
              <Timer className="w-4 h-4 text-[#FF0000]" aria-hidden="true" />
              <span>Descanso: {formatDurationCompact(restRemaining)}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setRestRemaining((prev) => (prev ? Math.max(5, prev - 15) : null))
                }
                aria-label="Restar 15 segundos"
                className="min-w-[40px] min-h-[36px] px-2 rounded-lg bg-black border border-white/15 text-xs font-semibold flex items-center justify-center cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setRestRemaining((prev) => (prev ?? 0) + 15)}
                aria-label="Sumar 15 segundos"
                className="min-w-[40px] min-h-[36px] px-2 rounded-lg bg-black border border-white/15 text-xs font-semibold flex items-center justify-center cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setRestRemaining(null)}
                className="min-h-[36px] px-3 rounded-lg bg-[#FF0000] text-xs font-semibold text-white cursor-pointer"
              >
                Omitir
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Exercises Logger */}
      <main className="max-w-3xl mx-auto px-4 py-5 space-y-4">
        <div className="flex items-center justify-between text-xs text-[#B3B3B3] tabular-nums">
          <span>
            Series: {completedSetsCount}/{totalSetsCount}
          </span>
          <span>Volumen: {currentVolume} kg</span>
        </div>

        {entries.map((entry, exIdx) => {
          const sourceEx = routine.exercises[exIdx];
          const defaultRest = sourceEx?.restSeconds ?? 60;
          const allDone = entry.sets.every((s) => s.completed);

          return (
            <section
              key={entry.exerciseId}
              className={`bg-[#121212] border rounded-2xl p-4 space-y-3 ${
                allDone ? 'border-[#FFD700]/60' : 'border-white/10'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <MuscleDiagram muscleGroup={entry.muscleGroup} size="sm" />
                  <div className="min-w-0">
                    <h2 className="text-base font-display font-bold text-white truncate">
                      {entry.exerciseName}
                    </h2>
                    <p className="text-xs text-[#B3B3B3] tabular-nums">
                      {entry.muscleGroup} · Descanso {defaultRest}s
                    </p>
                  </div>
                </div>
                {allDone && (
                  <span className="text-xs font-semibold text-[#FFD700] shrink-0">
                    Listo
                  </span>
                )}
              </div>

              <div className="space-y-2">
                <div className="grid grid-cols-12 text-[11px] text-[#B3B3B3] px-1">
                  <span className="col-span-2">Serie</span>
                  <span className="col-span-4">Peso (kg)</span>
                  <span className="col-span-4">Reps</span>
                  <span className="col-span-2 text-right">Hecho</span>
                </div>

                {entry.sets.map((s, setIdx) => (
                  <div
                    key={s.setNumber}
                    className={`grid grid-cols-12 items-center gap-2 rounded-xl p-1.5 ${
                      s.completed ? 'bg-white/[0.04]' : ''
                    }`}
                  >
                    <span className="col-span-2 text-sm font-bold text-white pl-2 tabular-nums">
                      {s.setNumber}
                    </span>
                    <div className="col-span-4">
                      <label
                        htmlFor={`w-${exIdx}-${setIdx}`}
                        className="sr-only"
                      >
                        Peso serie {s.setNumber} {entry.exerciseName}
                      </label>
                      <input
                        id={`w-${exIdx}-${setIdx}`}
                        type="number"
                        min={0}
                        max={500}
                        value={s.weightKg}
                        onChange={(e) =>
                          updateSetField(
                            exIdx,
                            setIdx,
                            { weightKg: Math.max(0, Number(e.target.value) || 0) },
                            defaultRest,
                          )
                        }
                        className="w-full min-h-[42px] bg-black border border-white/15 focus:border-[#FF0000] rounded-lg px-2.5 text-sm text-white tabular-nums outline-none"
                      />
                    </div>
                    <div className="col-span-4">
                      <label
                        htmlFor={`r-${exIdx}-${setIdx}`}
                        className="sr-only"
                      >
                        Repeticiones serie {s.setNumber} {entry.exerciseName}
                      </label>
                      <input
                        id={`r-${exIdx}-${setIdx}`}
                        type="number"
                        min={1}
                        max={100}
                        value={s.reps}
                        onChange={(e) =>
                          updateSetField(
                            exIdx,
                            setIdx,
                            { reps: Math.max(1, Number(e.target.value) || 1) },
                            defaultRest,
                          )
                        }
                        className="w-full min-h-[42px] bg-black border border-white/15 focus:border-[#FF0000] rounded-lg px-2.5 text-sm text-white tabular-nums outline-none"
                      />
                    </div>
                    <div className="col-span-2 flex justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          updateSetField(
                            exIdx,
                            setIdx,
                            { completed: !s.completed },
                            defaultRest,
                          )
                        }
                        aria-label={`Marcar serie ${s.setNumber} de ${entry.exerciseName}`}
                        aria-pressed={s.completed}
                        className={`min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                          s.completed
                            ? 'bg-[#FF0000] text-white'
                            : 'bg-black border border-white/15 text-[#B3B3B3] hover:text-white'
                        }`}
                      >
                        <Check className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </main>

      {/* Sticky Bottom Finish CTA */}
      <div className="fixed bottom-0 left-0 right-0 z-40 p-4 bg-gradient-to-t from-black via-black to-transparent">
        <div className="max-w-3xl mx-auto">
          <button
            type="button"
            onClick={handleFinishSession}
            disabled={saving}
            className="w-full min-h-[52px] bg-[#FF0000] hover:bg-[#E60000] text-white font-display font-bold text-base rounded-2xl flex items-center justify-center gap-2 shadow-lg transition-colors cursor-pointer disabled:opacity-60"
          >
            <Check className="w-5 h-5" aria-hidden="true" />
            <span>{saving ? 'Guardando...' : 'Finalizar sesión'}</span>
          </button>
        </div>
      </div>
      {saving && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-6">
          <BrandLoader label="Guardando entrenamiento..." />
        </div>
      )}
    </div>
  );
}
