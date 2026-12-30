"use server";

import { revalidatePath } from "next/cache";
import { requireStoreAccess } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function updateStoreSettingsAction(
  formData: FormData
): Promise<{ error?: string; success?: boolean }> {
  const { store } = await requireStoreAccess({ adminOnly: true });
  const supabase = await createClient();

  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();
  const receiptFooter = String(formData.get("receipt_footer") ?? "").trim();

  if (!name) {
    return { error: "Nama toko laundry tidak boleh kosong." };
  }

  const { error } = await supabase
    .from("stores")
    .update({
      name,
      phone,
      address,
      receipt_footer: receiptFooter,
    })
    .eq("id", store.id);

  if (error) return { error: error.message };

  revalidatePath("/dashboard", "layout");
  return { success: true };
}
