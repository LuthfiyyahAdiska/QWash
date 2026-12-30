"use server";

import { revalidatePath } from "next/cache";
import { requireSuperAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { slugifyStoreName } from "@/lib/format";

export async function createStoreWithAdminAction(
  formData: FormData
): Promise<{ error?: string; success?: boolean }> {
  await requireSuperAdmin();

  const storeName = String(formData.get("store_name") ?? "").trim();
  const storeAddress = String(formData.get("store_address") ?? "").trim();
  const storePhone = String(formData.get("store_phone") ?? "").trim();
  const adminName = String(formData.get("admin_name") ?? "").trim();
  const adminEmail = String(formData.get("admin_email") ?? "")
    .trim()
    .toLowerCase();
  const adminPassword = String(formData.get("admin_password") ?? "");

  if (!storeName || !adminName || !adminEmail || adminPassword.length < 6) {
    return {
      error:
        "Nama toko, nama admin, email admin, dan password (minimal 6 karakter) wajib diisi.",
    };
  }

  const admin = createAdminClient();

  const { data: authData, error: authErr } =
    await admin.auth.admin.createUser({
      email: adminEmail,
      password: adminPassword,
      email_confirm: true,
      user_metadata: { full_name: adminName },
    });

  if (authErr || !authData.user) {
    return {
      error: authErr?.message ?? "Gagal mendaftarkan email Admin Toko.",
    };
  }

  const { data: newStore, error: storeErr } = await admin
    .from("stores")
    .insert({
      name: storeName,
      slug: slugifyStoreName(storeName),
      address: storeAddress,
      phone: storePhone,
      is_active: true,
    })
    .select("id")
    .single<{ id: string }>();

  if (storeErr || !newStore) {
    await admin.auth.admin.deleteUser(authData.user.id);
    return {
      error: `Gagal menyimpan data toko: ${storeErr?.message ?? "Unknown"}`,
    };
  }

  const { error: profileErr } = await admin.from("profiles").insert({
    id: authData.user.id,
    store_id: newStore.id,
    full_name: adminName,
    email: adminEmail,
    role: "store_admin",
    is_active: true,
  });

  if (profileErr) {
    await admin.from("stores").delete().eq("id", newStore.id);
    await admin.auth.admin.deleteUser(authData.user.id);
    return { error: `Gagal menyimpan profil Admin: ${profileErr.message}` };
  }

  // Seed 5 layanan dasar UMKM lengkap dengan alur prosesnya masing-masing
  const defaultServicesWithProcess = [
    {
      store_id: newStore.id,
      name: "Cuci Komplit (Cuci + Setrika)",
      unit: "kg",
      price: 7000,
      estimated_days: 2,
      process_type: "wash_iron",
      is_active: true,
    },
    {
      store_id: newStore.id,
      name: "Cuci Kering Lipat",
      unit: "kg",
      price: 5000,
      estimated_days: 2,
      process_type: "wash_fold",
      is_active: true,
    },
    {
      store_id: newStore.id,
      name: "Cuci Saja",
      unit: "kg",
      price: 4000,
      estimated_days: 1,
      process_type: "wash_only",
      is_active: true,
    },
    {
      store_id: newStore.id,
      name: "Setrika Saja",
      unit: "kg",
      price: 4500,
      estimated_days: 1,
      process_type: "iron_only",
      is_active: true,
    },
    {
      store_id: newStore.id,
      name: "Bed Cover Satuan",
      unit: "pcs",
      price: 25000,
      estimated_days: 3,
      process_type: "wash_iron",
      is_active: true,
    },
  ];

  const { error: seedErr } = await admin
    .from("services")
    .insert(defaultServicesWithProcess);

  if (seedErr) {
    // Fallback jika migrasi 002 belum dijalankan
    await admin.from("services").insert(
      defaultServicesWithProcess.map(
        ({ process_type: _pt, ...rest }) => {
          void _pt;
          return rest;
        }
      )
    );
  }

  revalidatePath("/super-admin");
  return { success: true };
}

export async function toggleStoreStatusAction(
  storeId: string,
  isActive: boolean
): Promise<{ error?: string; success?: boolean }> {
  await requireSuperAdmin();
  const admin = createAdminClient();

  const { error } = await admin
    .from("stores")
    .update({ is_active: isActive })
    .eq("id", storeId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/super-admin");
  return { success: true };
}
