
export default function SecondCard() {
  return (
    <div className="
      w-full min-w-0
      h-full
      flex flex-col
      justify-center
      py-2
    ">

      {/* Emotional spectrum */}
      <div
        className="
          steps-spectrum
          w-full
          min-w-0
          overflow-hidden
          my-5 sm:my-7
        "
        aria-hidden="true"
      >
        {Array.from({ length: 31 }, (_, i) => (
          <span key={i} />
        ))}
      </div>

      {/* Emotional result */}
      <div className="
        flex flex-wrap
        items-end
        justify-between
        gap-x-3 gap-y-2
        mt-3
      ">
        <p className="
          text-2xl sm:text-[1.75rem]
          font-display
          leading-none
          text-[var(--chart-2)]
        ">
          Peace
        </p>

        <p className="
          text-[0.6rem]
          leading-relaxed
          text-[var(--muted-foreground)]
        ">
          Quiet. Grounded. Present.
        </p>
      </div>

      {/* Divider */}
      <hr className="
        w-full
        border-white/10
        mt-6
      " />

      {/* Themes */}
      <ul className="
        flex flex-wrap
        items-center
        gap-x-4 gap-y-2
        pl-3 mt-3
        list-disc
        text-[0.7rem]
        tracking-wide
        text-[var(--muted-foreground)]
      ">
        <li>Gratitude</li>
        <li>Growth</li>
        <li>Everyday life</li>
      </ul>

    </div>
  );
}
