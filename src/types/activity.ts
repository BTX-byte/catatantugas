export type ActivityAction = "created" | "updated" | "completed" | "deleted";
export type ActivityEntityType = "task" | "meeting" | "complaint";

export interface Activity {
  id: string;
  action: ActivityAction;
  entityType: ActivityEntityType;
  entityId: string;
  description: string;
  createdAt: string;
}
