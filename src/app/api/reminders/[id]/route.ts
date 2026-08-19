import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { reminders } from "@/db/schema";
import { requireSession } from "@/lib/require-session";

const REPEAT_INTERVALS = ["none", "daily", "weekly", "monthly"] as const;

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, unauthorized } = await requireSession();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  const body = await request.json().catch(() => null);

  if (!body || !body.remindAt || Number.isNaN(Date.parse(body.remindAt))) {
    return NextResponse.json(
      { error: "Waktu pengingat wajib diisi dengan tanggal yang valid." },
      { status: 400 }
    );
  }

  const repeatInterval = REPEAT_INTERVALS.includes(body.repeatInterval)
    ? body.repeatInterval
    : "none";

  const [existing] = await db
    .select()
    .from(reminders)
    .where(and(eq(reminders.id, id), eq(reminders.userId, session.user.id)));
  if (!existing) {
    return NextResponse.json(
      { error: "Pengingat tidak ditemukan." },
      { status: 404 }
    );
  }

  const [updated] = await db
    .update(reminders)
    .set({
      remindAt: new Date(body.remindAt),
      repeatInterval,
    })
    .where(eq(reminders.id, id))
    .returning();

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
    .from(reminders)
    .where(and(eq(reminders.id, id), eq(reminders.userId, session.user.id)));
  if (!existing) {
    return NextResponse.json(
      { error: "Pengingat tidak ditemukan." },
      { status: 404 }
    );
  }

  await db.delete(reminders).where(eq(reminders.id, id));

  return new NextResponse(null, { status: 204 });
}
