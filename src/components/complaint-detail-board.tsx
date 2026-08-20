"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ComplaintStatusBadge } from "@/components/complaint-status-badge";
import { HashtagText } from "@/components/hashtag-text";
import { EditComplaintDialog } from "@/components/edit-complaint-dialog";
import { DeleteComplaintDialog } from "@/components/delete-complaint-dialog";
import type { ComplaintInput } from "@/components/complaint-form";
import { Plus } from "lucide-react";
import type { Complaint, ComplaintStatus, ComplaintUpdate } from "@/types/complaint";

const statusOptions: { value: ComplaintStatus; label: string }[] = [
  { value: "baru", label: "Baru" },
  { value: "diproses", label: "Diproses" },
  { value: "selesai", label: "Selesai" },
];

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function AddFollowUpDialog({
  currentStatus,
  onCreate,
}: {
  currentStatus: ComplaintStatus;
  onCreate: (note: string, status: ComplaintStatus) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [status, setStatus] = useState<ComplaintStatus>(currentStatus);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      setNote("");
      setStatus(currentStatus);
      setError("");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = note.trim();
    if (!trimmed) {
      setError("Catatan tindak lanjut wajib diisi.");
      return;
    }
    setSubmitting(true);
    try {
      await onCreate(trimmed, status);
      handleOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan tindak lanjut.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          <Button variant="outline" size="sm" className="gap-1.5">
            <Plus className="size-4" />
            Tambah Tindak Lanjut
          </Button>
        }
      />
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Tindak Lanjut Baru</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="followup-note">Catatan</Label>
              <Textarea
                id="followup-note"
                value={note}
                onChange={(e) => {
                  setNote(e.target.value);
                  if (error) setError("");
                }}
                autoFocus
              />
              {error && <p className="text-sm text-destructive">{error}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="followup-status">Ubah status</Label>
              <Select
                value={status}
                onValueChange={(value) => setStatus(value as ComplaintStatus)}
              >
                <SelectTrigger id="followup-status" className="w-full">
                  <SelectValue>
                    {(value: ComplaintStatus) =>
                      statusOptions.find((o) => o.value === value)?.label
                    }
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {statusOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Menyimpan..." : "Simpan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ComplaintDetailBoard({ id }: { id: string }) {
  const router = useRouter();
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [updates, setUpdates] = useState<ComplaintUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      setNotFound(false);
      try {
        const response = await fetch(`/api/complaints/${id}`);
        if (response.status === 404) {
          if (!cancelled) setNotFound(true);
          return;
        }
        if (!response.ok) throw new Error("Gagal memuat keluhan.");
        const data = await response.json();
        if (!cancelled) {
          const { updates: fetchedUpdates, ...rest } = data;
          setComplaint(rest);
          setUpdates(fetchedUpdates ?? []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Gagal memuat keluhan.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  async function handleCreate(note: string, status: ComplaintStatus) {
    const response = await fetch(`/api/complaints/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ note, status }),
    });
    if (!response.ok) {
      const body = await response.json().catch(() => null);
      throw new Error(body?.error ?? "Gagal menyimpan tindak lanjut.");
    }
    const data = await response.json();
    const { update: newUpdate, ...updatedComplaint } = data;
    setComplaint(updatedComplaint);
    setUpdates((prev) => [...prev, newUpdate]);
    toast.success("Tindak lanjut berhasil disimpan");
  }

  async function handleEditComplaint(input: ComplaintInput) {
    const response = await fetch(`/api/complaints/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!response.ok) {
      const body = await response.json().catch(() => null);
      throw new Error(body?.error ?? "Gagal menyimpan perubahan.");
    }
    const updated: Complaint = await response.json();
    setComplaint(updated);
    toast.success("Keluhan berhasil diubah");
  }

  async function handleDeleteComplaint() {
    try {
      const response = await fetch(`/api/complaints/${id}`, { method: "DELETE" });
      if (!response.ok && response.status !== 204) {
        throw new Error("Gagal menghapus keluhan.");
      }
      toast.success("Keluhan berhasil dihapus");
      router.push("/keluhan");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menghapus keluhan.");
    }
  }

  if (loading) {
    return <p className="text-sm text-muted-foreground">Memuat keluhan...</p>;
  }

  if (notFound || (!complaint && !error)) {
    return (
      <p className="text-sm text-muted-foreground">Keluhan tidak ditemukan.</p>
    );
  }

  if (error || !complaint) {
    return (
      <p className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive">
        {error}
      </p>
    );
  }

  return (
    <>
      <header className="space-y-2">
        <div className="flex items-center gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            <HashtagText text={complaint.title} />
          </h1>
          <ComplaintStatusBadge status={complaint.status} />
          <div className="ml-auto flex items-center gap-0.5">
            <EditComplaintDialog complaint={complaint} onSave={handleEditComplaint} />
            <DeleteComplaintDialog
              title={complaint.title}
              onConfirm={handleDeleteComplaint}
            />
          </div>
        </div>
        <p className="text-sm text-muted-foreground">
          Tanggal kejadian: {formatDate(complaint.incidentDate)}
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm text-muted-foreground">
            Detail Keluhan
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm whitespace-pre-wrap">
            {complaint.description ? (
              <HashtagText text={complaint.description} />
            ) : (
              "Tidak ada detail tambahan."
            )}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <CardTitle className="text-sm text-muted-foreground">
            Riwayat Tindak Lanjut
          </CardTitle>
          <AddFollowUpDialog
            currentStatus={complaint.status}
            onCreate={handleCreate}
          />
        </CardHeader>
        <CardContent>
          {updates.length > 0 ? (
            <ul className="space-y-3">
              {updates.map((update) => (
                <li key={update.id} className="space-y-1 border-l-2 pl-3">
                  <div className="flex items-center gap-2">
                    <p className="text-sm">
                      <HashtagText text={update.note} />
                    </p>
                    {update.statusChange && (
                      <ComplaintStatusBadge status={update.statusChange} />
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {formatDateTime(update.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              Belum ada tindak lanjut untuk keluhan ini.
            </p>
          )}
        </CardContent>
      </Card>
    </>
  );
}
