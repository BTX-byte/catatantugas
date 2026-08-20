"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { ChecklistEditor } from "@/components/checklist-editor";
import { Plus } from "lucide-react";

export type NewMeetingInput = {
  title: string;
  meetingDate: string;
  agenda?: string;
  notes?: string;
  decisions?: string;
};

export function NewMeetingDialog({
  onCreate,
}: {
  onCreate: (input: NewMeetingInput) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [meetingDate, setMeetingDate] = useState("");
  const [agenda, setAgenda] = useState("");
  const [notes, setNotes] = useState("");
  const [decisions, setDecisions] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function resetForm() {
    setTitle("");
    setMeetingDate("");
    setAgenda("");
    setNotes("");
    setDecisions("");
    setError("");
  }

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) resetForm();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("Judul catatan meeting wajib diisi.");
      return;
    }

    setSubmitting(true);
    try {
      await onCreate({
        title: trimmedTitle,
        meetingDate: meetingDate
          ? new Date(meetingDate).toISOString()
          : new Date().toISOString(),
        agenda: agenda.trim() || undefined,
        notes: notes.trim() || undefined,
        decisions: decisions.trim() || undefined,
      });
      handleOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan catatan meeting.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          <Button className="gap-1.5">
            <Plus className="size-4" />
            Buat Catatan Baru
          </Button>
        }
      />
      <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Catatan Meeting Baru</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="meeting-title">Judul</Label>
              <Input
                id="meeting-title"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (error) setError("");
                }}
                autoFocus
              />
              {error && <p className="text-sm text-destructive">{error}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="meeting-date">Tanggal meeting</Label>
              <Input
                id="meeting-date"
                type="date"
                value={meetingDate}
                onChange={(e) => setMeetingDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="meeting-agenda">Agenda</Label>
              <Textarea
                id="meeting-agenda"
                value={agenda}
                onChange={(e) => setAgenda(e.target.value)}
                placeholder="Opsional"
                className="min-h-28"
              />
            </div>
            <div className="space-y-2">
              <Label>Poin penting</Label>
              <ChecklistEditor value={notes} onChange={setNotes} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="meeting-decisions">Keputusan</Label>
              <Textarea
                id="meeting-decisions"
                value={decisions}
                onChange={(e) => setDecisions(e.target.value)}
                placeholder="Opsional"
                className="min-h-28"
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
