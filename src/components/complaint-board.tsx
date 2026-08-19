"use client";

import { useEffect, useMemo, useState } from "react";
import { ComplaintItem } from "@/components/complaint-item";
import { NewComplaintDialog, type NewComplaintInput } from "@/components/new-complaint-dialog";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import type { Complaint } from "@/types/complaint";

export function ComplaintBoard() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch("/api/complaints");
        if (!response.ok) throw new Error("Gagal memuat keluhan.");
        const data: Complaint[] = await response.json();
        if (!cancelled) setComplaints(data);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Gagal memuat keluhan.");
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

  async function handleCreate(input: NewComplaintInput) {
    const response = await fetch("/api/complaints", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!response.ok) {
      const body = await response.json().catch(() => null);
      throw new Error(body?.error ?? "Gagal menyimpan keluhan.");
    }
    const newComplaint: Complaint = await response.json();
    setComplaints((prev) => [newComplaint, ...prev]);
  }

  const filtered = useMemo(() => {
    const sorted = [...complaints].sort(
      (a, b) =>
        new Date(b.incidentDate).getTime() - new Date(a.incidentDate).getTime()
    );

    const keyword = query.trim().toLowerCase();
    if (!keyword) return sorted;

    return sorted.filter((complaint) =>
      [complaint.title, complaint.description]
        .filter(Boolean)
        .some((field) => field!.toLowerCase().includes(keyword))
    );
  }, [complaints, query]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari keluhan..."
            aria-label="Cari keluhan"
            className="pl-9"
          />
        </div>
        <NewComplaintDialog onCreate={handleCreate} />
      </div>

      {error && (
        <p className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-muted-foreground">Memuat keluhan...</p>
      ) : complaints.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Belum ada keluhan yang dicatat.
        </p>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Tidak ada keluhan yang cocok.
        </p>
      ) : (
        <div className="space-y-2">
          {filtered.map((complaint) => (
            <ComplaintItem key={complaint.id} complaint={complaint} />
          ))}
        </div>
      )}
    </div>
  );
}
