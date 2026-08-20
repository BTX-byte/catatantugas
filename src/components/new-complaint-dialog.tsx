"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { ComplaintForm, type ComplaintInput } from "@/components/complaint-form";

export type { ComplaintInput as NewComplaintInput };

export function NewComplaintDialog({
  onCreate,
}: {
  onCreate: (input: ComplaintInput) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button className="gap-1.5">
            <Plus className="size-4" />
            Catat Keluhan Baru
          </Button>
        }
      />
      <DialogContent className="sm:max-w-lg">
        <ComplaintForm
          heading="Keluhan Baru"
          submitLabel="Simpan"
          onSubmit={async (input) => {
            await onCreate(input);
            toast.success("Keluhan berhasil disimpan");
            setOpen(false);
          }}
          onCancel={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
