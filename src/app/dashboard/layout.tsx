import { requireStoreAccess } from "@/lib/auth";
import { DashboardShell } from "@/components/dashboard-shell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile, store } = await requireStoreAccess();

  return (
    <DashboardShell profile={profile} store={store}>
      {children}
    </DashboardShell>
  );
}
