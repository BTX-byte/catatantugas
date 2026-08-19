import { Card, CardContent } from "@/components/ui/card";
import type { Task } from "@/types/task";

export function TaskSummary({ tasks }: { tasks: Task[] }) {
  const total = tasks.length;
  const done = tasks.filter((t) => t.status === "done").length;
  const remaining = total - done;
  const allDone = total > 0 && remaining === 0;
  const percent = total > 0 ? Math.round((done / total) * 100) : 0;

  return (
    <Card>
      <CardContent className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm text-muted-foreground">Progres hari ini</p>
            {total > 0 ? (
              <p className="text-lg font-semibold">
                {done} selesai, {remaining} belum selesai
              </p>
            ) : (
              <p className="text-lg font-semibold">Belum ada tugas hari ini</p>
            )}
          </div>
          {allDone && (
            <p className="text-sm font-medium text-green-600 dark:text-green-400">
              Semua tugas hari ini selesai
            </p>
          )}
        </div>
        {total > 0 && (
          <div
            className="h-2 w-full overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Progres tugas hari ini"
          >
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${percent}%` }}
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
