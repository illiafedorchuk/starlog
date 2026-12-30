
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
        staggerChildren: shouldReduceMotion ? 0 : 0.15,
        delayChildren: shouldReduceMotion ? 0 : 0.05,
      },
    },
  };

  const cardVariants = {
    hidden: {
      opacity: shouldReduceMotion ? 1 : 0,
      y: shouldReduceMotion ? 0 : 24,
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: shouldReduceMotion ? 0 : 0.65,
        ease: [0.22, 1, 0.36, 1] as const,
      },
    },
  };

  return (
    <section className="
      relative w-full
      max-w-[1600px]
      mx-auto
      mb-16 sm:mb-20
      px-5 sm:px-8
      lg:px-12
    ">

      {/* Header */}
      <div className="
        max-w-[1160px]
        mx-auto
        flex flex-col
        gap-5
        sm:flex-row
        sm:items-end
        sm:justify-between
        mb-9 sm:mb-12
        lg:mb-16
      ">

        <div>
          <div className="
            flex items-center
            gap-3 mb-4
          ">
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

            <div className="
              w-10 h-px
              bg-white/20
            " />
          </div>

          <h2 className="
            font-display
            text-3xl sm:text-4xl
            md:text-5xl lg:text-6xl
            font-light
            leading-[1.08]
            text-white
            tracking-tight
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

        <div className="
          max-w-xs
          sm:text-right
          sm:pb-2
        ">
          <div className="
            hidden sm:flex
            justify-end
            mb-3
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
          grid
          grid-cols-1
          md:grid-cols-2
          xl:grid-cols-3
          justify-items-center
          items-stretch
          gap-5 lg:gap-6
          max-w-[1160px]
          mx-auto
        "
        variants={containerVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{
          once: true,
          amount: 0.15,
        }}
      >
        {cardData.map((item, index) => {
          const CardComponent =
            cardComponents[
              item.card as keyof typeof cardComponents
            ];

          const isLastTabletCard =
            index === cardData.length - 1 &&
            cardData.length % 2 !== 0;

          return (
            <motion.div
              key={item.id}
              variants={cardVariants}
              className={`
                w-full
                max-w-[360px]
                min-w-0
                min-h-[430px]
                ${
                  isLastTabletCard
                    ? "md:col-span-2 md:justify-self-center xl:col-span-1"
                    : ""
                }
              `}
            >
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
        mt-9 sm:mt-12
      ">

        <div className="
          flex-1 max-w-32
          h-px
          bg-gradient-to-r
          from-transparent to-white/20
        " />

        <Sparkles
          size={12}
          className="text-[var(--primary)]"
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
          className="text-[var(--primary)]"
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
