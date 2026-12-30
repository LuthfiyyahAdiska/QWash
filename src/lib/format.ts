import { PAYMENT_METHOD_LABELS } from "@/lib/constants";
import type { OrderItem, PaymentMethod, PaymentStatus } from "@/types/database";

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

export function formatDateTimeID(isoDate: string): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(isoDate));
  } catch {
    return isoDate;
  }
}

export function formatDateShortID(isoDate: string): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(isoDate));
  } catch {
    return isoDate;
  }
}

export function generateTrackingCode(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  // Hindari karakter membingungkan seperti 0/O, 1/I
  const chars = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  let rand = "";
  for (let i = 0; i < 4; i++) {
    rand += chars[Math.floor(Math.random() * chars.length)];
  }
  return `QW-${yy}${mm}-${rand}`;
}

export function slugifyStoreName(name: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 32);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || "laundry"}-${suffix}`;
}

export function normalizeWhatsAppPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith("8")) {
    return `62${digits}`;
  }
  return digits;
}

export interface ReceiptTextPayload {
  storeName: string;
  storePhone?: string;
  trackingCode: string;
  customerName: string;
  createdAt: string;
  items: Pick<OrderItem, "service_name" | "quantity" | "unit" | "unit_price" | "subtotal">[];
  totalAmount: number;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod | null;
  trackingUrl: string;
  receiptFooter?: string;
}

export function buildWhatsAppReceiptText(payload: ReceiptTextPayload): string {
  const paymentLabel =
    payload.paymentStatus === "paid"
      ? `LUNAS (${payload.paymentMethod ? PAYMENT_METHOD_LABELS[payload.paymentMethod].toUpperCase() : "TUNAI"})`
      : "BELUM LUNAS";

  const itemLines = payload.items
    .map(
      (item) =>
        `- ${item.service_name}: ${Number(item.quantity)} ${item.unit} x ${formatRupiah(item.unit_price)} = ${formatRupiah(item.subtotal)}`
    )
    .join("\n");

  const lines = [
    `*STRUK LAUNDRY - ${payload.storeName.toUpperCase()}*`,
    `--------------------------------`,
    `No. Resi   : *${payload.trackingCode}*`,
    `Tanggal    : ${formatDateTimeID(payload.createdAt)}`,
    `Pelanggan  : ${payload.customerName}`,
    `--------------------------------`,
    `*Rincian Cucian:*`,
    itemLines,
    `--------------------------------`,
    `*TOTAL     : ${formatRupiah(payload.totalAmount)}*`,
    `Pembayaran : *${paymentLabel}*`,
    ``,
    `Pantau status cucian Anda secara langsung tanpa login melalui link berikut:`,
    payload.trackingUrl,
  ];

  if (payload.receiptFooter) {
    lines.push(``, `_${payload.receiptFooter}_`);
  }

  return lines.join("\n");
}

export function buildWhatsAppUrl(phone: string, text: string): string {
  const normalized = normalizeWhatsAppPhone(phone);
  const encoded = encodeURIComponent(text);
  if (!normalized) {
    return `https://wa.me/?text=${encoded}`;
  }
  return `https://wa.me/${normalized}?text=${encoded}`;
}
