"use client";

import { useRouter } from "next/navigation";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Download } from "lucide-react";
import { INDONESIAN_MONTHS, ORDER_STATUS_MAP } from "@/lib/constants";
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

export interface DailyRevenuePoint {
  day: string;
  cash: number;
  qris: number;
  total: number;
}

export function MonthlyReportsClient({
  storeName,
  selectedMonth,
  selectedYear,
  availableYears,
  orders,
  dailySeries,
}: {
  storeName: string;
  selectedMonth: number;
  selectedYear: number;
  availableYears: number[];
  orders: Order[];
  dailySeries: DailyRevenuePoint[];
}) {
  const router = useRouter();

  const paidOrders = orders.filter((o) => o.payment_status === "paid");
  const unpaidOrders = orders.filter((o) => o.payment_status === "unpaid");

  const totalPaidRevenue = paidOrders.reduce(
    (s, o) => s + (o.total_amount ?? 0),
    0
  );
  const cashRevenue = paidOrders
    .filter((o) => o.payment_method === "cash")
    .reduce((s, o) => s + (o.total_amount ?? 0), 0);
  const qrisRevenue = paidOrders
    .filter((o) => o.payment_method === "qris")
    .reduce((s, o) => s + (o.total_amount ?? 0), 0);
  const unpaidTotal = unpaidOrders.reduce(
    (s, o) => s + (o.total_amount ?? 0),
    0
  );

  const monthLabel = INDONESIAN_MONTHS[selectedMonth - 1] ?? "";

  const handleFilterChange = (nextMonth: number, nextYear: number) => {
    router.push(`/dashboard/reports?month=${nextMonth}&year=${nextYear}`);
  };

  const handleExportCsv = () => {
    const headers = [
      "No. Resi",
      "Tanggal Masuk",
      "Nama Pelanggan",
      "No. WhatsApp",
      "Status Cucian",
      "Status Pembayaran",
      "Metode Bayar",
      "Total (IDR)",
    ];

    const escapeCsv = (val: string | number) => {
      const str = String(val ?? "");
      if (str.includes(",") || str.includes('"') || str.includes("\n")) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const rows = orders.map((o) => [
      o.tracking_code,
      formatDateTimeID(o.created_at),
      o.customer_name,
      o.customer_phone,
      ORDER_STATUS_MAP[o.status].label,
      o.payment_status === "paid" ? "Lunas" : "Belum Lunas",
      o.payment_method ? o.payment_method.toUpperCase() : "-",
      o.total_amount,
    ]);

    const csvContent =
      "\uFEFF" +
      [headers, ...rows]
        .map((row) => row.map(escapeCsv).join(","))
        .join("\r\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const safeStore = storeName.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    link.href = url;
    link.setAttribute(
      "download",
      `laporan-${safeStore}-${selectedYear}-${String(selectedMonth).padStart(2, "0")}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Period Scope & Export Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedMonth}
            onChange={(e) =>
              handleFilterChange(Number(e.target.value), selectedYear)
            }
            aria-label="Pilih Bulan"
            className="h-10 rounded-lg border border-input bg-white px-3 text-[14px] font-medium text-[#11181c] focus:outline-none focus:ring-2 focus:ring-[#0b6bcb]/25"
          >
            {INDONESIAN_MONTHS.map((m, idx) => (
              <option key={m} value={idx + 1}>
                {m}
              </option>
            ))}
          </select>

          <select
            value={selectedYear}
            onChange={(e) =>
              handleFilterChange(selectedMonth, Number(e.target.value))
            }
            aria-label="Pilih Tahun"
            className="h-10 rounded-lg border border-input bg-white px-3 text-[14px] font-medium text-[#11181c] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0b6bcb]/25"
          >
            {availableYears.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>
        </div>

        <Button
          variant="outline"
          onClick={handleExportCsv}
          disabled={orders.length === 0}
        >
          <Download className="h-4 w-4" />
          Unduh CSV ({monthLabel} {selectedYear})
        </Button>
      </div>

      {/* Data Picture Section: Headline Finding + Direct Series Labels + Chart */}
      <section className="rounded-xl border border-[rgba(17,24,28,0.09)] bg-white p-5 sm:p-7 space-y-6">
        <div className="flex flex-col gap-4 border-b border-[rgba(17,24,28,0.08)] pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-[13px] font-medium text-[#636d77]">
              Total pemasukan lunas &middot; {monthLabel} {selectedYear}
            </p>
            <p className="mt-1 font-display text-[34px] font-bold leading-none tracking-[-0.035em] text-[#11181c] tabular-nums sm:text-[40px]">
              {formatRupiah(totalPaidRevenue)}
            </p>
            <p className="mt-2 text-[13.5px] text-[#3a444c]">
              Terkumpul dari{" "}
              <strong className="text-[#11181c]">{paidOrders.length}</strong>{" "}
              nota lunas (total {orders.length} pesanan masuk bulan ini).
            </p>
          </div>

          {/* Direct Series Breakdown (Replaces separate chart legend & reconciles sums) */}
          <div className="grid grid-cols-3 gap-5 tabular-nums sm:gap-8">
            <div>
              <p className="flex items-center gap-1.5 text-[12.5px] text-[#636d77]">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#0b6bcb]" />
                Cash (Tunai)
              </p>
              <p className="mt-1 font-display text-[17px] font-bold text-[#11181c]">
                {formatRupiah(cashRevenue)}
              </p>
            </div>

            <div>
              <p className="flex items-center gap-1.5 text-[12.5px] text-[#636d77]">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#11181c]" />
                QRIS Toko
              </p>
              <p className="mt-1 font-display text-[17px] font-bold text-[#11181c]">
                {formatRupiah(qrisRevenue)}
              </p>
            </div>

            <div>
              <p className="text-[12.5px] text-[#636d77]">Belum lunas</p>
              <p className="mt-1 font-display text-[17px] font-bold text-amber-800">
                {formatRupiah(unpaidTotal)}
              </p>
              <p className="text-[11px] text-[#636d77]">
                {unpaidOrders.length} nota terbuka
              </p>
            </div>
          </div>
        </div>

        {/* Daily Revenue Bar Chart */}
        <div>
          <p className="mb-3 text-[12.5px] font-medium text-[#636d77]">
            Pemasukan lunas per tanggal (1–{dailySeries.length} {monthLabel})
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={dailySeries}
                margin={{ top: 6, right: 4, left: -8, bottom: 0 }}
              >
                <CartesianGrid
                  vertical={false}
                  stroke="rgba(17,24,28,0.08)"
                />
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "#636d77" }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "#636d77" }}
                  tickFormatter={(v) =>
                    v >= 1000000
                      ? `${(v / 1000000).toFixed(1)}jt`
                      : v >= 1000
                        ? `${Math.round(v / 1000)}rb`
                        : String(v)
                  }
                />
                <Tooltip
                  formatter={(value: number, name: string) => [
                    formatRupiah(value),
                    name === "cash" ? "Cash (Tunai)" : "QRIS Toko",
                  ]}
                  labelFormatter={(label) =>
                    `${label} ${monthLabel} ${selectedYear}`
                  }
                  contentStyle={{
                    borderRadius: "8px",
                    borderColor: "rgba(17,24,28,0.12)",
                    fontSize: "12.5px",
                  }}
                />
                <Bar dataKey="cash" stackId="rev" fill="#0b6bcb" />
                <Bar
                  dataKey="qris"
                  stackId="rev"
                  fill="#11181c"
                  radius={[3, 3, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Source Ledger Rows */}
      <section className="rounded-xl border border-[rgba(17,24,28,0.09)] bg-white">
        <div className="border-b border-[rgba(17,24,28,0.08)] px-5 py-4 sm:px-6">
          <h2 className="font-display text-[16px] font-semibold text-[#11181c]">
            Buku transaksi {monthLabel} {selectedYear}
          </h2>
          <p className="text-[13px] text-[#636d77]">
            Seluruh nota yang masuk pada periode terpilih beserta status
            pembayarannya.
          </p>
        </div>

        {orders.length === 0 ? (
          <div className="py-12 text-center text-[14px] text-[#636d77]">
            Tidak ada transaksi tercatat pada {monthLabel} {selectedYear}.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>No. Resi</TableHead>
                <TableHead>Tanggal</TableHead>
                <TableHead>Pelanggan</TableHead>
                <TableHead>Tahap</TableHead>
                <TableHead>Pembayaran</TableHead>
                <TableHead className="text-right">Nominal</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell className="font-mono text-[13px] font-bold text-[#11181c]">
                    {order.tracking_code}
                  </TableCell>
                  <TableCell className="tabular-nums text-[12.5px] text-[#636d77]">
                    {formatDateTimeID(order.created_at)}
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
                    <Badge
                      variant={ORDER_STATUS_MAP[order.status].badgeVariant}
                    >
                      {ORDER_STATUS_MAP[order.status].label}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        order.payment_status === "paid" ? "success" : "warning"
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
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>
    </div>
  );
}
