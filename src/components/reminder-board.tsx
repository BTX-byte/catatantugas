"use client";

import { useEffect, useState } from "react";
import { ReminderItem } from "@/components/reminder-item";
import type { Reminder } from "@/types/reminder";

export function ReminderBoard() {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch("/api/reminders");
        if (!response.ok) {
          throw new Error("Gagal memuat pengingat.");
        }
        const data: Reminder[] = await response.json();
        if (!cancelled) setReminders(data);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Gagal memuat pengingat.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleDelete(id: string) {
    setError(null);
    try {
      const response = await fetch(`/api/reminders/${id}`, { method: "DELETE" });
      if (!response.ok && response.status !== 204) {
        throw new Error("Gagal menghapus pengingat.");
      }
      setReminders((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus pengingat.");
    }
  }

  if (loading) {
    return <p className="text-sm text-muted-foreground">Memuat pengingat...</p>;
  }

  const now = new Date();
  const sorted = [...reminders].sort(
    (a, b) => new Date(a.remindAt).getTime() - new Date(b.remindAt).getTime()
  );
  const akanDatang = sorted.filter((r) => new Date(r.remindAt) >= now);
  const sudahLewat = sorted.filter((r) => new Date(r.remindAt) < now);

  return (
    <>
      {error && (
        <p className="mb-4 rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-muted-foreground">
          Akan datang ({akanDatang.length})
        </h2>
        {akanDatang.length > 0 ? (
          <ul className="space-y-2">
            {akanDatang.map((reminder) => (
              <ReminderItem
                key={reminder.id}
                reminder={reminder}
                onDelete={handleDelete}
              />
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            Tidak ada pengingat yang akan datang.
          </p>
        )}
      </section>

      <section className="mt-6 space-y-3">
        <h2 className="text-sm font-medium text-muted-foreground">
          Sudah lewat ({sudahLewat.length})
        </h2>
        {sudahLewat.length > 0 ? (
          <ul className="space-y-2">
            {sudahLewat.map((reminder) => (
              <ReminderItem
                key={reminder.id}
                reminder={reminder}
                onDelete={handleDelete}
              />
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            Tidak ada pengingat yang terlewat.
          </p>
        )}
      </section>
    </>
  );
}
