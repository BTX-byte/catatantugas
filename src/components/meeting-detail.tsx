"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MeetingFollowUps } from "@/components/meeting-follow-ups";
import { ChecklistView } from "@/components/checklist-view";
import { HashtagText } from "@/components/hashtag-text";
import { EditMeetingDialog } from "@/components/edit-meeting-dialog";
import type { NewMeetingInput } from "@/components/meeting-form";
import type { Meeting } from "@/types/meeting";

function formatMeetingDate(iso: string) {
  return new Date(iso).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function MeetingDetail({ id }: { id: string }) {
  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      setNotFound(false);
      try {
        const response = await fetch(`/api/meetings/${id}`);
        if (response.status === 404) {
          if (!cancelled) setNotFound(true);
          return;
        }
        if (!response.ok) throw new Error("Gagal memuat catatan meeting.");
        const data: Meeting = await response.json();
        if (!cancelled) setMeeting(data);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Gagal memuat catatan meeting.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  async function handleToggleNotes(nextNotes: string) {
    if (!meeting) return;
    const previous = meeting;
    setMeeting({ ...meeting, notes: nextNotes });
    try {
      const response = await fetch(`/api/meetings/${meeting.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: meeting.title,
          meetingDate: meeting.meetingDate,
          agenda: meeting.agenda,
          notes: nextNotes,
          decisions: meeting.decisions,
        }),
      });
      if (!response.ok) throw new Error();
      const updated: Meeting = await response.json();
      setMeeting(updated);
    } catch {
      setMeeting(previous);
    }
  }

  async function handleEditMeeting(input: NewMeetingInput) {
    if (!meeting) return;
    const response = await fetch(`/api/meetings/${meeting.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!response.ok) {
      const body = await response.json().catch(() => null);
      throw new Error(body?.error ?? "Gagal menyimpan perubahan.");
    }
    const updated: Meeting = await response.json();
    setMeeting(updated);
  }

  const backLink = (
    <Link
      href="/meeting"
      className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
    >
      <ArrowLeft className="size-4" />
      Kembali ke Catatan Meeting
    </Link>
  );

  if (loading) {
    return (
      <div className="flex flex-1 justify-center bg-zinc-50 dark:bg-black">
        <main className="w-full max-w-2xl space-y-6 px-4 py-10 sm:px-6">
          {backLink}
          <p className="text-sm text-muted-foreground">Memuat catatan meeting...</p>
        </main>
      </div>
    );
  }

  if (notFound || (!meeting && !error)) {
    return (
      <div className="flex flex-1 justify-center bg-zinc-50 dark:bg-black">
        <main className="w-full max-w-2xl space-y-6 px-4 py-10 sm:px-6">
          {backLink}
          <p className="text-sm text-muted-foreground">
            Catatan meeting tidak ditemukan.
          </p>
        </main>
      </div>
    );
  }

  if (error || !meeting) {
    return (
      <div className="flex flex-1 justify-center bg-zinc-50 dark:bg-black">
        <main className="w-full max-w-2xl space-y-6 px-4 py-10 sm:px-6">
          {backLink}
          <p className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        </main>
      </div>
    );
  }

  return (
    <div className="flex flex-1 justify-center bg-zinc-50 dark:bg-black">
      <main className="w-full max-w-2xl space-y-6 px-4 py-10 sm:px-6">
        {backLink}

        <header className="space-y-1">
          <div className="flex items-center gap-1">
            <h1 className="text-2xl font-semibold tracking-tight">
              <HashtagText text={meeting.title} />
            </h1>
            <EditMeetingDialog meeting={meeting} onSave={handleEditMeeting} />
          </div>
          <p className="text-sm text-muted-foreground">
            {formatMeetingDate(meeting.meetingDate)}
          </p>
        </header>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">
              Agenda
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm whitespace-pre-wrap">
              {meeting.agenda ? <HashtagText text={meeting.agenda} /> : "Tidak ada agenda."}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">
              Poin Penting
            </CardTitle>
          </CardHeader>
          <CardContent>
            {meeting.notes ? (
              <ChecklistView value={meeting.notes} onToggle={handleToggleNotes} />
            ) : (
              <p className="text-sm text-muted-foreground">Tidak ada catatan.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">
              Keputusan
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm whitespace-pre-wrap">
              {meeting.decisions ? (
                <HashtagText text={meeting.decisions} />
              ) : (
                "Belum ada keputusan yang dicatat."
              )}
            </p>
          </CardContent>
        </Card>

        <MeetingFollowUps meetingId={meeting.id} />
      </main>
    </div>
  );
}
