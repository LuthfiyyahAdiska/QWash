"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { QRCodeCanvas, QRCodeSVG } from "qrcode.react";
import {
  Check,
  Copy,
  Download,
  Image as ImageIcon,
  Loader2,
  MessageCircle,
  Plus,
  Printer,
} from "lucide-react";
import { toast } from "sonner";
import { PAYMENT_METHOD_LABELS } from "@/lib/constants";
import {
  buildWhatsAppReceiptText,
  buildWhatsAppUrl,
  formatDateTimeID,
  formatRupiah,
} from "@/lib/format";
import { renderReceiptToPngBlob } from "@/lib/receipt-image";
import { Button } from "@/components/ui/button";
import type { Order, OrderItem, Store } from "@/types/database";

export function ReceiptPreview({
  store,
  order,
  items,
  fallbackAppUrl,
}: {
  store: Store;
  order: Order;
  items: OrderItem[];
  fallbackAppUrl: string;
}) {
  const [paperSize, setPaperSize] = useState<"58mm" | "80mm">("58mm");
  const [origin, setOrigin] = useState(fallbackAppUrl);
  const [copied, setCopied] = useState(false);
  const [isGeneratingImg, setIsGeneratingImg] = useState(false);
  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.origin) {
      setOrigin(window.location.origin);
    }
  }, []);

  const trackingUrl = `${origin.replace(/\/$/, "")}/track/${encodeURIComponent(
    order.tracking_code
  )}`;

  const waText = buildWhatsAppReceiptText({
    storeName: store.name,
    storePhone: store.phone,
    trackingCode: order.tracking_code,
    customerName: order.customer_name,
    createdAt: order.created_at,
    items,
    totalAmount: order.total_amount,
    paymentStatus: order.payment_status,
    paymentMethod: order.payment_method,
    trackingUrl,
    receiptFooter: store.receipt_footer,
  });

  const waUrl = buildWhatsAppUrl(order.customer_phone, waText);

  const triggerDownloadBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleShareReceiptImage = async () => {
    setIsGeneratingImg(true);
    try {
      const blob = await renderReceiptToPngBlob({
        store,
        order,
        items,
        trackingUrl,
        qrCanvas: qrCanvasRef.current,
      });

      const filename = `struk-${order.tracking_code}.png`;
      const file = new File([blob], filename, { type: "image/png" });
      const isMobileOrTablet =
        typeof navigator !== "undefined" &&
        (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
          (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));

      // 1. Khusus HP & Tablet (Android / iOS / iPadOS): Native Share Sheet langsung melampirkan gambar ke WhatsApp tanpa paste
      if (
        isMobileOrTablet &&
        typeof navigator.share === "function" &&
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          files: [file],
          title: `Struk Laundry ${order.tracking_code}`,
          text: `Struk laundry ${store.name} (${order.tracking_code}). Pantau status cucian: ${trackingUrl}`,
        });
        return;
      }

      // 2. Di Laptop / PC (Windows / Mac): Salin gambar ke Clipboard & langsung buka chat WA pembeli!
      if (
        typeof navigator !== "undefined" &&
        navigator.clipboard &&
        typeof ClipboardItem !== "undefined"
      ) {
        await navigator.clipboard.write([
          new ClipboardItem({ "image/png": blob }),
        ]);

        const shortCaption = `Halo ${order.customer_name}, berikut struk laundry ${store.name} (Resi: ${order.tracking_code}). Pantau status cucian di sini: ${trackingUrl}`;
        const quickWaUrl = buildWhatsAppUrl(order.customer_phone, shortCaption);
        window.open(quickWaUrl, "_blank", "noopener,noreferrer");

        toast.success(
          "Chat WA pembeli dibuka & gambar struk tersalin! Tinggal tekan Ctrl+V lalu Enter di chat WA."
        );
        return;
      }

      // 3. Fallback: Unduh gambar lokal ke perangkat
      triggerDownloadBlob(blob, filename);
      toast.success(
        "Gambar struk berhasil diunduh. Silakan lampirkan langsung di chat WhatsApp pembeli."
      );
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        // Pengguna menutup dialog share secara manual
        return;
      }
      toast.error("Gagal memproses gambar struk.");
    } finally {
      setIsGeneratingImg(false);
    }
  };

  const handleDownloadImage = async () => {
    setIsGeneratingImg(true);
    try {
      const blob = await renderReceiptToPngBlob({
        store,
        order,
        items,
        trackingUrl,
        qrCanvas: qrCanvasRef.current,
      });
      triggerDownloadBlob(blob, `struk-${order.tracking_code}.png`);
      toast.success("Gambar struk PNG tersimpan di perangkat Anda.");
    } catch {
      toast.error("Gagal mengunduh gambar struk.");
    } finally {
      setIsGeneratingImg(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(waText);
      setCopied(true);
      toast.success("Teks struk WhatsApp disalin.");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Gagal menyalin teks.");
    }
  };

  const paymentBadgeText =
    order.payment_status === "paid"
      ? `LUNAS (${order.payment_method ? PAYMENT_METHOD_LABELS[order.payment_method].toUpperCase() : "CASH"})`
      : "BELUM LUNAS";

  return (
    <div className="space-y-6">
      {/* Hidden High-Res QR Canvas khusus untuk rendering gambar PNG di sisi klien (0 byte ke Supabase) */}
      <div className="sr-only" aria-hidden="true">
        <QRCodeCanvas
          ref={qrCanvasRef}
          value={trackingUrl}
          size={320}
          level="M"
          includeMargin={false}
        />
      </div>

      {/* Control Toolbar (Hidden on Print) */}
      <div className="no-print rounded-xl border border-[rgba(17,24,28,0.09)] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-[13px] text-[#636d77]">
              <Link
                href="/dashboard/orders"
                className="font-medium text-[#3a444c] hover:text-[#11181c]"
              >
                Antrean Pesanan
              </Link>
              <span>/</span>
              <span className="font-mono text-[#11181c]">
                {order.tracking_code}
              </span>
            </div>
            <h1 className="mt-1 font-display text-[22px] font-bold tracking-[-0.025em] text-[#11181c]">
              Preview struk cetak &amp; WhatsApp
            </h1>
          </div>

          <div className="inline-flex items-center rounded-lg border border-[rgba(17,24,28,0.09)] bg-[#eceee9] p-1">
            <button
              type="button"
              onClick={() => setPaperSize("58mm")}
              className={`rounded-md px-3 py-1 text-[12.5px] font-medium transition-colors cursor-pointer ${
                paperSize === "58mm"
                  ? "bg-white font-semibold text-[#11181c] shadow-2xs"
                  : "text-[#55606a] hover:text-[#11181c]"
              }`}
            >
              Thermal 58mm
            </button>
            <button
              type="button"
              onClick={() => setPaperSize("80mm")}
              className={`rounded-md px-3 py-1 text-[12.5px] font-medium transition-colors cursor-pointer ${
                paperSize === "80mm"
                  ? "bg-white font-semibold text-[#11181c] shadow-2xs"
                  : "text-[#55606a] hover:text-[#11181c]"
              }`}
            >
              Thermal 80mm
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 border-t border-[rgba(17,24,28,0.08)] pt-4">
          <Button onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            Cetak Struk
          </Button>

          <Button
            type="button"
            variant="whatsapp"
            disabled={isGeneratingImg}
            onClick={handleShareReceiptImage}
          >
            {isGeneratingImg ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ImageIcon className="h-4 w-4" />
            )}
            Kirim Gambar ke WA
          </Button>

          <Button
            type="button"
            variant="outline"
            disabled={isGeneratingImg}
            onClick={handleDownloadImage}
          >
            <Download className="h-4 w-4" />
            Simpan PNG
          </Button>

          <Button asChild variant="outline">
            <a href={waUrl} target="_blank" rel="noopener noreferrer">
              <MessageCircle className="h-4 w-4" />
              Kirim Teks WA
            </a>
          </Button>

          <Button variant="ghost" onClick={handleCopy}>
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-700" />
                Tersalin
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Salin Teks
              </>
            )}
          </Button>

          <Button asChild variant="secondary" className="sm:ml-auto">
            <Link href="/dashboard/orders/new">
              <Plus className="h-4 w-4" />
              Nota Baru
            </Link>
          </Button>
        </div>

        <p className="text-[12px] text-[#636d77]">
          Gambar struk dibuat langsung di perangkat kasir (tidak memakan kuota
          penyimpanan Supabase). Di HP langsung muncul menu Share WhatsApp; di
          laptop gambar otomatis disalin sehingga tinggal tekan{" "}
          <span className="font-mono text-[#11181c]">Ctrl+V</span> di chat WA.
        </p>
      </div>

      {/* Physical Thermal Ticket Specimen */}
      <div className="print-only-container flex justify-center py-2">
        <div
          id="thermal-receipt"
          style={{
            width: paperSize === "58mm" ? "304px" : "384px",
          }}
          className="paper-ticket rounded-lg p-5 font-mono text-[12px] text-black"
        >
          <div className="text-center space-y-1">
            <p className="text-[15px] font-extrabold uppercase tracking-wide">
              {store.name}
            </p>
            {store.address && (
              <p className="text-[11px] leading-snug text-neutral-700">
                {store.address}
              </p>
            )}
            {store.phone && (
              <p className="text-[11px] text-neutral-700">WA: {store.phone}</p>
            )}
          </div>

          <div className="my-3 border-t border-dashed border-neutral-400" />

          <div className="space-y-1 text-[11px] tabular-nums">
            <div className="flex justify-between">
              <span>NO. RESI</span>
              <span className="font-extrabold">{order.tracking_code}</span>
            </div>
            <div className="flex justify-between">
              <span>TANGGAL</span>
              <span>{formatDateTimeID(order.created_at)}</span>
            </div>
            <div className="flex justify-between">
              <span>PELANGGAN</span>
              <span className="font-bold text-right max-w-[175px] truncate">
                {order.customer_name}
              </span>
            </div>
            <div className="flex justify-between">
              <span>WHATSAPP</span>
              <span>{order.customer_phone}</span>
            </div>
          </div>

          <div className="my-3 border-t border-dashed border-neutral-400" />

          <div className="space-y-2 text-[11px] tabular-nums">
            {items.map((item) => (
              <div key={item.id}>
                <p className="font-bold">{item.service_name}</p>
                <div className="flex justify-between text-neutral-700">
                  <span>
                    {Number(item.quantity)} {item.unit} &times;{" "}
                    {formatRupiah(item.unit_price)}
                  </span>
                  <span className="font-semibold text-black">
                    {formatRupiah(item.subtotal)}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {order.notes && (
            <>
              <div className="my-2.5 border-t border-dashed border-neutral-300" />
              <p className="text-[10.5px] text-neutral-800">
                <span className="font-bold">Catatan:</span> {order.notes}
              </p>
            </>
          )}

          <div className="my-3 border-t border-dashed border-neutral-400" />

          <div className="space-y-1.5 tabular-nums">
            <div className="flex items-center justify-between text-[13.5px] font-extrabold">
              <span>TOTAL</span>
              <span>{formatRupiah(order.total_amount)}</span>
            </div>
            <div className="flex items-center justify-between text-[11px]">
              <span>PEMBAYARAN</span>
              <span className="font-bold">{paymentBadgeText}</span>
            </div>
          </div>

          <div className="my-3 border-t border-dashed border-neutral-400" />

          <div className="flex flex-col items-center text-center space-y-2 py-1">
            <p className="text-[10.5px] font-bold uppercase">
              Scan Cek Status Cucian
            </p>
            <div className="rounded border border-neutral-200 bg-white p-2">
              <QRCodeSVG
                value={trackingUrl}
                size={132}
                level="M"
                includeMargin={false}
              />
            </div>
            <p className="text-[10px] leading-tight text-neutral-700">
              Arahkan kamera HP ke QR Code untuk memantau cucian tanpa ketik
              resi.
            </p>
            <p className="break-all text-[9.5px] font-semibold">
              {trackingUrl}
            </p>
          </div>

          {store.receipt_footer && (
            <>
              <div className="my-3 border-t border-dashed border-neutral-400" />
              <p className="text-center text-[10px] leading-relaxed text-neutral-700">
                {store.receipt_footer}
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
