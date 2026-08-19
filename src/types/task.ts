export type TaskStatus = "todo" | "done";
export type RepeatInterval = "none" | "daily" | "weekly" | "monthly";

export interface Task {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  dueDate?: string;
  completedAt?: string;
  createdAt: string;
  reminderAt?: string;
  repeatInterval?: RepeatInterval;
}
