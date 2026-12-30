import Link from "next/link";
import { requireStoreAccess } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { NewOrderPos } from "@/components/new-order-pos";
import type { Service } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function NewOrderPage() {
  const { store } = await requireStoreAccess();
  const supabase = await createClient();

  const { data: servicesData } = await supabase
    .from("services")
    .select("*")
    .eq("store_id", store.id)
    .eq("is_active", true)
    .order("name", { ascending: true });

  const services = (servicesData ?? []) as Service[];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h1 className="font-display text-[25px] font-bold tracking-[-0.03em] text-[#11181c]">
            Buat nota cucian baru
          </h1>
          <p className="mt-1 text-[14px] text-[#636d77]">
            Isi rincian di kiri dan periksa draft struk secara langsung di panel
            kanan.
          </p>
        </div>
        <Link
          href="/dashboard/orders"
          className="text-[13.5px] font-medium text-[#3a444c] hover:text-[#11181c]"
        >
          Daftar pesanan
        </Link>
      </div>

      <NewOrderPos services={services} storeName={store.name} />
    </div>
  );
}
