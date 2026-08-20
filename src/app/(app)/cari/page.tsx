import { SearchBoard } from "@/components/search-board";

export default async function CariPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;

  return (
    <div className="flex flex-1 justify-center bg-zinc-50 dark:bg-black">
      <main className="w-full max-w-2xl space-y-6 px-4 py-10 sm:px-6">
        <header className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Cari</h1>
          <p className="text-sm text-muted-foreground">
            Cari #tag atau kata kunci di semua tugas, meeting, dan keluhanmu.
          </p>
        </header>

        <SearchBoard initialQuery={q ?? ""} />
      </main>
    </div>
  );
}
