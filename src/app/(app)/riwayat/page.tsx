import { ActivityList } from "@/components/activity-list";

export default function RiwayatPage() {
  return (
    <div className="flex flex-1 justify-center bg-zinc-50 dark:bg-black">
      <main className="w-full max-w-2xl space-y-6 px-4 py-10 sm:px-6">
        <header className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            Riwayat Aktivitas
          </h1>
          <p className="text-sm text-muted-foreground">
            Semua aktivitas dan perubahan pada tugas, meeting, dan keluhanmu.
          </p>
        </header>

        <section>
          <ActivityList />
        </section>
      </main>
    </div>
  );
}
