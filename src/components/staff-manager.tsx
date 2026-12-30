"use client";

import { useState, useTransition } from "react";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import {
  createStaffAction,
  toggleStaffActiveAction,
} from "@/app/actions/staff";
import { formatDateShortID } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Profile } from "@/types/database";

export function StaffManager({ staffList }: { staffList: Profile[] }) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formEl = e.currentTarget;
    const formData = new FormData(formEl);

    startTransition(async () => {
      const res = await createStaffAction(formData);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Akun Pengelola berhasil dibuat.");
      formEl.reset();
      setOpen(false);
    });
  };

  const handleToggle = (staffId: string, nextVal: boolean) => {
    startTransition(async () => {
      const res = await toggleStaffActiveAction(staffId, nextVal);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(
        nextVal ? "Akun Pengelola diaktifkan." : "Akun Pengelola dinonaktifkan."
      );
    });
  };

  return (
    <section className="rounded-xl border border-[rgba(17,24,28,0.09)] bg-white">
      <div className="flex flex-col gap-3 border-b border-[rgba(17,24,28,0.08)] p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <h2 className="font-display text-[16px] font-semibold text-[#11181c]">
            Staf kasir terdaftar
          </h2>
          <p className="text-[13px] text-[#636d77]">
            Pengelola dapat membuat nota, mencetak struk, dan memperbarui status
            tanpa akses laporan keuangan.
          </p>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button variant="brand">
              <Plus className="h-4 w-4" />
              Tambah Pengelola
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Buat akun pengelola kasir</DialogTitle>
              <DialogDescription>
                Akun langsung aktif dan terikat ke toko Anda.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="staff_name">Nama lengkap</Label>
                <Input
                  id="staff_name"
                  name="full_name"
                  placeholder="Contoh: Andi Pratama"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="staff_email">Email login</Label>
                <Input
                  id="staff_email"
                  name="email"
                  type="email"
                  placeholder="kasir1@laundry.com"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="staff_password">Password awal</Label>
                <Input
                  id="staff_password"
                  name="password"
                  type="password"
                  minLength={6}
                  placeholder="Minimal 6 karakter"
                  required
                />
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setOpen(false)}
                >
                  Batal
                </Button>
                <Button type="submit" variant="brand" disabled={isPending}>
                  {isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Menyimpan...
                    </>
                  ) : (
                    "Simpan Pengelola"
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {staffList.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-[14.5px] font-medium text-[#11181c]">
            Belum ada akun pengelola
          </p>
          <p className="mt-1 text-[13px] text-[#636d77]">
            Buat akun khusus untuk kasir agar akses Admin Toko tetap terpisah.
          </p>
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nama Pengelola</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Terdaftar</TableHead>
              <TableHead className="text-right">Akses Login</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {staffList.map((st) => (
              <TableRow key={st.id}>
                <TableCell className="font-medium text-[#11181c]">
                  {st.full_name}
                </TableCell>
                <TableCell className="text-[13px] text-[#636d77]">
                  {st.email}
                </TableCell>
                <TableCell className="text-[12.5px] text-[#636d77] tabular-nums">
                  {formatDateShortID(st.created_at)}
                </TableCell>
                <TableCell className="text-right">
                  <div className="inline-flex items-center gap-2">
                    <Badge
                      variant={st.is_active ? "success" : "destructive"}
                    >
                      {st.is_active ? "Aktif" : "Nonaktif"}
                    </Badge>
                    <Switch
                      checked={st.is_active}
                      disabled={isPending}
                      onCheckedChange={(v) => handleToggle(st.id, v)}
                    />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  );
}
