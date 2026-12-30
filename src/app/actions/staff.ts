"use server";

import { revalidatePath } from "next/cache";
import { requireStoreAccess } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function createStaffAction(
  formData: FormData
): Promise<{ error?: string; success?: boolean }> {
  const { store } = await requireStoreAccess({ adminOnly: true });

  const fullName = String(formData.get("full_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!fullName || !email || password.length < 6) {
    return {
      error: "Nama pengelola, email, dan password minimal 6 karakter wajib diisi.",
    };
  }

  const admin = createAdminClient();

  const { data: authData, error: authErr } =
    await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });

  if (authErr || !authData.user) {
    return {
      error: authErr?.message ?? "Gagal mendaftarkan email Pengelola.",
    };
  }

  const { error: profileErr } = await admin.from("profiles").insert({
    id: authData.user.id,
    store_id: store.id,
    full_name: fullName,
    email,
    role: "staff",
    is_active: true,
  });

  if (profileErr) {
    await admin.auth.admin.deleteUser(authData.user.id);
    return { error: `Gagal menyimpan profil Pengelola: ${profileErr.message}` };
  }

  revalidatePath("/dashboard/staff");
  return { success: true };
}

export async function toggleStaffActiveAction(
  staffId: string,
  isActive: boolean
): Promise<{ error?: string; success?: boolean }> {
  const { store } = await requireStoreAccess({ adminOnly: true });
  const admin = createAdminClient();

  const { error } = await admin
    .from("profiles")
    .update({ is_active: isActive })
    .eq("id", staffId)
    .eq("store_id", store.id)
    .eq("role", "staff");

  if (error) return { error: error.message };

  revalidatePath("/dashboard/staff");
  return { success: true };
}
