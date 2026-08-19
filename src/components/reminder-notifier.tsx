"use client";

import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { Bell } from "lucide-react";

const CHECK_INTERVAL_MS = 15_000;

type NotificationRow = {
  id: string;
  taskId: string;
  message: string;
  dismissed: boolean;
};

async function dismissNotification(id: string) {
  await fetch(`/api/notifications/${id}`, { method: "PATCH" });
}

export function ReminderNotifier() {
  const notifiedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    let cancelled = false;

    async function checkNotifications() {
      try {
        const response = await fetch("/api/notifications");
        if (!response.ok) return;
        const active: NotificationRow[] = await response.json();
        if (cancelled) return;

        for (const notification of active) {
          if (notifiedRef.current.has(notification.id)) continue;
          notifiedRef.current.add(notification.id);

          toast(notification.message, {
            id: notification.id,
            icon: <Bell className="size-4" />,
            description: "Waktunya sudah tiba untuk tugas ini.",
            duration: Infinity,
            onDismiss: () => dismissNotification(notification.id),
          });
        }
      } catch {
        // Diam-diam abaikan kegagalan polling notifikasi.
      }
    }

    checkNotifications();
    const interval = setInterval(checkNotifications, CHECK_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  return null;
}
