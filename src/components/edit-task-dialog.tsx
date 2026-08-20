"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { RepeatInterval, Task } from "@/types/task";

const repeatOptions: { value: RepeatInterval; label: string }[] = [
  { value: "none", label: "Tidak berulang" },
  { value: "daily", label: "Setiap hari" },
  { value: "weekly", label: "Setiap minggu" },
  { value: "monthly", label: "Setiap bulan" },
];

function toDatetimeLocalValue(iso?: string) {
  if (!iso) return "";
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export type EditTaskUpdates = {
  title: string;
  description?: string;
  reminderAt?: string;
  repeatInterval?: RepeatInterval;
};

function EditTaskForm({
  task,
  onCancel,
  onSave,
}: {
  task: Task;
  onCancel: () => void;
  onSave: (id: string, updates: EditTaskUpdates) => void;
}) {
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description ?? "");
  const [reminderAt, setReminderAt] = useState(
    toDatetimeLocalValue(task.reminderAt)
  );
  const [repeatInterval, setRepeatInterval] = useState<RepeatInterval>(
    task.repeatInterval ?? "none"
  );

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    const hasReminder = !!reminderAt;
    onSave(task.id, {
      title: trimmed,
      description: description.trim() || undefined,
      reminderAt: hasReminder ? new Date(reminderAt).toISOString() : undefined,
      repeatInterval:
        hasReminder && repeatInterval !== "none" ? repeatInterval : undefined,
    });
  }

  return (
    <form onSubmit={handleSubmit}>
      <DialogHeader>
        <DialogTitle>Edit Tugas</DialogTitle>
      </DialogHeader>
      <div className="space-y-4 py-4">
        <div className="space-y-2">
          <Label htmlFor="edit-title">Judul</Label>
          <Input
            id="edit-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            autoFocus
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="edit-description">Deskripsi</Label>
          <Textarea
            id="edit-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Opsional"
            className="min-h-32"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="edit-reminder">Waktu pengingat</Label>
          <Input
            id="edit-reminder"
            type="datetime-local"
            value={reminderAt}
            onChange={(e) => setReminderAt(e.target.value)}
          />
        </div>
        {reminderAt && (
          <div className="space-y-2">
            <Label htmlFor="edit-repeat">Pengulangan</Label>
            <Select
              value={repeatInterval}
              onValueChange={(value) =>
                setRepeatInterval(value as RepeatInterval)
              }
            >
              <SelectTrigger id="edit-repeat" className="w-full">
                <SelectValue>
                  {(value: RepeatInterval) =>
                    repeatOptions.find((option) => option.value === value)?.label
                  }
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {repeatOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Batal
        </Button>
        <Button type="submit" disabled={!title.trim()}>
          Simpan
        </Button>
      </DialogFooter>
    </form>
  );
}

export function EditTaskDialog({
  task,
  onOpenChange,
  onSave,
}: {
  task: Task | null;
  onOpenChange: (open: boolean) => void;
  onSave: (id: string, updates: EditTaskUpdates) => void;
}) {
  return (
    <Dialog open={!!task} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
        {task && (
          <EditTaskForm
            key={task.id}
            task={task}
            onCancel={() => onOpenChange(false)}
            onSave={(id, updates) => {
              onSave(id, updates);
              onOpenChange(false);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
