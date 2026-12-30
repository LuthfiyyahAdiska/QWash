import { requireStoreAccess } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { OrdersManager } from "@/components/orders-manager";
import type { Order } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function OrdersListPage() {
  const { store } = await requireStoreAccess();
  const supabase = await createClient();

  const { data: ordersData } = await supabase
    .from("orders")
    .select("*, order_items(*)")
    .eq("store_id", store.id)
    .order("created_at", { ascending: false })
    .limit(200);

  const orders = (ordersData ?? []) as Order[];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[25px] font-bold tracking-[-0.03em] text-[#11181c]">
          Antrean &amp; riwayat pesanan
        </h1>
        <p className="mt-1 text-[14px] text-[#636d77]">
          Perbarui tahapan cucian pelanggan hingga selesai, catat pelunasan,
          atau buka kembali struk cetak dan WhatsApp.
        </p>
      </div>

      <OrdersManager orders={orders} />
    </div>
  );
}
