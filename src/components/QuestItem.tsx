import {
  ArrowDown,
  ArrowUp,
  CalendarDays,
  Check,
  Pencil,
  Trash2,
} from "lucide-react";
import { CATEGORY_DETAILS, type Quest } from "../types";

type QuestItemProps = {
  quest: Quest;
  onToggle: (quest: Quest) => void;
  onEdit: (quest: Quest) => void;
  onDelete: (quest: Quest) => void;
  onMove: (direction: -1 | 1) => void;
  canMoveUp: boolean;
  canMoveDown: boolean;
  showCategory: boolean;
};

function formatDueDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(year, month - 1, day));
}

function getLocalDate() {
  const today = new Date();
  const offset = today.getTimezoneOffset() * 60_000;
  return new Date(today.getTime() - offset).toISOString().slice(0, 10);
}

export default function QuestItem({
  quest,
  onToggle,
  onEdit,
  onDelete,
  onMove,
  canMoveUp,
  canMoveDown,
  showCategory,
}: QuestItemProps) {
  const isOverdue = !quest.completed && quest.due_date
    ? quest.due_date < getLocalDate()
    : false;

  return (
    <article className={`quest-item${quest.completed ? " is-complete" : ""}`}>
      <button
        className="completion-button"
        type="button"
        onClick={() => onToggle(quest)}
        aria-label={
          quest.completed
            ? `Mark ${quest.title} as active`
            : `Mark ${quest.title} as complete`
        }
        aria-pressed={quest.completed}
      >
        {quest.completed && <Check size={15} strokeWidth={3} />}
      </button>
      <button
        className="quest-item-content"
        type="button"
        onClick={() => onEdit(quest)}
      >
        <span className="quest-item-title">{quest.title}</span>
        {quest.description && (
          <span className="quest-item-description">{quest.description}</span>
        )}
        {showCategory && (
          <span className="quest-category-label">
            {CATEGORY_DETAILS[quest.category].label}
          </span>
        )}
        {quest.due_date && (
          <span className={`quest-due-date${isOverdue ? " is-overdue" : ""}`}>
            <CalendarDays size={14} aria-hidden="true" />
            {isOverdue ? "Overdue: " : "Due "}
            {formatDueDate(quest.due_date)}
          </span>
        )}
      </button>
      <div className="quest-item-actions">
        <button
          className="icon-button reorder-button"
          type="button"
          onClick={() => onMove(-1)}
          aria-label={`Move ${quest.title} up`}
          title="Move up"
          disabled={!canMoveUp}
        >
          <ArrowUp size={16} />
        </button>
        <button
          className="icon-button reorder-button"
          type="button"
          onClick={() => onMove(1)}
          aria-label={`Move ${quest.title} down`}
          title="Move down"
          disabled={!canMoveDown}
        >
          <ArrowDown size={16} />
        </button>
        <button
          className="icon-button"
          type="button"
          onClick={() => onEdit(quest)}
          aria-label={`Edit ${quest.title}`}
        >
          <Pencil size={16} />
        </button>
        <button
          className="icon-button"
          type="button"
          onClick={() => onDelete(quest)}
          aria-label={`Delete ${quest.title}`}
        >
          <Trash2 size={16} />
        </button>
      </div>
    </article>
  );
}
