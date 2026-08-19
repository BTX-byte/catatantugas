import type { Activity, ActivityAction } from "@/types/activity";
import {
  CheckCircle2,
  FilePlus2,
  Pencil,
  Trash2,
  type LucideIcon,
} from "lucide-react";

const actionIcon: Record<ActivityAction, LucideIcon> = {
  created: FilePlus2,
  updated: Pencil,
  completed: CheckCircle2,
  deleted: Trash2,
};

function formatTimestamp(iso: string) {
  return new Date(iso).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function ActivityItem({ activity }: { activity: Activity }) {
  const Icon = actionIcon[activity.action];

  return (
    <li className="flex items-start gap-3 rounded-lg border p-3">
      <div className="mt-0.5 rounded-full bg-muted p-2">
        <Icon className="size-4 text-muted-foreground" />
      </div>
      <div className="flex-1 space-y-0.5">
        <p className="text-sm">{activity.description}</p>
        <p className="text-xs text-muted-foreground">
          {formatTimestamp(activity.createdAt)}
        </p>
      </div>
    </li>
  );
}
