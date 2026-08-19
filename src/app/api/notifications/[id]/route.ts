import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { notifications, reminders } from "@/db/schema";
import { advanceRemindAt } from "@/lib/reminder-scheduler";
import { requireSession } from "@/lib/require-session";

export async function PATCH(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, unauthorized } = await requireSession();
  if (unauthorized) return unauthorized;

  const { id } = await params;

  const [existing] = await db
    .select()
    .from(notifications)
    .where(and(eq(notifications.id, id), eq(notifications.userId, session.user.id)));
  if (!existing) {
    return NextResponse.json(
      { error: "Notifikasi tidak ditemukan." },
      { status: 404 }
    );
  }

  const [updated] = await db
    .update(notifications)
    .set({ dismissed: true })
    .where(eq(notifications.id, id))
    .returning();

  const [reminder] = await db
    .select()
    .from(reminders)
    .where(eq(reminders.id, existing.reminderId));

  if (reminder && reminder.repeatInterval !== "none") {
    const nextRemindAt = advanceRemindAt(reminder.remindAt, reminder.repeatInterval);
    await db
      .update(reminders)
      .set({ remindAt: nextRemindAt })
      .where(eq(reminders.id, reminder.id));

    await db.delete(notifications).where(eq(notifications.id, id));
  }

  return NextResponse.json(updated);
}
