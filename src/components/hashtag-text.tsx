import Link from "next/link";
import { HASHTAG_PATTERN } from "@/lib/hashtags";

export function HashtagText({ text }: { text: string }) {
  const parts = text.split(HASHTAG_PATTERN);

  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <Link
            key={i}
            href={`/cari?q=${encodeURIComponent("#" + part)}`}
            className="rounded-sm bg-secondary px-1 font-medium text-foreground hover:bg-accent"
          >
            #{part}
          </Link>
        ) : (
          part
        )
      )}
    </>
  );
}
