
import { Feather, Sparkles, Compass } from "lucide-react";

const stickers = {
  Feather,
  Sparkles,
  Compass,
};

interface InfoCardProps {
  children: React.ReactNode;
  title: string;
  footerHeader: string;
  footerText: string;
  color: string;
  sticker: keyof typeof stickers;
}

export function InfoCard({
  children,
  title,
  footerHeader,
  footerText,
  color,
  sticker,
}: InfoCardProps) {
  const Sticker = stickers[sticker];

  return (
    <div className="
      grid
      h-full min-h-[430px]
      grid-rows-[auto_minmax(0,1fr)_auto]
      glass
      rounded-xl
      w-full
      px-4 sm:px-5
      py-5
    ">

      {/* Header */}
      <div
        className="
          flex items-center
          justify-between
          gap-3
        "
        style={{ color }}
      >
        <p className="
          text-[0.65rem]
          uppercase
          tracking-wide
        ">
          {title}
        </p>

        <Sticker
          size={14}
          strokeWidth={1.7}
          className="shrink-0"
        />
      </div>

      {/* Main */}
      <div className="
        flex flex-col
        min-h-0
      ">
        <hr className="
          border-white/10
          w-full
          my-3
          shrink-0
        " />

        <div className="
          flex-1
          min-h-0
          min-w-0
          w-full
        ">
          {children}
        </div>
      </div>

      {/* Footer */}
      <div className="
        flex flex-col
        min-w-0
        pt-3
        border-t border-white/10
      ">

        <div className="
          flex items-center
          gap-3
          pb-2
        ">
          <span
            className="shrink-0"
            style={{ color }}
          >
            <Sticker
              size={19}
              strokeWidth={1.8}
            />
          </span>

          <h2 className="
            text-sm sm:text-base
            font-medium
            leading-snug
          ">
            {footerHeader}
          </h2>
        </div>

        <p className="
          pl-8
          text-xs
          leading-relaxed
          text-[var(--muted-foreground)]
        ">
          {footerText}
        </p>

      </div>
    </div>
  );
}
