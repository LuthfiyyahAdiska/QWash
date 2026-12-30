import { requireStoreAccess } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  MonthlyReportsClient,
  type DailyRevenuePoint,
} from "@/components/monthly-reports-client";
import type { Order } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; year?: string }>;
}) {
  const { store } = await requireStoreAccess({ adminOnly: true });
  const supabase = await createClient();
  const sp = await searchParams;

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  const selectedMonth = Math.min(
    12,
    Math.max(1, Number(sp.month) || currentMonth)
  );
  const selectedYear = Number(sp.year) || currentYear;

  const startDate = new Date(selectedYear, selectedMonth - 1, 1);
  const endDate = new Date(selectedYear, selectedMonth, 1);

  const { data: ordersData } = await supabase
    .from("orders")
    .select("*")
    .eq("store_id", store.id)
    .gte("created_at", startDate.toISOString())
    .lt("created_at", endDate.toISOString())
    .order("created_at", { ascending: false });

  const orders = (ordersData ?? []) as Order[];

  const daysInMonth = new Date(selectedYear, selectedMonth, 0).getDate();
  const dailyMap = new Map<number, { cash: number; qris: number }>();

  for (let d = 1; d <= daysInMonth; d++) {
    dailyMap.set(d, { cash: 0, qris: 0 });
  }

  for (const order of orders) {
    if (order.payment_status !== "paid") continue;
    const orderDate = new Date(order.created_at);
    const dayNum = orderDate.getDate();
    const bucket = dailyMap.get(dayNum);
    if (!bucket) continue;

    if (order.payment_method === "qris") {
      bucket.qris += order.total_amount ?? 0;
    } else {
      bucket.cash += order.total_amount ?? 0;
    }
  }

  const dailySeries: DailyRevenuePoint[] = Array.from(dailyMap.entries()).map(
    ([dayNum, val]) => ({
      day: String(dayNum).padStart(2, "0"),
      cash: val.cash,
      qris: val.qris,
      total: val.cash + val.qris,
    })
  );

  const availableYears = [
    currentYear - 2,
    currentYear - 1,
    currentYear,
    currentYear + 1,
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[25px] font-bold tracking-[-0.03em] text-[#11181c]">
          Laporan keuangan bulanan
        </h1>
        <p className="mt-1 text-[14px] text-[#636d77]">
          Rekonsiliasi pemasukan lunas Cash dan QRIS, tagihan terbuka, serta
          unduhan CSV untuk pembukuan{" "}
          <strong className="font-medium text-[#11181c]">{store.name}</strong>.
        </p>
      </div>

      <MonthlyReportsClient
        storeName={store.name}
        selectedMonth={selectedMonth}
        selectedYear={selectedYear}
        availableYears={availableYears}
        orders={orders}
        dailySeries={dailySeries}
      />
    </div>
  );
}
