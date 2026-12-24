import { motion, useTransform, type MotionValue } from "framer-motion";
import type { ReactNode } from "react";
import type { PlanetLayout } from "./PlanetScene";

interface HeroOverlaysProps {
  layout: PlanetLayout | null;
  pointerX: MotionValue<number>;
  pointerY: MotionValue<number>;
  reduced: boolean;
}

function DepthLayer({
  depth,
  pointerX,
  pointerY,
  className,
  children,
}: {
  depth: number;
  pointerX: MotionValue<number>;
  pointerY: MotionValue<number>;
  className: string;
  children: ReactNode;
}) {
  const x = useTransform(pointerX, (v) => v * depth);
  const y = useTransform(pointerY, (v) => v * depth);
  return (
    <motion.div style={{ x, y }} className={className}>
      {children}
    </motion.div>
  );
}

function Float({
  children,
  duration,
  distance = 8,
  reduced,
}: {
  children: ReactNode;
  duration: number;
  distance?: number;
  reduced: boolean;
}) {
  return (
    <motion.div
      animate={reduced ? undefined : { y: [0, -distance, 0] }}
      transition={{ duration, repeat: Infinity, ease: "easeInOut" }}
    >
      {children}
    </motion.div>
  );
}

const CONSTELLATION = [
  [8, 62],
  [38, 40],
  [70, 48],
  [96, 18],
  [128, 30],
] as const;

const MEMORIES = [
  { left: "-6%", top: "68%", size: 5, delay: 0 },
  { left: "12%", top: "-6%", size: 3, delay: 1.2 },
  { left: "104%", top: "40%", size: 4, delay: 0.6 },
  { left: "86%", top: "104%", size: 3, delay: 2 },
  { left: "-22%", top: "38%", size: 3, delay: 1.6 },
];

export function HeroOverlays({ layout, pointerX, pointerY, reduced }: HeroOverlaysProps) {
  if (!layout) return null;
  const { cx, cy, r } = layout;

  return (
    <motion.div
      aria-hidden
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 1.6, delay: 0.9 }}
      className="pointer-events-none absolute"
      style={{ left: cx - r, top: cy - r, width: r * 2, height: r * 2 }}
    >
      {MEMORIES.map((m) => (
        <DepthLayer
          key={`${m.left}-${m.top}`}
          depth={14}
          pointerX={pointerX}
          pointerY={pointerY}
          className="absolute inset-0"
        >
          <span
            className="hero-twinkle absolute block rounded-full bg-[var(--hero-lavender)] shadow-[0_0_12px_2px_var(--hero-glow)]"
            style={{
              left: m.left,
              top: m.top,
              width: m.size,
              height: m.size,
              animationDelay: `${m.delay}s`,
            }}
          />
        </DepthLayer>
      ))}

      <DepthLayer
        depth={22}
        pointerX={pointerX}
        pointerY={pointerY}
        className="absolute left-[-16%] top-[16%]"
      >
        <Float duration={7} reduced={reduced}>
          <div className="flex items-center gap-3">
            <span className="relative flex size-3 items-center justify-center">
              <span className="hero-twinkle absolute inset-[-6px] rounded-full bg-[var(--hero-glow)] blur-md" />
              <span className="relative size-2 rounded-full bg-[var(--hero-lavender)] shadow-[0_0_14px_3px_var(--hero-glow)]" />
            </span>
            <span className="h-px w-6 bg-gradient-to-r from-[var(--hero-lavender)]/60 to-transparent" />
            <span className="hero-glass rounded-full px-3 py-1 text-xs font-medium tracking-wide text-[var(--hero-text)]">
              Happiness
            </span>
          </div>
        </Float>
      </DepthLayer>

      <DepthLayer
        depth={30}
        pointerX={pointerX}
        pointerY={pointerY}
        className="absolute right-[-10%] top-[-20%] hidden sm:block"
      >
        <Float duration={9} distance={6} reduced={reduced}>
          <svg width="140" height="80" viewBox="0 0 140 80" fill="none">
            <polyline
              points={CONSTELLATION.map(([x, y]) => `${x},${y}`).join(" ")}
              stroke="var(--hero-lavender)"
              strokeOpacity="0.35"
              strokeWidth="0.75"
              strokeDasharray="2 3"
            />
            {CONSTELLATION.map(([x, y], i) => (
              <circle
                key={`${x}-${y}`}
                cx={x}
                cy={y}
                r={i === 3 ? 2.4 : 1.5}
                fill="var(--hero-lavender)"
                className="hero-twinkle"
                style={{ animationDelay: `${i * 0.7}s` }}
              />
            ))}
          </svg>
          <p className="mt-1 text-right text-[10px] uppercase tracking-[0.3em] text-[var(--hero-muted)]">
            Week of calm
          </p>
        </Float>
      </DepthLayer>

      <DepthLayer
        depth={38}
        pointerX={pointerX}
        pointerY={pointerY}
        className="absolute bottom-[-8%] right-[-14%] hidden wide:block"
      >
        <Float duration={8} distance={10} reduced={reduced}>
          <div className="hero-glass w-60 rounded-2xl p-4 shadow-[0_20px_60px_-20px_rgba(4,6,20,0.9)]">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-medium uppercase tracking-[0.25em] text-[var(--hero-muted)]">
                {"Today's reflection"}
              </p>
              <span className="size-1.5 rounded-full bg-[var(--hero-lavender)] shadow-[0_0_10px_2px_var(--hero-glow)]" />
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[var(--hero-text)]">
              A slow morning, warm coffee, and the quiet sense that things are falling into place.
            </p>
            <div className="mt-3 flex items-center gap-2 text-[11px] text-[var(--hero-muted)]">
              <span className="rounded-full border border-[var(--hero-lavender)]/20 px-2 py-0.5">calm</span>
              <span className="rounded-full border border-[var(--hero-lavender)]/20 px-2 py-0.5">gratitude</span>
              <span className="ml-auto">+1 star</span>
            </div>
          </div>
        </Float>
      </DepthLayer>
    </motion.div>
  );
}
