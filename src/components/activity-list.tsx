"use client";

import { useEffect, useMemo, useState } from "react";
import { ActivityItem } from "@/components/activity-item";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Download, Search, X } from "lucide-react";
import type { Activity } from "@/types/activity";
import { triggerDownload } from "@/lib/trigger-download";

const PAGE_SIZE = 5;

type DatePreset = "all" | "today" | "7days" | "30days" | "custom";

const presetOptions: { value: DatePreset; label: string }[] = [
  { value: "all", label: "Semua tanggal" },
  { value: "today", label: "Hari Ini" },
  { value: "7days", label: "7 Hari Terakhir" },
  { value: "30days", label: "30 Hari Terakhir" },
  { value: "custom", label: "Kustom" },
];

function startOfDay(date: Date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfDay(date: Date) {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

export function ActivityList() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [preset, setPreset] = useState<DatePreset>("all");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(timeout);
  }, [query]);

  const dateRange = useMemo(() => {
    const now = new Date();
    if (preset === "today") {
      return { start: startOfDay(now), end: endOfDay(now) };
    }
    if (preset === "7days") {
      const start = startOfDay(now);
      start.setDate(start.getDate() - 6);
      return { start, end: endOfDay(now) };
    }
    if (preset === "30days") {
      const start = startOfDay(now);
      start.setDate(start.getDate() - 29);
      return { start, end: endOfDay(now) };
    }
    if (preset === "custom") {
      return {
        start: customStart ? startOfDay(new Date(customStart)) : null,
        end: customEnd ? endOfDay(new Date(customEnd)) : null,
      };
    }
    return { start: null, end: null };
  }, [preset, customStart, customEnd]);

  const filterParams = useMemo(() => {
    const params = new URLSearchParams();
    if (debouncedQuery) params.set("q", debouncedQuery);
    if (dateRange.start) params.set("from", dateRange.start.toISOString());
    if (dateRange.end) params.set("to", dateRange.end.toISOString());
    return params;
  }, [debouncedQuery, dateRange]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams(filterParams);
        params.set("limit", String(visibleCount));
        params.set("offset", "0");
        const response = await fetch(`/api/activity-logs?${params.toString()}`);
        if (!response.ok) {
          throw new Error("Gagal memuat aktivitas.");
        }
        const data = await response.json();
        if (!cancelled) {
          setActivities(data.items);
          setTotal(data.total);
          setHasMore(data.hasMore);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Gagal memuat aktivitas.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [filterParams, visibleCount]);

  function handlePresetChange(value: DatePreset) {
    setPreset(value);
    setVisibleCount(PAGE_SIZE);
  }

  function clearDateFilter() {
    setPreset("all");
    setCustomStart("");
    setCustomEnd("");
    setVisibleCount(PAGE_SIZE);
  }

  function handleExport() {
    const params = new URLSearchParams(filterParams);
    triggerDownload(`/api/activity-logs/export?${params.toString()}`);
  }

  const activePresetLabel = presetOptions.find((o) => o.value === preset)?.label;

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setVisibleCount(PAGE_SIZE);
          }}
          placeholder="Cari aktivitas..."
          aria-label="Cari aktivitas"
          className="pl-9"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={preset}
          onValueChange={(value) => handlePresetChange(value as DatePreset)}
        >
          <SelectTrigger className="w-auto" aria-label="Filter tanggal">
            <SelectValue>
              {(value: DatePreset) =>
                presetOptions.find((o) => o.value === value)?.label
              }
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {presetOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {preset === "custom" && (
          <>
            <Input
              type="date"
              value={customStart}
              onChange={(e) => {
                setCustomStart(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              aria-label="Tanggal mulai"
              className="w-auto"
            />
            <span className="text-xs text-muted-foreground">s/d</span>
            <Input
              type="date"
              value={customEnd}
              onChange={(e) => {
                setCustomEnd(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              aria-label="Tanggal selesai"
              className="w-auto"
            />
          </>
        )}

        {preset !== "all" && (
          <Badge variant="secondary" className="gap-1 py-1 pr-1">
            Filter: {activePresetLabel}
            <button
              type="button"
              onClick={clearDateFilter}
              aria-label="Hapus filter tanggal"
              className="rounded-sm p-0.5 hover:bg-muted-foreground/20"
            >
              <X className="size-3" />
            </button>
          </Badge>
        )}

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="ml-auto gap-1.5"
          disabled={total === 0}
          onClick={handleExport}
        >
          <Download className="size-4" />
          Ekspor
        </Button>
      </div>

      {error && (
        <p className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      {loading && activities.length === 0 ? (
        <p className="text-sm text-muted-foreground">Memuat aktivitas...</p>
      ) : total === 0 ? (
        <p className="text-sm text-muted-foreground">
          {query || preset !== "all"
            ? "Tidak ada aktivitas yang cocok."
            : "Belum ada aktivitas yang tercatat."}
        </p>
      ) : (
        <>
          <ul className="space-y-2">
            {activities.map((activity) => (
              <ActivityItem key={activity.id} activity={activity} />
            ))}
          </ul>
          {hasMore && (
            <div className="flex justify-center pt-2">
              <Button
                variant="outline"
                disabled={loading}
                onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
              >
                Muat lebih banyak
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
