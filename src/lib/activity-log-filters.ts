import { and, eq, gte, like, lte } from "drizzle-orm";
import { activityLogs } from "@/db/schema";

export function buildActivityLogFilters(
  userId: string,
  searchParams: URLSearchParams
) {
  const q = searchParams.get("q")?.trim();
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const conditions = [eq(activityLogs.userId, userId)];
  if (q) conditions.push(like(activityLogs.description, `%${q}%`));
  if (from && !Number.isNaN(Date.parse(from))) {
    conditions.push(gte(activityLogs.createdAt, new Date(from)));
  }
  if (to && !Number.isNaN(Date.parse(to))) {
    conditions.push(lte(activityLogs.createdAt, new Date(to)));
  }

  return and(...conditions);
}
