import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import {
  activityLogs,
  complaints,
  complaintUpdates,
  meetingActionItems,
  meetings,
  notificationPreferences,
  reminders,
  tasks,
  user,
} from "@/db/schema";
import { requireSession } from "@/lib/require-session";

export async function GET() {
  const { session, unauthorized } = await requireSession();
  if (unauthorized) return unauthorized;

  const userId = session.user.id;

  const [profile] = await db
    .select({ id: user.id, name: user.name, email: user.email })
    .from(user)
    .where(eq(user.id, userId));

  const [preferences] = await db
    .select()
    .from(notificationPreferences)
    .where(eq(notificationPreferences.userId, userId));

  const [
    allTasks,
    allReminders,
    allMeetings,
    allMeetingActionItems,
    allComplaints,
    allComplaintUpdates,
    allActivityLogs,
  ] = await Promise.all([
    db.select().from(tasks).where(eq(tasks.userId, userId)),
    db.select().from(reminders).where(eq(reminders.userId, userId)),
    db.select().from(meetings).where(eq(meetings.userId, userId)),
    db
      .select()
      .from(meetingActionItems)
      .where(eq(meetingActionItems.userId, userId)),
    db.select().from(complaints).where(eq(complaints.userId, userId)),
    db
      .select()
      .from(complaintUpdates)
      .where(eq(complaintUpdates.userId, userId)),
    db.select().from(activityLogs).where(eq(activityLogs.userId, userId)),
  ]);

  const exportData = {
    exportedAt: new Date().toISOString(),
    profile,
    notificationPreferences: preferences ?? null,
    tasks: allTasks,
    reminders: allReminders,
    meetings: allMeetings,
    meetingActionItems: allMeetingActionItems,
    complaints: allComplaints,
    complaintUpdates: allComplaintUpdates,
    activityLogs: allActivityLogs,
  };

  const json = JSON.stringify(exportData, null, 2);
  const filename = `cadangan-data-${new Date().toISOString().slice(0, 10)}.json`;

  return new NextResponse(json, {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
