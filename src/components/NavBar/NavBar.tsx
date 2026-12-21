import { useState } from "react";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "framer-motion";

const EASE = [0.22, 1, 0.36, 1] as const;

interface NavBarProps {
  onLogin?: () => void;
}

export function NavBar({ onLogin }: NavBarProps) {
  const reduceMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);

  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 24));

  return (
    <motion.header
      initial={{ opacity: 0, y: reduceMotion ? 0 : -16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.8, ease: EASE }}
      className="fixed inset-x-0 top-0 z-50"
    >
      {/* Gradient background */}

      {/* Liquid glass gradient */}
      <div className="absolute inset-0 pointer-events-none">
        {/* Gradual blur */}
        <div
          className="absolute inset-0 backdrop-blur-xl"
          style={{
            maskImage: "linear-gradient(to top, transparent 0%, black 85%)",
            WebkitMaskImage:
              "linear-gradient(to top, transparent 0%, black 55%)",
          }}
        />

        {/* Gradual tint */}
        <div
          className={`absolute inset-0 transition-opacity duration-500 ${
            scrolled ? "opacity-100" : "opacity-80"
          }`}
          style={{
            background:
              "linear-gradient(to top, transparent 0%, rgba(0,0,0,0.03) 25%, rgba(0,0,0,0.18) 60%, rgba(0,0,0,0.45) 100%)",
          }}
        />
      </div>

      <nav
        aria-label="Main"
        className="relative mx-auto flex max-w-7xl items-center justify-between px-6 py-5 md:px-12"
      >
        <a
          href="/"
          aria-label="Starlog home"
          className="rounded font-display text-base font-semibold tracking-[0.25em] text-[#eaf2f6] transition-opacity duration-300 hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 sm:text-lg"
        >
          STARLOG
        </a>

        <button
          type="button"
          onClick={onLogin}
          className="cursor-pointer rounded-full px-5 py-1.5 text-sm font-medium text-white/75 transition-all duration-300 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 active:scale-95"
        >
          Login
        </button>
      </nav>
    </motion.header>
  );
}
