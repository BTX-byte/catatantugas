import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, or, like } from "drizzle-orm";
import { db } from "@/db";
import { meetings } from "@/db/schema";
import { logActivity } from "@/lib/activity-log";
import { requireSession } from "@/lib/require-session";

export async function GET(request: NextRequest) {
  const { session, unauthorized } = await requireSession();
  if (unauthorized) return unauthorized;

  const q = request.nextUrl.searchParams.get("q")?.trim();

  const searchCondition = q
    ? or(
        like(meetings.title, `%${q}%`),
        like(meetings.agenda, `%${q}%`),
        like(meetings.notes, `%${q}%`),
        like(meetings.decisions, `%${q}%`)
      )
    : undefined;

  const allMeetings = await db
    .select()
    .from(meetings)
    .where(
      searchCondition
        ? and(eq(meetings.userId, session.user.id), searchCondition)
        : eq(meetings.userId, session.user.id)
    )
    .orderBy(desc(meetings.meetingDate));

  return NextResponse.json(allMeetings);
}

export async function POST(request: NextRequest) {
  const { session, unauthorized } = await requireSession();
  if (unauthorized) return unauthorized;

  const body = await request.json().catch(() => null);

  if (!body || typeof body.title !== "string" || !body.title.trim()) {
    return NextResponse.json(
      { error: "Judul catatan meeting wajib diisi." },
      { status: 400 }
    );
  }

  const [newMeeting] = await db
    .insert(meetings)
    .values({
      userId: session.user.id,
      title: body.title.trim(),
      meetingDate: body.meetingDate ? new Date(body.meetingDate) : new Date(),
      agenda:
        typeof body.agenda === "string" && body.agenda.trim()
          ? body.agenda.trim()
          : null,
      notes:
        typeof body.notes === "string" && body.notes.trim()
          ? body.notes.trim()
          : null,
      decisions:
        typeof body.decisions === "string" && body.decisions.trim()
          ? body.decisions.trim()
          : null,
    })
    .returning();

  await logActivity({
    userId: session.user.id,
    action: "created",
    entityType: "meeting",
    entityId: newMeeting.id,
    description: `Catatan meeting "${newMeeting.title}" dibuat`,
  });

  return NextResponse.json(newMeeting, { status: 201 });
}
