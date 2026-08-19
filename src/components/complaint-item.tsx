import Link from "next/link";
import { ComplaintStatusBadge } from "@/components/complaint-status-badge";
import { Card, CardContent } from "@/components/ui/card";
import type { Complaint } from "@/types/complaint";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function ComplaintItem({ complaint }: { complaint: Complaint }) {
  return (
    <Link href={`/keluhan/${complaint.id}`}>
      <Card className="transition-colors hover:bg-muted/50">
        <CardContent className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium">{complaint.title}</p>
            <ComplaintStatusBadge status={complaint.status} />
          </div>
          {complaint.description && (
            <p className="line-clamp-2 text-sm text-muted-foreground">
              {complaint.description}
            </p>
          )}
          <p className="text-xs text-muted-foreground">
            Tanggal kejadian: {formatDate(complaint.incidentDate)}
          </p>
        </CardContent>
      </Card>
    </Link>
  );
}
