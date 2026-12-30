"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { loginAction } from "@/app/actions/auth";
import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LoginForm({
  showSetupHint,
  initialError,
}: {
  showSetupHint: boolean;
  initialError?: string;
}) {
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await loginAction(formData);
      if (res?.error) {
        setError(res.error);
        toast.error(res.error);
      }
    });
  };

  return (
    <div className="w-full max-w-[400px] space-y-6">
      <div>
        <Link href="/" className="inline-flex items-center gap-2.5">
          <BrandMark size="md" />
          <span className="font-display text-[19px] font-bold tracking-[-0.03em] text-[#11181c]">
            QWash
          </span>
        </Link>
        <h1 className="mt-6 font-display text-[26px] font-bold tracking-[-0.03em] text-[#11181c]">
          Masuk ke ruang kerja toko
        </h1>
        <p className="mt-1.5 text-[14px] text-[#636d77]">
          Gunakan email akun Pengelola Kasir, Admin Toko, atau Super Admin.
        </p>
      </div>

      <div className="rounded-xl border border-[rgba(17,24,28,0.1)] bg-white p-6 space-y-5">
        {error && (
          <div className="rounded-lg border border-red-700/20 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-900">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              placeholder="nama@laundry.com"
              autoComplete="email"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              name="password"
              type="password"
              placeholder="Masukkan password"
              autoComplete="current-password"
              required
            />
          </div>

          <Button
            type="submit"
            className="w-full"
            size="lg"
            disabled={isPending}
          >
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Memeriksa akun...
              </>
            ) : (
              "Masuk"
            )}
          </Button>
        </form>

        {showSetupHint && (
          <div className="rounded-lg border border-[#0b6bcb]/20 bg-[#edf4fc] p-3.5 text-[13px] text-[#11181c]">
            <p className="font-semibold">Belum ada Super Admin terdaftar</p>
            <p className="mt-0.5 text-[#3a444c]">
              Buat akun pemilik platform pertama sebelum mendaftarkan toko.
            </p>
            <Link
              href="/setup"
              className="mt-2 inline-block font-semibold text-[#0b6bcb] hover:underline underline-offset-4"
            >
              Buka Setup Super Admin
            </Link>
          </div>
        )}
      </div>

      <p className="text-[13px] text-[#636d77]">
        Ingin melacak cucian?{" "}
        <Link
          href="/"
          className="font-medium text-[#11181c] underline underline-offset-4 hover:text-[#0b6bcb]"
        >
          Cek nomor resi tanpa login
        </Link>
      </p>
    </div>
  );
}
