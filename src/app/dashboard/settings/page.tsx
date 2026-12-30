import { requireStoreAccess } from "@/lib/auth";
import { StoreSettingsForm } from "@/components/settings-form";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const { store } = await requireStoreAccess({ adminOnly: true });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[25px] font-bold tracking-[-0.03em] text-[#11181c]">
          Pengaturan profil toko
        </h1>
        <p className="mt-1 text-[14px] text-[#636d77]">
          Informasi yang tercetak pada kepala struk, pesan WhatsApp, dan halaman
          pelacakan pelanggan.
        </p>
      </div>

      <StoreSettingsForm store={store} />
    </div>
  );
}
