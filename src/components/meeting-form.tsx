"use client";

import { useState } from "react";
import { DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { ChecklistEditor } from "@/components/checklist-editor";

export type NewMeetingInput = {
  title: string;
  meetingDate: string;
  agenda?: string;
  notes?: string;
  decisions?: string;
};

export type MeetingFormValues = {
  title: string;
  meetingDate: string;
  agenda: string;
  notes: string;
  decisions: string;
};

export function MeetingForm({
  heading,
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  heading: string;
  initial?: Partial<MeetingFormValues>;
  submitLabel: string;
  onSubmit: (input: NewMeetingInput) => Promise<void>;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [meetingDate, setMeetingDate] = useState(initial?.meetingDate ?? "");
  const [agenda, setAgenda] = useState(initial?.agenda ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [decisions, setDecisions] = useState(initial?.decisions ?? "");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("Judul catatan meeting wajib diisi.");
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        title: trimmedTitle,
        meetingDate: meetingDate
          ? new Date(meetingDate).toISOString()
          : new Date().toISOString(),
        agenda: agenda.trim() || undefined,
        notes: notes.trim() || undefined,
        decisions: decisions.trim() || undefined,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan catatan meeting.");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <DialogHeader>
        <DialogTitle>{heading}</DialogTitle>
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
        <Button type="button" variant="outline" onClick={onCancel}>
          Batal
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? "Menyimpan..." : submitLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}
