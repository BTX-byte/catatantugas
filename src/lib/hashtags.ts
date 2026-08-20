export const HASHTAG_PATTERN = /#([\p{L}\p{N}_-]+)/gu;

export function extractHashtags(...texts: (string | null | undefined)[]): string[] {
  const combined = texts.filter(Boolean).join(" ");
  const matches = combined.match(HASHTAG_PATTERN) ?? [];
  const unique = new Set(matches.map((tag) => tag.toLowerCase()));
  return Array.from(unique);
}

export function matchesSearch(query: string, ...texts: (string | null | undefined)[]): boolean {
  const q = query.trim().toLowerCase().replace(/^#/, "");
  if (!q) return false;
  const haystack = [...texts, ...extractHashtags(...texts)]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return haystack.includes(q);
}
