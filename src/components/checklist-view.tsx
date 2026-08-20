"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { HashtagText } from "@/components/hashtag-text";
import { cn } from "@/lib/utils";
import { parseChecklist, serializeChecklist } from "@/lib/checklist";

export function ChecklistView({
  value,
  onToggle,
}: {
  value: string;
  onToggle: (nextValue: string) => void;
}) {
  const items = parseChecklist(value);

  function handleToggle(index: number) {
    const next = items.map((item, i) =>
      i === index ? { ...item, checked: !item.checked } : item
    );
    onToggle(serializeChecklist(next));
  }

  return (
    <ul className="space-y-1.5">
      {items.map((item, index) => (
        <li key={item.id} className="flex items-center gap-2">
          <Checkbox checked={item.checked} onCheckedChange={() => handleToggle(index)} />
          <span
            className={cn(
              "text-sm",
              item.checked && "text-muted-foreground line-through"
            )}
          >
            <HashtagText text={item.text} />
          </span>
        </li>
      ))}
    </ul>
  );
}
