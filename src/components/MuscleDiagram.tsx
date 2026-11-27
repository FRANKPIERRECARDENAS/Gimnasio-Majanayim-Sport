import { MuscleGroup } from '../types/gym';

interface MuscleDiagramProps {
  muscleGroup: MuscleGroup;
  size?: 'sm' | 'md';
}

export function MuscleDiagram({ muscleGroup, size = 'md' }: MuscleDiagramProps) {
  const isPosterior = muscleGroup === 'Espalda' || muscleGroup === 'Femoral' || muscleGroup === 'Glúteos';
  const dim = size === 'sm' ? 'w-12 h-12' : 'w-14 h-14';

  const activeColor = '#FF0000';
  const baseBody = '#27272A';
  const outline = '#3F3F46';

  const highlightChest = muscleGroup === 'Pecho' || muscleGroup === 'Cuerpo completo';
  const highlightShoulders = muscleGroup === 'Hombros' || muscleGroup === 'Cuerpo completo';
  const highlightArms = muscleGroup === 'Bíceps' || muscleGroup === 'Tríceps' || muscleGroup === 'Cuerpo completo';
  const highlightBack = muscleGroup === 'Espalda' || muscleGroup === 'Cuerpo completo';
  const highlightQuads = muscleGroup === 'Cuádriceps' || muscleGroup === 'Cuerpo completo';
  const highlightHams = muscleGroup === 'Femoral' || muscleGroup === 'Cuerpo completo';
  const highlightGlutes = muscleGroup === 'Glúteos' || muscleGroup === 'Cuerpo completo';
  const highlightCore = muscleGroup === 'Core' || muscleGroup === 'Cuerpo completo';

  return (
    <div
      className={`${dim} rounded-xl bg-[#1A1A1A] border border-white/10 flex items-center justify-center shrink-0`}
      title={muscleGroup}
    >
      <svg
        viewBox="0 0 64 64"
        className="w-10 h-10"
        fill="none"
        aria-label={`Ilustración anatómica ${muscleGroup}`}
      >
        {/* Head */}
        <circle cx="32" cy="10" r="4.5" fill={baseBody} stroke={outline} strokeWidth="1.2" />

        {/* Torso base */}
        <path
          d="M22 17C22 15.5 26 15 32 15C38 15 42 15.5 42 17L39 34H25L22 17Z"
          fill={baseBody}
          stroke={outline}
          strokeWidth="1.2"
        />

        {/* Shoulders */}
        <ellipse
          cx="20.5"
          cy="18.5"
          rx="3.5"
          ry="3"
          fill={highlightShoulders ? activeColor : baseBody}
          stroke={outline}
          strokeWidth="1"
        />
        <ellipse
          cx="43.5"
          cy="18.5"
          rx="3.5"
          ry="3"
          fill={highlightShoulders ? activeColor : baseBody}
          stroke={outline}
          strokeWidth="1"
        />

        {/* Arms */}
        <path
          d="M17.5 21L14 33L17.5 34L20.5 22.5Z"
          fill={highlightArms ? activeColor : baseBody}
          stroke={outline}
          strokeWidth="1"
        />
        <path
          d="M46.5 21L50 33L46.5 34L43.5 22.5Z"
          fill={highlightArms ? activeColor : baseBody}
          stroke={outline}
          strokeWidth="1"
        />

        {/* Anterior Chest + Core vs Posterior Back */}
        {!isPosterior ? (
          <>
            <path
              d="M24 17.5H31V23.5C28 24 25 23 24 21.5V17.5Z"
              fill={highlightChest ? activeColor : baseBody}
            />
            <path
              d="M33 17.5H40V21.5C39 23 36 24 33 23.5V17.5Z"
              fill={highlightChest ? activeColor : baseBody}
            />
            <rect
              x="27.5"
              y="24.5"
              width="9"
              height="8.5"
              rx="2"
              fill={highlightCore ? activeColor : baseBody}
            />
          </>
        ) : (
          <path
            d="M23.5 17.5H40.5L37.5 29H26.5L23.5 17.5Z"
            fill={highlightBack ? activeColor : baseBody}
          />
        )}

        {/* Pelvis / Glutes */}
        <path
          d="M25 34H39L40 39H24L25 34Z"
          fill={highlightGlutes ? activeColor : baseBody}
          stroke={outline}
          strokeWidth="1"
        />

        {/* Legs (Quads or Hamstrings) */}
        <path
          d="M24 39.5H30.5L29 56H24.5L24 39.5Z"
          fill={highlightQuads || highlightHams ? activeColor : baseBody}
          stroke={outline}
          strokeWidth="1"
        />
        <path
          d="M33.5 39.5H40L39.5 56H35L33.5 39.5Z"
          fill={highlightQuads || highlightHams ? activeColor : baseBody}
          stroke={outline}
          strokeWidth="1"
        />
      </svg>
    </div>
  );
}
