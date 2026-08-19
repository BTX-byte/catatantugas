import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { reminders, tasks } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { logActivity } from "@/lib/activity-log";
import { requireSession } from "@/lib/require-session";

export async function GET() {
  const { session, unauthorized } = await requireSession();
  if (unauthorized) return unauthorized;

  const rows = await db
    .select({
      id: tasks.id,
      title: tasks.title,
      description: tasks.description,
      status: tasks.status,
      dueDate: tasks.dueDate,
      completedAt: tasks.completedAt,
      createdAt: tasks.createdAt,
      reminderAt: reminders.remindAt,
      repeatInterval: reminders.repeatInterval,
    })
    .from(tasks)
    .leftJoin(reminders, eq(reminders.taskId, tasks.id))
    .where(eq(tasks.userId, session.user.id))
    .orderBy(desc(tasks.createdAt));

  return NextResponse.json(rows);
}

export async function POST(request: NextRequest) {
  const { session, unauthorized } = await requireSession();
  if (unauthorized) return unauthorized;

  const body = await request.json().catch(() => null);

  if (!body || typeof body.title !== "string" || !body.title.trim()) {
    return NextResponse.json(
      { error: "Judul tugas wajib diisi." },
      { status: 400 }
    );
  }

  const [newTask] = await db
    .insert(tasks)
    .values({
      userId: session.user.id,
      title: body.title.trim(),
      description:
        typeof body.description === "string" && body.description.trim()
          ? body.description.trim()
          : null,
      dueDate: body.dueDate ? new Date(body.dueDate) : null,
    })
    .returning();

  await logActivity({
    userId: session.user.id,
    action: "created",
    entityType: "task",
    entityId: newTask.id,
    description: `Tugas "${newTask.title}" ditambahkan`,
  });

  return NextResponse.json(newTask, { status: 201 });
}
