import { useEffect, useMemo, useRef, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import {
  BookOpenCheck,
  CheckCircle2,
  ChevronRight,
  LogOut,
  Plus,
  Search,
  X,
} from "lucide-react";
import AuthPanel from "./components/AuthPanel";
import QuestDialog from "./components/QuestDialog";
import QuestItem from "./components/QuestItem";
import { readLocalQuests, writeLocalQuests } from "./lib/localQuests";
import { supabase, supabaseConfigError } from "./lib/supabase";
import {
  CATEGORY_DETAILS,
  QUEST_CATEGORIES,
  type CategoryFilter,
  type Quest,
  type QuestCategory,
  type QuestInput,
} from "./types";

type QuestStatus = "active" | "completed";
type QuestGrouping = "category" | "location";

const categoryOrder = [...QUEST_CATEGORIES];

export default function App() {
  const [initialLocalState] = useState(() =>
    supabase ? { quests: [], error: null } : readLocalQuests(),
  );
  const [quests, setQuests] = useState<Quest[]>(initialLocalState.quests);
  const [message, setMessage] = useState<string | null>(
    initialLocalState.error,
  );
  const [user, setUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(!supabase);
  const [isLoadingQuests, setIsLoadingQuests] = useState(false);
  const userIdRef = useRef<string | null>(null);
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [status, setStatus] = useState<QuestStatus>("active");
  const [grouping, setGrouping] = useState<QuestGrouping>("category");
  const [search, setSearch] = useState("");
  const [dialogQuest, setDialogQuest] = useState<Quest | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSetupNoticeVisible, setIsSetupNoticeVisible] = useState(true);
  const userId = user?.id ?? null;

  useEffect(() => {
    if (!supabase) return;

    let authEventReceived = false;
    function applySession(session: Session | null) {
      const nextUser = session?.user ?? null;
      const nextUserId = nextUser?.id ?? null;
      if (userIdRef.current !== nextUserId) {
        userIdRef.current = nextUserId;
        setQuests([]);
        setIsLoadingQuests(Boolean(nextUser));
      }
      setUser(nextUser);
      setIsAuthReady(true);
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      authEventReceived = true;
      applySession(session);
    });

    void supabase.auth.getSession().then(({ data, error }) => {
      if (error) setMessage(`Could not check your session: ${error.message}`);
      if (!authEventReceived) applySession(data.session);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !userId) return;

    let active = true;
    setIsLoadingQuests(true);
    setQuests([]);
    setMessage(null);

    void supabase
      .from("quests")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setMessage(`Could not load your quests: ${error.message}`);
        } else {
          setQuests(data ?? []);
        }
        setIsLoadingQuests(false);
      });

    return () => {
      active = false;
    };
  }, [userId]);

  useEffect(() => {
    if (supabase) return;
    const error = writeLocalQuests(quests);
    if (error) setMessage(error);
  }, [quests]);

  const visibleQuests = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase();
    return quests
      .filter((quest) => {
        const matchesCategory =
          category === "all" || quest.category === category;
        const matchesStatus =
          status === "active" ? !quest.completed : quest.completed;
        const matchesSearch =
          !normalizedSearch ||
          quest.title.toLocaleLowerCase().includes(normalizedSearch) ||
          quest.description?.toLocaleLowerCase().includes(normalizedSearch);
        return matchesCategory && matchesStatus && matchesSearch;
      })
      .sort(
        (left, right) =>
          left.sort_order - right.sort_order ||
          right.created_at.localeCompare(left.created_at),
      );
  }, [category, quests, search, status]);

  const questGroups = useMemo(() => {
    if (grouping === "location") {
      const groups = new Map<string, Quest[]>();
      for (const quest of visibleQuests) {
        const key = quest.location?.trim().toLocaleLowerCase() ?? "";
        groups.set(key, [...(groups.get(key) ?? []), quest]);
      }
      return [...groups.entries()]
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, items]) => ({
          key: `location-${key}`,
          label: key ? items[0].location!.trim() : "No location",
          items,
        }));
    }

    const categories = category === "all" ? categoryOrder : [category];
    return categories.map((item) => ({
      key: item,
      label: CATEGORY_DETAILS[item].label,
      items: visibleQuests.filter((quest) => quest.category === item),
    }));
  }, [category, grouping, visibleQuests]);

  const categoryCounts = useMemo(() => {
    return QUEST_CATEGORIES.reduce<Record<QuestCategory, number>>(
      (counts, item) => {
        counts[item] = quests.filter(
          (quest) => quest.category === item && !quest.completed,
        ).length;
        return counts;
      },
      { main: 0, side: 0, contract: 0, treasure: 0 },
    );
  }, [quests]);

  const activeCount = quests.filter((quest) => !quest.completed).length;
  const completedCount = quests.filter((quest) => quest.completed).length;
  async function authenticate(
    mode: "sign-in" | "create-account",
    email: string,
    password: string,
  ) {
    if (!supabase) {
      return { error: "Supabase is not configured for this app." };
    }

    const result =
      mode === "sign-in"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password });

    if (result.error) return { error: result.error.message };
    if (mode === "create-account" && !result.data.session) {
      return {
        notice:
          "Account created. Check your email to confirm it, then sign in.",
      };
    }
    return {};
  }

  async function saveQuest(input: QuestInput, id?: string) {
    setMessage(null);

    if (supabase) {
      if (!user) return "Sign in before saving a quest.";

      if (id) {
        const { data, error } = await supabase
          .from("quests")
          .update({ ...input, updated_at: new Date().toISOString() })
          .eq("id", id)
          .select("*")
          .single();
        if (error) return `Could not update quest: ${error.message}`;
        setQuests((current) =>
          current.map((quest) => (quest.id === id ? data : quest)),
        );
        return null;
      }

      const { data, error } = await supabase
        .from("quests")
        .insert({
          ...input,
          user_id: user.id,
          sort_order:
            Math.max(
              -1,
              ...quests
                .filter((quest) => quest.category === input.category)
                .map((quest) => quest.sort_order),
            ) + 1,
        })
        .select("*")
        .single();
      if (error) return `Could not add quest: ${error.message}`;
      setQuests((current) => [data, ...current]);
      return null;
    }

    const now = new Date().toISOString();
    if (id) {
      setQuests((current) =>
        current.map((quest) =>
          quest.id === id ? { ...quest, ...input, updated_at: now } : quest,
        ),
      );
      return null;
    }

    setQuests((current) => [
      {
        ...input,
        id: crypto.randomUUID(),
        user_id: null,
        completed: false,
        sort_order:
          Math.max(
            -1,
            ...quests
              .filter((quest) => quest.category === input.category)
              .map((quest) => quest.sort_order),
          ) + 1,
        created_at: now,
        updated_at: now,
      },
      ...current,
    ]);
    return null;
  }

  async function moveQuest(
    quest: Quest,
    groupItems: Quest[],
    direction: -1 | 1,
  ) {
    const index = groupItems.findIndex((item) => item.id === quest.id);
    const neighbor = groupItems[index + direction];
    if (!neighbor) return;

    setMessage(null);
    const updatedAt = new Date().toISOString();
    const nextQuests = quests.map((item) => {
      if (item.id === quest.id) {
        return { ...item, sort_order: neighbor.sort_order, updated_at: updatedAt };
      }
      if (item.id === neighbor.id) {
        return { ...item, sort_order: quest.sort_order, updated_at: updatedAt };
      }
      return item;
    });

    if (supabase) {
      const updates = await Promise.all([
        supabase
          .from("quests")
          .update({ sort_order: neighbor.sort_order, updated_at: updatedAt })
          .eq("id", quest.id),
        supabase
          .from("quests")
          .update({ sort_order: quest.sort_order, updated_at: updatedAt })
          .eq("id", neighbor.id),
      ]);
      const failedUpdate = updates.find((result) => result.error);
      if (failedUpdate?.error) {
        setMessage(`Could not reorder quests: ${failedUpdate.error.message}`);
        const { data, error } = await supabase
          .from("quests")
          .select("*")
          .order("sort_order", { ascending: true })
          .order("created_at", { ascending: false });
        if (error) {
          setMessage(
            `Could not reorder quests: ${failedUpdate.error.message}. Could not refresh quests: ${error.message}`,
          );
        } else {
          setQuests(data ?? []);
        }
        return;
      }
    }

    setQuests(nextQuests);
  }

  async function toggleQuest(quest: Quest) {
    setMessage(null);
    const completed = !quest.completed;
    const updatedAt = new Date().toISOString();

    if (supabase) {
      const { error } = await supabase
        .from("quests")
        .update({ completed, updated_at: updatedAt })
        .eq("id", quest.id);
      if (error) {
        setMessage(`Could not update quest: ${error.message}`);
        return;
      }
    }

    setQuests((current) =>
      current.map((item) =>
        item.id === quest.id ? { ...item, completed, updated_at: updatedAt } : item,
      ),
    );
  }

  async function deleteQuest(quest: Quest) {
    const shouldDelete = window.confirm(`Delete "${quest.title}"?`);
    if (!shouldDelete) return;
    setMessage(null);

    if (supabase) {
      const { error } = await supabase
        .from("quests")
        .delete()
        .eq("id", quest.id);
      if (error) {
        setMessage(`Could not delete quest: ${error.message}`);
        return;
      }
    }

    setQuests((current) => current.filter((item) => item.id !== quest.id));
  }

  async function signOut() {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) setMessage(`Could not sign out: ${error.message}`);
  }

  function openNewQuest() {
    setDialogQuest(null);
    setStatus("active");
    setIsDialogOpen(true);
  }

  function openEditQuest(quest: Quest) {
    setDialogQuest(quest);
    setIsDialogOpen(true);
  }

  if (supabase && !isAuthReady) {
    return (
      <main className="loading-page">
        <BookOpenCheck aria-hidden="true" size={24} />
        <p>Opening your quest log...</p>
      </main>
    );
  }

  if (supabase && !user) {
    return (
      <AuthPanel initialError={message} onAuthenticate={authenticate} />
    );
  }

  const heading =
    category === "all"
      ? { label: "All Quests", subtitle: "Everything on your quest log" }
      : CATEGORY_DETAILS[category];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="/" aria-label="Questing home">
          <BookOpenCheck aria-hidden="true" size={22} />
          <span>QUESTING</span>
        </a>

        <div className="sidebar-caption">YOUR QUEST LOG</div>
        <nav className="category-nav" aria-label="Quest categories">
          <button
            className={`nav-item${category === "all" ? " is-selected" : ""}`}
            type="button"
            onClick={() => setCategory("all")}
          >
            <span className="nav-item-label">All Quests</span>
            <span className="nav-count">{activeCount}</span>
          </button>
          {QUEST_CATEGORIES.map((item) => (
            <button
              className={`nav-item${category === item ? " is-selected" : ""}`}
              key={item}
              type="button"
              onClick={() => setCategory(item)}
            >
              <span className="nav-item-label">
                <span className="nav-marker" aria-hidden="true" />
                {CATEGORY_DETAILS[item].label}
              </span>
              <span className="nav-count">{categoryCounts[item]}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-progress">
            <div className="progress-heading">
              <span>Completed</span>
              <span>
                {completedCount}/{quests.length}
              </span>
            </div>
            <div
              className="progress-track"
              role="progressbar"
              aria-label="Quest completion"
              aria-valuenow={completedCount}
              aria-valuemin={0}
              aria-valuemax={Math.max(quests.length, 1)}
            >
              <span
                className="progress-fill"
                style={{
                  width: `${quests.length ? (completedCount / quests.length) * 100 : 0}%`,
                }}
              />
            </div>
          </div>
          {user ? (
            <div className="account-row">
              <div className="account-email" title={user.email ?? undefined}>
                {user.email ?? "Signed in"}
                <span>Synced to your account</span>
              </div>
              <button
                className="icon-button"
                type="button"
                onClick={signOut}
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut size={17} />
              </button>
            </div>
          ) : (
            <div className="local-only-label">Saved on this device</div>
          )}
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <p className="eyebrow">QUEST JOURNAL</p>
            <h1>Your quests</h1>
          </div>
          <button
            className="button button-primary add-quest-button"
            type="button"
            onClick={openNewQuest}
          >
            <Plus size={18} />
            <span>Add quest</span>
          </button>
        </header>

        {!supabase && isSetupNoticeVisible && (
          <div className="preview-notice" role="status">
            <span>
              <strong>Local preview</strong>
              <span>
                {supabaseConfigError} Your changes stay on this device until
                account sync is set up.
              </span>
            </span>
            <button
              className="icon-button"
              type="button"
              onClick={() => setIsSetupNoticeVisible(false)}
              aria-label="Dismiss setup notice"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {message && (
          <div className="error-notice" role="alert">
            <span>{message}</span>
            <button
              className="icon-button"
              type="button"
              onClick={() => setMessage(null)}
              aria-label="Dismiss error"
            >
              <X size={17} />
            </button>
          </div>
        )}

        <section className="quest-board" aria-labelledby="board-title">
          <div className="board-heading">
            <div className="board-title-group">
              <h2 id="board-title">{heading.label}</h2>
              <p>{heading.subtitle}</p>
            </div>
            <label className="search-field">
              <Search size={17} aria-hidden="true" />
              <span className="visually-hidden">Search quests</span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search quests"
              />
              {search && (
                <button
                  type="button"
                  className="search-clear"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                >
                  <X size={15} />
                </button>
              )}
            </label>
            <label className="grouping-field">
              <span>Group by</span>
              <select
                value={grouping}
                onChange={(event) =>
                  setGrouping(
                    event.target.value === "location" ? "location" : "category",
                  )
                }
                aria-label="Group quests by"
              >
                <option value="category">Quest type</option>
                <option value="location">Location</option>
              </select>
            </label>
          </div>

          <div className="board-toolbar">
            <div className="status-tabs" role="tablist" aria-label="Quest status">
              <button
                className={status === "active" ? "is-current" : ""}
                type="button"
                role="tab"
                aria-selected={status === "active"}
                onClick={() => setStatus("active")}
              >
                Active <span>{activeCount}</span>
              </button>
              <button
                className={status === "completed" ? "is-current" : ""}
                type="button"
                role="tab"
                aria-selected={status === "completed"}
                onClick={() => setStatus("completed")}
              >
                Completed <span>{completedCount}</span>
              </button>
            </div>
            <div className="board-total">
              {isLoadingQuests ? "Syncing..." : `${visibleQuests.length} shown`}
            </div>
          </div>

          {isLoadingQuests ? (
            <div className="empty-state">
              <p>Loading your quests...</p>
            </div>
          ) : visibleQuests.length === 0 ? (
            <div className="empty-state">
              <CheckCircle2 size={26} aria-hidden="true" />
              <h3>
                {search
                  ? "No quests found"
                  : status === "completed"
                    ? "Nothing completed yet"
                    : "No quests here yet"}
              </h3>
              <p>
                {search
                  ? "Try another search or clear the search field."
                  : "Add a quest to start building your list."}
              </p>
              {!search && status === "active" && (
                <button
                  className="button button-secondary"
                  type="button"
                  onClick={openNewQuest}
                >
                  <Plus size={17} /> Add your first quest
                </button>
              )}
            </div>
          ) : (
            <div className="quest-sections">
              {questGroups.map((group) => {
                if (grouping === "category" && category === "all" && group.items.length === 0) return null;
                return (
                  <section className="quest-section" key={group.key}>
                    {(grouping === "location" || category === "all") && (
                      <div className="quest-section-heading">
                        <div>
                          <h3>{group.label}</h3>
                          {grouping === "category" && (
                            <p>{CATEGORY_DETAILS[group.key as QuestCategory].subtitle}</p>
                          )}
                        </div>
                        <ChevronRight size={17} aria-hidden="true" />
                      </div>
                    )}
                    <div className="quest-list">
                      {group.items.map((quest) => {
                        const reorderItems = group.items.filter(
                          (item) => item.category === quest.category,
                        );
                        const reorderIndex = reorderItems.findIndex(
                          (item) => item.id === quest.id,
                        );
                        return (
                          <QuestItem
                            key={quest.id}
                            quest={quest}
                            onToggle={toggleQuest}
                            onEdit={openEditQuest}
                            onDelete={deleteQuest}
                            onMove={(direction) =>
                              void moveQuest(quest, reorderItems, direction)
                            }
                            canMoveUp={reorderIndex > 0}
                            canMoveDown={reorderIndex < reorderItems.length - 1}
                            showCategory={grouping === "location"}
                          />
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </section>
        <footer className="page-footer">
          {user
            ? "Your quest log is synced with your account."
            : "Your quests are stored locally in this browser."}
        </footer>
      </main>

      {isDialogOpen && (
        <QuestDialog
          quest={dialogQuest}
          defaultCategory={category === "all" ? "side" : category}
          onClose={() => setIsDialogOpen(false)}
          onSave={saveQuest}
        />
      )}
    </div>
  );
}
