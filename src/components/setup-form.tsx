"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { bootstrapSuperAdminAction } from "@/app/actions/auth";
import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function SetupSuperAdminForm() {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await bootstrapSuperAdminAction(formData);
      if (res.error) {
        setError(res.error);
        toast.error(res.error);
        return;
      }
      toast.success("Akun Super Admin berhasil dibuat. Silakan masuk.");
      router.push("/login");
    });
  };

  return (
    <div className="w-full max-w-[420px] space-y-6">
      <div>
        <Link href="/" className="inline-flex items-center gap-2.5">
          <BrandMark size="md" />
          <span className="font-display text-[19px] font-bold tracking-[-0.03em] text-[#11181c]">
            QWash
          </span>
        </Link>
        <h1 className="mt-6 font-display text-[25px] font-bold tracking-[-0.03em] text-[#11181c]">
          Buat akun Super Admin pertama
        </h1>
        <p className="mt-1.5 text-[14px] leading-relaxed text-[#636d77]">
          Formulir ini hanya terbuka satu kali pada instalasi baru. Setelah
          disimpan, halaman ini dikunci secara otomatis.
        </p>
      </div>

      <div className="rounded-xl border border-[rgba(17,24,28,0.1)] bg-white p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-lg border border-red-700/20 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-900">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="full_name">Nama pemilik platform</Label>
            <Input
              id="full_name"
              name="full_name"
              placeholder="Contoh: Budi Santoso"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email">Email login</Label>
            <Input
              id="email"
              name="email"
              type="email"
              placeholder="superadmin@qwash.id"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password">Password (minimal 6 karakter)</Label>
            <Input
              id="password"
              name="password"
              type="password"
              minLength={6}
              placeholder="Minimal 6 karakter"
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
                Menyimpan...
              </>
            ) : (
              "Simpan Super Admin"
            )}
          </Button>
        </form>
      </div>

      <p className="text-[13px] text-[#636d77]">
        Sudah punya akun?{" "}
        <Link
          href="/login"
          className="font-medium text-[#11181c] underline underline-offset-4"
        >
          Kembali ke halaman masuk
        </Link>
      </p>
    </div>
  );
}
