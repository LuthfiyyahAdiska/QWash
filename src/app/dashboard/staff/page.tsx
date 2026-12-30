import { requireStoreAccess } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { StaffManager } from "@/components/staff-manager";
import type { Profile } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function StaffPage() {
  const { store } = await requireStoreAccess({ adminOnly: true });
  const supabase = await createClient();

  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("store_id", store.id)
    .eq("role", "staff")
    .order("created_at", { ascending: false });

  const staffList = (data ?? []) as Profile[];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[25px] font-bold tracking-[-0.03em] text-[#11181c]">
          Akun pengelola kasir
        </h1>
        <p className="mt-1 text-[14px] text-[#636d77]">
          Buat dan atur akses login staf operasional untuk toko{" "}
          <strong className="font-medium text-[#11181c]">{store.name}</strong>.
        </p>
      </div>

      <StaffManager staffList={staffList} />
    </div>
  );
}
