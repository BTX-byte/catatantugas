import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ComplaintDetailBoard } from "@/components/complaint-detail-board";

export default async function ComplaintDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <div className="flex flex-1 justify-center bg-zinc-50 dark:bg-black">
      <main className="w-full max-w-2xl space-y-6 px-4 py-10 sm:px-6">
        <Link
          href="/keluhan"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Kembali ke Penanganan Keluhan
        </Link>

        <ComplaintDetailBoard id={id} />
      </main>
    </div>
  );
}
