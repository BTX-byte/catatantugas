import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { HashtagText } from "@/components/hashtag-text";
import type { RepeatInterval, Task } from "@/types/task";
import { Bell, Pencil, Repeat, Trash2, X } from "lucide-react";

const repeatLabel: Record<RepeatInterval, string | null> = {
  none: null,
  daily: "Setiap hari",
  weekly: "Setiap minggu",
  monthly: "Setiap bulan",
};

function formatDueDate(dueDate?: string) {
  if (!dueDate) return null;
  return new Date(dueDate).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatReminderAt(reminderAt?: string) {
  if (!reminderAt) return null;
  return new Date(reminderAt).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function TaskItem({
  task,
  onToggle,
  onEdit,
  onDelete,
  onRemoveReminder,
}: {
  task: Task;
  onToggle: (id: string) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onRemoveReminder: (id: string) => void;
}) {
  const isDone = task.status === "done";
  const dueLabel = formatDueDate(task.dueDate);
  const reminderLabel = formatReminderAt(task.reminderAt);
  const repeat = task.repeatInterval ? repeatLabel[task.repeatInterval] : null;

  return (
    <li className="flex items-start gap-3 rounded-lg border p-3">
      <Checkbox
        checked={isDone}
        onCheckedChange={() => onToggle(task.id)}
        className="mt-1"
        aria-label="Tandai selesai"
      />
      <div className="flex-1 space-y-1">
        <p
          className={
            isDone ? "text-sm font-medium line-through text-muted-foreground" : "text-sm font-medium"
          }
        >
          <HashtagText text={task.title} />
        </p>
        {task.description && (
          <p className="text-sm whitespace-pre-wrap text-muted-foreground">
            <HashtagText text={task.description} />
          </p>
        )}
        <div className="flex items-center gap-2">
          {isDone ? (
            <Badge variant="secondary">Selesai</Badge>
          ) : (
            <Badge variant="outline">Belum selesai</Badge>
          )}
          {dueLabel && !isDone && (
            <span className="text-xs text-muted-foreground">Tenggat: {dueLabel}</span>
          )}
          {reminderLabel && (
            <Badge variant="outline" className="gap-1 py-0 pr-0.5 text-xs">
              <Bell className="size-3" />
              {reminderLabel}
              <button
                type="button"
                onClick={() => onRemoveReminder(task.id)}
                aria-label="Hapus pengingat"
                className="rounded-sm p-0.5 hover:bg-muted"
              >
                <X className="size-3" />
              </button>
            </Badge>
          )}
          {repeat && (
            <Badge variant="outline" className="gap-1 text-xs">
              <Repeat className="size-3" />
              {repeat}
            </Badge>
          )}
        </div>
      </div>
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Edit tugas"
          onClick={() => onEdit(task)}
        >
          <Pencil className="size-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Hapus tugas"
          onClick={() => onDelete(task)}
        >
          <Trash2 className="size-4" />
        </Button>
      </div>
    </li>
  );
}
