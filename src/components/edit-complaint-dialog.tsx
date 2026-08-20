"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Pencil } from "lucide-react";
import { ComplaintForm, type ComplaintInput } from "@/components/complaint-form";
import type { Complaint } from "@/types/complaint";

function toDateInputValue(iso: string) {
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function EditComplaintDialog({
  complaint,
  onSave,
}: {
  complaint: Complaint;
  onSave: (input: ComplaintInput) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button variant="ghost" size="icon" aria-label="Edit keluhan">
            <Pencil className="size-4" />
          </Button>
        }
      />
      <DialogContent className="sm:max-w-lg">
        <ComplaintForm
          heading="Edit Keluhan"
          submitLabel="Simpan Perubahan"
          initial={{
            title: complaint.title,
            description: complaint.description ?? "",
            incidentDate: toDateInputValue(complaint.incidentDate),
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
