export type ChecklistItem = {
  id: string;
  text: string;
  checked: boolean;
};

const CHECKED_PATTERN = /^\[x\] ?(.*)$/i;
const UNCHECKED_PATTERN = /^\[ \] ?(.*)$/;

export function parseChecklist(value: string): ChecklistItem[] {
  if (!value.trim()) return [];
  return value.split("\n").map((line) => {
    const checkedMatch = line.match(CHECKED_PATTERN);
    if (checkedMatch) {
      return { id: crypto.randomUUID(), text: checkedMatch[1], checked: true };
    }
    const uncheckedMatch = line.match(UNCHECKED_PATTERN);
    if (uncheckedMatch) {
      return { id: crypto.randomUUID(), text: uncheckedMatch[1], checked: false };
    }
    return { id: crypto.randomUUID(), text: line, checked: false };
  });
}

export function serializeChecklist(items: ChecklistItem[]): string {
  return items
    .filter((item) => item.text.trim())
    .map((item) => `[${item.checked ? "x" : " "}] ${item.text.trim()}`)
    .join("\n");
}
