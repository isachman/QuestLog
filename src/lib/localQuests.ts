import type { Quest, QuestCategory } from "../types";

const STORAGE_KEY = "questing.local-quests.v1";

const previewQuests: Quest[] = [
  {
    id: "preview-main",
    user_id: null,
    title: "Plan the next chapter",
    description: "Break a big goal into a few manageable steps.",
    category: "main",
    location: null,
    due_date: null,
    sort_order: 0,
    completed: false,
    created_at: "2026-01-01T12:00:00.000Z",
    updated_at: "2026-01-01T12:00:00.000Z",
  },
  {
    id: "preview-side",
    user_id: null,
    title: "Reply to that message",
    description: "A quick one to get off the list today.",
    category: "side",
    location: null,
    due_date: null,
    sort_order: 0,
    completed: false,
    created_at: "2026-01-01T12:00:00.000Z",
    updated_at: "2026-01-01T12:00:00.000Z",
  },
  {
    id: "preview-contract",
    user_id: null,
    title: "Try a new recipe",
    description: null,
    category: "contract",
    location: null,
    due_date: null,
    sort_order: 0,
    completed: false,
    created_at: "2026-01-01T12:00:00.000Z",
    updated_at: "2026-01-01T12:00:00.000Z",
  },
  {
    id: "preview-treasure",
    user_id: null,
    title: "Weekend getaway",
    description: "A place to keep ideas for later.",
    category: "treasure",
    location: null,
    due_date: null,
    sort_order: 0,
    completed: false,
    created_at: "2026-01-01T12:00:00.000Z",
    updated_at: "2026-01-01T12:00:00.000Z",
  },
];

function isQuestCategory(value: unknown): value is QuestCategory {
  return (
    value === "main" ||
    value === "side" ||
    value === "contract" ||
    value === "treasure"
  );
}

function isDateString(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

function isQuest(value: unknown): value is Quest {
  if (typeof value !== "object" || value === null) return false;
  const quest = value as Record<string, unknown>;

  return (
    typeof quest.id === "string" &&
    typeof quest.title === "string" &&
    isQuestCategory(quest.category) &&
    typeof quest.completed === "boolean" &&
    (quest.user_id === null || typeof quest.user_id === "string") &&
    (quest.description === null || typeof quest.description === "string") &&
    (quest.location === undefined ||
      quest.location === null ||
      typeof quest.location === "string") &&
    (quest.sort_order === undefined ||
      (typeof quest.sort_order === "number" &&
        Number.isInteger(quest.sort_order))) &&
    (quest.due_date === null || isDateString(quest.due_date)) &&
    typeof quest.created_at === "string" &&
    typeof quest.updated_at === "string"
  );
}

export function readLocalQuests(): { quests: Quest[]; error: string | null } {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === null) return { quests: previewQuests, error: null };

    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed) || !parsed.every(isQuest)) {
      return {
        quests: [],
        error: "Saved local quests could not be read. Add a new quest to continue.",
      };
    }
    return {
      quests: parsed.map((value, index) => {
        const quest = value as Quest & {
          location?: string | null;
          sort_order?: number;
        };
        return {
          ...quest,
          location: quest.location ?? null,
          sort_order: quest.sort_order ?? index,
        };
      }),
      error: null,
    };
  } catch {
    return {
      quests: [],
      error: "Local quest storage is unavailable or invalid. Add a new quest to continue.",
    };
  }
}

export function writeLocalQuests(quests: Quest[]): string | null {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(quests));
    return null;
  } catch {
    return "Could not save quests to this device. Check your browser's storage settings.";
  }
}
