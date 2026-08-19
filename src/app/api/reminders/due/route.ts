import { NextResponse } from "next/server";
import { findDueReminders } from "@/lib/reminder-scheduler";
import { requireSession } from "@/lib/require-session";

export async function GET() {
  const { session, unauthorized } = await requireSession();
  if (unauthorized) return unauthorized;

  const due = await findDueReminders(session.user.id);
  return NextResponse.json(due);
}
