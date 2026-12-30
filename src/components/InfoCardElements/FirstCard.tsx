import { Feather, Sparkles } from "lucide-react";

export default function FirstCard() {
  return (
    <div
      className="
      w-full min-w-0
      flex justify-center
      px-1 py-3
    "
    >
      <div
        className="
        w-full max-w-[310px]
        bg-white/[0.045]
        border-l border-[var(--chart-1)]
        rounded-sm
        p-4 sm:p-5
        rotate-[-2deg]
        shadow-lg
        transform-gpu
      "
      >
        {/* Note header */}
        <div
          className="
          flex items-center justify-between
          text-[var(--muted-foreground)]
        "
        >
          <span
            className="
            text-[0.6rem]
            uppercase
            tracking-wide
          "
          >
            Dear universe.
          </span>

          <Feather size={13} strokeWidth={1.6} />
        </div>

        {/* Note content */}
        <p
          className="
          py-5
          text-[clamp(0.95rem,2vw,1.1rem)]
          leading-[1.55]
          tracking-normal
          text-white/95
        "
        >
          Took the long way home. The sky was pink, and for once, I wasn’t in a
          hurry.
        </p>

        {/* Note footer */}
        <div
          className="
          flex items-center justify-between
          gap-2
          text-[var(--muted-foreground)]
        "
        >
          <span className="text-[0.6rem]">A little more present.</span>

          <Sparkles size={10} />
        </div>
      </div>
    </div>
  );
}
