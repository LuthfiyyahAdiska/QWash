import { requireStoreAccess } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ServicesManager } from "@/components/services-manager";
import type { Service } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function ServicesPage() {
  const { store } = await requireStoreAccess({ adminOnly: true });
  const supabase = await createClient();

  const { data } = await supabase
    .from("services")
    .select("*")
    .eq("store_id", store.id)
    .order("created_at", { ascending: true });

  const services = (data ?? []) as Service[];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[25px] font-bold tracking-[-0.03em] text-[#11181c]">
          Master layanan &amp; tarif
        </h1>
        <p className="mt-1 text-[14px] text-[#636d77]">
          Atur tarif cucian kiloan maupun satuan untuk meja kasir{" "}
          <strong className="font-medium text-[#11181c]">{store.name}</strong>.
        </p>
      </div>

      <ServicesManager services={services} />
    </div>
  );
}
