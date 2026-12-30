"use client";

import { useState, useTransition } from "react";
import { Loader2, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import {
  createStoreWithAdminAction,
  toggleStoreStatusAction,
} from "@/app/actions/super-admin";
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

export interface StoreSummaryRow {
  id: string;
  name: string;
  slug: string;
  address: string;
  phone: string;
  is_active: boolean;
  created_at: string;
  admin_name: string;
  admin_email: string;
  staff_count: number;
  order_count: number;
}

export function SuperAdminClient({ stores }: { stores: StoreSummaryRow[] }) {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const filtered = stores.filter((s) => {
    const q = search.toLowerCase();
    return (
      s.name.toLowerCase().includes(q) ||
      s.admin_name.toLowerCase().includes(q) ||
      s.admin_email.toLowerCase().includes(q) ||
      s.address.toLowerCase().includes(q)
    );
  });

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formEl = e.currentTarget;
    const formData = new FormData(formEl);

    startTransition(async () => {
      const res = await createStoreWithAdminAction(formData);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Toko UMKM & akun Admin berhasil didaftarkan.");
      formEl.reset();
      setOpen(false);
    });
  };

  const handleToggle = (storeId: string, nextValue: boolean) => {
    startTransition(async () => {
      const res = await toggleStoreStatusAction(storeId, nextValue);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(nextValue ? "Toko diaktifkan." : "Toko dinonaktifkan.");
    });
  };

  return (
    <section className="rounded-xl border border-[rgba(17,24,28,0.09)] bg-white">
      <div className="flex flex-col gap-3 border-b border-[rgba(17,24,28,0.08)] p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#636d77]" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari toko, pemilik, atau email..."
            className="pl-9"
          />
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button variant="brand">
              <Plus className="h-4 w-4" />
              Daftarkan Toko Baru
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Daftarkan UMKM laundry baru</DialogTitle>
              <DialogDescription>
                Membuat profil toko, empat paket layanan dasar otomatis, dan
                akun login untuk Admin pemilik toko.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-3 rounded-lg border border-[rgba(17,24,28,0.09)] bg-[#fafaf8] p-4">
                <p className="text-[13px] font-semibold text-[#11181c]">
                  Data toko laundry
                </p>
                <div className="space-y-1.5">
                  <Label htmlFor="store_name">Nama laundry</Label>
                  <Input
                    id="store_name"
                    name="store_name"
                    placeholder="Contoh: Berkah Laundry"
                    required
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="store_phone">WhatsApp toko</Label>
                    <Input
                      id="store_phone"
                      name="store_phone"
                      placeholder="0812xxxxxxxx"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="store_address">Alamat singkat</Label>
                    <Input
                      id="store_address"
                      name="store_address"
                      placeholder="Jl. Merdeka No. 12"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-3 rounded-lg border border-[rgba(17,24,28,0.09)] bg-[#fafaf8] p-4">
                <p className="text-[13px] font-semibold text-[#11181c]">
                  Akun login Admin Toko
                </p>
                <div className="space-y-1.5">
                  <Label htmlFor="admin_name">Nama pemilik / admin</Label>
                  <Input
                    id="admin_name"
                    name="admin_name"
                    placeholder="Contoh: Siti Aminah"
                    required
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="admin_email">Email login</Label>
                    <Input
                      id="admin_email"
                      name="admin_email"
                      type="email"
                      placeholder="admin@berkahlaundry.com"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="admin_password">Password awal</Label>
                    <Input
                      id="admin_password"
                      name="admin_password"
                      type="password"
                      minLength={6}
                      placeholder="Min. 6 karakter"
                      required
                    />
                  </div>
                </div>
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
                    "Simpan Toko & Admin"
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {filtered.length === 0 ? (
        <div className="py-14 text-center">
          <p className="text-[14.5px] font-medium text-[#11181c]">
            Belum ada toko UMKM terdaftar
          </p>
          <p className="mt-1 text-[13px] text-[#636d77]">
            Gunakan tombol Daftarkan Toko Baru di kanan atas untuk menambah
            mitra pertama.
          </p>
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Toko Laundry</TableHead>
              <TableHead>Admin Pemilik</TableHead>
              <TableHead className="text-right">Pengelola</TableHead>
              <TableHead className="text-right">Nota</TableHead>
              <TableHead>Terdaftar</TableHead>
              <TableHead className="text-right">Akses</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((store) => (
              <TableRow key={store.id}>
                <TableCell>
                  <div className="font-semibold text-[#11181c]">
                    {store.name}
                  </div>
                  <div className="text-[12px] text-[#636d77]">
                    {[store.phone, store.address].filter(Boolean).join(" · ") ||
                      "—"}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="font-medium text-[#11181c]">
                    {store.admin_name}
                  </div>
                  <div className="text-[12px] text-[#636d77]">
                    {store.admin_email}
                  </div>
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {store.staff_count}
                </TableCell>
                <TableCell className="text-right font-semibold text-[#11181c] tabular-nums">
                  {store.order_count}
                </TableCell>
                <TableCell className="text-[12.5px] text-[#636d77] tabular-nums">
                  {formatDateShortID(store.created_at)}
                </TableCell>
                <TableCell className="text-right">
                  <div className="inline-flex items-center gap-2">
                    <Badge
                      variant={store.is_active ? "success" : "destructive"}
                    >
                      {store.is_active ? "Aktif" : "Nonaktif"}
                    </Badge>
                    <Switch
                      checked={store.is_active}
                      disabled={isPending}
                      onCheckedChange={(val) => handleToggle(store.id, val)}
                      aria-label={`Status aktif ${store.name}`}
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
