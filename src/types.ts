export const QUEST_CATEGORIES = [
  "main",
  "side",
  "contract",
  "treasure",
] as const;

export type QuestCategory = (typeof QUEST_CATEGORIES)[number];
export type CategoryFilter = QuestCategory | "all";

export type Quest = {
  id: string;
  user_id: string | null;
  title: string;
  description: string | null;
  category: QuestCategory;
  location: string | null;
  due_date: string | null;
  sort_order: number;
  completed: boolean;
  created_at: string;
  updated_at: string;
};

type DatabaseQuest = Omit<Quest, "user_id"> & { user_id: string };

export type QuestInput = Pick<
  Quest,
  "title" | "description" | "category" | "location" | "due_date"
>;

export const CATEGORY_DETAILS: Record<
  QuestCategory,
  { label: string; subtitle: string }
> = {
  main: { label: "Main Quests", subtitle: "Long-term things you're working on" },
  side: { label: "Side Quests", subtitle: "Things to get done ASAP" },
  contract: { label: "Contracts", subtitle: "Optional things you could do" },
  treasure: { label: "Treasure Hunt", subtitle: "Your wishlist" },
};

export type Database = {
  public: {
    Tables: {
      quests: {
        Row: DatabaseQuest;
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          description?: string | null;
          category: QuestCategory;
          location?: string | null;
          due_date?: string | null;
          sort_order?: number;
          completed?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          description?: string | null;
          category?: QuestCategory;
          location?: string | null;
          due_date?: string | null;
          sort_order?: number;
          completed?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
