import { useState } from "react";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "framer-motion";

const EASE = [0.22, 1, 0.36, 1] as const;

const LINKS = [
  { label: "About", href: "/#about" },
  { label: "How it works", href: "/#how-it-works" },
];

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--hero-lavender)]/70";

export function NavBar() {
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
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-0 backdrop-blur-xl transition-opacity duration-500 ${
          scrolled ? "opacity-100" : "opacity-0"
        }`}
        style={{
          background:
            "linear-gradient(to bottom, rgba(8,11,24,0.7), rgba(8,11,24,0))",
          maskImage: "linear-gradient(to bottom, #000 55%, transparent)",
          WebkitMaskImage: "linear-gradient(to bottom, #000 55%, transparent)",
        }}
      />

      <nav
        aria-label="Main"
        className="relative mx-auto flex max-w-7xl items-center justify-between gap-6 px-6 py-5 md:px-12"
      >
        <a
          href="/"
          aria-label="Starlog home"
          className={`flex items-center gap-2.5 rounded-md text-[var(--hero-text)] transition-opacity duration-300 hover:opacity-80 ${focusRing}`}
        >
          <svg viewBox="0 0 24 24" aria-hidden className="size-5 fill-[var(--hero-lavender)] drop-shadow-[0_0_8px_var(--hero-glow)]">
            <path d="M12 1.5l2.2 7.3 7.3 2.2-7.3 2.2L12 20.5l-2.2-7.3L2.5 11l7.3-2.2z" />
          </svg>
          <span className="font-sans text-lg font-semibold tracking-tight">Starlog</span>
        </a>

        <div className="flex items-center gap-1 sm:gap-2">
          <ul className="hidden items-center gap-1 md:flex">
            {LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className={`rounded-full px-4 py-2 text-sm text-[var(--hero-muted)] transition-colors duration-300 hover:text-[var(--hero-text)] ${focusRing}`}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
          <a
            href="/auth"
            className={`rounded-full px-4 py-2 text-sm text-[var(--hero-muted)] transition-colors duration-300 hover:text-[var(--hero-text)] ${focusRing}`}
          >
            Login
          </a>
          <a
            href="/auth"
            className={`rounded-full border border-[var(--hero-lavender)]/25 bg-[var(--hero-lavender)]/10 px-4 py-2 text-sm font-medium text-[var(--hero-text)] transition-colors duration-300 hover:border-[var(--hero-lavender)]/50 hover:bg-[var(--hero-lavender)]/20 ${focusRing}`}
          >
            Get started
          </a>
        </div>
      </nav>
    </motion.header>
  );
}
