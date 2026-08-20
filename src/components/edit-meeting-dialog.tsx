"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Pencil } from "lucide-react";
import { MeetingForm, type NewMeetingInput } from "@/components/meeting-form";
import type { Meeting } from "@/types/meeting";

function toDateInputValue(iso: string) {
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function EditMeetingDialog({
  meeting,
  onSave,
}: {
  meeting: Meeting;
  onSave: (input: NewMeetingInput) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button variant="ghost" size="icon" aria-label="Edit catatan meeting">
            <Pencil className="size-4" />
          </Button>
        }
      />
      <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
        <MeetingForm
          heading="Edit Catatan Meeting"
          submitLabel="Simpan Perubahan"
          initial={{
            title: meeting.title,
            meetingDate: toDateInputValue(meeting.meetingDate),
            agenda: meeting.agenda ?? "",
            notes: meeting.notes ?? "",
            decisions: meeting.decisions ?? "",
          }}
          onSubmit={async (input) => {
            await onSave(input);
            setOpen(false);
          }}
          onCancel={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
