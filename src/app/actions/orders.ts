"use server";

import { revalidatePath } from "next/cache";
import { requireStoreAccess } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  computeWorkflowSteps,
  inferProcessTypeFromName,
} from "@/lib/constants";
import { generateTrackingCode } from "@/lib/format";
import type {
  Order,
  OrderStatus,
  PaymentMethod,
  Service,
  ServiceProcessType,
} from "@/types/database";

export interface CreateOrderInput {
  customerName: string;
  customerPhone: string;
  notes?: string;
  paymentTiming: "now" | "later";
  paymentMethod?: PaymentMethod | null;
  items: Array<{
    serviceId: string;
    quantity: number;
  }>;
}

export async function createOrderAction(
  input: CreateOrderInput
): Promise<{ error?: string; orderId?: string; trackingCode?: string }> {
  const { profile, store } = await requireStoreAccess();
  const supabase = await createClient();

  const customerName = input.customerName.trim();
  const customerPhone = input.customerPhone.trim();

  if (!customerName || !customerPhone) {
    return { error: "Nama pelanggan dan nomor WhatsApp wajib diisi." };
  }

  if (!input.items || input.items.length === 0) {
    return { error: "Pilih minimal 1 layanan cucian." };
  }

  if (input.paymentTiming === "now" && !input.paymentMethod) {
    return {
      error:
        "Pilih metode pembayaran (Cash atau QRIS) untuk pembayaran langsung.",
    };
  }

  const serviceIds = input.items.map((i) => i.serviceId);
  const { data: dbServices, error: svcErr } = await supabase
    .from("services")
    .select("*")
    .eq("store_id", store.id)
    .eq("is_active", true)
    .in("id", serviceIds);

  if (svcErr || !dbServices || dbServices.length === 0) {
    return { error: "Layanan tidak ditemukan atau sudah tidak aktif." };
  }

  const serviceMap = new Map<string, Service>();
  (dbServices as Service[]).forEach((s) => serviceMap.set(s.id, s));

  const preparedItems: Array<{
    service_id: string;
    service_name: string;
    unit: string;
    unit_price: number;
    quantity: number;
    subtotal: number;
  }> = [];

  const processTypes: ServiceProcessType[] = [];
  let totalAmount = 0;

  for (const item of input.items) {
    const svc = serviceMap.get(item.serviceId);
    const qty = Number(item.quantity);
    if (!svc || isNaN(qty) || qty <= 0) {
      return {
        error: "Terdapat item layanan atau jumlah berat/qty yang tidak valid.",
      };
    }
    const subtotal = Math.round(svc.price * qty);
    totalAmount += subtotal;
    processTypes.push(
      svc.process_type ?? inferProcessTypeFromName(svc.name)
    );
    preparedItems.push({
      service_id: svc.id,
      service_name: svc.name,
      unit: svc.unit,
      unit_price: svc.price,
      quantity: qty,
      subtotal,
    });
  }

  const workflowSteps = computeWorkflowSteps(processTypes);
  const isPaidNow = input.paymentTiming === "now";
  const nowIso = new Date().toISOString();

  let createdOrder: { id: string; tracking_code: string } | null = null;
  let lastErr = "";

  for (let attempt = 0; attempt < 4; attempt++) {
    const trackingCode = generateTrackingCode();
    const baseInsert = {
      store_id: store.id,
      tracking_code: trackingCode,
      customer_name: customerName,
      customer_phone: customerPhone,
      status: "received",
      payment_status: isPaidNow ? "paid" : "unpaid",
      payment_method: isPaidNow ? input.paymentMethod ?? "cash" : null,
      paid_at: isPaidNow ? nowIso : null,
      total_amount: totalAmount,
      notes: input.notes?.trim() || null,
      created_by: profile.id,
    };

    const { data, error } = await supabase
      .from("orders")
      .insert({
        ...baseInsert,
        workflow_steps: workflowSteps,
      })
      .select("id, tracking_code")
      .single<{ id: string; tracking_code: string }>();

    if (!error && data) {
      createdOrder = data;
      break;
    }

    // Fallback jika kolom workflow_steps belum dimigrasikan
    if (error?.message.includes("workflow_steps")) {
      const { data: fallbackData, error: fallbackErr } = await supabase
        .from("orders")
        .insert(baseInsert)
        .select("id, tracking_code")
        .single<{ id: string; tracking_code: string }>();

      if (!fallbackErr && fallbackData) {
        createdOrder = fallbackData;
        break;
      }
      lastErr = fallbackErr?.message ?? "Gagal membuat pesanan";
      continue;
    }

    lastErr = error?.message ?? "Gagal membuat pesanan";
  }

  if (!createdOrder) {
    return { error: lastErr };
  }

  const { error: itemsErr } = await supabase.from("order_items").insert(
    preparedItems.map((pi) => ({
      order_id: createdOrder.id,
      ...pi,
    }))
  );

  if (itemsErr) {
    return { error: `Gagal menyimpan item pesanan: ${itemsErr.message}` };
  }

  await supabase.from("order_status_logs").insert({
    order_id: createdOrder.id,
    status: "received",
    changed_by: profile.id,
  });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/orders");
  revalidatePath("/dashboard/reports");

  return {
    orderId: createdOrder.id,
    trackingCode: createdOrder.tracking_code,
  };
}

