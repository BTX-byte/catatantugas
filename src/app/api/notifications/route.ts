import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { findDueReminders } from "@/lib/reminder-scheduler";
import { requireSession } from "@/lib/require-session";

export async function GET() {
  const { session, unauthorized } = await requireSession();
  if (unauthorized) return unauthorized;

  const due = await findDueReminders(session.user.id);

  for (const reminder of due) {
    const [existing] = await db
      .select()
      .from(notifications)
      .where(eq(notifications.reminderId, reminder.id));

    if (!existing) {
      await db.insert(notifications).values({
        userId: session.user.id,
        reminderId: reminder.id,
        taskId: reminder.taskId,
        message: reminder.taskTitle,
      });
    }
  }

  const active = await db
    .select()
    .from(notifications)
    .where(
      and(
        eq(notifications.userId, session.user.id),
        eq(notifications.dismissed, false)
      )
    );

  return NextResponse.json(active);
}
