import { AlertTriangle } from "lucide-react";

export function EnvSetupBanner() {
  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-900 shadow-2xs">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
        <div className="space-y-1 text-sm">
          <p className="font-semibold">
            Koneksi Supabase Belum Dikonfigurasi (.env.local)
          </p>
          <p className="text-amber-800/90 leading-relaxed">
            Salin file <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">.env.example</code> menjadi{" "}
            <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">.env.local</code>, jalankan migrasi SQL di{" "}
            <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">supabase/migrations/001_initial_schema.sql</code>, lalu isi URL & API Key Supabase Anda sesuai panduan di <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">README.md</code>.
          </p>
        </div>
      </div>
    </div>
  );
}
