
import { motion, useReducedMotion } from "framer-motion";
import { Star, Sparkles } from "lucide-react";

import { InfoCard } from "./InfoCard";
import { cardData } from "../../assets/CardData";

import FirstCard from "../InfoCardElements/FirstCard";
import SecondCard from "../InfoCardElements/SecondCard";
import ThirdCard from "../InfoCardElements/ThirdCard";

const cardComponents = {
  FirstCard,
  SecondCard,
  ThirdCard,
};

export function InfoSection() {
  const shouldReduceMotion = useReducedMotion();

  const containerVariants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: shouldReduceMotion ? 0 : 0.2,
        delayChildren: shouldReduceMotion ? 0 : 0.1,
      },
    },
  };

  const cardVariants = {
    hidden: {
      opacity: shouldReduceMotion ? 1 : 0,
      y: shouldReduceMotion ? 0 : 40,
      scale: shouldReduceMotion ? 1 : 0.97,
    },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        duration: shouldReduceMotion ? 0 : 0.8,
        ease: [0.22, 1, 0.36, 1] as const,
      },
    },
  };

  return (
    <section id="how-it-works" className="
      relative w-full max-w-[1600px]
      mx-auto mb-16 sm:mb-20
      px-5 sm:px-8 md:px-10
      lg:px-14 xl:px-20 2xl:px-36
    ">

      {/* Header */}
      <div className="
        flex flex-col gap-6
        sm:flex-row sm:items-end
        sm:justify-between
        mb-10 sm:mb-14 lg:mb-20
      ">

        <div>
          {/* Eyebrow */}
          <div className="flex items-center gap-3 mb-5">
            <Sparkles
              size={13}
              className="text-[var(--primary)]"
            />

            <p className="
              text-[0.65rem]
              uppercase
              tracking-[0.3em]
              text-[var(--secondary)]
            ">
              FROM WORDS TO WORLDS
            </p>

            <div className="w-10 h-px bg-white/20" />
          </div>

          {/* Main title */}
          <h2 className="
            font-display
            text-3xl sm:text-4xl
            md:text-5xl lg:text-6xl
            font-light leading-[1.08]
            text-white tracking-tight
          ">
            Your life,

            <br />

            <span className="
              text-aurora
              font-medium
              italic
            ">
              written in stars.
            </span>
          </h2>
        </div>

        {/* Description */}
        <div className="
          max-w-xs
          sm:text-right
          sm:pb-2
        ">
          <div className="
            hidden sm:flex
            justify-end mb-3
            text-[var(--primary)]
          ">
            <Star size={13} />
          </div>

          <p className="
            text-xs
            leading-[1.9]
            text-[var(--muted-foreground)]
          ">
            Not every moment feels extraordinary.

            <br className="hidden sm:block" />

            But every moment belongs in your universe.
          </p>
        </div>
      </div>

      {/* Cards */}
      <motion.div
        className="
          grid grid-cols-1
          md:grid-cols-2
          lg:grid-cols-3
          gap-5 sm:gap-6
        "
        variants={containerVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{
          once: true,
          amount: 0.2,
        }}
      >
        {cardData.map((item, index) => {
          const CardComponent =
            cardComponents[
              item.card as keyof typeof cardComponents
            ];

          return (
            <motion.div
              key={item.id}
              variants={cardVariants}
              whileHover={
                shouldReduceMotion
                  ? undefined
                  : {
                      y: -8,
                      transition: {
                        duration: 0.3,
                      },
                    }
              }
              className="h-[470px] relative"
            >
              {/* Floating number */}
              <span className="
                absolute -top-3 right-5
                z-20
                text-[0.6rem]
                tracking-[0.2em]
                text-white/30
                pointer-events-none
              ">
                0{index + 1}
              </span>

              <InfoCard
                title={item.title}
                footerHeader={item.footerHeader}
                footerText={item.footerText}
                color={item.color}
                sticker={item.sticker}
              >
                <CardComponent />
              </InfoCard>
            </motion.div>
          );
        })}
      </motion.div>

      {/* Bottom decoration */}
      <div className="
        flex items-center
        justify-center
        gap-3 sm:gap-5
        mt-10 sm:mt-14
      ">

        <div className="
          flex-1 max-w-32
          h-px
          bg-gradient-to-r
          from-transparent to-white/20
        " />

        <Sparkles
          size={12}
          className="
            text-[var(--primary)]
            animate-pulse
          "
        />

        <p className="
          text-[0.6rem]
          uppercase
          tracking-[0.2em]
          text-[var(--muted-foreground)]
          whitespace-nowrap
        ">
          Small moments. A whole universe.
        </p>

        <Sparkles
          size={12}
          className="
            text-[var(--primary)]
            animate-pulse
          "
        />

        <div className="
          flex-1 max-w-32
          h-px
          bg-gradient-to-l
          from-transparent to-white/20
        " />

      </div>

    </section>
  );
}
