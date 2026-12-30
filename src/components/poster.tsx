import { categoryStyle, type Category } from "@/lib/categories";

const COLUMNS = 6;
const ROWS = 3;

/** A small random generator that always gives the same numbers for the same text. */
function randomFrom(text: string) {
  let state = 2166136261;
  for (const char of text) state = Math.imul(state ^ char.charCodeAt(0), 16777619);
  return () => {
    state = Math.imul(state ^ (state >>> 15), 2246822519);
    state = Math.imul(state ^ (state >>> 13), 3266489917);
    state ^= state >>> 16;
    return (state >>> 0) / 4294967296;
  };
}

const SHAPES = [
  "M0 0H10A10 10 0 0 1 0 10Z", // quarter circles
  "M10 10H0A10 10 0 0 1 10 0Z",
  "M0 5A5 5 0 0 1 10 5Z", // half circles
  "M5 0A5 5 0 0 1 5 10Z",
  "M0 5A5 5 0 1 0 10 5A5 5 0 1 0 0 5Z", // circle
  "M0 10L10 0V10Z", // triangles
  "M0 0L10 10H0Z",
  "M0 1H10V3H0ZM0 5H10V7H0Z", // stripes
];

/** Every event gets its own pattern, drawn from its name. No image files are needed. */
export function Poster({ seed, category, className = "" }: { seed: string; category: Category; className?: string }) {
  const [background, ...inks] = categoryStyle[category].colors;
  const random = randomFrom(seed);
  const pick = <T,>(list: T[]) => list[Math.floor(random() * list.length)];

  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${COLUMNS * 10} ${ROWS * 10}`}
      preserveAspectRatio="xMidYMid slice"
      className={className}
      style={{ background }}
    >
      {Array.from({ length: COLUMNS * ROWS }, (_, i) => {
        const shape = pick(SHAPES);
        const ink = pick(inks);
        if (random() < 0.22) return null; // some empty tiles, so the pattern can breathe
        return (
          <path key={i} d={shape} fill={ink} transform={`translate(${(i % COLUMNS) * 10} ${Math.floor(i / COLUMNS) * 10})`} />
        );
      })}
    </svg>
  );
}
