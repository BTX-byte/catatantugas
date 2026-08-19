import { NextRequest, NextResponse } from "next/server";
import { count, desc } from "drizzle-orm";
import { db } from "@/db";
import { activityLogs } from "@/db/schema";
import { buildActivityLogFilters } from "@/lib/activity-log-filters";
import { requireSession } from "@/lib/require-session";

export async function GET(request: NextRequest) {
  const { session, unauthorized } = await requireSession();
  if (unauthorized) return unauthorized;

  const searchParams = request.nextUrl.searchParams;
  const limit = Math.min(Number(searchParams.get("limit")) || 5, 100);
  const offset = Math.max(Number(searchParams.get("offset")) || 0, 0);
  const where = buildActivityLogFilters(session.user.id, searchParams);

  const [{ value: total }] = await db
    .select({ value: count() })
    .from(activityLogs)
    .where(where);

  const items = await db
    .select()
    .from(activityLogs)
    .where(where)
    .orderBy(desc(activityLogs.createdAt))
    .limit(limit)
    .offset(offset);

  return NextResponse.json({
    items,
    total,
    hasMore: offset + items.length < total,
  });
}
