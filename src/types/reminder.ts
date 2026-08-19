export type RepeatInterval = "none" | "daily" | "weekly" | "monthly";

export interface Reminder {
  id: string;
  taskId: string;
  taskTitle: string;
  remindAt: string;
  repeatInterval: RepeatInterval;
  createdAt: string;
}
