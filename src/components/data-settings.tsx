"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Download, Trash2 } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { triggerDownload } from "@/lib/trigger-download";

function downloadBackup() {
  triggerDownload("/api/account/export");
}

export function DataSettings() {
  const [deleted, setDeleted] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleConfirmDelete() {
    setDeleting(true);
    setError(null);
    try {
      const response = await fetch("/api/account/data", { method: "DELETE" });
      if (!response.ok) throw new Error("Gagal menghapus data.");
      setDeleted(true);
      toast.success("Semua data berhasil dihapus. Akunmu tetap bisa digunakan.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus data.");
      toast.error("Gagal menghapus data");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h3 className="text-sm font-medium">Cadangkan Data</h3>
        <p className="text-sm text-muted-foreground">
          Unduh seluruh data akunmu (tugas, meeting, keluhan, riwayat) sebagai
          satu berkas.
        </p>
        <Button
          variant="outline"
          className="mt-2 gap-1.5"
          onClick={downloadBackup}
        >
          <Download className="size-4" />
          Cadangkan Data
        </Button>
      </div>

      <Separator />

      <div className="space-y-1">
        <h3 className="text-sm font-medium text-destructive">Hapus Data</h3>
        <p className="text-sm text-muted-foreground">
          Menghapus seluruh daftar tugas, catatan meeting, keluhan, dan
          riwayat aktivitas secara permanen. Akun tetap bisa digunakan
          setelahnya.
        </p>
        {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
        {deleted ? (
          <p className="mt-2 text-sm text-muted-foreground">
            Semua data sudah dihapus.
          </p>
        ) : (
          <AlertDialog>
            <AlertDialogTrigger
              render={
                <Button variant="destructive" className="mt-2 gap-1.5">
                  <Trash2 className="size-4" />
                  Hapus Data
                </Button>
              }
            />
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Hapus semua data?</AlertDialogTitle>
                <AlertDialogDescription>
                  Semua daftar tugas, catatan meeting, keluhan, dan riwayat
                  aktivitas akan dihapus secara permanen dan tidak bisa
                  dikembalikan. Akunmu tetap bisa digunakan setelah data
                  dihapus.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Batal</AlertDialogCancel>
                <AlertDialogAction onClick={handleConfirmDelete} disabled={deleting}>
                  {deleting ? "Menghapus..." : "Hapus Data"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>
    </div>
  );
}
