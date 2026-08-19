"use client";

import { useEffect, useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { MeetingItem } from "@/components/meeting-item";
import { NewMeetingDialog, type NewMeetingInput } from "@/components/new-meeting-dialog";
import { Search } from "lucide-react";
import type { Meeting } from "@/types/meeting";

export function MeetingBoard() {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch("/api/meetings");
        if (!response.ok) throw new Error("Gagal memuat catatan meeting.");
        const data: Meeting[] = await response.json();
        if (!cancelled) setMeetings(data);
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
  }, []);

  async function handleCreate(input: NewMeetingInput) {
    const response = await fetch("/api/meetings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!response.ok) {
      const body = await response.json().catch(() => null);
      throw new Error(body?.error ?? "Gagal menyimpan catatan meeting.");
    }
    const newMeeting: Meeting = await response.json();
    setMeetings((prev) => [newMeeting, ...prev]);
  }

  const filtered = useMemo(() => {
    const sorted = [...meetings].sort(
      (a, b) =>
        new Date(b.meetingDate).getTime() - new Date(a.meetingDate).getTime()
    );

    const keyword = query.trim().toLowerCase();
    if (!keyword) return sorted;

    return sorted.filter((meeting) =>
      [meeting.title, meeting.agenda, meeting.notes, meeting.decisions]
        .filter(Boolean)
        .some((field) => field!.toLowerCase().includes(keyword))
    );
  }, [meetings, query]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari catatan meeting..."
            aria-label="Cari catatan meeting"
            className="pl-9"
          />
        </div>
        <NewMeetingDialog onCreate={handleCreate} />
      </div>

      {error && (
        <p className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-muted-foreground">Memuat catatan meeting...</p>
      ) : meetings.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Belum ada catatan meeting.
        </p>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Tidak ada catatan ditemukan.
        </p>
      ) : (
        <div className="space-y-2">
          {filtered.map((meeting) => (
            <MeetingItem key={meeting.id} meeting={meeting} />
          ))}
        </div>
      )}
    </div>
  );
}
