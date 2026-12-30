"use client";

import { useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { updateStoreSettingsAction } from "@/app/actions/settings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Store } from "@/types/database";

export function StoreSettingsForm({ store }: { store: Store }) {
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await updateStoreSettingsAction(formData);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Profil toko & catatan struk disimpan.");
    });
  };

  return (
    <section className="max-w-xl rounded-xl border border-[rgba(17,24,28,0.09)] bg-white p-6">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="store_name">Nama toko laundry</Label>
          <Input
            id="store_name"
            name="name"
            defaultValue={store.name}
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="store_phone">Nomor WhatsApp toko</Label>
          <Input
            id="store_phone"
            name="phone"
            defaultValue={store.phone}
            placeholder="0812xxxxxxxx"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="store_address">Alamat toko</Label>
          <Textarea
            id="store_address"
            name="address"
            rows={2}
            defaultValue={store.address}
            placeholder="Jl. Contoh No. 123, Kecamatan, Kota"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="receipt_footer">Catatan bawah struk</Label>
          <Textarea
            id="receipt_footer"
            name="receipt_footer"
            rows={3}
            defaultValue={store.receipt_footer}
            placeholder="Contoh: Terima kasih! Komplain maksimal 1x24 jam disertai struk."
          />
        </div>

        <div className="pt-2">
          <Button type="submit" variant="brand" disabled={isPending}>
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Menyimpan...
              </>
            ) : (
              "Simpan Pengaturan"
            )}
          </Button>
        </div>
      </form>
    </section>
  );
}
