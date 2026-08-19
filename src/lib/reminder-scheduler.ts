import { and, eq, lte } from "drizzle-orm";
import { db } from "@/db";
import { reminders, tasks, type Reminder } from "@/db/schema";

export async function findDueReminders(userId: string, now: Date = new Date()) {
  return db
    .select({
      id: reminders.id,
      taskId: reminders.taskId,
      taskTitle: tasks.title,
      remindAt: reminders.remindAt,
      repeatInterval: reminders.repeatInterval,
    })
    .from(reminders)
    .innerJoin(tasks, eq(reminders.taskId, tasks.id))
    .where(and(eq(reminders.userId, userId), lte(reminders.remindAt, now)));
}

function stepForward(date: Date, interval: Reminder["repeatInterval"]) {
  const next = new Date(date);
  if (interval === "daily") next.setDate(next.getDate() + 1);
  else if (interval === "weekly") next.setDate(next.getDate() + 7);
  else if (interval === "monthly") next.setMonth(next.getMonth() + 1);
  return next;
}

export function advanceRemindAt(
  remindAt: Date,
  interval: Reminder["repeatInterval"],
  now: Date = new Date()
) {
  if (interval === "none") return remindAt;

  let next = stepForward(remindAt, interval);
  while (next <= now) {
    next = stepForward(next, interval);
  }
  return next;
}
