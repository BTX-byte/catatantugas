import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { reminders, tasks } from "@/db/schema";
import { requireSession } from "@/lib/require-session";

const REPEAT_INTERVALS = ["none", "daily", "weekly", "monthly"] as const;

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, unauthorized } = await requireSession();
  if (unauthorized) return unauthorized;

  const { id: taskId } = await params;
  const body = await request.json().catch(() => null);

  if (!body || !body.remindAt || Number.isNaN(Date.parse(body.remindAt))) {
    return NextResponse.json(
      { error: "Waktu pengingat wajib diisi dengan tanggal yang valid." },
      { status: 400 }
    );
  }

  const repeatInterval = REPEAT_INTERVALS.includes(body.repeatInterval)
    ? body.repeatInterval
    : "none";

  const [task] = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.id, taskId), eq(tasks.userId, session.user.id)));
  if (!task) {
    return NextResponse.json({ error: "Tugas tidak ditemukan." }, { status: 404 });
  }

  await db.delete(reminders).where(eq(reminders.taskId, taskId));

  const [reminder] = await db
    .insert(reminders)
    .values({
      userId: session.user.id,
      taskId,
      remindAt: new Date(body.remindAt),
      repeatInterval,
    })
    .returning();

  return NextResponse.json(reminder, { status: 201 });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, unauthorized } = await requireSession();
  if (unauthorized) return unauthorized;

  const { id: taskId } = await params;

  const [task] = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.id, taskId), eq(tasks.userId, session.user.id)));
  if (!task) {
    return NextResponse.json({ error: "Tugas tidak ditemukan." }, { status: 404 });
  }

  await db.delete(reminders).where(eq(reminders.taskId, taskId));

  return new NextResponse(null, { status: 204 });
}
