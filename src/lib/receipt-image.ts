import { PAYMENT_METHOD_LABELS } from "@/lib/constants";
import { formatDateTimeID, formatRupiah } from "@/lib/format";
import type { Order, OrderItem, Store } from "@/types/database";

interface RenderReceiptImageOptions {
  store: Store;
  order: Order;
  items: OrderItem[];
  trackingUrl: string;
  qrCanvas: HTMLCanvasElement | null;
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/);
  if (words.length === 0 || (words.length === 1 && words[0] === "")) return [];

  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function drawDashedLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  x2: number,
  y: number
) {
  ctx.save();
  ctx.strokeStyle = "#94a3b8";
  ctx.lineWidth = 1;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(x2, y);
  ctx.stroke();
  ctx.restore();
}

/**
 * Merender gambar struk thermal (PNG) 100% di sisi browser (RAM) menggunakan HTML5 Canvas.
 * Tidak ada gambar yang di-upload atau disimpan ke Supabase Storage.
 */
export async function renderReceiptToPngBlob({
  store,
  order,
  items,
  trackingUrl,
  qrCanvas,
}: RenderReceiptImageOptions): Promise<Blob> {
  const scale = 2;
  const logicalWidth = 380;
  const padX = 24;
  const contentWidth = logicalWidth - padX * 2;
  const monoFont =
    '"SF Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  const sansFont =
    '-apple-system, BlinkMacSystemFont, "Plus Jakarta Sans", "Segoe UI", sans-serif';

  // Dummy canvas untuk mengukur tinggi dinamis agar tidak ada teks terpotong
  const measureCanvas = document.createElement("canvas");
  const mctx = measureCanvas.getContext("2d")!;

  mctx.font = `400 12px ${sansFont}`;
  const addressLines = store.address
    ? wrapText(mctx, store.address, contentWidth)
    : [];
  const noteLines = order.notes
    ? wrapText(mctx, `Catatan: ${order.notes}`, contentWidth)
    : [];
  const footerLines = store.receipt_footer
    ? wrapText(mctx, store.receipt_footer, contentWidth)
    : [];

  mctx.font = `600 10.5px ${monoFont}`;
  const urlLines = wrapText(mctx, trackingUrl, contentWidth);

  // Hitung tinggi total struk
  let totalHeight = 28; // top padding
  totalHeight += 24; // store name
  totalHeight += addressLines.length * 16;
  if (store.phone) totalHeight += 18;
  totalHeight += 20; // dashed divider

  totalHeight += 4 * 19; // meta rows (resi, tanggal, pelanggan, wa)
  totalHeight += 20; // dashed divider

  // Item rows
  for (const item of items) {
    mctx.font = `700 12.5px ${monoFont}`;
    const nameLines = wrapText(mctx, item.service_name, contentWidth);
    totalHeight += nameLines.length * 16 + 18 + 8;
  }

  if (noteLines.length > 0) {
    totalHeight += 14 + noteLines.length * 16;
  }

  totalHeight += 20; // dashed divider
  totalHeight += 26 + 22; // TOTAL + PEMBAYARAN
  totalHeight += 22; // dashed divider

  // QR section
  totalHeight += 20; // title
  totalHeight += 176; // QR box (160 + padding)
  totalHeight += 32; // scan instruction
  totalHeight += urlLines.length * 14 + 8;

  if (footerLines.length > 0) {
    totalHeight += 20 + footerLines.length * 16;
  }
  totalHeight += 26; // bottom padding

  const canvas = document.createElement("canvas");
  canvas.width = logicalWidth * scale;
  canvas.height = totalHeight * scale;

  const ctx = canvas.getContext("2d")!;
  ctx.scale(scale, scale);

  // Background kertas putih bersih
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, logicalWidth, totalHeight);

  // Bingkai tipis agar rapi di background gelap maupun terang WhatsApp
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, logicalWidth - 1, totalHeight - 1);

  let y = 32;

  // 1. HEADER TOKO
  ctx.fillStyle = "#11181c";
  ctx.textAlign = "center";
  ctx.font = `800 17px ${sansFont}`;
  ctx.fillText(store.name.toUpperCase(), logicalWidth / 2, y);
  y += 20;

  ctx.fillStyle = "#475569";
  ctx.font = `400 12px ${sansFont}`;
  for (const line of addressLines) {
    ctx.fillText(line, logicalWidth / 2, y);
    y += 16;
  }
  if (store.phone) {
    ctx.fillText(`WA: ${store.phone}`, logicalWidth / 2, y);
    y += 18;
  }

  y += 4;
  drawDashedLine(ctx, padX, logicalWidth - padX, y);
  y += 20;

  // 2. META PESANAN
  const drawRow = (label: string, value: string, boldValue = false) => {
    ctx.textAlign = "left";
    ctx.fillStyle = "#64748b";
    ctx.font = `400 11.5px ${monoFont}`;
    ctx.fillText(label, padX, y);

    ctx.textAlign = "right";
    ctx.fillStyle = "#11181c";
    ctx.font = `${boldValue ? "700" : "500"} 11.5px ${monoFont}`;
    ctx.fillText(value, logicalWidth - padX, y);
    y += 19;
  };

  drawRow("NO. RESI", order.tracking_code, true);
  drawRow("TANGGAL", formatDateTimeID(order.created_at));
  drawRow("PELANGGAN", order.customer_name.slice(0, 24), true);
  drawRow("WHATSAPP", order.customer_phone);

  y += 4;
  drawDashedLine(ctx, padX, logicalWidth - padX, y);
  y += 20;

  // 3. DAFTAR ITEM
  for (const item of items) {
    ctx.textAlign = "left";
    ctx.fillStyle = "#11181c";
    ctx.font = `700 12.5px ${monoFont}`;
    const nameLines = wrapText(ctx, item.service_name, contentWidth);
    for (const nl of nameLines) {
      ctx.fillText(nl, padX, y);
      y += 16;
    }

    ctx.fillStyle = "#475569";
    ctx.font = `400 11.5px ${monoFont}`;
    ctx.fillText(
      `${Number(item.quantity)} ${item.unit} x ${formatRupiah(item.unit_price)}`,
      padX,
      y
    );

    ctx.textAlign = "right";
    ctx.fillStyle = "#11181c";
    ctx.font = `600 12px ${monoFont}`;
    ctx.fillText(formatRupiah(item.subtotal), logicalWidth - padX, y);
    y += 24;
  }

  if (noteLines.length > 0) {
    ctx.textAlign = "left";
    ctx.fillStyle = "#475569";
    ctx.font = `400 11.5px ${sansFont}`;
    for (const nl of noteLines) {
      ctx.fillText(nl, padX, y);
      y += 16;
    }
    y += 6;
  }

  drawDashedLine(ctx, padX, logicalWidth - padX, y);
  y += 24;

  // 4. TOTAL & STATUS PEMBAYARAN
  ctx.textAlign = "left";
  ctx.fillStyle = "#11181c";
  ctx.font = `800 15px ${monoFont}`;
  ctx.fillText("TOTAL", padX, y);

  ctx.textAlign = "right";
  ctx.font = `800 16px ${monoFont}`;
  ctx.fillText(formatRupiah(order.total_amount), logicalWidth - padX, y);
  y += 22;

  const isPaid = order.payment_status === "paid";
  const paymentLabel = isPaid
    ? `LUNAS (${order.payment_method ? PAYMENT_METHOD_LABELS[order.payment_method].toUpperCase() : "CASH"})`
    : "BELUM LUNAS";

  ctx.textAlign = "left";
  ctx.fillStyle = "#64748b";
  ctx.font = `500 11.5px ${monoFont}`;
  ctx.fillText("PEMBAYARAN", padX, y);

  ctx.textAlign = "right";
  ctx.fillStyle = isPaid ? "#047857" : "#b45309";
  ctx.font = `700 11.5px ${monoFont}`;
  ctx.fillText(paymentLabel, logicalWidth - padX, y);
  y += 18;

  drawDashedLine(ctx, padX, logicalWidth - padX, y);
  y += 24;

  // 5. QR CODE TRACKING
  ctx.textAlign = "center";
  ctx.fillStyle = "#11181c";
  ctx.font = `700 11.5px ${sansFont}`;
  ctx.fillText("SCAN QR UNTUK CEK STATUS CUCIAN", logicalWidth / 2, y);
  y += 14;

  const qrBoxSize = 158;
  const qrX = (logicalWidth - qrBoxSize) / 2;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(qrX, y, qrBoxSize, qrBoxSize);
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 1;
  ctx.strokeRect(qrX, y, qrBoxSize, qrBoxSize);

  if (qrCanvas) {
    ctx.drawImage(qrCanvas, qrX + 9, y + 9, qrBoxSize - 18, qrBoxSize - 18);
  }
  y += qrBoxSize + 18;

  ctx.fillStyle = "#475569";
  ctx.font = `400 11px ${sansFont}`;
  ctx.fillText(
    "Arahkan kamera HP ke QR Code tanpa ketik resi",
    logicalWidth / 2,
    y
  );
  y += 16;

  ctx.fillStyle = "#11181c";
  ctx.font = `600 10.5px ${monoFont}`;
  for (const ul of urlLines) {
    ctx.fillText(ul, logicalWidth / 2, y);
    y += 14;
  }

  // 6. CATATAN KAKI TOKO
  if (footerLines.length > 0) {
    y += 8;
    drawDashedLine(ctx, padX, logicalWidth - padX, y);
    y += 20;

    ctx.fillStyle = "#475569";
    ctx.font = `400 11px ${sansFont}`;
    for (const fl of footerLines) {
      ctx.fillText(fl, logicalWidth / 2, y);
      y += 16;
    }
  }

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Gagal membuat gambar struk."));
          return;
        }
        resolve(blob);
      },
      "image/png",
      1
    );
  });
}
