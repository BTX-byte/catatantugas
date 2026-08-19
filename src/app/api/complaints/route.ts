import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, or, like } from "drizzle-orm";
import { db } from "@/db";
import { complaints } from "@/db/schema";
import { logActivity } from "@/lib/activity-log";
import { requireSession } from "@/lib/require-session";

export async function GET(request: NextRequest) {
  const { session, unauthorized } = await requireSession();
  if (unauthorized) return unauthorized;

  const q = request.nextUrl.searchParams.get("q")?.trim();

  const searchCondition = q
    ? or(like(complaints.title, `%${q}%`), like(complaints.description, `%${q}%`))
    : undefined;

  const allComplaints = await db
    .select()
    .from(complaints)
    .where(
      searchCondition
        ? and(eq(complaints.userId, session.user.id), searchCondition)
        : eq(complaints.userId, session.user.id)
    )
    .orderBy(desc(complaints.incidentDate));

  return NextResponse.json(allComplaints);
}

export async function POST(request: NextRequest) {
  const { session, unauthorized } = await requireSession();
  if (unauthorized) return unauthorized;

  const body = await request.json().catch(() => null);

  if (!body || typeof body.title !== "string" || !body.title.trim()) {
    return NextResponse.json(
      { error: "Deskripsi keluhan wajib diisi." },
      { status: 400 }
    );
  }

  const [newComplaint] = await db
    .insert(complaints)
    .values({
      userId: session.user.id,
      title: body.title.trim(),
      description:
        typeof body.description === "string" && body.description.trim()
          ? body.description.trim()
          : null,
      incidentDate: body.incidentDate ? new Date(body.incidentDate) : new Date(),
      status: "baru",
    })
    .returning();

  await logActivity({
    userId: session.user.id,
    action: "created",
    entityType: "complaint",
    entityId: newComplaint.id,
    description: `Keluhan "${newComplaint.title}" dicatat`,
  });

  return NextResponse.json(newComplaint, { status: 201 });
}
