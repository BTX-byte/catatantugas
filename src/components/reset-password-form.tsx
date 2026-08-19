"use client";

import { useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

function isTokenValid(token: string) {
  return token.trim().length > 0 && token !== "invalid";
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!isTokenValid(token)) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Tautan tidak valid</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Tautan reset kata sandi ini tidak valid atau sudah kedaluwarsa.
            Silakan minta tautan baru.
          </p>
          <Link href="/lupa-kata-sandi">
            <Button variant="outline" className="w-full">
              Minta tautan baru
            </Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  if (submitted) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Kata sandi berhasil diubah</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Kata sandi kamu sudah diperbarui. Silakan masuk dengan kata sandi
            baru.
          </p>
          <Link href="/login">
            <Button className="w-full">Masuk</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!password || !confirmPassword) {
      setError("Kata sandi baru wajib diisi.");
      return;
    }
    if (password.length < 8) {
      setError("Kata sandi minimal 8 karakter.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    setSubmitting(true);
    const { error: resetError } = await authClient.resetPassword({
      newPassword: password,
      token,
    });
    setSubmitting(false);

    if (resetError) {
      setError(resetError.message ?? "Tautan reset tidak valid atau sudah kedaluwarsa.");
      return;
    }

    setSubmitted(true);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Atur kata sandi baru</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="reset-password">Kata sandi baru</Label>
            <Input
              id="reset-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoFocus
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="reset-confirm-password">
              Konfirmasi kata sandi baru
            </Label>
            <Input
              id="reset-confirm-password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? "Menyimpan..." : "Simpan kata sandi baru"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
