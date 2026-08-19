import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { meetingActionItems, meetings, tasks } from "@/db/schema";
import { logActivity } from "@/lib/activity-log";
import { requireSession } from "@/lib/require-session";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, unauthorized } = await requireSession();
  if (unauthorized) return unauthorized;

  const { id: meetingId } = await params;

  const items = await db
    .select()
    .from(meetingActionItems)
    .where(
      and(
        eq(meetingActionItems.meetingId, meetingId),
        eq(meetingActionItems.userId, session.user.id)
      )
    );

  return NextResponse.json(items);
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, unauthorized } = await requireSession();
  if (unauthorized) return unauthorized;

  const { id: meetingId } = await params;
  const body = await request.json().catch(() => null);

  if (!body || typeof body.description !== "string" || !body.description.trim()) {
    return NextResponse.json(
      { error: "Deskripsi tindak lanjut wajib diisi." },
      { status: 400 }
    );
  }

  const [meeting] = await db
    .select()
    .from(meetings)
    .where(and(eq(meetings.id, meetingId), eq(meetings.userId, session.user.id)));
  if (!meeting) {
    return NextResponse.json(
      { error: "Catatan meeting tidak ditemukan." },
      { status: 404 }
    );
  }

  const description = body.description.trim();
  const dueDate = body.dueDate ? new Date(body.dueDate) : null;

  const [linkedTask] = await db
    .insert(tasks)
    .values({
      userId: session.user.id,
      title: description,
      dueDate,
    })
    .returning();

  await logActivity({
    userId: session.user.id,
    action: "created",
    entityType: "task",
    entityId: linkedTask.id,
    description: `Tugas "${linkedTask.title}" ditambahkan`,
  });

  const [actionItem] = await db
    .insert(meetingActionItems)
    .values({
      userId: session.user.id,
      meetingId,
      taskId: linkedTask.id,
      description,
      dueDate,
    })
    .returning();

  return NextResponse.json(actionItem, { status: 201 });
}
