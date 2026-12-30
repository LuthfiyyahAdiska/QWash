import Link from "next/link";
import { LogOut } from "lucide-react";
import { requireSuperAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { logoutAction } from "@/app/actions/auth";
import {
  SuperAdminClient,
  type StoreSummaryRow,
} from "@/components/super-admin-client";
import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { Profile, Store } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function SuperAdminPage() {
  const superAdmin = await requireSuperAdmin();
  const adminDb = createAdminClient();

  const [{ data: storesData }, { data: profilesData }, { data: ordersData }] =
    await Promise.all([
      adminDb
        .from("stores")
        .select("*")
        .order("created_at", { ascending: false }),
      adminDb.from("profiles").select("*").neq("role", "super_admin"),
      adminDb.from("orders").select("id, store_id"),
    ]);

  const stores = (storesData ?? []) as Store[];
  const profiles = (profilesData ?? []) as Profile[];
  const orders = (ordersData ?? []) as { id: string; store_id: string }[];

  const rows: StoreSummaryRow[] = stores.map((store) => {
    const storeProfiles = profiles.filter((p) => p.store_id === store.id);
    const storeAdmin = storeProfiles.find((p) => p.role === "store_admin");
    const staffCount = storeProfiles.filter((p) => p.role === "staff").length;
    const orderCount = orders.filter((o) => o.store_id === store.id).length;

    return {
      id: store.id,
      name: store.name,
      slug: store.slug,
      address: store.address,
      phone: store.phone,
      is_active: store.is_active,
      created_at: store.created_at,
      admin_name: storeAdmin?.full_name ?? "-",
      admin_email: storeAdmin?.email ?? "-",
      staff_count: staffCount,
      order_count: orderCount,
    };
  });

  const activeStoresCount = stores.filter((s) => s.is_active).length;

  return (
    <div className="min-h-screen bg-[#f6f6f3]">
      <header className="sticky top-0 z-30 border-b border-[rgba(17,24,28,0.09)] bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          <Link href="/super-admin" className="flex items-center gap-2.5">
            <BrandMark size="md" />
            <div className="flex items-center gap-2">
              <span className="font-display text-[17px] font-bold tracking-[-0.03em] text-[#11181c]">
                QWash
              </span>
              <Badge variant="secondary">Super Admin</Badge>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <span className="hidden text-[13px] text-[#636d77] sm:inline">
              {superAdmin.full_name}
            </span>
            <form action={logoutAction}>
              <Button type="submit" variant="outline" size="sm">
                <LogOut className="h-3.5 w-3.5" />
                Keluar
              </Button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-5 py-8 sm:px-8">
        <div>
          <h1 className="font-display text-[26px] font-bold tracking-[-0.03em] text-[#11181c]">
            Manajemen mitra toko laundry
          </h1>
          <p className="mt-1 text-[14px] text-[#636d77]">
            Daftarkan toko UMKM baru beserta akun Admin pemiliknya dan atur izin
            operasional tiap toko.
          </p>
        </div>

        {/* Clean Typographic Metric Strip */}
        <section className="grid grid-cols-3 divide-x divide-[rgba(17,24,28,0.08)] rounded-xl border border-[rgba(17,24,28,0.09)] bg-white">
          <div className="p-5">
            <p className="text-[13px] text-[#636d77]">UMKM terdaftar</p>
            <p className="mt-1.5 font-display text-[28px] font-bold leading-none text-[#11181c] tabular-nums">
              {stores.length}
            </p>
          </div>
          <div className="p-5">
            <p className="text-[13px] text-[#636d77]">Toko aktif</p>
            <p className="mt-1.5 font-display text-[28px] font-bold leading-none text-[#0b6bcb] tabular-nums">
              {activeStoresCount}
            </p>
          </div>
          <div className="p-5">
            <p className="text-[13px] text-[#636d77]">Total nota tercatat</p>
            <p className="mt-1.5 font-display text-[28px] font-bold leading-none text-[#11181c] tabular-nums">
              {orders.length}
            </p>
          </div>
        </section>

        <SuperAdminClient stores={rows} />
      </main>
    </div>
  );
}
