"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Loader2, Plus, Printer, Search } from "lucide-react";
import { toast } from "sonner";
import {
  recordOrderPaymentAction,
  updateOrderStatusAction,
} from "@/app/actions/orders";
import {
  getNextWorkflowAction,
  ORDER_STATUS_MAP,
  ORDER_STATUS_STEPS,
  resolveOrderWorkflowSteps,
} from "@/lib/constants";
import { formatDateTimeID, formatRupiah } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Order, OrderStatus, PaymentMethod } from "@/types/database";

export function OrdersManager({ orders }: { orders: Order[] }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("active");
  const [isPending, startTransition] = useTransition();

  const [paymentModal, setPaymentModal] = useState<{
    order: Order;
    completeAfterPay: boolean;
  } | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>("cash");

  const filtered = orders.filter((o) => {
    if (statusFilter === "active" && o.status === "completed") {
      return false;
    }
    if (
      statusFilter !== "all" &&
      statusFilter !== "active" &&
      o.status !== statusFilter
    ) {
      return false;
    }
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      o.tracking_code.toLowerCase().includes(q) ||
      o.customer_name.toLowerCase().includes(q) ||
      o.customer_phone.toLowerCase().includes(q)
    );
  });

  const countByStatus = (st: string) => {
    if (st === "all") return orders.length;
    if (st === "active")
      return orders.filter((o) => o.status !== "completed").length;
    return orders.filter((o) => o.status === st).length;
  };

  const filteredPaidSum = filtered
    .filter((o) => o.payment_status === "paid")
    .reduce((sum, o) => sum + (o.total_amount ?? 0), 0);
  const filteredUnpaidSum = filtered
    .filter((o) => o.payment_status === "unpaid")
    .reduce((sum, o) => sum + (o.total_amount ?? 0), 0);

  const handleAdvanceStatus = (order: Order) => {
    const orderSteps = resolveOrderWorkflowSteps(order);
    const { nextStatus } = getNextWorkflowAction(order.status, orderSteps);
    if (!nextStatus) return;

    if (nextStatus === "completed" && order.payment_status === "unpaid") {
      setSelectedMethod("cash");
      setPaymentModal({ order, completeAfterPay: true });
      return;
    }

    startTransition(async () => {
      const res = await updateOrderStatusAction({
        orderId: order.id,
        nextStatus: nextStatus as OrderStatus,
      });
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(
        `${order.tracking_code} dipindahkan ke tahap ${ORDER_STATUS_MAP[nextStatus].label}.`
      );
    });
  };

  const handleConfirmPaymentModal = () => {
    if (!paymentModal) return;
    const { order, completeAfterPay } = paymentModal;

    startTransition(async () => {
      if (completeAfterPay) {
        const res = await updateOrderStatusAction({
          orderId: order.id,
          nextStatus: "completed",
          paymentMethod: selectedMethod,
        });
        if (res.error) {
          toast.error(res.error);
          return;
        }
        toast.success(
          `${order.tracking_code} tercatat Lunas (${selectedMethod.toUpperCase()}) & Selesai.`
        );
      } else {
        const res = await recordOrderPaymentAction({
          orderId: order.id,
          paymentMethod: selectedMethod,
        });
        if (res.error) {
          toast.error(res.error);
          return;
        }
        toast.success(
          `Pembayaran ${order.tracking_code} tercatat Lunas (${selectedMethod.toUpperCase()}).`
        );
      }
      setPaymentModal(null);
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#636d77]" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode resi, pelanggan, atau nomor WA..."
            className="pl-9"
          />
        </div>

        <Button asChild variant="brand">
          <Link href="/dashboard/orders/new">
            <Plus className="h-4 w-4" />
            Buat Nota Baru
          </Link>
        </Button>
      </div>

      {/* Segmented Status Tabs */}
      <Tabs value={statusFilter} onValueChange={setStatusFilter}>
        <TabsList>
          <TabsTrigger value="active">
            Aktif ({countByStatus("active")})
          </TabsTrigger>
          {ORDER_STATUS_STEPS.map((st) => (
            <TabsTrigger key={st.key} value={st.key}>
              {st.shortLabel} ({countByStatus(st.key)})
            </TabsTrigger>
          ))}
          <TabsTrigger value="all">
            Semua ({countByStatus("all")})
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Reconciled Filter Summary Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[rgba(17,24,28,0.08)] bg-white px-4 py-2.5 text-[13px] text-[#3a444c] tabular-nums">
        <span>
          Menampilkan{" "}
          <strong className="text-[#11181c]">{filtered.length}</strong> nota
        </span>
        <div className="flex flex-wrap items-center gap-4">
          <span>
            Lunas:{" "}
            <strong className="text-[#11181c]">
              {formatRupiah(filteredPaidSum)}
            </strong>
          </span>
          <span>
            Belum lunas:{" "}
            <strong className="text-amber-800">
              {formatRupiah(filteredUnpaidSum)}
            </strong>
          </span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[rgba(17,24,28,0.09)] bg-white py-12 text-center">
          <p className="text-[14.5px] font-medium text-[#11181c]">
            Tidak ada nota yang cocok dengan filter ini
          </p>
          <p className="mt-1 text-[13px] text-[#636d77]">
            Ubah tab status di atas atau hapus kata kunci pencarian.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[rgba(17,24,28,0.08)] rounded-xl border border-[rgba(17,24,28,0.09)] bg-white overflow-hidden">
          {filtered.map((order) => {
            const step =
              ORDER_STATUS_MAP[order.status] ?? ORDER_STATUS_MAP.received;
            const orderSteps = resolveOrderWorkflowSteps(order);
            const { nextStatus, nextActionLabel } = getNextWorkflowAction(
              order.status,
              orderSteps
            );

            const itemsSummary =
              order.order_items && order.order_items.length > 0
                ? order.order_items
                    .map(
                      (i) =>
                        `${i.service_name} (${Number(i.quantity)} ${i.unit})`
                    )
                    .join(" · ")
                : "Rincian cucian";

            return (
              <div
                key={order.id}
                className="flex flex-col gap-3.5 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between hover:bg-[#fafaf8] transition-colors"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/dashboard/orders/${order.id}/receipt`}
                      className="font-mono text-[13.5px] font-bold text-[#11181c] hover:text-[#0b6bcb]"
                    >
                      {order.tracking_code}
                    </Link>
                    <Badge variant={step.badgeVariant}>{step.label}</Badge>
                    <Badge
                      variant={
                        order.payment_status === "paid" ? "success" : "warning"
                      }
                    >
                      {order.payment_status === "paid"
                        ? `Lunas · ${order.payment_method?.toUpperCase() ?? "CASH"}`
                        : "Belum lunas"}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-[14px]">
                    <span className="font-semibold text-[#11181c]">
                      {order.customer_name}
                    </span>
                    <span className="tabular-nums text-[12.5px] text-[#636d77]">
                      WA {order.customer_phone}
                    </span>
                    <span className="tabular-nums text-[12.5px] text-[#87929d]">
                      &middot; {formatDateTimeID(order.created_at)}
                    </span>
                  </div>

                  <p className="truncate text-[13px] text-[#4b5660]">
                    {itemsSummary}
                  </p>

                  {/* Order's specific workflow trail */}
                  <div className="flex flex-wrap items-center gap-1 text-[11.5px] text-[#636d77]">
                    <span>Alur:</span>
                    {orderSteps.map((stKey, idx) => {
                      const isCur = stKey === order.status;
                      const isPast = orderSteps.indexOf(order.status) > idx;
                      return (
                        <span key={stKey} className="inline-flex items-center gap-1">
                          {idx > 0 && <span className="text-[#a0aab4]">&rarr;</span>}
                          <span
                            className={
                              isCur
                                ? "font-semibold text-[#0b6bcb]"
                                : isPast
                                  ? "text-[#11181c]"
                                  : "text-[#87929d]"
                            }
                          >
                            {ORDER_STATUS_MAP[stKey].shortLabel}
                          </span>
                        </span>
                      );
                    })}
                  </div>
                </div>

                {/* Right Aligned Figure & Stage Action */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[rgba(17,24,28,0.07)] pt-3 lg:border-t-0 lg:pt-0 lg:justify-end">
                  <div className="mr-3 text-left lg:text-right tabular-nums">
                    <p className="text-[11.5px] text-[#636d77]">Tagihan</p>
                    <p className="font-display text-[16px] font-bold text-[#11181c]">
                      {formatRupiah(order.total_amount)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/dashboard/orders/${order.id}/receipt`}>
                        <Printer className="h-3.5 w-3.5" />
                        Struk
                      </Link>
                    </Button>

                    {order.payment_status === "unpaid" &&
                      order.status !== "completed" && (
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          disabled={isPending}
                          onClick={() => {
                            setSelectedMethod("cash");
                            setPaymentModal({
                              order,
                              completeAfterPay: false,
                            });
                          }}
                        >
                          Catat Bayar
                        </Button>
                      )}

                    {nextStatus && nextActionLabel && (
                      <Button
                        type="button"
                        variant={
                          nextStatus === "completed" ? "default" : "brand"
                        }
                        size="sm"
                        disabled={isPending}
                        onClick={() => handleAdvanceStatus(order)}
                      >
                        {nextActionLabel}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Settlement Dialog */}
      <Dialog
        open={Boolean(paymentModal)}
        onOpenChange={(open) => !open && setPaymentModal(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {paymentModal?.completeAfterPay
                ? "Lunasi & selesaikan pesanan"
                : "Catat pelunasan pesanan"}
            </DialogTitle>
            <DialogDescription>
              {paymentModal?.completeAfterPay
                ? `Nota ${paymentModal.order.tracking_code} belum dilunasi. Pilih metode pembayaran yang diterima sebelum menutup pesanan menjadi Selesai.`
                : `Pilih metode pembayaran yang diterima untuk nota ${paymentModal?.order.tracking_code}.`}
            </DialogDescription>
          </DialogHeader>

          {paymentModal && (
            <div className="space-y-4">
              <div className="flex items-baseline justify-between rounded-lg border border-[rgba(17,24,28,0.1)] bg-[#fafaf8] px-4 py-3 tabular-nums">
                <div>
                  <p className="text-[13px] font-medium text-[#11181c]">
                    {paymentModal.order.customer_name}
                  </p>
                  <p className="font-mono text-[12px] text-[#636d77]">
                    {paymentModal.order.tracking_code}
                  </p>
                </div>
                <p className="font-display text-[19px] font-bold text-[#11181c]">
                  {formatRupiah(paymentModal.order.total_amount)}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedMethod("cash")}
                  className={`rounded-lg border p-3.5 text-left transition-colors cursor-pointer ${
                    selectedMethod === "cash"
                      ? "border-[#11181c] bg-[#fafaf8] ring-1 ring-[#11181c]"
                      : "border-[rgba(17,24,28,0.12)] bg-white"
                  }`}
                >
                  <p className="text-[14px] font-semibold text-[#11181c]">
                    Cash (Tunai)
                  </p>
                  <p className="text-[12px] text-[#636d77]">
                    Dibayar uang tunai
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedMethod("qris")}
                  className={`rounded-lg border p-3.5 text-left transition-colors cursor-pointer ${
                    selectedMethod === "qris"
                      ? "border-[#11181c] bg-[#fafaf8] ring-1 ring-[#11181c]"
                      : "border-[rgba(17,24,28,0.12)] bg-white"
                  }`}
                >
                  <p className="text-[14px] font-semibold text-[#11181c]">
                    QRIS Toko
                  </p>
                  <p className="text-[12px] text-[#636d77]">
                    Scan QRIS milik toko
                  </p>
                </button>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setPaymentModal(null)}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="brand"
              disabled={isPending}
              onClick={handleConfirmPaymentModal}
            >
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Menyimpan...
                </>
              ) : paymentModal?.completeAfterPay ? (
                "Simpan Lunas & Selesai"
              ) : (
                "Simpan Pelunasan"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
