import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { Profile, Store } from "@/types/database";

export interface AuthContext {
  profile: Profile;
  store: Store | null;
}

interface ProfileWithStore extends Profile {
  stores: Store | Store[] | null;
}

/**
 * Memoized per-request via React cache():
 * layout.tsx dan page.tsx berbagi 1 hasil query yang sama,
 * dan profiles + stores diambil sekaligus dalam 1 round-trip JOIN.
 */
export const getOptionalAuthContext = cache(
  async (): Promise<AuthContext | null> => {
    if (!isSupabaseConfigured()) {
      return null;
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return null;
    }

    const { data: row } = await supabase
      .from("profiles")
      .select("*, stores(*)")
      .eq("id", user.id)
      .single<ProfileWithStore>();

    if (!row || !row.is_active) {
      return null;
    }

    const { stores: joinedStore, ...profile } = row;
    const store = Array.isArray(joinedStore)
      ? (joinedStore[0] ?? null)
      : (joinedStore ?? null);

    return { profile, store };
  }
);

export async function requireSuperAdmin(): Promise<Profile> {
  if (!isSupabaseConfigured()) {
    redirect("/login?error=env");
  }
  const ctx = await getOptionalAuthContext();
  if (!ctx) {
    redirect("/login");
  }
  if (ctx.profile.role !== "super_admin") {
    redirect("/dashboard");
  }
  return ctx.profile;
}

export async function requireStoreAccess(options?: {
  adminOnly?: boolean;
}): Promise<{ profile: Profile; store: Store }> {
  if (!isSupabaseConfigured()) {
    redirect("/login?error=env");
  }
  const ctx = await getOptionalAuthContext();
  if (!ctx) {
    redirect("/login");
  }
  if (ctx.profile.role === "super_admin") {
    redirect("/super-admin");
  }
  if (!ctx.store || !ctx.store.is_active) {
    redirect("/login?error=store_inactive");
  }
  if (options?.adminOnly && ctx.profile.role !== "store_admin") {
    redirect("/dashboard");
  }
  return { profile: ctx.profile, store: ctx.store };
}
