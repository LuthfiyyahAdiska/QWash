import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "QWash — Kasir, Nota QR & Pelacakan Laundry UMKM",
    template: "%s — QWash",
  },
  description:
    "Catat cucian masuk, cetak struk thermal ber-QR Code, kirim nota WhatsApp, dan rekap pemasukan bulanan untuk UMKM Laundry.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={plusJakarta.variable}>
      <body className="min-h-screen bg-background text-foreground antialiased selection:bg-sky-900 selection:text-white">
        {children}
        <Toaster
          position="top-right"
          closeButton
          toastOptions={{
            className: "font-sans text-sm",
          }}
        />
      </body>
    </html>
  );
}
