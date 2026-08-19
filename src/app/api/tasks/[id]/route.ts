import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { tasks } from "@/db/schema";
import { logActivity } from "@/lib/activity-log";
import { requireSession } from "@/lib/require-session";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, unauthorized } = await requireSession();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  const body = await request.json().catch(() => ({}));

  const [existing] = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.id, id), eq(tasks.userId, session.user.id)));
  if (!existing) {
    return NextResponse.json({ error: "Tugas tidak ditemukan." }, { status: 404 });
  }

  const nextStatus: "todo" | "done" =
    body.status === "todo" || body.status === "done"
      ? body.status
      : existing.status === "done"
        ? "todo"
        : "done";

  const [updated] = await db
    .update(tasks)
    .set({
      status: nextStatus,
      completedAt: nextStatus === "done" ? new Date() : null,
      updatedAt: new Date(),
    })
    .where(eq(tasks.id, id))
    .returning();

  await logActivity({
    userId: session.user.id,
    action: nextStatus === "done" ? "completed" : "updated",
    entityType: "task",
    entityId: updated.id,
    description:
      nextStatus === "done"
        ? `Tugas "${updated.title}" selesai`
        : `Tugas "${updated.title}" ditandai belum selesai`,
  });

  return NextResponse.json(updated);
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, unauthorized } = await requireSession();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  const body = await request.json().catch(() => null);

  if (!body || typeof body.title !== "string" || !body.title.trim()) {
    return NextResponse.json(
      { error: "Judul tugas wajib diisi." },
      { status: 400 }
    );
  }

  const [existing] = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.id, id), eq(tasks.userId, session.user.id)));
  if (!existing) {
    return NextResponse.json({ error: "Tugas tidak ditemukan." }, { status: 404 });
  }

  const [updated] = await db
    .update(tasks)
    .set({
      title: body.title.trim(),
      description:
        typeof body.description === "string" && body.description.trim()
          ? body.description.trim()
          : null,
      dueDate: body.dueDate ? new Date(body.dueDate) : null,
      updatedAt: new Date(),
    })
    .where(eq(tasks.id, id))
    .returning();

  await logActivity({
    userId: session.user.id,
    action: "updated",
    entityType: "task",
    entityId: updated.id,
    description: `Tugas "${updated.title}" diubah`,
  });

  return NextResponse.json(updated);
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, unauthorized } = await requireSession();
  if (unauthorized) return unauthorized;

  const { id } = await params;

  const [existing] = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.id, id), eq(tasks.userId, session.user.id)));
  if (!existing) {
    return NextResponse.json({ error: "Tugas tidak ditemukan." }, { status: 404 });
  }

  await db.delete(tasks).where(eq(tasks.id, id));

  await logActivity({
    userId: session.user.id,
    action: "deleted",
    entityType: "task",
    entityId: existing.id,
    description: `Tugas "${existing.title}" dihapus`,
  });

  return new NextResponse(null, { status: 204 });
}
