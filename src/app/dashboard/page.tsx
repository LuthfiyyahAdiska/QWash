import Link from "next/link";
import { Plus, Printer } from "lucide-react";
import { requireStoreAccess } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ORDER_STATUS_MAP } from "@/lib/constants";
import { formatDateTimeID, formatRupiah } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Order } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function DashboardOverviewPage() {
  const { profile, store } = await requireStoreAccess();
  const supabase = await createClient();
  const isAdmin = profile.role === "store_admin";

  const now = new Date();
  const startOfMonth = new Date(
    now.getFullYear(),
    now.getMonth(),
    1
  ).toISOString();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).toISOString();

  const [
    { data: activeOrdersData },
    { data: monthOrdersData },
    { data: queueData },
  ] = await Promise.all([
    supabase
      .from("orders")
      .select("id, status, payment_status, total_amount, created_at")
      .eq("store_id", store.id)
      .neq("status", "completed"),
    supabase
      .from("orders")
      .select("id, total_amount, payment_status, created_at")
      .eq("store_id", store.id)
      .gte("created_at", startOfMonth),
    supabase
      .from("orders")
      .select("*")
      .eq("store_id", store.id)
      .neq("status", "completed")
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  const activeOrders = activeOrdersData ?? [];
  const monthOrders = monthOrdersData ?? [];
  const workQueue = (queueData ?? []) as Order[];

  const todayCount = monthOrders.filter(
    (o) => o.created_at >= startOfToday
  ).length;
  const processingCount = activeOrders.filter((o) =>
    ["received", "washing", "ironing", "folding"].includes(o.status)
  ).length;
  const readyCount = activeOrders.filter((o) => o.status === "ready").length;
  const unpaidActiveSum = activeOrders
    .filter((o) => o.payment_status === "unpaid")
    .reduce((sum, o) => sum + (o.total_amount ?? 0), 0);
  const monthPaidRevenue = monthOrders
    .filter((o) => o.payment_status === "paid")
    .reduce((sum, o) => sum + (o.total_amount ?? 0), 0);

  return (
    <div className="space-y-7">
      {/* Workspace Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[13px] font-medium text-[#636d77]">
            {store.name} &middot; {isAdmin ? "Ruang Admin" : "Meja Kasir"}
          </p>
          <h1 className="mt-0.5 font-display text-[26px] font-bold tracking-[-0.03em] text-[#11181c]">
            Pekerjaan berjalan hari ini
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button asChild variant="brand">
            <Link href="/dashboard/orders/new">
              <Plus className="h-4 w-4" />
              Buat Nota Baru
            </Link>
          </Button>
          {isAdmin && (
            <Button asChild variant="outline">
              <Link href="/dashboard/reports">Lihat Laporan Bulanan</Link>
            </Button>
          )}
        </div>
      </div>

      {/* Unified Typographic Metric Strip (No Rainbow Icon Boxes) */}
      <section
        aria-label="Ringkasan angka operasional"
        className="grid grid-cols-2 divide-y divide-[rgba(17,24,28,0.08)] rounded-xl border border-[rgba(17,24,28,0.09)] bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0"
      >
        <div className="p-5">
          <p className="text-[13px] text-[#636d77]">Masuk hari ini</p>
          <p className="mt-1.5 font-display text-[28px] font-bold leading-none tracking-[-0.03em] text-[#11181c] tabular-nums">
            {todayCount}
          </p>
          <p className="mt-1.5 text-[12px] text-[#636d77]">nota baru</p>
        </div>

        <div className="p-5 border-l border-[rgba(17,24,28,0.08)] sm:border-l-0">
          <p className="text-[13px] text-[#636d77]">Sedang dikerjakan</p>
          <p className="mt-1.5 font-display text-[28px] font-bold leading-none tracking-[-0.03em] text-[#11181c] tabular-nums">
            {processingCount}
          </p>
          <p className="mt-1.5 text-[12px] text-[#636d77]">
            cuci &amp; setrika
          </p>
        </div>

        <div className="p-5">
          <p className="text-[13px] text-[#636d77]">Siap diambil</p>
          <p className="mt-1.5 font-display text-[28px] font-bold leading-none tracking-[-0.03em] text-[#0b6bcb] tabular-nums">
            {readyCount}
          </p>
          <p className="mt-1.5 text-[12px] text-[#636d77]">
            menunggu pelanggan
          </p>
        </div>

        <div className="p-5 border-l border-[rgba(17,24,28,0.08)] sm:border-l-0">
          {isAdmin ? (
            <>
              <p className="text-[13px] text-[#636d77]">Omzet lunas bulan ini</p>
              <p className="mt-1.5 font-display text-[22px] font-bold leading-tight tracking-[-0.025em] text-[#11181c] tabular-nums truncate">
                {formatRupiah(monthPaidRevenue)}
              </p>
              <p className="mt-1.5 text-[12px] text-[#636d77] tabular-nums">
                Belum lunas: {formatRupiah(unpaidActiveSum)}
              </p>
            </>
          ) : (
            <>
              <p className="text-[13px] text-[#636d77]">Tagihan saat ambil</p>
              <p className="mt-1.5 font-display text-[22px] font-bold leading-tight tracking-[-0.025em] text-[#11181c] tabular-nums truncate">
                {formatRupiah(unpaidActiveSum)}
              </p>
              <p className="mt-1.5 text-[12px] text-[#636d77]">
                dari antrean aktif
              </p>
            </>
          )}
        </div>
      </section>

      {/* Work in Progress Queue */}
      <section className="rounded-xl border border-[rgba(17,24,28,0.09)] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(17,24,28,0.08)] px-5 py-4 sm:px-6">
          <div>
            <h2 className="font-display text-[17px] font-semibold text-[#11181c]">
              Antrean cucian aktif
            </h2>
            <p className="text-[13px] text-[#636d77]">
              Pesanan yang belum diambil pelanggan. Buka halaman Pesanan untuk
              memajukan tahap pengerjaan.
            </p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/orders">Kelola Semua Pesanan</Link>
          </Button>
        </div>

        {workQueue.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-[15px] font-medium text-[#11181c]">
              Tidak ada cucian yang sedang mengantre
            </p>
            <p className="mt-1 text-[13.5px] text-[#636d77]">
              Seluruh pesanan sebelumnya sudah selesai diambil, atau belum ada
              nota baru hari ini.
            </p>
            <Button asChild variant="brand" size="sm" className="mt-4">
              <Link href="/dashboard/orders/new">
                <Plus className="h-4 w-4" />
                Catat Pesanan Masuk
              </Link>
            </Button>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>No. Resi</TableHead>
                <TableHead>Pelanggan</TableHead>
                <TableHead>Tahap</TableHead>
                <TableHead>Pembayaran</TableHead>
                <TableHead className="text-right">Tagihan</TableHead>
                <TableHead className="text-right">Nota</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {workQueue.map((order) => {
                const step = ORDER_STATUS_MAP[order.status];
                return (
                  <TableRow key={order.id}>
                    <TableCell>
                      <Link
                        href={`/dashboard/orders/${order.id}/receipt`}
                        className="font-mono text-[13px] font-bold text-[#11181c] hover:text-[#0b6bcb]"
                      >
                        {order.tracking_code}
                      </Link>
                      <div className="tabular-nums text-[12px] text-[#636d77]">
                        {formatDateTimeID(order.created_at)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="font-medium text-[#11181c]">
                        {order.customer_name}
                      </div>
                      <div className="tabular-nums text-[12px] text-[#636d77]">
                        {order.customer_phone}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={step.badgeVariant}>{step.label}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          order.payment_status === "paid"
                            ? "success"
                            : "warning"
                        }
                      >
                        {order.payment_status === "paid"
                          ? `Lunas · ${order.payment_method?.toUpperCase() ?? "CASH"}`
                          : "Belum lunas"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-semibold text-[#11181c] tabular-nums">
                      {formatRupiah(order.total_amount)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button asChild variant="ghost" size="sm">
                        <Link href={`/dashboard/orders/${order.id}/receipt`}>
                          <Printer className="h-3.5 w-3.5" />
                          Struk
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </section>
    </div>
  );
}
