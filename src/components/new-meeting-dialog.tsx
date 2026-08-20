"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { MeetingForm, type NewMeetingInput } from "@/components/meeting-form";

export type { NewMeetingInput };

export function NewMeetingDialog({
  onCreate,
}: {
  onCreate: (input: NewMeetingInput) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button className="gap-1.5">
            <Plus className="size-4" />
            Buat Catatan Baru
          </Button>
        }
      />
      <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
        <MeetingForm
          heading="Catatan Meeting Baru"
          submitLabel="Simpan"
          onSubmit={async (input) => {
            await onCreate(input);
            setOpen(false);
          }}
          onCancel={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
