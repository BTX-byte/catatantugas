import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { meetings } from "@/db/schema";
import { logActivity } from "@/lib/activity-log";
import { requireSession } from "@/lib/require-session";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, unauthorized } = await requireSession();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  const [meeting] = await db
    .select()
    .from(meetings)
    .where(and(eq(meetings.id, id), eq(meetings.userId, session.user.id)));
  if (!meeting) {
    return NextResponse.json(
      { error: "Catatan meeting tidak ditemukan." },
      { status: 404 }
    );
  }
  return NextResponse.json(meeting);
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
      { error: "Judul catatan meeting wajib diisi." },
      { status: 400 }
    );
  }

  const [existing] = await db
    .select()
    .from(meetings)
    .where(and(eq(meetings.id, id), eq(meetings.userId, session.user.id)));
  if (!existing) {
    return NextResponse.json(
      { error: "Catatan meeting tidak ditemukan." },
      { status: 404 }
    );
  }

  const [updated] = await db
    .update(meetings)
    .set({
      title: body.title.trim(),
      meetingDate: body.meetingDate ? new Date(body.meetingDate) : existing.meetingDate,
      agenda:
        typeof body.agenda === "string" && body.agenda.trim()
          ? body.agenda.trim()
          : null,
      notes:
        typeof body.notes === "string" && body.notes.trim()
          ? body.notes.trim()
          : null,
      decisions:
        typeof body.decisions === "string" && body.decisions.trim()
          ? body.decisions.trim()
          : null,
    })
    .where(eq(meetings.id, id))
    .returning();

  await logActivity({
    userId: session.user.id,
    action: "updated",
    entityType: "meeting",
    entityId: updated.id,
    description: `Catatan meeting "${updated.title}" diubah`,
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
    .from(meetings)
    .where(and(eq(meetings.id, id), eq(meetings.userId, session.user.id)));
  if (!existing) {
    return NextResponse.json(
      { error: "Catatan meeting tidak ditemukan." },
      { status: 404 }
    );
  }

  await db.delete(meetings).where(eq(meetings.id, id));

  await logActivity({
    userId: session.user.id,
    action: "deleted",
    entityType: "meeting",
    entityId: existing.id,
    description: `Catatan meeting "${existing.title}" dihapus`,
  });

  return new NextResponse(null, { status: 204 });
}