export async function updateOrderStatusAction(params: {
  orderId: string;
  nextStatus: OrderStatus;
  paymentMethod?: PaymentMethod;
}): Promise<{ error?: string; success?: boolean }> {
  const { profile, store } = await requireStoreAccess();
  const supabase = await createClient();

  const { data: order, error: fetchErr } = await supabase
    .from("orders")
    .select("*")
    .eq("id", params.orderId)
    .eq("store_id", store.id)
    .single<Order>();

  if (fetchErr || !order) {
    return { error: "Pesanan tidak ditemukan." };
  }

  if (order.status === "completed") {
    return { error: "Pesanan ini sudah selesai dan tidak dapat diubah lagi." };
  }

  const nowIso = new Date().toISOString();
  const updates: Record<string, unknown> = {
    status: params.nextStatus,
  };

  if (params.nextStatus === "completed") {
    if (order.payment_status === "unpaid") {
      if (!params.paymentMethod) {
        return {
          error:
            "Pilih metode pelunasan (Cash atau QRIS) terlebih dahulu sebelum menyelesaikan pesanan.",
        };
      }
      updates.payment_status = "paid";
      updates.payment_method = params.paymentMethod;
      updates.paid_at = nowIso;
    }
    updates.completed_at = nowIso;
  }

  const { error: updateErr } = await supabase
    .from("orders")
    .update(updates)
    .eq("id", order.id)
    .eq("store_id", store.id);

  if (updateErr) {
    if (
      params.nextStatus === "folding" &&
      updateErr.message.includes("orders_status_check")
    ) {
      return {
        error:
          "Jalankan file SQL migrasi 002_dynamic_service_workflow.sql di Supabase SQL Editor untuk mengaktifkan tahap Dilipat.",
      };
    }
    return { error: updateErr.message };
  }

  await supabase.from("order_status_logs").insert({
    order_id: order.id,
    status: params.nextStatus,
    changed_by: profile.id,
  });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/orders");
  revalidatePath(`/dashboard/orders/${order.id}/receipt`);
  revalidatePath("/dashboard/reports");
  revalidatePath(`/track/${order.tracking_code}`);

  return { success: true };
}

export async function recordOrderPaymentAction(params: {
  orderId: string;
  paymentMethod: PaymentMethod;
}): Promise<{ error?: string; success?: boolean }> {
  const { store } = await requireStoreAccess();
  const supabase = await createClient();

  const { data: order } = await supabase
    .from("orders")
    .select("id, tracking_code")
    .eq("id", params.orderId)
    .eq("store_id", store.id)
    .single<{ id: string; tracking_code: string }>();

  if (!order) {
    return { error: "Pesanan tidak ditemukan." };
  }

  const { error } = await supabase
    .from("orders")
    .update({
      payment_status: "paid",
      payment_method: params.paymentMethod,
      paid_at: new Date().toISOString(),
    })
    .eq("id", order.id)
    .eq("store_id", store.id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/orders");
  revalidatePath(`/dashboard/orders/${order.id}/receipt`);
  revalidatePath("/dashboard/reports");
  revalidatePath(`/track/${order.tracking_code}`);

  return { success: true };
}
