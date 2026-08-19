import { NextRequest, NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { activityLogs, type ActivityLog } from "@/db/schema";
import { buildActivityLogFilters } from "@/lib/activity-log-filters";
import { requireSession } from "@/lib/require-session";

const actionLabel: Record<ActivityLog["action"], string> = {
  created: "Ditambahkan",
  updated: "Diubah",
  completed: "Selesai",
  deleted: "Dihapus",
};

const entityLabel: Record<ActivityLog["entityType"], string> = {
  task: "Tugas",
  meeting: "Meeting",
  complaint: "Keluhan",
};

function escapeCsvField(value: string) {
  return `"${value.replace(/"/g, '""')}"`;
}

function toCsv(rows: ActivityLog[]) {
  const header = ["Waktu", "Aksi", "Jenis", "Keterangan"];
  const lines = [header.map(escapeCsvField).join(",")];

  for (const row of rows) {
    lines.push(
      [
        row.createdAt.toISOString(),
        actionLabel[row.action],
        entityLabel[row.entityType],
        row.description,
      ]
        .map(escapeCsvField)
        .join(",")
    );
  }

  return lines.join("\r\n");
}

export async function GET(request: NextRequest) {
  const { session, unauthorized } = await requireSession();
  if (unauthorized) return unauthorized;

  const where = buildActivityLogFilters(session.user.id, request.nextUrl.searchParams);

  const rows = await db
    .select()
    .from(activityLogs)
    .where(where)
    .orderBy(desc(activityLogs.createdAt));

  const csv = "﻿" + toCsv(rows);
  const filename = `riwayat-aktivitas-${new Date().toISOString().slice(0, 10)}.csv`;

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
