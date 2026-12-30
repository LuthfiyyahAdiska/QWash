"use client";

import { useState, useTransition } from "react";
import { Loader2, Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import {
  saveServiceAction,
  toggleServiceActiveAction,
} from "@/app/actions/services";
import {
  inferProcessTypeFromName,
  SERVICE_PROCESS_MAP,
  SERVICE_PROCESS_TYPES,
  SERVICE_UNITS,
} from "@/lib/constants";
import { formatRupiah } from "@/lib/format";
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
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Service, ServiceProcessType } from "@/types/database";

export function ServicesManager({ services }: { services: Service[] }) {
  const [editing, setEditing] = useState<Service | null>(null);
  const [selectedProcess, setSelectedProcess] =
    useState<ServiceProcessType>("wash_iron");
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const openCreate = () => {
    setEditing(null);
    setSelectedProcess("wash_iron");
    setOpen(true);
  };

  const openEdit = (svc: Service) => {
    setEditing(svc);
    setSelectedProcess(
      svc.process_type ?? inferProcessTypeFromName(svc.name)
    );
    setOpen(true);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await saveServiceAction(formData);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(
        editing
          ? "Layanan & alur proses diperbarui."
          : "Layanan baru berhasil ditambahkan."
      );
      setOpen(false);
    });
  };

  const handleToggle = (id: string, nextVal: boolean) => {
    startTransition(async () => {
      const res = await toggleServiceActiveAction(id, nextVal);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(
        nextVal ? "Layanan diaktifkan." : "Layanan dinonaktifkan."
      );
    });
  };

  return (
    <section className="rounded-xl border border-[rgba(17,24,28,0.09)] bg-white">
      <div className="flex flex-col gap-3 border-b border-[rgba(17,24,28,0.08)] p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <h2 className="font-display text-[16px] font-semibold text-[#11181c]">
            Daftar paket &amp; alur proses
          </h2>
          <p className="text-[13px] text-[#636d77]">
            Setiap layanan menentukan tahapan pengerjaan yang muncul pada kasir
            dan halaman pelacakan resi pelanggan.
          </p>
        </div>

        <Button variant="brand" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Tambah Layanan
        </Button>
      </div>

      {services.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-[14.5px] font-medium text-[#11181c]">
            Belum ada layanan terdaftar
          </p>
          <p className="mt-1 text-[13px] text-[#636d77]">
            Tambahkan layanan kiloan atau satuan pertama untuk toko ini.
          </p>
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Layanan</TableHead>
              <TableHead>Alur Pengerjaan</TableHead>
              <TableHead className="text-right">Tarif</TableHead>
              <TableHead className="text-right">Estimasi</TableHead>
              <TableHead className="text-right">Status</TableHead>
              <TableHead className="text-right">Ubah</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {services.map((svc) => {
              const pType =
                svc.process_type ?? inferProcessTypeFromName(svc.name);
              const pCfg =
                SERVICE_PROCESS_MAP[pType] ?? SERVICE_PROCESS_MAP.wash_iron;

              return (
                <TableRow key={svc.id}>
                  <TableCell>
                    <div className="font-medium text-[#11181c]">{svc.name}</div>
                    <div className="text-[12px] text-[#636d77]">
                      per {svc.unit}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-[13px] font-medium text-[#11181c]">
                      {pCfg.label}
                    </div>
                    <div className="text-[11.5px] text-[#636d77]">
                      {pCfg.flowSummary}
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-semibold text-[#11181c] tabular-nums">
                    {formatRupiah(svc.price)}
                  </TableCell>
                  <TableCell className="text-right text-[13px] text-[#636d77] tabular-nums">
                    {svc.estimated_days === 0
                      ? "Hari yang sama"
                      : `${svc.estimated_days} hari`}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-2">
                      <Badge variant={svc.is_active ? "success" : "secondary"}>
                        {svc.is_active ? "Aktif" : "Nonaktif"}
                      </Badge>
                      <Switch
                        checked={svc.is_active}
                        disabled={isPending}
                        onCheckedChange={(v) => handleToggle(svc.id, v)}
                      />
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openEdit(svc)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Ubah layanan laundry" : "Tambah layanan baru"}
            </DialogTitle>
            <DialogDescription>
              Pilih alur proses yang sesuai agar kasir dan pelanggan hanya
              melihat tahapan yang benar-benar dikerjakan.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <input type="hidden" name="id" value={editing?.id ?? ""} />

            <div className="space-y-1.5">
              <Label htmlFor="svc_name">Nama layanan</Label>
              <Input
                id="svc_name"
                name="name"
                defaultValue={editing?.name ?? ""}
                placeholder="Contoh: Cuci Saja Reguler"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="svc_process">Alur pengerjaan pakaian</Label>
              <select
                id="svc_process"
                name="process_type"
                value={selectedProcess}
                onChange={(e) =>
                  setSelectedProcess(e.target.value as ServiceProcessType)
                }
                className="flex h-10 w-full rounded-lg border border-input bg-white px-3 text-[14px] text-[#11181c] focus:outline-none focus:ring-2 focus:ring-[#0b6bcb]/25"
              >
                {SERVICE_PROCESS_TYPES.map((pt) => (
                  <option key={pt.value} value={pt.value}>
                    {pt.label}
                  </option>
                ))}
              </select>
              <p className="rounded-md bg-[#f6f6f3] px-2.5 py-1.5 text-[12px] text-[#3a444c]">
                Tahapan: {SERVICE_PROCESS_MAP[selectedProcess].flowSummary}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="svc_unit">Satuan hitung</Label>
                <select
                  id="svc_unit"
                  name="unit"
                  defaultValue={editing?.unit ?? "kg"}
                  className="flex h-10 w-full rounded-lg border border-input bg-white px-3 text-[14px] text-[#11181c] focus:outline-none focus:ring-2 focus:ring-[#0b6bcb]/25"
                >
                  {SERVICE_UNITS.map((u) => (
                    <option key={u.value} value={u.value}>
                      {u.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="svc_price">Tarif (Rp)</Label>
                <Input
                  id="svc_price"
                  name="price"
                  type="number"
                  min={0}
                  step={500}
                  defaultValue={editing?.price ?? 7000}
                  className="tabular-nums"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="svc_days">Estimasi pengerjaan (hari)</Label>
              <Input
                id="svc_days"
                name="estimated_days"
                type="number"
                min={0}
                defaultValue={editing?.estimated_days ?? 2}
                className="tabular-nums"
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
                  "Simpan Layanan"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
