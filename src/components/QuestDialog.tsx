import { useEffect, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import {
  CATEGORY_DETAILS,
  QUEST_CATEGORIES,
  type Quest,
  type QuestCategory,
  type QuestInput,
} from "../types";

type QuestDialogProps = {
  quest: Quest | null;
  defaultCategory: QuestCategory;
  onClose: () => void;
  onSave: (input: QuestInput, id?: string) => Promise<string | null>;
};

export default function QuestDialog({
  quest,
  defaultCategory,
  onClose,
  onSave,
}: QuestDialogProps) {
  const [title, setTitle] = useState(quest?.title ?? "");
  const [description, setDescription] = useState(quest?.description ?? "");
  const [location, setLocation] = useState(quest?.location ?? "");
  const [category, setCategory] = useState<QuestCategory>(
    quest?.category ?? defaultCategory,
  );
  const [dueDate, setDueDate] = useState(quest?.due_date ?? "");
  const [dateEnabled, setDateEnabled] = useState(Boolean(quest?.due_date));
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isSaving) onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSaving, onClose]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSaving(true);
    let saved = false;
    try {
      const result = await onSave(
        {
          title: title.trim(),
          description: description.trim() || null,
          category,
          location: location.trim() || null,
          due_date: dateEnabled && dueDate ? dueDate : null,
        },
        quest?.id,
      );
      if (result) {
        setError(result);
        return;
      }
      saved = true;
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Could not save this quest. Please try again.",
      );
    } finally {
      setIsSaving(false);
    }
    if (saved) onClose();
  }

  return (
    <div
      className="dialog-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSaving) onClose();
      }}
    >
      <section
        className="quest-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="quest-dialog-title"
      >
        <div className="dialog-heading">
          <div>
            <p className="eyebrow">{quest ? "EDIT QUEST" : "NEW QUEST"}</p>
            <h2 id="quest-dialog-title">
              {quest ? "Update your quest" : "Add a quest"}
            </h2>
          </div>
          <button
            className="icon-button"
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            disabled={isSaving}
          >
            <X size={20} />
          </button>
        </div>
        <form className="quest-form" onSubmit={handleSubmit}>
          <label>
            Quest name
            <input
              autoFocus
              maxLength={120}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="What do you want to get done?"
              required
            />
          </label>
          <label>
            Notes <span className="optional-label">Optional</span>
            <textarea
              rows={3}
              maxLength={1000}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Add a few details..."
            />
          </label>
          <label>
            Location <span className="optional-label">Optional</span>
            <input
              maxLength={120}
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              placeholder="e.g. Home, Work, or Downtown"
            />
          </label>
          <label>
            Quest type
            <select
              value={category}
              onChange={(event) => {
                const nextCategory = QUEST_CATEGORIES.find(
                  (item) => item === event.target.value,
                );
                if (nextCategory) setCategory(nextCategory);
              }}
            >
              {QUEST_CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {CATEGORY_DETAILS[item].label}
                </option>
              ))}
            </select>
          </label>
          <div className="date-setting">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={dateEnabled}
                onChange={(event) => setDateEnabled(event.target.checked)}
              />
              <span>Set a due date</span>
            </label>
            {dateEnabled && (
              <label className="date-input-label">
                Due date
                <input
                  type="date"
                  value={dueDate}
                  onChange={(event) => setDueDate(event.target.value)}
                />
              </label>
            )}
          </div>
          {error && (
            <p className="form-message form-message-error" role="alert">
              {error}
            </p>
          )}
          <div className="dialog-actions">
            <button
              className="button button-secondary"
              type="button"
              onClick={onClose}
              disabled={isSaving}
            >
              Cancel
            </button>
            <button
              className="button button-primary"
              type="submit"
              disabled={isSaving || !title.trim()}
            >
              {isSaving               ? "Saving..." : quest ? "Save changes" : "Add quest"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
