"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CheckCircle2, Circle, Plus } from "lucide-react";
import type { MeetingActionItem } from "@/types/meeting";

function formatDueDate(iso?: string) {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function NewFollowUpDialog({
  onCreate,
}: {
  onCreate: (item: { description: string; dueDate?: string }) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      setDescription("");
      setDueDate("");
      setError("");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = description.trim();
    if (!trimmed) {
      setError("Deskripsi tindak lanjut wajib diisi.");
      return;
    }
    setSubmitting(true);
    try {
      await onCreate({
        description: trimmed,
        dueDate: dueDate ? new Date(dueDate).toISOString() : undefined,
      });
      handleOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan tindak lanjut.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          <Button variant="outline" size="sm" className="gap-1.5">
            <Plus className="size-4" />
            Tambah Tindak Lanjut
          </Button>
        }
      />
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Tindak Lanjut Baru</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="followup-description">Deskripsi</Label>
              <Input
                id="followup-description"
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  if (error) setError("");
                }}
                autoFocus
              />
              {error && <p className="text-sm text-destructive">{error}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="followup-due">Tanggal jatuh tempo</Label>
              <Input
                id="followup-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Menyimpan..." : "Simpan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function MeetingFollowUps({ meetingId }: { meetingId: string }) {
  const [items, setItems] = useState<MeetingActionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`/api/meetings/${meetingId}/action-items`);
        if (!response.ok) throw new Error("Gagal memuat tindak lanjut.");
        const data: MeetingActionItem[] = await response.json();
        if (!cancelled) setItems(data);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Gagal memuat tindak lanjut.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [meetingId]);

  async function handleCreate(input: { description: string; dueDate?: string }) {
    const response = await fetch(`/api/meetings/${meetingId}/action-items`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!response.ok) {
      const body = await response.json().catch(() => null);
      throw new Error(body?.error ?? "Gagal menyimpan tindak lanjut.");
    }
    const newItem: MeetingActionItem = await response.json();
    setItems((prev) => [...prev, newItem]);
  }

  async function handleToggle(id: string) {
    setError(null);
    try {
      const response = await fetch(`/api/meeting-action-items/${id}`, {
        method: "PATCH",
      });
      if (!response.ok) throw new Error("Gagal memperbarui tindak lanjut.");
      const updated: MeetingActionItem = await response.json();
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status: updated.status } : item))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memperbarui tindak lanjut.");
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <CardTitle className="text-sm text-muted-foreground">
          Tindak Lanjut
        </CardTitle>
        <NewFollowUpDialog onCreate={handleCreate} />
      </CardHeader>
      <CardContent className="space-y-3">
        {error && (
          <p className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}

        {loading ? (
          <p className="text-sm text-muted-foreground">Memuat tindak lanjut...</p>
        ) : items.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Belum ada tindak lanjut untuk meeting ini.
          </p>
        ) : (
          <ul className="space-y-2">
            {items.map((item) => {
              const isDone = item.status === "done";
              const dueLabel = formatDueDate(item.dueDate);
              return (
                <li
                  key={item.id}
                  className="flex items-start gap-2 rounded-lg border p-2.5"
                >
                  <button
                    type="button"
                    onClick={() => handleToggle(item.id)}
                    aria-label={isDone ? "Tandai belum selesai" : "Tandai selesai"}
                    className="mt-0.5 shrink-0"
                  >
                    {isDone ? (
                      <CheckCircle2 className="size-4 text-muted-foreground" />
                    ) : (
                      <Circle className="size-4 text-muted-foreground" />
                    )}
                  </button>
                  <div className="flex-1 space-y-1">
                    <p
                      className={
                        isDone
                          ? "text-sm line-through text-muted-foreground"
                          : "text-sm"
                      }
                    >
                      {item.description}
                    </p>
                    <div className="flex items-center gap-2">
                      <Badge variant={isDone ? "secondary" : "outline"}>
                        {isDone ? "Selesai" : "Belum selesai"}
                      </Badge>
                      {dueLabel && (
                        <span className="text-xs text-muted-foreground">
                          Jatuh tempo: {dueLabel}
                        </span>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
