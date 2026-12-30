import { useState } from "react";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "framer-motion";
import { ArrowUpRight } from "lucide-react";

const EASE = [0.22, 1, 0.36, 1] as const;

interface NavBarProps {
  onLogin?: () => void;
}

export function NavBar({ onLogin }: NavBarProps) {
  const reduceMotion = useReducedMotion();
  const shouldReduceMotion = reduceMotion ?? false;

  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);

  useMotionValueEvent(scrollY, "change", (y) => {
    const next = y > 32;

    setScrolled((current) => (current === next ? current : next));
  });

  return (
    <motion.header
      initial={{
        opacity: shouldReduceMotion ? 1 : 0,
        y: shouldReduceMotion ? 0 : -12,
      }}
      animate={{
        opacity: 1,
        y: 0,
      }}
      transition={{
        duration: shouldReduceMotion ? 0 : 0.7,
        ease: EASE,
      }}
      className="
        fixed inset-x-0 top-0
        z-50
        isolate
      "
    >
      {/* Atmospheric background */}
      <div
        aria-hidden="true"
        className="
    absolute
    inset-x-0
    top-0
    h-36
    pointer-events-none
  "
      >
        {/* Gradual blur */}
        <div
          className="
      absolute inset-0
      backdrop-blur-xl
    "
          style={{
            maskImage:
              "linear-gradient(to bottom, black 0%, black 30%, transparent 100%)",
            WebkitMaskImage:
              "linear-gradient(to bottom, black 0%, black 30%, transparent 100%)",
          }}
        />

        {/* Atmospheric tint */}
        <div
          className="
      absolute inset-0
      transition-opacity duration-700
    "
          style={{
            background: scrolled
              ? `
          linear-gradient(
            to bottom,
            rgba(5, 11, 17, 0.88) 0%,
            rgba(5, 11, 17, 0.55) 35%,
            rgba(5, 11, 17, 0.18) 65%,
            transparent 100%
          )
        `
              : `
          linear-gradient(
            to bottom,
            rgba(5, 11, 17, 0.55) 0%,
            rgba(5, 11, 17, 0.30) 35%,
            rgba(5, 11, 17, 0.10) 65%,
            transparent 100%
          )
        `,
          }}
        />
      </div>

      {/* Navigation */}
      <nav
        aria-label="Main navigation"
        className="
          relative
          mx-auto
          flex
          w-full
          max-w-7xl
          items-center
          justify-between
          px-5
          sm:px-8
          lg:px-12
        "
      >
        {/* Brand */}
        <a
          href="/"
          aria-label="STARLOG — Home"
          className="
            relative
            inline-flex
            items-center
            rounded-sm
            py-4
            sm:py-5
            font-display
            text-[0.95rem]
            sm:text-base
            font-semibold
            tracking-[0.23em]
            text-[#EAF2F6]
            transition-colors
            duration-300
            hover:text-white
            focus-visible:outline-none
            focus-visible:ring-2
            focus-visible:ring-white/70
          "
        >
          STARLOG
        </a>

        {/* Login */}
        <button
          type="button"
          onClick={onLogin}
          className="
            group
            inline-flex
            min-h-10
            items-center
            justify-center
            gap-1.5
            rounded-full
            border
            border-white/[0.10]
            bg-white/[0.035]
            px-4
            sm:px-5
            text-[0.8rem]
            font-medium
            tracking-wide
            text-white/80
            transition-all
            duration-300

            hover:border-white/20
            hover:bg-white/[0.09]
            hover:text-white

            focus-visible:outline-none
            focus-visible:ring-2
            focus-visible:ring-white/70
            focus-visible:ring-offset-2
            focus-visible:ring-offset-[#050B11]

            active:scale-[0.97]
          "
        >
          <span>Login</span>

          <ArrowUpRight
            size={14}
            strokeWidth={1.7}
            className="
              opacity-60
              transition-all
              duration-300
              group-hover:translate-x-0.5
              group-hover:-translate-y-0.5
              group-hover:opacity-100
            "
          />
        </button>
      </nav>
    </motion.header>
  );
}
