export const MOOD_CONFIG = {
  Happy: "--chart-1",
  Sad: "--chart-4",
  Angry: "--chart-3",
  Excited: "--chart-4",
  Bored: "--chart-5",
  Confused: "--chart-6",
  Tired: "--chart-7",
} as const;

export type Mood = keyof typeof MOOD_CONFIG;

export interface MoodOption {
  id: Mood;
  label: string;
  color: string;
}

/**
 * Creates mood options for UI components.
 */
export function createMoods(): MoodOption[] {
  return (Object.entries(MOOD_CONFIG) as [Mood, string][]).map(
    ([id, color]) => ({
      id,
      label: id,
      color: `var(${color})`,
    }),
  );
}

export const MOODS = createMoods();

export type Entry = {
  id: string;
  text: string;
  createdAt: Date;
  mood: Mood;
};

export type EntryCardProps = {
  entry: Entry;
};

export type EntryUpdate = Partial<Omit<Entry, "id">>;

export type EntriesContextValue = {
  entries: Entry[];
  addEntry: (text: string, mood: Mood) => void;
  getEntry: (id: string) => Entry | undefined;
  deleteEntry: (id: string) => void;
  updateEntry: (id: string, changes: EntryUpdate) => void;
  searchEntry: (text: string) => void;
};
