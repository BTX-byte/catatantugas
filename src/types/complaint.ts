export type ComplaintStatus = "baru" | "diproses" | "selesai";

export interface Complaint {
  id: string;
  title: string;
  description?: string;
  status: ComplaintStatus;
  incidentDate: string;
  createdAt: string;
}

export interface ComplaintUpdate {
  id: string;
  complaintId: string;
  note: string;
  statusChange?: ComplaintStatus;
  createdAt: string;
}
