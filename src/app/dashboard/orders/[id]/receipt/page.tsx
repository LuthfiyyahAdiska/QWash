import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { requireStoreAccess } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ReceiptPreview } from "@/components/receipt-preview";
import type { Order, OrderItem } from "@/types/database";

export const dynamic = "force-dynamic";

async function resolvePublicAppUrl(): Promise<string> {
  const configuredUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  const isVercel = Boolean(process.env.VERCEL);

  // Jika NEXT_PUBLIC_APP_URL sudah diisi domain publik (bukan localhost), pakai itu
  if (
    configuredUrl &&
    (!isVercel || !configuredUrl.includes("localhost"))
  ) {
    return configuredUrl.replace(/\/$/, "");
  }

  // Deteksi otomatis domain aktif dari request header Vercel / reverse proxy
  const hdrs = await headers();
  const forwardedHost = hdrs.get("x-forwarded-host") || hdrs.get("host");
  const forwardedProto = hdrs.get("x-forwarded-proto") || "https";
  if (forwardedHost && !forwardedHost.includes("localhost")) {
    return `${forwardedProto}://${forwardedHost}`.replace(/\/$/, "");
  }

  // Fallback otomatis ke URL produksi bawaan Vercel
  const vercelUrl =
    process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  if (vercelUrl) {
    return `https://${vercelUrl.replace(/^https?:\/\//, "")}`.replace(
      /\/$/,
      ""
    );
  }

  return configuredUrl || "http://localhost:3000";
}

export default async function OrderReceiptPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { store } = await requireStoreAccess();
  const supabase = await createClient();

  const { data: orderData } = await supabase
    .from("orders")
    .select("*")
    .eq("id", id)
    .eq("store_id", store.id)
    .single<Order>();

  if (!orderData) {
    notFound();
  }

  const { data: itemsData } = await supabase
    .from("order_items")
    .select("*")
    .eq("order_id", orderData.id);

  const items = (itemsData ?? []) as OrderItem[];
  const fallbackAppUrl = await resolvePublicAppUrl();

  return (
    <ReceiptPreview
      store={store}
      order={orderData}
      items={items}
      fallbackAppUrl={fallbackAppUrl}
    />
  );
}
