import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import type { Meeting } from "@/types/meeting";

function formatMeetingDate(iso: string) {
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function MeetingItem({ meeting }: { meeting: Meeting }) {
  const summary = meeting.decisions || meeting.agenda || meeting.notes;

  return (
    <Link href={`/meeting/${meeting.id}`}>
      <Card className="transition-colors hover:bg-muted/50">
        <CardContent className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium">{meeting.title}</p>
            <span className="shrink-0 text-xs text-muted-foreground">
              {formatMeetingDate(meeting.meetingDate)}
            </span>
          </div>
          {summary && (
            <p className="line-clamp-2 text-sm text-muted-foreground">
              {summary}
            </p>
          )}
        </CardContent>
      </Card>
    </Link>
  );
}
