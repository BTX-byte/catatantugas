import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { user } from "@/db/schema";
import { requireSession } from "@/lib/require-session";

export async function GET() {
  const { session, unauthorized } = await requireSession();
  if (unauthorized) return unauthorized;

  const [profile] = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      image: user.image,
    })
    .from(user)
    .where(eq(user.id, session.user.id));

  return NextResponse.json(profile);
}

export async function PUT(request: NextRequest) {
  const { session, unauthorized } = await requireSession();
  if (unauthorized) return unauthorized;

  const body = await request.json().catch(() => null);

  if (!body || typeof body.name !== "string" || !body.name.trim()) {
    return NextResponse.json(
      { error: "Nama wajib diisi." },
      { status: 400 }
    );
  }
  if (typeof body.email !== "string" || !body.email.trim()) {
    return NextResponse.json(
      { error: "Email wajib diisi." },
      { status: 400 }
    );
  }

  const [existing] = await db
    .select()
    .from(user)
    .where(eq(user.email, body.email.trim()));
  if (existing && existing.id !== session.user.id) {
    return NextResponse.json(
      { error: "Email sudah digunakan oleh akun lain." },
      { status: 409 }
    );
  }

  const [updated] = await db
    .update(user)
    .set({
      name: body.name.trim(),
      email: body.email.trim(),
      updatedAt: new Date(),
    })
    .where(eq(user.id, session.user.id))
    .returning({
      id: user.id,
      name: user.name,
      email: user.email,
      image: user.image,
    });

  return NextResponse.json(updated);
}
