import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type Variants,
} from "framer-motion";
import { EASE, revealContainer, revealItem } from "../../lib/motion";
import nebula from "../../assets/hero-nebula.png";
import { HeroOverlays } from "../hero/HeroOverlays";
import type { PlanetLayout } from "../hero/PlanetScene";

const PlanetScene = lazy(() => import("../hero/PlanetScene"));

const lineReveal: Variants = {
  hidden: { y: "110%" },
  visible: { y: 0, transition: { duration: 1.1, ease: EASE } },
};

export function WelcomeSection() {
  const ref = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion() ?? false;
  const pointer = useRef({ x: 0, y: 0 });
  const [layout, setLayout] = useState<PlanetLayout | null>(null);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const pointerX = useSpring(rawX, { stiffness: 40, damping: 18 });
  const pointerY = useSpring(rawY, { stiffness: 40, damping: 18 });
  const nebulaX = useTransform(pointerX, (v) => v * -10);
  const nebulaY = useTransform(pointerY, (v) => v * -8);

  useEffect(() => {
    if (reduceMotion) return;
    const onMove = (e: PointerEvent) => {
      const x = (e.clientX / window.innerWidth) * 2 - 1;
      const y = (e.clientY / window.innerHeight) * 2 - 1;
      pointer.current = { x, y };
      rawX.set(x);
      rawY.set(y);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [reduceMotion, rawX, rawY]);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  const contentOpacity = useTransform(scrollYProgress, [0, 0.55], [1, 0]);
  const contentY = useTransform(scrollYProgress, [0, 1], [0, -60]);

  return (
    <section
      ref={ref}
      aria-labelledby="hero-heading"
      className="relative isolate z-10 flex min-h-dvh overflow-hidden"
    >
      <div
        aria-hidden
        className="hero-backdrop pointer-events-none absolute inset-0 -z-10 bg-[var(--hero-bg)]"
      >
        <motion.img
          src={nebula}
          alt=""
          width={1344}
          height={768}
          style={reduceMotion ? undefined : { x: nebulaX, y: nebulaY }}
          className="absolute inset-[-3%] h-[106%] w-[106%] max-w-none object-cover opacity-90 mix-blend-screen"
        />

        {layout && (
          <div
            className="absolute"
            style={{ left: layout.cx, top: layout.cy }}
          >
            <div
              className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,var(--hero-glow)_0%,transparent_65%)] opacity-40"
              style={{ width: layout.r * 4.2, height: layout.r * 4.2 }}
            />
            <div
              className="hero-rays absolute -translate-x-1/2 -translate-y-1/2"
              style={{ width: layout.r * 6, height: layout.r * 6 }}
            />
          </div>
        )}

        <motion.div
          initial={{ opacity: 0, scale: reduceMotion ? 1 : 1.04 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 2.2, ease: EASE }}
          className="absolute inset-0"
        >
          <Suspense fallback={null}>
            <PlanetScene pointer={pointer} reduced={reduceMotion} onLayout={setLayout} />
          </Suspense>
        </motion.div>

        <div className="absolute inset-0 bg-[linear-gradient(90deg,var(--hero-bg)_0%,rgba(8,11,24,0.55)_32%,transparent_58%)] max-wide:bg-[linear-gradient(0deg,var(--hero-bg)_0%,rgba(8,11,24,0.7)_38%,transparent_62%)]" />
      </div>

      <HeroOverlays
        layout={layout}
        pointerX={pointerX}
        pointerY={pointerY}
        reduced={reduceMotion}
      />

      <motion.div
        style={reduceMotion ? undefined : { opacity: contentOpacity, y: contentY }}
        className="relative mx-auto flex w-full max-w-7xl flex-col justify-end px-6 pb-14 pt-28 md:px-12 wide:justify-center wide:pb-20"
      >
        <motion.div
          variants={revealContainer}
          initial="hidden"
          animate="visible"
          className="flex max-w-xl flex-col items-center text-center wide:items-start wide:text-left"
        >
          <motion.p
            variants={revealItem}
            className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.42em] text-[var(--hero-lavender)]"
          >
            <span aria-hidden className="h-px w-8 bg-[var(--hero-lavender)]/50" />
            Your personal universe
          </motion.p>

          <h1
            id="hero-heading"
            className="mt-6 text-balance font-sans text-[clamp(2.4rem,9vw,3.5rem)] font-medium leading-[1.04] tracking-[-0.035em] text-[var(--hero-text)] wide:text-[clamp(2.75rem,5.4vw,5rem)]"
          >
            <span className="-mb-[0.12em] block overflow-hidden pb-[0.12em]">
              <motion.span variants={lineReveal} className="inline-block">
                Every thought
              </motion.span>
            </span>
            <span className="-mb-[0.12em] block overflow-hidden pb-[0.12em]">
              <motion.span variants={lineReveal} className="inline-block">
                deserves
              </motion.span>{" "}
              <motion.span
                variants={lineReveal}
                className="inline-block font-light text-[var(--hero-lavender)]"
              >
                its own star.
              </motion.span>
            </span>
          </h1>

          <motion.p
            variants={revealItem}
            className="mt-6 max-w-md text-pretty text-base leading-relaxed text-[var(--hero-muted)] md:text-lg"
          >
            Write about your day, explore your emotions, and let AI transform
            your thoughts into a constellation of memories.
          </motion.p>

          <motion.div
            variants={revealItem}
            className="mt-10 flex w-full flex-col items-stretch gap-3 sm:w-auto sm:flex-row sm:items-center"
          >
            <a
              href="/auth"
              className="group inline-flex items-center justify-center gap-2.5 rounded-full bg-[var(--hero-text)] px-7 py-3.5 text-sm font-semibold text-[var(--hero-bg)] shadow-[0_0_0_1px_rgba(255,255,255,0.2),0_10px_40px_-10px_var(--hero-glow)] transition-[box-shadow,transform,background-color] duration-300 hover:bg-[var(--hero-lavender)] hover:shadow-[0_0_0_1px_rgba(255,255,255,0.3),0_12px_50px_-6px_var(--hero-glow)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--hero-lavender)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--hero-bg)] motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0"
            >
              Explore your universe
              <svg
                viewBox="0 0 24 24"
                aria-hidden
                className="size-4 fill-none stroke-current stroke-2 transition-transform duration-300 motion-safe:group-hover:translate-x-1"
              >
                <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </a>
            <a
              href="#how-it-works"
              className="hero-glass inline-flex items-center justify-center gap-2 rounded-full px-7 py-3.5 text-sm font-medium text-[var(--hero-text)] transition-colors duration-300 hover:border-[var(--hero-lavender)]/40 hover:bg-[var(--hero-lavender)]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--hero-lavender)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--hero-bg)]"
            >
              Discover how it works
            </a>
          </motion.div>

          <motion.p
            variants={revealItem}
            className="mt-8 flex items-center gap-2.5 text-xs tracking-wide text-[var(--hero-muted)]/80"
          >
            <svg viewBox="0 0 24 24" aria-hidden className="size-3.5 fill-[var(--hero-lavender)]">
              <path d="M12 2l1.9 6.6L20.5 10.5l-6.6 1.9L12 19l-1.9-6.6L3.5 10.5l6.6-1.9z" />
            </svg>
            Your thoughts. Your emotions. Your universe.
          </motion.p>
        </motion.div>
      </motion.div>
    </section>
  );
}
