import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f6f6f3] px-5 text-center">
      <BrandMark size="lg" />
      <h1 className="mt-5 font-display text-[24px] font-bold tracking-[-0.025em] text-[#11181c]">
        Halaman tidak ditemukan
      </h1>
      <p className="mt-2 max-w-sm text-[14.5px] text-[#636d77]">
        Alamat halaman yang Anda buka tidak tersedia atau telah dipindahkan.
      </p>
      <Button asChild className="mt-6">
        <Link href="/">Kembali ke Beranda</Link>
      </Button>
    </div>
  );
}
