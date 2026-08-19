import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { notificationPreferences } from "@/db/schema";
import { requireSession } from "@/lib/require-session";

export async function GET() {
  const { session, unauthorized } = await requireSession();
  if (unauthorized) return unauthorized;

  const [existing] = await db
    .select()
    .from(notificationPreferences)
    .where(eq(notificationPreferences.userId, session.user.id));

  if (existing) {
    return NextResponse.json(existing);
  }

  const [created] = await db
    .insert(notificationPreferences)
    .values({ userId: session.user.id })
    .returning();

  return NextResponse.json(created);
}

export async function PUT(request: NextRequest) {
  const { session, unauthorized } = await requireSession();
  if (unauthorized) return unauthorized;

  const body = await request.json().catch(() => ({}));

  const values = {
    taskReminders:
      typeof body.taskReminders === "boolean" ? body.taskReminders : true,
    meetingReminders:
      typeof body.meetingReminders === "boolean" ? body.meetingReminders : true,
    complaintUpdatesEnabled:
      typeof body.complaintUpdatesEnabled === "boolean"
        ? body.complaintUpdatesEnabled
        : false,
  };

  const [existing] = await db
    .select()
    .from(notificationPreferences)
    .where(eq(notificationPreferences.userId, session.user.id));

  if (!existing) {
    const [created] = await db
      .insert(notificationPreferences)
      .values({ userId: session.user.id, ...values })
      .returning();
    return NextResponse.json(created);
  }

  const [updated] = await db
    .update(notificationPreferences)
    .set({ ...values, updatedAt: new Date() })
    .where(eq(notificationPreferences.userId, session.user.id))
    .returning();

  return NextResponse.json(updated);
}
