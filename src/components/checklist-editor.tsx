"use client";

import { useRef, useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { X } from "lucide-react";
import {
  parseChecklist,
  serializeChecklist,
  type ChecklistItem,
} from "@/lib/checklist";

export function ChecklistEditor({
  value,
  onChange,
  placeholder = "Tambah poin...",
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  const [items, setItems] = useState<ChecklistItem[]>(() => parseChecklist(value));
  const [draft, setDraft] = useState("");
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  function commit(next: ChecklistItem[]) {
    setItems(next);
    onChange(serializeChecklist(next));
  }

  function toggle(id: string) {
    commit(items.map((item) => (item.id === id ? { ...item, checked: !item.checked } : item)));
  }

  function updateText(id: string, text: string) {
    commit(items.map((item) => (item.id === id ? { ...item, text } : item)));
  }

  function removeItem(id: string) {
    commit(items.filter((item) => item.id !== id));
  }

  function insertAfter(id: string) {
    const idx = items.findIndex((item) => item.id === id);
    const newItem: ChecklistItem = { id: crypto.randomUUID(), text: "", checked: false };
    const next = [...items.slice(0, idx + 1), newItem, ...items.slice(idx + 1)];
    commit(next);
    requestAnimationFrame(() => inputRefs.current[newItem.id]?.focus());
  }

  function addFromDraft() {
    const trimmed = draft.trim();
    if (!trimmed) return;
    commit([...items, { id: crypto.randomUUID(), text: trimmed, checked: false }]);
    setDraft("");
  }

  return (
    <div className="min-h-32 space-y-1.5 rounded-lg border border-input px-2.5 py-2.5">
      {items.map((item) => (
        <div key={item.id} className="flex items-center gap-2">
          <Checkbox checked={item.checked} onCheckedChange={() => toggle(item.id)} />
          <input
            ref={(el) => {
              inputRefs.current[item.id] = el;
            }}
            value={item.text}
            onChange={(e) => updateText(item.id, e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                insertAfter(item.id);
              } else if (e.key === "Backspace" && item.text === "") {
                e.preventDefault();
                removeItem(item.id);
              }
            }}
            placeholder="Poin..."
            className={cn(
              "flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground",
              item.checked && "text-muted-foreground line-through"
            )}
          />
          <button
            type="button"
            onClick={() => removeItem(item.id)}
            aria-label="Hapus poin"
            className="text-muted-foreground hover:text-destructive"
          >
            <X className="size-3.5" />
          </button>
        </div>
      ))}
      <div className="flex items-center gap-2 pl-6">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addFromDraft();
            }
          }}
          onBlur={addFromDraft}
          placeholder={items.length === 0 ? placeholder : "Tambah poin..."}
          className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
      </div>
    </div>
  );
}
