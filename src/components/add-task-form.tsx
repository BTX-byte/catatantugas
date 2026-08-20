"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Bell } from "lucide-react";
import type { RepeatInterval } from "@/types/task";

const repeatOptions: { value: RepeatInterval; label: string }[] = [
  { value: "none", label: "Tidak berulang" },
  { value: "daily", label: "Setiap hari" },
  { value: "weekly", label: "Setiap minggu" },
  { value: "monthly", label: "Setiap bulan" },
];

export function AddTaskForm({
  onAdd,
}: {
  onAdd: (input: {
    title: string;
    description?: string;
    reminderAt?: string;
    repeatInterval?: RepeatInterval;
  }) => void;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [showReminder, setShowReminder] = useState(false);
  const [reminderAt, setReminderAt] = useState("");
  const [repeatInterval, setRepeatInterval] = useState<RepeatInterval>("none");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    const hasReminder = showReminder && !!reminderAt;
    onAdd({
      title: trimmed,
      description: description.trim() || undefined,
      reminderAt: hasReminder ? new Date(reminderAt).toISOString() : undefined,
      repeatInterval:
        hasReminder && repeatInterval !== "none" ? repeatInterval : undefined,
    });
    setTitle("");
    setDescription("");
    setReminderAt("");
    setRepeatInterval("none");
    setShowReminder(false);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <div className="flex items-center gap-2">
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Tulis tugas baru..."
          aria-label="Judul tugas baru"
        />
        <Button
          type="button"
          variant={showReminder ? "default" : "outline"}
          size="icon"
          aria-label="Atur pengingat"
          onClick={() => setShowReminder((v) => !v)}
        >
          <Bell className="size-4" />
        </Button>
        <Button type="submit" disabled={!title.trim()}>
          Tambah
        </Button>
      </div>
      <Textarea
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="Tambahkan catatan atau to-do list untuk tugas ini... (opsional)"
        aria-label="Deskripsi tugas"
        className="min-h-24"
      />
      {showReminder && (
        <div className="flex flex-wrap items-center gap-2 pl-1">
          <Input
            type="datetime-local"
            value={reminderAt}
            onChange={(e) => setReminderAt(e.target.value)}
            aria-label="Waktu pengingat"
            className="w-auto"
          />
          <Select
            value={repeatInterval}
            onValueChange={(value) => setRepeatInterval(value as RepeatInterval)}
          >
            <SelectTrigger className="w-auto" aria-label="Pengulangan pengingat">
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
          <span className="text-xs text-muted-foreground">
            Ingatkan saya pada waktu ini
          </span>
        </div>
      )}
    </form>
  );
}
