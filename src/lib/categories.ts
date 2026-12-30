export const CATEGORIES = ["talk", "workshop", "competition", "career", "community"] as const;
export type Category = (typeof CATEGORIES)[number];

interface Style {
  label: string;
  /** Poster colours: background, then three shape colours. */
  colors: [string, string, string, string];
}

export const categoryStyle: Record<Category, Style> = {
  talk: { label: "Talks", colors: ["#2b3a8f", "#f3a712", "#f1f3ff", "#7486e8"] },
  workshop: { label: "Workshops", colors: ["#0f6b5c", "#f7c548", "#e6f5ef", "#38a88f"] },
  competition: { label: "Competitions", colors: ["#c43d2c", "#ffd49a", "#38163f", "#ef8069"] },
  career: { label: "Careers", colors: ["#e79a0c", "#2a1f4b", "#fff4da", "#c9560d"] },
  community: { label: "Community", colors: ["#7a2e6b", "#f7a8b4", "#fdebf1", "#bb5695"] },
};

export const isCategory = (value: string): value is Category => (CATEGORIES as readonly string[]).includes(value);
