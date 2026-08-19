import { Badge } from "@/components/ui/badge";
import type { ComplaintStatus } from "@/types/complaint";
import { cn } from "@/lib/utils";

const statusConfig: Record<ComplaintStatus, { label: string; className: string }> = {
  baru: {
    label: "Baru",
    className:
      "bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
  },
  diproses: {
    label: "Diproses",
    className:
      "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  },
  selesai: {
    label: "Selesai",
    className:
      "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300",
  },
};

export function ComplaintStatusBadge({
  status,
  className,
}: {
  status: ComplaintStatus;
  className?: string;
}) {
  const config = statusConfig[status];
  return (
    <Badge variant="outline" className={cn(config.className, "border-transparent", className)}>
      {config.label}
    </Badge>
  );
}
