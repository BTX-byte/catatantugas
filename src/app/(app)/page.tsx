import { TaskBoard } from "@/components/task-board";

export default function Home() {
  return (
    <div className="flex flex-1 justify-center bg-zinc-50 dark:bg-black">
      <main className="w-full max-w-2xl space-y-6 px-4 py-10 sm:px-6">
        <header className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Daftar Tugas</h1>
          <p className="text-sm text-muted-foreground">
            Catat dan pantau semua tugas harianmu di sini.
          </p>
        </header>

        <TaskBoard />
      </main>
    </div>
  );
}
