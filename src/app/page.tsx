import Link from "next/link";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BrandMark } from "@/components/brand-mark";
import { TrackingSearchForm } from "@/components/tracking-search-form";
import { EnvSetupBanner } from "@/components/env-banner";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getOptionalAuthContext } from "@/lib/auth";

export default async function HomePage() {
  const configured = isSupabaseConfigured();
  const authCtx = configured ? await getOptionalAuthContext() : null;

  const dashboardHref =
    authCtx?.profile.role === "super_admin" ? "/super-admin" : "/dashboard";

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-[#f6f6f3] text-[#11181c]">
      {/* Top Bar — 16px native menu spacing, calm ground */}
      <header className="border-b border-[rgba(17,24,28,0.08)] bg-[#f6f6f3]">
        <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-2 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <BrandMark size="md" />
            <span className="font-display text-[19px] font-bold tracking-[-0.03em] text-[#11181c]">
              QWash
            </span>
          </Link>

          <nav className="flex flex-wrap items-center gap-5 text-[15px]">
            <Link
              href="/track"
              className="hidden font-medium text-[#3a444c] hover:text-[#11181c] sm:inline"
            >
              Cek Resi
            </Link>
            {authCtx ? (
              <Button asChild size="sm">
                <Link href={dashboardHref}>Buka Ruang Kerja</Link>
              </Button>
            ) : (
              <Button asChild variant="outline" size="sm">
                <Link href="/login">Masuk Toko</Link>
              </Button>
            )}
          </nav>
        </div>
      </header>

      {/* Main Editorial Opening */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-12 sm:px-8 sm:py-20">
        {!configured && (
          <div className="mb-10">
            <EnvSetupBanner />
          </div>
        )}

        <section className="grid items-start gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Left 7 Columns: Offer, Plain Sentence & Direct Action */}
          <div className="min-w-0 lg:col-span-7 lg:pt-4">
            <h1 className="font-display text-[30px] font-bold leading-[1.1] tracking-[-0.032em] text-[#11181c] sm:text-[44px]">
              Cek status cucian lewat nomor struk.
            </h1>

            <p className="mt-5 max-w-[50ch] text-[16.5px] leading-[1.6] text-[#3a444c]">
              Masukkan kode resi yang tertulis pada nota laundry atau pesan
              WhatsApp toko. Jika memegang struk kertas, arahkan kamera HP ke QR
              Code untuk membuka status pengerjaan tanpa mengetik kode.
            </p>

            <div className="mt-8">
              <label className="mb-2 block text-[13px] font-medium text-[#3a444c]">
                Nomor resi pesanan
              </label>
              <TrackingSearchForm />
              <p className="mt-2.5 text-[13px] text-[#636d77]">
                Format kode pada struk:{" "}
                <span className="font-mono text-[#232d33]">QW-2612-8K4P</span>{" "}
                &middot; Tanpa perlu membuat akun.
              </p>
            </div>
          </div>

          {/* Right 5 Columns: Real Product Specimen (Paper Ticket + Overlapping Live Status) */}
          <div className="relative min-w-0 lg:col-span-5">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#636d77]">
              <span>Contoh nota cetak &amp; status pelanggan</span>
              <span>Ukuran thermal 58mm</span>
            </div>

            <div className="relative mx-auto max-w-[360px] lg:mx-0 lg:max-w-none">
              {/* Layer 1: Tactile Paper Ticket */}
              <div
                className="paper-ticket rounded-lg p-5 font-mono text-[12px] text-[#11181c]"
                aria-label="Contoh struk laundry QWash"
              >
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-dashed border-[#11181c]/20 pb-3.5">
                  <div className="min-w-0">
                    <p className="font-sans text-[14px] font-bold tracking-[-0.01em]">
                      Laundry Bersih Jaya
                    </p>
                    <p className="mt-0.5 font-sans text-[11.5px] text-[#636d77]">
                      Jl. Melati No. 18 &middot; WA 0812-3400-9911
                    </p>
                  </div>
                  <span className="rounded bg-[#eef0ee] px-2 py-0.5 font-sans text-[11px] font-medium text-[#3a444c]">
                    Contoh
                  </span>
                </div>

                <div className="mt-3.5 space-y-1 text-[11.5px]">
                  <div className="flex flex-wrap justify-between gap-2">
                    <span className="text-[#636d77]">No. Resi</span>
                    <span className="font-bold">QW-2612-4H9K</span>
                  </div>
                  <div className="flex flex-wrap justify-between gap-2">
                    <span className="text-[#636d77]">Pelanggan</span>
                    <span>Rina Wulandari</span>
                  </div>
                </div>

                <div className="my-3.5 space-y-2 border-y border-dashed border-[#11181c]/20 py-3.5 tabular-nums">
                  <div className="flex flex-wrap justify-between gap-2">
                    <span>Cuci Setrika (3,5 kg &times; 7.000)</span>
                    <span className="font-semibold">Rp 24.500</span>
                  </div>
                  <div className="flex flex-wrap justify-between gap-2">
                    <span>Bed Cover (1 pcs &times; 25.000)</span>
                    <span className="font-semibold">Rp 25.000</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-baseline justify-between gap-2 tabular-nums">
                  <span className="font-sans text-[12px] font-medium text-[#636d77]">
                    Total &middot; Lunas QRIS
                  </span>
                  <span className="font-display text-[17px] font-bold tracking-[-0.02em]">
                    Rp 49.500
                  </span>
                </div>

                {/* Simulated QR & Scan Hint */}
                <div className="mt-4 flex items-center gap-3.5 rounded-md border border-[#11181c]/10 bg-[#f8f8f6] p-3">
                  <svg
                    viewBox="0 0 36 36"
                    className="h-12 w-12 shrink-0 text-[#11181c]"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M2 2h11v11H2V2zm2 2v7h7V4H4zm2 2h3v3H6V6zm17-4h11v11H23V2zm2 2v7h7V4h-7zm2 2h3v3h-3V6zM2 23h11v11H2V23zm2 2v7h7v-7H4zm2 2h3v3H6v-3zm11-11h3v3h-3v-3zm4 4h3v3h-3v-3zm-4 6h5v3h-5v-3zm8-8h3v5h-3v-5zm4 4h5v3h-5v-3zm-4 6h9v3h-9v-3z" />
                  </svg>
                  <p className="font-sans text-[12px] leading-snug text-[#3a444c]">
                    Scan QR pada struk asli langsung membuka tahapan cucian di
                    HP pembeli.
                  </p>
                </div>
              </div>

              {/* Layer 2: Overlapping Live Progress Card */}
              <div className="mt-3 rounded-lg border border-[rgba(17,24,28,0.12)] bg-white p-4 shadow-md sm:-ml-5 sm:mr-3 sm:-mt-3 relative z-10">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
                  <span className="font-semibold text-[#11181c]">
                    Tahap 3 dari 5 &middot; Sedang Disetrika
                  </span>
                  <span className="tabular-nums text-[#0b6bcb] font-medium">
                    Siap sore ini
                  </span>
                </div>
                <div className="mt-2.5 grid grid-cols-5 gap-1.5" aria-hidden="true">
                  <div className="h-1.5 rounded-full bg-[#11181c]" />
                  <div className="h-1.5 rounded-full bg-[#11181c]" />
                  <div className="h-1.5 rounded-full bg-[#0b6bcb]" />
                  <div className="h-1.5 rounded-full bg-[#e3e5e2]" />
                  <div className="h-1.5 rounded-full bg-[#e3e5e2]" />
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#636d77]">
                  <span className="inline-flex items-center gap-1 text-[#11181c]">
                    <Check className="h-3 w-3" /> Diterima &amp; Dicuci
                  </span>
                  <span>Berikutnya: Siap Diambil</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Quiet Factual Strip Below — Two Clear Roles */}
        <section className="mt-20 border-t border-[rgba(17,24,28,0.1)] pt-10">
          <div className="grid gap-8 md:grid-cols-2 md:gap-12">
            <div>
              <h2 className="font-display text-[18px] font-semibold text-[#11181c]">
                Privasi pelanggan terjaga setelah baju diambil
              </h2>
              <p className="mt-2 text-[14.5px] leading-relaxed text-[#3a444c]">
                Selama pakaian masih dikerjakan, halaman resi menampilkan tahap
                pencucian dan rincian tagihan secara transparan. Begitu pesanan
                dibayar dan berstatus Selesai, rincian pakaian serta harga
                otomatis disembunyikan dari publik.
              </p>
            </div>

            <div>
              <h2 className="font-display text-[18px] font-semibold text-[#11181c]">
                Meja kasir rapi untuk banyak toko UMKM
              </h2>
              <p className="mt-2 text-[14.5px] leading-relaxed text-[#3a444c]">
                Pengelola mencatat cucian kiloan maupun satuan, memeriksa struk
                sebelum cetak thermal atau kirim WhatsApp, dan memperbarui lima
                tahap pengerjaan. Pemilik toko memantau rekap pemasukan Cash dan
                QRIS bulanan dari ruang kerjanya sendiri.
              </p>
              <div className="mt-3">
                <Link
                  href="/login"
                  className="text-[14px] font-medium text-[#0b6bcb] hover:underline underline-offset-4"
                >
                  Masuk sebagai Pengelola atau Admin Toko
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-[rgba(17,24,28,0.08)] py-5">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-5 text-[12.5px] text-[#636d77] sm:flex-row sm:items-center sm:px-8">
          <p>&copy; {new Date().getFullYear()} QWash. Sistem kasir &amp; pelacakan laundry UMKM.</p>
          <p>Data pesanan terisolasi per toko laundry.</p>
        </div>
      </footer>
    </div>
  );
}
