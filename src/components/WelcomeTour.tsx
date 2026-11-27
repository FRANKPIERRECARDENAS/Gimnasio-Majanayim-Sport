import { useEffect, useState } from 'react';
import { ArrowRight, Award, Calendar, CheckCircle2 } from 'lucide-react';
import { BRAND_ASSETS } from '../data/seedData';
import { BrandCrest } from './BrandCrest';
import { MuscleDiagram } from './MuscleDiagram';

interface WelcomeTourProps {
  onComplete: () => void;
}

interface TourSlide {
  id: 'comunidad' | 'entrenamiento' | 'constancia';
  eyebrow: string;
  title: string;
  description: string;
  imageUrl: string;
  imageAlt: string;
}

const TOUR_SLIDES: TourSlide[] = [
  {
    id: 'comunidad',
    eyebrow: 'Comunidad',
    title: 'Encuentra tu compañero.',
    description: 'Entrena junto a otros miembros.',
    imageUrl: BRAND_ASSETS.tourCommunity,
    imageAlt: 'Dos atletas entrenando juntos en Majanayim Sport',
  },
  {
    id: 'entrenamiento',
    eyebrow: 'Entrenamiento',
    title: 'Construye tu progreso.',
    description: 'Organiza tus rutinas y objetivos.',
    imageUrl: BRAND_ASSETS.tourTraining,
    imageAlt: 'Deportista entrenando con mancuernas siguiendo su rutina',
  },
  {
    id: 'constancia',
    eyebrow: 'Constancia',
    title: 'Cada día cuenta.',
    description: 'Entrena, suma puntos y desbloquea logros.',
    imageUrl: BRAND_ASSETS.tourConsistency,
    imageAlt: 'Atleta celebrando su constancia en Majanayim Sport',
  },
];

export function WelcomeTour({ onComplete }: WelcomeTourProps) {
  const [step, setStep] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const slide = TOUR_SLIDES[step];
  const isLast = step === TOUR_SLIDES.length - 1;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        if (step < TOUR_SLIDES.length - 1) {
          setStep((prev) => prev + 1);
        } else {
          onComplete();
        }
      } else if (e.key === 'ArrowLeft' && step > 0) {
        setStep((prev) => prev - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [step, onComplete]);

  const handleNext = () => {
    if (isLast) {
      onComplete();
    } else {
      setStep((prev) => prev + 1);
    }
  };

  return (
    <div
      className="min-h-screen bg-black text-white flex flex-col lg:grid lg:grid-cols-12 overflow-hidden"
      role="region"
      aria-label="Recorrido de bienvenida"
    >
      {/* Floating Top Bar */}
      <header className="fixed top-0 left-0 right-0 z-30 flex items-center justify-between px-5 sm:px-8 pt-5 pb-3 pointer-events-none">
        <div className="pointer-events-auto">
          <BrandCrest size="sm" showWordmark />
        </div>
        <button
          type="button"
          onClick={onComplete}
          className="pointer-events-auto min-h-[44px] px-4 rounded-xl bg-black/70 hover:bg-[#121212] border border-white/15 text-xs font-semibold text-[#B3B3B3] hover:text-white transition-colors cursor-pointer backdrop-blur-sm"
        >
          Omitir
        </button>
      </header>

      {/* Dominant Hero Illustration Area (Occupies Majority of Screen) */}
      <div className="relative h-[58vh] min-h-[380px] lg:h-screen lg:col-span-7 bg-[#121212] overflow-hidden">
        {!failedImages[slide.id] ? (
          <img
            key={slide.id}
            src={slide.imageUrl}
            alt={slide.imageAlt}
            referrerPolicy="no-referrer"
            onError={() => setFailedImages((prev) => ({ ...prev, [slide.id]: true }))}
            className="w-full h-full object-cover object-center transition-opacity duration-300"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#1A0404] via-[#121212] to-black flex items-center justify-center">
            <BrandCrest size="xl" showWordmark={false} />
          </div>
        )}

        {/* Editorial Contrast Scrim */}
        <div
          className="absolute inset-0 bg-gradient-to-t from-black via-black/35 to-black/45 lg:bg-gradient-to-r lg:from-black/35 lg:via-transparent lg:to-black"
          aria-hidden="true"
        />

        {/* Contextual Visual Elements for Screen 2 (Planning/Muscle Tracking) & Screen 3 (Golden Milestone) */}
        {slide.id === 'entrenamiento' && (
          <div className="absolute bottom-6 left-5 sm:left-8 right-5 sm:right-auto z-10 bg-black/80 backdrop-blur-md border border-white/15 rounded-2xl p-3.5 flex items-center gap-3.5 max-w-xs">
            <MuscleDiagram muscleGroup="Pecho" size="sm" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#FFD700]">
                <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Plan semanal</span>
              </div>
              <p className="text-sm font-display font-bold text-white truncate">
                Empuje · 4 × 8-10
              </p>
            </div>
          </div>
        )}

        {slide.id === 'constancia' && (
          <div className="absolute bottom-6 left-5 sm:left-8 right-5 sm:right-auto z-10 bg-black/85 backdrop-blur-md border border-[#FFD700]/50 rounded-2xl p-3.5 flex items-center gap-3 max-w-xs">
            <div className="w-10 h-10 rounded-xl bg-[#1A1605] border border-[#FFD700]/50 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5 text-[#FFD700]" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[#FFD700]">Logro desbloqueado</p>
              <p className="text-sm font-display font-bold text-white truncate flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#FFD700] shrink-0" aria-hidden="true" />
                <span>Primera semana</span>
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Minimal Editorial Copy + Navigation Controls */}
      <div className="flex-1 lg:col-span-5 bg-black flex flex-col justify-between lg:justify-center px-6 sm:px-10 py-6 lg:py-16">
        <div className="w-full max-w-md mx-auto space-y-8">
          <div className="space-y-3">
            <p className="text-xs font-display font-bold uppercase tracking-[0.2em] text-[#FFD700]">
              {slide.eyebrow}
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-black text-white leading-[1.05] tracking-tight">
              {slide.title}
            </h1>
            <p className="text-base sm:text-lg text-[#B3B3B3] leading-snug">
              {slide.description}
            </p>
          </div>

          {/* Progress Indicator + CTA */}
          <div className="space-y-5 pt-2">
            <div className="flex items-center justify-between gap-4">
              <div
                className="flex items-center gap-2 flex-1"
                role="tablist"
                aria-label="Progreso del recorrido"
              >
                {TOUR_SLIDES.map((s, idx) => {
                  const active = idx === step;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-label={`Pantalla ${idx + 1}: ${s.eyebrow}`}
                      onClick={() => setStep(idx)}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        active
                          ? 'flex-1 bg-[#FF0000]'
                          : idx < step
                            ? 'w-8 bg-[#FFD700]'
                            : 'w-8 bg-white/20 hover:bg-white/35'
                      }`}
                    />
                  );
                })}
              </div>
              <span className="text-xs font-semibold text-[#B3B3B3] tabular-nums shrink-0">
                {step + 1} / {TOUR_SLIDES.length}
              </span>
            </div>

            <button
              type="button"
              onClick={handleNext}
              className="w-full min-h-[54px] bg-[#FF0000] hover:bg-[#E60000] active:scale-[0.99] text-white font-display font-bold text-base rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <span>{isLast ? 'Entrar al gimnasio' : 'Continuar'}</span>
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
