"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Settings,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import { cn } from "@/lib/utils";
import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { Profile, Store } from "@/types/database";

interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  {
    href: "/dashboard",
    label: "Ringkasan Kerja",
    shortLabel: "Ringkasan",
    icon: LayoutDashboard,
  },
  {
    href: "/dashboard/orders/new",
    label: "Buat Nota Baru",
    shortLabel: "Nota Baru",
    icon: Plus,
  },
  {
    href: "/dashboard/orders",
    label: "Antrean & Pesanan",
    shortLabel: "Pesanan",
    icon: ClipboardList,
  },
  {
    href: "/dashboard/reports",
    label: "Laporan Bulanan",
    shortLabel: "Laporan",
    icon: BarChart3,
    adminOnly: true,
  },
  {
    href: "/dashboard/services",
    label: "Master Layanan",
    shortLabel: "Layanan",
    icon: Sparkles,
    adminOnly: true,
  },
  {
    href: "/dashboard/staff",
    label: "Akun Pengelola",
    shortLabel: "Pengelola",
    icon: Users,
    adminOnly: true,
  },
  {
    href: "/dashboard/settings",
    label: "Pengaturan Toko",
    shortLabel: "Toko",
    icon: Settings,
    adminOnly: true,
  },
];

export function DashboardShell({
  profile,
  store,
  children,
}: {
  profile: Profile;
  store: Store;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const isAdmin = profile.role === "store_admin";

  const visibleNav = NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);

  const isActiveLink = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard";
    if (href === "/dashboard/orders") {
      return (
        pathname === "/dashboard/orders" ||
        (pathname.startsWith("/dashboard/orders/") &&
          !pathname.startsWith("/dashboard/orders/new"))
      );
    }
    return pathname.startsWith(href);
  };

  const mobileQuickTabs = isAdmin
    ? [NAV_ITEMS[0], NAV_ITEMS[2], NAV_ITEMS[1], NAV_ITEMS[3]]
    : [NAV_ITEMS[0], NAV_ITEMS[2], NAV_ITEMS[1]];

  return (
    <div className="min-h-screen bg-[#f6f6f3] flex flex-col lg:flex-row">
      {/* Desktop Left Workspace Rail */}
      <aside className="no-print hidden lg:flex lg:w-60 lg:flex-col lg:fixed lg:inset-y-0 border-r border-[rgba(17,24,28,0.09)] bg-white z-30">
        <div className="flex h-16 items-center gap-2.5 border-b border-[rgba(17,24,28,0.08)] px-5">
          <BrandMark size="sm" />
          <div className="min-w-0">
            <p className="truncate font-display text-[14.5px] font-bold tracking-[-0.02em] text-[#11181c]">
              {store.name}
            </p>
            <p className="text-[11.5px] text-[#636d77]">QWash</p>
          </div>
        </div>

        <div className="p-3.5">
          <Button
            asChild
            variant="brand"
            className="w-full justify-center"
          >
            <Link href="/dashboard/orders/new">
              <Plus className="h-4 w-4" />
              Buat Nota Baru
            </Link>
          </Button>
        </div>

        <nav className="flex-1 space-y-0.5 px-2.5 overflow-y-auto">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active = isActiveLink(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-[14px] transition-colors",
                  active
                    ? "bg-[#f2f4f7] font-semibold text-[#11181c]"
                    : "font-medium text-[#4b5660] hover:bg-[#f6f6f3] hover:text-[#11181c]"
                )}
              >
                {active && (
                  <span
                    className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-[#0b6bcb]"
                    aria-hidden="true"
                  />
                )}
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    active ? "text-[#0b6bcb]" : "text-[#636d77]"
                  )}
                />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[rgba(17,24,28,0.08)] p-4 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold text-[#11181c]">
                {profile.full_name}
              </p>
              <p className="truncate text-[11.5px] text-[#636d77]">
                {profile.email}
              </p>
            </div>
            <Badge variant="secondary" className="shrink-0">
              {isAdmin ? "Admin" : "Kasir"}
            </Badge>
          </div>

          <form action={logoutAction}>
            <Button
              type="submit"
              variant="outline"
              size="sm"
              className="w-full justify-center"
            >
              <LogOut className="h-3.5 w-3.5" />
              Keluar
            </Button>
          </form>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[rgba(17,24,28,0.09)] bg-white px-4 lg:hidden">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-md p-1.5 text-[#3a444c] hover:bg-[#f0f1ee]"
            aria-label="Buka Menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <p className="truncate font-display text-[14.5px] font-bold text-[#11181c]">
              {store.name}
            </p>
          </div>
        </div>

        <Badge variant="secondary">
          {isAdmin ? "Admin Toko" : "Pengelola"}
        </Badge>
      </header>

      {/* Mobile Slide-Out Menu */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-[#11181c]/45"
            onClick={() => setMobileOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 flex w-72 flex-col bg-white shadow-xl">
            <div className="flex h-14 items-center justify-between border-b border-[rgba(17,24,28,0.08)] px-4">
              <div className="flex items-center gap-2 min-w-0">
                <BrandMark size="sm" />
                <span className="truncate font-display text-[14.5px] font-bold text-[#11181c]">
                  {store.name}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-md p-1.5 text-[#636d77] hover:bg-[#f0f1ee]"
                aria-label="Tutup Menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 space-y-1 p-3 overflow-y-auto">
              {visibleNav.map((item) => {
                const Icon = item.icon;
                const active = isActiveLink(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2.5 text-[14px]",
                      active
                        ? "bg-[#f2f4f7] font-semibold text-[#11181c]"
                        : "font-medium text-[#4b5660] hover:bg-[#f6f6f3]"
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-4 w-4",
                        active ? "text-[#0b6bcb]" : "text-[#636d77]"
                      )}
                    />
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="border-t border-[rgba(17,24,28,0.08)] p-4 space-y-3">
              <div className="text-[12.5px]">
                <p className="font-semibold text-[#11181c]">
                  {profile.full_name}
                </p>
                <p className="text-[#636d77]">{profile.email}</p>
              </div>
              <form action={logoutAction}>
                <Button
                  type="submit"
                  variant="outline"
                  size="sm"
                  className="w-full"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Keluar
                </Button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="print-only-container flex-1 pb-20 lg:pb-0 lg:pl-60">
        <div className="print-only-container mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Quick Bar for Cashier One-Thumb Use */}
      <nav
        aria-label="Navigasi Cepat"
        className="no-print fixed inset-x-0 bottom-0 z-30 flex h-15 items-center justify-around border-t border-[rgba(17,24,28,0.1)] bg-white px-2 lg:hidden"
      >
        {mobileQuickTabs.map((item) => {
          const Icon = item.icon;
          const active = isActiveLink(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 rounded-md px-3 py-1 text-[11px] font-medium",
                active ? "text-[#0b6bcb] font-semibold" : "text-[#636d77]"
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{item.shortLabel}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
