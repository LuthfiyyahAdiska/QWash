"use server";

import { revalidatePath } from "next/cache";
import { requireStoreAccess } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { ServiceProcessType, ServiceUnit } from "@/types/database";

export async function saveServiceAction(
  formData: FormData
): Promise<{ error?: string; success?: boolean }> {
  const { store } = await requireStoreAccess({ adminOnly: true });
  const supabase = await createClient();

  const id = String(formData.get("id") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const unit = String(formData.get("unit") ?? "kg") as ServiceUnit;
  const price = Number(formData.get("price") ?? 0);
  const estimatedDays = Number(formData.get("estimated_days") ?? 2);
  const processType = String(
    formData.get("process_type") ?? "wash_iron"
  ) as ServiceProcessType;

  if (!name || isNaN(price) || price < 0) {
    return { error: "Nama layanan dan harga yang valid wajib diisi." };
  }

  const payload = {
    name,
    unit,
    price: Math.round(price),
    estimated_days: Math.max(0, Math.round(estimatedDays)),
    process_type: processType,
  };

  if (id) {
    const { error } = await supabase
      .from("services")
      .update(payload)
      .eq("id", id)
      .eq("store_id", store.id);

    if (error) {
      if (error.message.includes("process_type")) {
        return {
          error:
            "Jalankan file migrasi supabase/migrations/002_dynamic_service_workflow.sql di SQL Editor Supabase terlebih dahulu untuk menyimpan pengaturan Alur Proses.",
        };
      }
      return { error: error.message };
    }
  } else {
    const { error } = await supabase.from("services").insert({
      store_id: store.id,
      ...payload,
      is_active: true,
    });

    if (error) {
      if (error.message.includes("process_type")) {
        return {
          error:
            "Jalankan file migrasi supabase/migrations/002_dynamic_service_workflow.sql di SQL Editor Supabase terlebih dahulu untuk menyimpan pengaturan Alur Proses.",
        };
      }
      return { error: error.message };
    }
  }

  revalidatePath("/dashboard/services");
  revalidatePath("/dashboard/orders/new");
  return { success: true };
}

export async function toggleServiceActiveAction(
  serviceId: string,
  isActive: boolean
): Promise<{ error?: string; success?: boolean }> {
  const { store } = await requireStoreAccess({ adminOnly: true });
  const supabase = await createClient();

  const { error } = await supabase
    .from("services")
    .update({ is_active: isActive })
    .eq("id", serviceId)
    .eq("store_id", store.id);

  if (error) return { error: error.message };

  revalidatePath("/dashboard/services");
  revalidatePath("/dashboard/orders/new");
  return { success: true };
}
