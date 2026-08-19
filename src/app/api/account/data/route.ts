import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import {
  activityLogs,
  complaintUpdates,
  complaints,
  meetingActionItems,
  meetings,
  notifications,
  reminders,
  tasks,
} from "@/db/schema";
import { requireSession } from "@/lib/require-session";

export async function DELETE() {
  const { session, unauthorized } = await requireSession();
  if (unauthorized) return unauthorized;

  const userId = session.user.id;

  await db.delete(complaintUpdates).where(eq(complaintUpdates.userId, userId));
  await db.delete(complaints).where(eq(complaints.userId, userId));
  await db
    .delete(meetingActionItems)
    .where(eq(meetingActionItems.userId, userId));
  await db.delete(meetings).where(eq(meetings.userId, userId));
  await db.delete(notifications).where(eq(notifications.userId, userId));
  await db.delete(reminders).where(eq(reminders.userId, userId));
  await db.delete(tasks).where(eq(tasks.userId, userId));
  await db.delete(activityLogs).where(eq(activityLogs.userId, userId));

  return NextResponse.json({
    success: true,
    message: "Semua data berhasil dihapus. Akun tetap bisa digunakan.",
  });
}
