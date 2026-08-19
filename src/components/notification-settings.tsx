"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

const notificationTypes = [
  {
    key: "taskReminders",
    label: "Pengingat Tugas",
    description: "Notifikasi saat waktu pengingat tugas tiba.",
  },
  {
    key: "meetingReminders",
    label: "Pengingat Meeting",
    description: "Notifikasi untuk jadwal meeting yang akan datang.",
  },
  {
    key: "complaintUpdatesEnabled",
    label: "Pembaruan Keluhan",
    description: "Notifikasi saat status keluhan berubah.",
  },
] as const;

type NotificationKey = (typeof notificationTypes)[number]["key"];
type Preferences = Record<NotificationKey, boolean>;

const defaultPreferences: Preferences = {
  taskReminders: true,
  meetingReminders: true,
  complaintUpdatesEnabled: false,
};

export function NotificationSettings() {
  const [preferences, setPreferences] = useState<Preferences>(defaultPreferences);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch("/api/notification-preferences");
        if (!response.ok) throw new Error("Gagal memuat preferensi notifikasi.");
        const data = await response.json();
        if (!cancelled) {
          setPreferences({
            taskReminders: data.taskReminders,
            meetingReminders: data.meetingReminders,
            complaintUpdatesEnabled: data.complaintUpdatesEnabled,
          });
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Gagal memuat preferensi notifikasi."
          );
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

  async function handleToggle(key: NotificationKey, checked: boolean) {
    const next = { ...preferences, [key]: checked };
    setPreferences(next);
    setError(null);
    try {
      const response = await fetch("/api/notification-preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });
      if (!response.ok) throw new Error("Gagal menyimpan preferensi notifikasi.");
    } catch (err) {
      setPreferences(preferences);
      setError(
        err instanceof Error ? err.message : "Gagal menyimpan preferensi notifikasi."
      );
      toast.error("Gagal menyimpan preferensi notifikasi");
    }
  }

  if (loading) {
    return (
      <p className="text-sm text-muted-foreground">Memuat preferensi notifikasi...</p>
    );
  }

  return (
    <div className="space-y-1">
      {error && (
        <p className="mb-2 rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}
      {notificationTypes.map((type, index) => (
        <div key={type.key}>
          <div className="flex items-center justify-between gap-4 py-3">
            <div className="space-y-0.5">
              <Label htmlFor={`notif-${type.key}`}>{type.label}</Label>
              <p className="text-sm text-muted-foreground">{type.description}</p>
            </div>
            <Switch
              id={`notif-${type.key}`}
              checked={preferences[type.key]}
              onCheckedChange={(checked) => handleToggle(type.key, checked)}
            />
          </div>
          {index < notificationTypes.length - 1 && <Separator />}
        </div>
      ))}
    </div>
  );
}
