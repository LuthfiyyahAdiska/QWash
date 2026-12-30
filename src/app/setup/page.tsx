import Link from "next/link";
import { checkHasSuperAdmin } from "@/app/actions/auth";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { EnvSetupBanner } from "@/components/env-banner";
import { SetupSuperAdminForm } from "@/components/setup-form";
import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function SetupPage() {
  const configured = isSupabaseConfigured();
  const hasSuperAdmin = configured ? await checkHasSuperAdmin() : false;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f6f6f3] px-5 py-12">
      {!configured && (
        <div className="mb-6 w-full max-w-[420px]">
          <EnvSetupBanner />
        </div>
      )}

      {hasSuperAdmin ? (
        <div className="w-full max-w-[400px] rounded-xl border border-[rgba(17,24,28,0.1)] bg-white p-7 space-y-4">
          <BrandMark size="md" />
          <div className="space-y-1.5">
            <h1 className="font-display text-[20px] font-bold text-[#11181c]">
              Setup awal sudah dikunci
            </h1>
            <p className="text-[14px] leading-relaxed text-[#636d77]">
              Akun Super Admin sudah terdaftar di sistem ini. Silakan masuk
              melalui halaman login.
            </p>
          </div>
          <Button asChild className="w-full">
            <Link href="/login">Ke Halaman Masuk</Link>
          </Button>
        </div>
      ) : (
        <SetupSuperAdminForm />
      )}
    </div>
  );
}
