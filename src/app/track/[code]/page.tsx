import Link from "next/link";
import { Check, MapPin, MessageCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import {
  ORDER_STATUS_MAP,
  PAYMENT_METHOD_LABELS,
  resolveOrderWorkflowSteps,
} from "@/lib/constants";
import {
  formatDateTimeID,
  formatRupiah,
  normalizeWhatsAppPhone,
} from "@/lib/format";
import { BrandMark } from "@/components/brand-mark";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TrackingSearchForm } from "@/components/tracking-search-form";
import { EnvSetupBanner } from "@/components/env-banner";
import type { OrderStatus, PublicTrackingResponse } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function TrackDetailPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const decodedCode = decodeURIComponent(code).trim().toUpperCase();
  const configured = isSupabaseConfigured();

  let tracking: PublicTrackingResponse = { found: false };

  if (configured) {
    const supabase = await createClient();
    const { data } = await supabase.rpc("get_order_tracking", {
      p_tracking_code: decodedCode,
    });
    if (data && typeof data === "object") {
      tracking = data as PublicTrackingResponse;
    }
  }

  const activeStepKeys = resolveOrderWorkflowSteps({
    workflow_steps: tracking.workflow_steps,
    status: tracking.status,
    order_items: tracking.items,
  });

  const activeSteps = activeStepKeys.map((key) => ORDER_STATUS_MAP[key]);
  const currentStatusIndex = tracking.status
    ? activeStepKeys.indexOf(tracking.status)
    : -1;

  const logTimestampMap = new Map<OrderStatus, string>();
  tracking.status_logs?.forEach((log) => {
    logTimestampMap.set(log.status, log.created_at);
  });

  const storeWaPhone = tracking.store_phone
    ? normalizeWhatsAppPhone(tracking.store_phone)
    : "";

  return (
    <div className="min-h-screen bg-[#f6f6f3] px-5 py-8 sm:px-8 sm:py-12">
      <div className="mx-auto max-w-2xl space-y-6">
        <header className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <BrandMark size="sm" />
            <span className="font-display text-[17px] font-bold tracking-[-0.03em] text-[#11181c]">
              QWash
            </span>
          </Link>
          <Link
            href="/"
            className="text-[13.5px] font-medium text-[#3a444c] hover:text-[#11181c]"
          >
            Cari resi lain
          </Link>
        </header>

        {!configured && <EnvSetupBanner />}

        {/* CASE 1: RESI NOT FOUND */}
        {configured && !tracking.found && (
          <div className="rounded-xl border border-[rgba(17,24,28,0.1)] bg-white p-6 sm:p-8 space-y-4">
            <div>
              <h1 className="font-display text-[22px] font-bold text-[#11181c]">
                Resi {decodedCode} tidak ditemukan
              </h1>
              <p className="mt-1.5 text-[14.5px] leading-relaxed text-[#3a444c]">
                Periksa kembali huruf dan tanda hubung pada struk Anda (contoh:{" "}
                <span className="font-mono text-[#11181c]">QW-2612-8K4P</span>).
              </p>
            </div>

            <div className="pt-1">
              <TrackingSearchForm defaultValue={decodedCode} compact />
            </div>
          </div>
        )}

        {/* CASE 2: COMPLETED (PRIVACY SAFE FOLIO) */}
        {tracking.found && tracking.completed && (
          <article className="paper-ticket rounded-xl p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[rgba(17,24,28,0.08)] pb-4">
              <div>
                <p className="text-[13px] font-medium text-[#636d77]">
                  {tracking.store_name}
                </p>
                <p className="mt-0.5 font-mono text-[15px] font-bold text-[#11181c]">
                  {tracking.tracking_code}
                </p>
              </div>
              <Badge variant="success">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                Selesai &amp; Diambil
              </Badge>
            </div>

            <div className="space-y-2">
              <h1 className="font-display text-[24px] font-bold tracking-[-0.025em] text-[#11181c]">
                Pesanan ini sudah selesai dan telah diambil.
              </h1>
              <p className="text-[14.5px] leading-relaxed text-[#3a444c]">
                Terima kasih telah mencuci di{" "}
                <strong className="font-semibold text-[#11181c]">
                  {tracking.store_name}
                </strong>
                . Untuk menjaga privasi pemilik pakaian, daftar cucian dan
                rincian pembayaran ditutup setelah pesanan selesai.
              </p>
            </div>

            <div className="pt-1">
              <Button asChild variant="outline" size="sm">
                <Link href="/">Cek Nomor Resi Lain</Link>
              </Button>
            </div>
          </article>
        )}

        {/* CASE 3: ACTIVE ORDER FOLIO (DYNAMIC STEPS MATCHING ORDERED SERVICES) */}
        {tracking.found && !tracking.completed && tracking.status && (
          <article className="paper-ticket rounded-xl overflow-hidden">
            <div className="border-b border-[rgba(17,24,28,0.08)] p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-[13.5px] font-medium text-[#636d77]">
                    {tracking.store_name}
                  </p>
                  <h1 className="mt-1 font-display text-[26px] font-bold tracking-[-0.03em] text-[#11181c] sm:text-[30px]">
                    {ORDER_STATUS_MAP[tracking.status].label}
                  </h1>
                  <p className="mt-1 text-[14.5px] text-[#3a444c]">
                    {ORDER_STATUS_MAP[tracking.status].description}
                  </p>
                </div>

                <div className="text-left sm:text-right">
                  <p className="font-mono text-[15px] font-bold text-[#11181c]">
                    {tracking.tracking_code}
                  </p>
                  <p className="mt-0.5 text-[13px] text-[#636d77]">
                    Atas nama{" "}
                    <strong className="font-medium text-[#11181c]">
                      {tracking.customer_name}
                    </strong>
                  </p>
                  <div className="mt-2">
                    <Badge
                      variant={
                        tracking.payment_status === "paid"
                          ? "success"
                          : "warning"
                      }
                    >
                      {tracking.payment_status === "paid"
                        ? `Lunas${tracking.payment_method ? ` · ${PAYMENT_METHOD_LABELS[tracking.payment_method]}` : ""}`
                        : "Bayar saat ambil"}
                    </Badge>
                  </div>
                </div>
              </div>
            </div>

            {/* Dynamic Workflow Progress Rail */}
            <div className="border-b border-[rgba(17,24,28,0.08)] bg-[#fafaf8] px-6 py-6 sm:px-8">
              <h2 className="mb-4 text-[13px] font-medium text-[#636d77]">
                Tahapan pengerjaan pesanan ini
              </h2>

              <ol className="space-y-3.5">
                {activeSteps.map((step, idx) => {
                  const isDone = idx < currentStatusIndex;
                  const isCurrent = idx === currentStatusIndex;
                  const reachedAt = logTimestampMap.get(step.key);

                  return (
                    <li
                      key={step.key}
                      className="flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] ${
                            isDone
                              ? "bg-[#11181c] text-white"
                              : isCurrent
                                ? "bg-[#0b6bcb] text-white ring-4 ring-[#0b6bcb]/15"
                                : "border border-[rgba(17,24,28,0.18)] bg-white text-transparent"
                          }`}
                        >
                          {isDone ? (
                            <Check className="h-3 w-3" />
                          ) : isCurrent ? (
                            <span className="h-1.5 w-1.5 rounded-full bg-white" />
                          ) : null}
                        </span>

                        <span
                          className={`text-[14.5px] ${
                            isCurrent
                              ? "font-semibold text-[#0b6bcb]"
                              : isDone
                                ? "font-medium text-[#11181c]"
                                : "text-[#87929d]"
                          }`}
                        >
                          {step.label}
                        </span>
                      </div>

                      {reachedAt ? (
                        <span className="tabular-nums text-[12.5px] text-[#636d77]">
                          {formatDateTimeID(reachedAt)}
                        </span>
                      ) : (
                        <span className="text-[12.5px] text-[#a0aab4]">—</span>
                      )}
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* Aligned Itemized Ledger */}
            <div className="p-6 sm:p-8 space-y-5">
              <h2 className="text-[13px] font-medium text-[#636d77]">
                Rincian cucian
              </h2>

              <div className="divide-y divide-[rgba(17,24,28,0.07)]">
                {tracking.items?.map((item, i) => (
                  <div
                    key={i}
                    className="flex items-baseline justify-between gap-4 py-2.5 text-[14px] tabular-nums"
                  >
                    <div>
                      <p className="font-medium text-[#11181c]">
                        {item.service_name}
                      </p>
                      <p className="text-[12.5px] text-[#636d77]">
                        {Number(item.quantity)} {item.unit} &times;{" "}
                        {formatRupiah(item.unit_price)}
                      </p>
                    </div>
                    <p className="font-semibold text-[#11181c]">
                      {formatRupiah(item.subtotal)}
                    </p>
                  </div>
                ))}
              </div>

              {tracking.notes && (
                <div className="rounded-lg bg-[#f6f6f3] px-3.5 py-2.5 text-[13px] text-[#3a444c]">
                  <span className="font-medium text-[#11181c]">Catatan: </span>
                  {tracking.notes}
                </div>
              )}

              <div className="flex items-baseline justify-between border-t border-[rgba(17,24,28,0.12)] pt-4 tabular-nums">
                <span className="text-[14px] font-medium text-[#3a444c]">
                  Total tagihan
                </span>
                <span className="font-display text-[22px] font-bold tracking-[-0.02em] text-[#11181c]">
                  {formatRupiah(tracking.total_amount ?? 0)}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-3 border-t border-[rgba(17,24,28,0.08)] bg-[#fafaf8] px-6 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
              <div className="space-y-0.5 text-[12.5px] text-[#636d77]">
                <p className="font-medium text-[#11181c]">
                  {tracking.store_name}
                </p>
                {tracking.store_address && (
                  <p className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#87929d]" />
                    {tracking.store_address}
                  </p>
                )}
              </div>

              {storeWaPhone && (
                <Button asChild variant="whatsapp" size="sm">
                  <a
                    href={`https://wa.me/${storeWaPhone}?text=${encodeURIComponent(
                      `Halo ${tracking.store_name}, saya ingin menanyakan pesanan laundry dengan No. Resi ${tracking.tracking_code}.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Hubungi Toko
                  </a>
                </Button>
              )}
            </div>
          </article>
        )}
      </div>
    </div>
  );
}
