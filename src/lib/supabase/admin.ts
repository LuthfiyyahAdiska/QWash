import { createClient } from "@supabase/supabase-js";

/**
 * Server-only Supabase Admin Client (Service Role).
 * Hanya boleh dipanggil di Server Actions / Server Components untuk manajemen user multi-tenant.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error(
      "Konfigurasi SUPABASE_SERVICE_ROLE_KEY belum diatur pada .env.local"
    );
  }

  return createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
