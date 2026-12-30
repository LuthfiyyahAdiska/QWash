import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { EnvSetupBanner } from "@/components/env-banner";
import {
  isServiceRoleConfigured,
  isSupabaseConfigured,
} from "@/lib/supabase/env";
import { getOptionalAuthContext } from "@/lib/auth";
import { checkHasSuperAdmin } from "@/app/actions/auth";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const sp = await searchParams;
  const configured = isSupabaseConfigured();

  if (configured) {
    const authCtx = await getOptionalAuthContext();
    if (authCtx) {
      redirect(
        authCtx.profile.role === "super_admin" ? "/super-admin" : "/dashboard"
      );
    }
  }

  const hasSuperAdmin = isServiceRoleConfigured()
    ? await checkHasSuperAdmin()
    : true;

  const initialError =
    sp.error === "store_inactive"
      ? "Toko laundry Anda sedang dinonaktifkan oleh Super Admin."
      : undefined;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f6f6f3] px-5 py-12">
      {!configured && (
        <div className="mb-6 w-full max-w-[400px]">
          <EnvSetupBanner />
        </div>
      )}
      <LoginForm
        showSetupHint={configured && !hasSuperAdmin}
        initialError={initialError}
      />
    </div>
  );
}
