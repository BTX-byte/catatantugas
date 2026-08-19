import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Reminder } from "@/types/reminder";
import { Bell, Pencil, Repeat, Trash2 } from "lucide-react";

const repeatLabel: Record<Reminder["repeatInterval"], string | null> = {
  none: null,
  daily: "Setiap hari",
  weekly: "Setiap minggu",
  monthly: "Setiap bulan",
};

function formatRemindAt(remindAt: string) {
  return new Date(remindAt).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function ReminderItem({
  reminder,
  onDelete,
}: {
  reminder: Reminder;
  onDelete: (id: string) => void;
}) {
  const isPast = new Date(reminder.remindAt) < new Date();
  const repeat = repeatLabel[reminder.repeatInterval];

  return (
    <li className="flex items-start gap-3 rounded-lg border p-3">
      <div className="mt-1 rounded-full bg-muted p-2">
        <Bell className="size-4 text-muted-foreground" />
      </div>
      <div className="flex-1 space-y-1">
        <p className="text-sm font-medium">{reminder.taskTitle}</p>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={isPast ? "outline" : "secondary"}>
            {formatRemindAt(reminder.remindAt)}
          </Badge>
          {repeat && (
            <Badge variant="outline" className="gap-1">
              <Repeat className="size-3" />
              {repeat}
            </Badge>
          )}
          {isPast && (
            <span className="text-xs text-muted-foreground">Sudah lewat</span>
          )}
        </div>
      </div>
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="icon" aria-label="Edit pengingat">
          <Pencil className="size-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Hapus pengingat"
          onClick={() => onDelete(reminder.id)}
        >
          <Trash2 className="size-4" />
        </Button>
      </div>
    </li>
  );
}
