"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ComplaintStatusBadge } from "@/components/complaint-status-badge";
import { extractHashtags, matchesSearch } from "@/lib/hashtags";
import type { Task } from "@/types/task";
import type { Meeting } from "@/types/meeting";
import type { Complaint } from "@/types/complaint";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function SearchBoard({ initialQuery = "" }: { initialQuery?: string }) {
  const [query, setQuery] = useState(initialQuery);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [taskRes, meetingRes, complaintRes] = await Promise.all([
          fetch("/api/tasks"),
          fetch("/api/meetings"),
          fetch("/api/complaints"),
        ]);
        if (!taskRes.ok || !meetingRes.ok || !complaintRes.ok) {
          throw new Error("Gagal memuat data untuk pencarian.");
        }
        const [taskData, meetingData, complaintData] = await Promise.all([
          taskRes.json(),
          meetingRes.json(),
          complaintRes.json(),
        ]);
        if (!cancelled) {
          setTasks(taskData);
          setMeetings(meetingData);
          setComplaints(complaintData);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Gagal memuat data untuk pencarian.");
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

  const allTags = useMemo(() => {
    const set = new Set<string>();
    tasks.forEach((t) => extractHashtags(t.title, t.description).forEach((tag) => set.add(tag)));
    meetings.forEach((m) =>
      extractHashtags(m.title, m.agenda, m.notes, m.decisions).forEach((tag) => set.add(tag))
    );
    complaints.forEach((c) =>
      extractHashtags(c.title, c.description).forEach((tag) => set.add(tag))
    );
    return Array.from(set).sort();
  }, [tasks, meetings, complaints]);

  const trimmed = query.trim();

  const matchedTasks = useMemo(
    () => (trimmed ? tasks.filter((t) => matchesSearch(trimmed, t.title, t.description)) : []),
    [tasks, trimmed]
  );
  const matchedMeetings = useMemo(
    () =>
      trimmed
        ? meetings.filter((m) =>
            matchesSearch(trimmed, m.title, m.agenda, m.notes, m.decisions)
          )
        : [],
    [meetings, trimmed]
  );
  const matchedComplaints = useMemo(
    () =>
      trimmed
        ? complaints.filter((c) => matchesSearch(trimmed, c.title, c.description))
        : [],
    [complaints, trimmed]
  );

  const totalMatches = matchedTasks.length + matchedMeetings.length + matchedComplaints.length;

  return (
    <div className="space-y-6">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari #tag atau kata kunci di tugas, meeting, keluhan..."
          aria-label="Cari"
          className="pl-9"
        />
      </div>

      {error && (
        <p className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-muted-foreground">Memuat data...</p>
      ) : !trimmed ? (
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted-foreground">
            Tag yang pernah dipakai
          </p>
          {allTags.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {allTags.map((tag) => (
                <button key={tag} type="button" onClick={() => setQuery(tag)}>
                  <Badge variant="outline" className="cursor-pointer hover:bg-accent">
                    {tag}
                  </Badge>
                </button>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Belum ada #tag. Ketik #tag di judul atau deskripsi tugas, meeting, atau
              keluhan untuk mulai menandainya.
            </p>
          )}
        </div>
      ) : totalMatches === 0 ? (
        <p className="text-sm text-muted-foreground">
          Tidak ada hasil untuk &ldquo;{trimmed}&rdquo;.
        </p>
      ) : (
        <div className="space-y-6">
          {matchedTasks.length > 0 && (
            <section className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">
                Tugas ({matchedTasks.length})
              </p>
              <div className="space-y-2">
                {matchedTasks.map((task) => (
                  <Link key={task.id} href="/">
                    <Card className="transition-colors hover:bg-muted/50">
                      <CardContent className="space-y-1">
                        <p className="text-sm font-medium">{task.title}</p>
                        {task.description && (
                          <p className="line-clamp-2 text-sm text-muted-foreground">
                            {task.description}
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {matchedMeetings.length > 0 && (
            <section className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">
                Meeting ({matchedMeetings.length})
              </p>
              <div className="space-y-2">
                {matchedMeetings.map((meeting) => (
                  <Link key={meeting.id} href={`/meeting/${meeting.id}`}>
                    <Card className="transition-colors hover:bg-muted/50">
                      <CardContent className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-medium">{meeting.title}</p>
                          <span className="shrink-0 text-xs text-muted-foreground">
                            {formatDate(meeting.meetingDate)}
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {matchedComplaints.length > 0 && (
            <section className="space-y-2">
              <p className="text-sm font-medium text-muted-foreground">
                Keluhan ({matchedComplaints.length})
              </p>
              <div className="space-y-2">
                {matchedComplaints.map((complaint) => (
                  <Link key={complaint.id} href={`/keluhan/${complaint.id}`}>
                    <Card className="transition-colors hover:bg-muted/50">
                      <CardContent className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-medium">{complaint.title}</p>
                          <ComplaintStatusBadge status={complaint.status} />
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
