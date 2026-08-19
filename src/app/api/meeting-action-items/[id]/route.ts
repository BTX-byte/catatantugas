import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { meetingActionItems } from "@/db/schema";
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
    .from(meetingActionItems)
    .where(
      and(
        eq(meetingActionItems.id, id),
        eq(meetingActionItems.userId, session.user.id)
      )
    );
  if (!existing) {
    return NextResponse.json(
      { error: "Tindak lanjut tidak ditemukan." },
      { status: 404 }
    );
  }

  const nextStatus: "todo" | "done" =
    body.status === "todo" || body.status === "done"
      ? body.status
      : existing.status === "done"
        ? "todo"
        : "done";

  const [updated] = await db
    .update(meetingActionItems)
    .set({ status: nextStatus })
    .where(eq(meetingActionItems.id, id))
    .returning();

  return NextResponse.json(updated);
}
