import { db } from "@/db";
import { activityLogs, type ActivityLog } from "@/db/schema";

export async function logActivity(input: {
  userId: string;
  action: ActivityLog["action"];
  entityType: ActivityLog["entityType"];
  entityId: string;
  description: string;
}) {
  await db.insert(activityLogs).values({
    userId: input.userId,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId,
    description: input.description,
  });
}
