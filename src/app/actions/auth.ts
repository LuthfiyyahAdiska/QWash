"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isServiceRoleConfigured, isSupabaseConfigured } from "@/lib/supabase/env";
import type { Profile, Store } from "@/types/database";

export async function loginAction(formData: FormData): Promise<{ error?: string }> {
  if (!isSupabaseConfigured()) {
    return {
      error:
        "Supabase belum dikonfigurasi. Silakan isi file .env.local terlebih dahulu.",
    };
  }

  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Email dan password wajib diisi." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.user) {
    return { error: "Email atau password tidak sesuai." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", data.user.id)
    .single<Profile>();

  if (!profile) {
    await supabase.auth.signOut();
    return { error: "Profil akun tidak ditemukan di sistem." };
  }

  if (!profile.is_active) {
    await supabase.auth.signOut();
    return { error: "Akun Anda sedang dinonaktifkan. Hubungi Admin." };
  }

  if (profile.role !== "super_admin" && profile.store_id) {
    const { data: store } = await supabase
      .from("stores")
      .select("is_active")
      .eq("id", profile.store_id)
      .single<Pick<Store, "is_active">>();

    if (!store || !store.is_active) {
      await supabase.auth.signOut();
      return {
        error: "Toko laundry ini sedang dinonaktifkan oleh Super Admin.",
      };
    }
  }

  if (profile.role === "super_admin") {
    redirect("/super-admin");
  }

  redirect("/dashboard");
}

export async function logoutAction() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/login");
}

export async function checkHasSuperAdmin(): Promise<boolean> {
  if (!isServiceRoleConfigured()) {
    return false;
  }
  try {
    const admin = createAdminClient();
    const { count } = await admin
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "super_admin");
    return (count ?? 0) > 0;
  } catch {
    return false;
  }
}

export async function bootstrapSuperAdminAction(
  formData: FormData
): Promise<{ error?: string; success?: boolean }> {
  if (!isServiceRoleConfigured()) {
    return {
      error:
        "SUPABASE_SERVICE_ROLE_KEY belum diatur di .env.local. Periksa panduan README.md.",
    };
  }

  const fullName = String(formData.get("full_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!fullName || !email || password.length < 6) {
    return {
      error: "Nama, email valid, dan password minimal 6 karakter wajib diisi.",
    };
  }

  const admin = createAdminClient();
  const { count, error: countErr } = await admin
    .from("profiles")
    .select("id", { count: "exact", head: true })
    .eq("role", "super_admin");

  if (countErr) {
    return {
      error: `Gagal memeriksa tabel profiles: ${countErr.message}. Pastikan SQL migrasi sudah dijalankan.`,
    };
  }

  if ((count ?? 0) > 0) {
    return {
      error: "Super Admin sudah terdaftar. Halaman setup ini sudah dikunci.",
    };
  }

  const { data: createdAuth, error: createErr } =
    await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });

  if (createErr || !createdAuth.user) {
    return {
      error: createErr?.message ?? "Gagal membuat user autentikasi Super Admin.",
    };
  }

  const { error: profileErr } = await admin.from("profiles").insert({
    id: createdAuth.user.id,
    store_id: null,
    full_name: fullName,
    email,
    role: "super_admin",
    is_active: true,
  });

  if (profileErr) {
    await admin.auth.admin.deleteUser(createdAuth.user.id);
    return { error: `Gagal menyimpan profil Super Admin: ${profileErr.message}` };
  }

  return { success: true };
}
