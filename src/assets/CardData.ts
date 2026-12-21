import { Feather, Sparkles, Compass } from "lucide-react";

export const stickers = {
  Feather,
  Sparkles,
  Compass,
};


export interface CardData {
  id: number;
  title: string;
  card: string;
  footerHeader: string;
  footerText: string;
  color: string;
  sticker: keyof typeof stickers;
}

export const cardData: CardData[] = [
  {
    id: 1,
    title: "Dear universe.",
    card: "FirstCard",
    footerHeader: "A thought worth keeping.",
    footerText:
      "The little things. The big feelings. Start with a few words, exactly as you are.",
    color: "var(--chart-1)",
    sticker: "Feather",
  },
  {
    id: 2,
    title: "EMOTIONAL SIGNATURE",
    card: "SecondCard",
    footerHeader: "A feeling, given color.",
    footerText:
      "AI finds the emotions and themes woven into your words. Every moment has its own signature.",
    color: "var(--chart-2)",
    sticker: "Sparkles",
  },
  {
    id: 3,
    title: "YOUR PERSONAL SKY",
    card: "ThirdCard",
    footerHeader: "A star in your story.",
    footerText:
      "Your moment joins a sky of memories. Over time, the connections become constellations.",
    color: "var(--chart-3)",
    sticker: "Compass",
  },
];
