import { notFound } from "next/navigation";
import { requireStoreAccess } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ReceiptPreview } from "@/components/receipt-preview";
import type { Order, OrderItem } from "@/types/database";

export const dynamic = "force-dynamic";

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
  const fallbackAppUrl =
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  return (
    <ReceiptPreview
      store={store}
      order={orderData}
      items={items}
      fallbackAppUrl={fallbackAppUrl}
    />
  );
}
