import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { reminders, tasks } from "@/db/schema";
import { requireSession } from "@/lib/require-session";

export async function GET() {
  const { session, unauthorized } = await requireSession();
  if (unauthorized) return unauthorized;

  const rows = await db
    .select({
      id: reminders.id,
      taskId: reminders.taskId,
      taskTitle: tasks.title,
      remindAt: reminders.remindAt,
      repeatInterval: reminders.repeatInterval,
      createdAt: reminders.createdAt,
    })
    .from(reminders)
    .innerJoin(tasks, eq(reminders.taskId, tasks.id))
    .where(eq(reminders.userId, session.user.id))
    .orderBy(asc(reminders.remindAt));

  return NextResponse.json(rows);
}
