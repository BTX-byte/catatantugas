import { NextResponse } from "next/server";
import { and, count, eq } from "drizzle-orm";
import { db } from "@/db";
import { tasks } from "@/db/schema";
import { requireSession } from "@/lib/require-session";

export async function GET() {
  const { session, unauthorized } = await requireSession();
  if (unauthorized) return unauthorized;

  const [{ value: total }] = await db
    .select({ value: count() })
    .from(tasks)
    .where(eq(tasks.userId, session.user.id));
  const [{ value: done }] = await db
    .select({ value: count() })
    .from(tasks)
    .where(and(eq(tasks.userId, session.user.id), eq(tasks.status, "done")));

  const remaining = total - done;

  return NextResponse.json({
    total,
    done,
    remaining,
    allDone: total > 0 && remaining === 0,
  });
}
