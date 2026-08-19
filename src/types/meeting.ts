export interface Meeting {
  id: string;
  title: string;
  meetingDate: string;
  agenda?: string;
  notes?: string;
  decisions?: string;
  createdAt: string;
}

export type ActionItemStatus = "todo" | "done";

export interface MeetingActionItem {
  id: string;
  meetingId: string;
  description: string;
  dueDate?: string;
  status: ActionItemStatus;
  createdAt: string;
}
