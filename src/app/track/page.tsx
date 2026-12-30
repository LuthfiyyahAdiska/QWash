import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { TrackingSearchForm } from "@/components/tracking-search-form";

export default function TrackIndexPage() {
  return (
    <div className="min-h-screen bg-[#f6f6f3] px-5 py-10 sm:px-8">
      <div className="mx-auto max-w-lg space-y-8">
        <header className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <BrandMark size="sm" />
            <span className="font-display text-[17px] font-bold tracking-[-0.03em] text-[#11181c]">
              QWash
            </span>
          </Link>
          <Link
            href="/"
            className="text-[13.5px] font-medium text-[#3a444c] hover:text-[#11181c]"
          >
            Beranda
          </Link>
        </header>

        <div className="rounded-xl border border-[rgba(17,24,28,0.1)] bg-white p-6 sm:p-7">
          <h1 className="font-display text-[22px] font-bold tracking-[-0.025em] text-[#11181c]">
            Lacak status cucian
          </h1>
          <p className="mt-1.5 text-[14px] leading-relaxed text-[#636d77]">
            Masukkan kode resi yang tertulis pada struk cetak atau pesan
            WhatsApp toko laundry Anda.
          </p>
          <div className="mt-5">
            <TrackingSearchForm compact />
          </div>
        </div>
      </div>
    </div>
  );
}
