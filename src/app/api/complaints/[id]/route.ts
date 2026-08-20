import { NextRequest, NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { complaints, complaintUpdates } from "@/db/schema";
import { logActivity } from "@/lib/activity-log";
import { requireSession } from "@/lib/require-session";

const STATUSES = ["baru", "diproses", "selesai"] as const;

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, unauthorized } = await requireSession();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  const [complaint] = await db
    .select()
    .from(complaints)
    .where(and(eq(complaints.id, id), eq(complaints.userId, session.user.id)));
  if (!complaint) {
    return NextResponse.json(
      { error: "Keluhan tidak ditemukan." },
      { status: 404 }
    );
  }

  const updates = await db
    .select()
    .from(complaintUpdates)
    .where(eq(complaintUpdates.complaintId, id))
    .orderBy(asc(complaintUpdates.createdAt));

  return NextResponse.json({ ...complaint, updates });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, unauthorized } = await requireSession();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  const body = await request.json().catch(() => null);

  if (!body || typeof body.note !== "string" || !body.note.trim()) {
    return NextResponse.json(
      { error: "Catatan tindak lanjut wajib diisi." },
      { status: 400 }
    );
  }

  const [existing] = await db
    .select()
    .from(complaints)
    .where(and(eq(complaints.id, id), eq(complaints.userId, session.user.id)));
  if (!existing) {
    return NextResponse.json(
      { error: "Keluhan tidak ditemukan." },
      { status: 404 }
    );
  }

  const note = body.note.trim();
  const requestedStatus = STATUSES.includes(body.status) ? body.status : undefined;
  const statusChanged = requestedStatus && requestedStatus !== existing.status;
  const nextStatus = requestedStatus ?? existing.status;

  const [updatedComplaint] = await db
    .update(complaints)
    .set({
      status: nextStatus,
      updatedAt: new Date(),
    })
    .where(eq(complaints.id, id))
    .returning();

  const [update] = await db
    .insert(complaintUpdates)
    .values({
      userId: session.user.id,
      complaintId: id,
      note,
      statusChange: statusChanged ? nextStatus : undefined,
    })
    .returning();

  await logActivity({
    userId: session.user.id,
    action: nextStatus === "selesai" ? "completed" : "updated",
    entityType: "complaint",
    entityId: updatedComplaint.id,
    description: statusChanged
      ? `Status keluhan "${updatedComplaint.title}" diperbarui menjadi ${nextStatus}`
      : `Tindak lanjut ditambahkan pada keluhan "${updatedComplaint.title}"`,
  });

  return NextResponse.json({ ...updatedComplaint, update });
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
      { error: "Deskripsi keluhan wajib diisi." },
      { status: 400 }
    );
  }

  const [existing] = await db
    .select()
    .from(complaints)
    .where(and(eq(complaints.id, id), eq(complaints.userId, session.user.id)));
  if (!existing) {
    return NextResponse.json(
      { error: "Keluhan tidak ditemukan." },
      { status: 404 }
    );
  }

  const [updated] = await db
    .update(complaints)
    .set({
      title: body.title.trim(),
      description:
        typeof body.description === "string" && body.description.trim()
          ? body.description.trim()
          : null,
      incidentDate: body.incidentDate ? new Date(body.incidentDate) : existing.incidentDate,
      updatedAt: new Date(),
    })
    .where(eq(complaints.id, id))
    .returning();

  await logActivity({
    userId: session.user.id,
    action: "updated",
    entityType: "complaint",
    entityId: updated.id,
    description: `Keluhan "${updated.title}" diubah`,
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
    .from(complaints)
    .where(and(eq(complaints.id, id), eq(complaints.userId, session.user.id)));
  if (!existing) {
    return NextResponse.json(
      { error: "Keluhan tidak ditemukan." },
      { status: 404 }
    );
  }

  await db.delete(complaints).where(eq(complaints.id, id));

  await logActivity({
    userId: session.user.id,
    action: "deleted",
    entityType: "complaint",
    entityId: existing.id,
    description: `Keluhan "${existing.title}" dihapus`,
  });

  return new NextResponse(null, { status: 204 });
}
