"use client";

import React, { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import {
  Building2,
  CalendarClock,
  ChevronRight,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  User,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { signOut, useSession } from "@/lib/auth-client";
import { invalidateClientCache } from "@/lib/client-fetch-cache";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  mobileLabel: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  description: string;
}

const NAV_ITEMS: NavItem[] = [
  {
    label: "Dasbor",
    mobileLabel: "Dasbor",
    href: "/",
    icon: LayoutDashboard,
    description: "Ringkasan KPI & proyeksi pensiun",
  },
  {
    label: "Monitoring Pensiun",
    mobileLabel: "Monitoring",
    href: "/monitoring",
    icon: CalendarClock,
    description: "Pantau TMT & urgensi pensiun",
  },
  {
    label: "Data Pegawai",
    mobileLabel: "Pegawai",
    href: "/pegawai",
    icon: Users,
    description: "Master data pegawai & arsip",
  },
  {
    label: "Impor & Laporan",
    mobileLabel: "Laporan",
    href: "/impor-laporan",
    icon: FileSpreadsheet,
    description: "Impor Excel BRIDA & cetak laporan",
  },
  {
    label: "Pengaturan",
    mobileLabel: "Pengaturan",
    href: "/pengaturan",
    icon: Settings,
    description: "Konfigurasi BUP, TMT & instansi",
  },
];

function getBreadcrumbLabel(pathname: string): string {
  if (pathname === "/") return "Dasbor";
  const matched = NAV_ITEMS.find(
    (item) => item.href !== "/" && pathname.startsWith(item.href)
  );
  if (matched) return matched.label;
  if (pathname.startsWith("/laporan/cetak")) return "Pratinjau Cetak Laporan";
  return "Halaman";
}

function SidebarContent({
  pathname,
  userName,
  userEmail,
  userRole,
  signingOut,
  onSignOut,
  onNavigate,
}: {
  pathname: string;
  userName?: string | null;
  userEmail?: string | null;
  userRole?: string | null;
  signingOut: boolean;
  onSignOut: () => void;
  onNavigate?: () => void;
}) {
  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-14 items-center gap-3 border-b border-slate-200 px-4">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-[#1E3A5F] text-white">
          <Building2 className="size-5" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold tracking-tight text-slate-900">
            SIM-PENSIUN
          </p>
          <p className="truncate text-[11px] font-medium text-slate-500">
            BRIDA &amp; UPTB Sumsel
          </p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 p-3" aria-label="Navigasi Utama">
        {NAV_ITEMS.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-[#1E3A5F] text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              )}
            >
              <Icon
                className={cn(
                  "size-4 shrink-0",
                  isActive ? "text-white" : "text-slate-500"
                )}
              />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="space-y-3 border-t border-slate-200 p-4">
        {userName && (
          <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-xs font-semibold text-slate-900">
                {userName}
              </p>
              <Badge
                variant="outline"
                className={cn(
                  "shrink-0 px-1.5 py-0 text-[10px] font-semibold",
                  userRole === "ADMIN"
                    ? "border-[#1E3A5F]/30 bg-[#1E3A5F]/10 text-[#1E3A5F]"
                    : "border-slate-200 bg-white text-slate-600"
                )}
              >
                {userRole === "ADMIN" ? "Admin" : "Operator"}
              </Badge>
            </div>
            {userEmail && (
              <p className="mt-0.5 truncate text-[11px] text-slate-500">
                {userEmail}
              </p>
            )}
          </div>
        )}

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={signingOut}
          onClick={onSignOut}
          className="w-full justify-start text-xs text-slate-700 hover:bg-red-50 hover:text-red-700"
        >
          <LogOut className="mr-2 size-3.5" />
          <span>{signingOut ? "Keluar..." : "Keluar"}</span>
        </Button>

        <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Subbagian Umum &amp; Kepegawaian
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Standar BKN • BUP Default 60 Thn
          </p>
        </div>
      </div>
    </div>
  );
}

const emptySubscribe = () => () => {};

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const { data: session } = useSession();

  const todayLabel = useSyncExternalStore(
    emptySubscribe,
    () => format(new Date(), "EEEE, dd MMMM yyyy", { locale: idLocale }),
    () => ""
  );

  // Halaman cetak PDF A4 serta halaman autentikasi tidak menggunakan sidebar/header shell
  if (
    pathname.startsWith("/laporan/cetak") ||
    pathname.startsWith("/masuk")
  ) {
    return <>{children}</>;
  }

  const currentTitle = getBreadcrumbLabel(pathname);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
      invalidateClientCache();
      toast.success("Anda telah keluar dari sistem.");
      router.replace("/masuk");
      router.refresh();
    } catch (error) {
      console.error(error);
      toast.error("Gagal keluar dari sistem.");
    } finally {
      setSigningOut(false);
      setMobileOpen(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Fixed Sidebar */}
      <aside className="no-print hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block">
        <SidebarContent
          pathname={pathname}
          userName={session?.user?.name}
          userEmail={session?.user?.email}
          userRole={session?.user?.role}
          signingOut={signingOut}
          onSignOut={handleSignOut}
        />
      </aside>

      {/* Mobile Sidebar Drawer */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-64 p-0">
          <SheetTitle className="sr-only">Menu Navigasi</SheetTitle>
          <SidebarContent
            pathname={pathname}
            userName={session?.user?.name}
            userEmail={session?.user?.email}
            userRole={session?.user?.role}
            signingOut={signingOut}
            onSignOut={handleSignOut}
            onNavigate={() => setMobileOpen(false)}
          />
        </SheetContent>
      </Sheet>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="no-print sticky top-0 z-20 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-3 sm:px-4 lg:px-6">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <Button
              variant="outline"
              size="icon"
              className="size-10 shrink-0 lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Buka menu navigasi"
            >
              <Menu className="size-4" />
            </Button>

            <div className="flex min-w-0 items-center gap-1.5 text-sm">
              <Link
                href="/"
                className="hidden font-medium text-slate-500 hover:text-slate-900 sm:inline"
              >
                SIM-PENSIUN BRIDA
              </Link>
              <ChevronRight className="hidden size-4 text-slate-400 sm:inline" />
              <span className="truncate font-semibold text-slate-900">
                {currentTitle}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            {session?.user?.name && (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-slate-700 sm:px-2.5">
                <User className="size-3.5 shrink-0 text-[#1E3A5F]" />
                <span className="max-w-[96px] truncate sm:max-w-[160px]">
                  {session.user.name}
                </span>
              </span>
            )}
            <span className="hidden sm:inline">{todayLabel}</span>
          </div>
        </header>

        <main className="min-w-0 flex-1 p-3.5 pb-24 sm:p-4 sm:pb-24 lg:p-6 lg:pb-6">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi Bawah"
        className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xs lg:hidden"
      >
        <div className="grid grid-cols-5">
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative flex min-h-[58px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-[10px] font-medium transition-colors",
                  isActive
                    ? "text-[#1E3A5F] font-semibold"
                    : "text-slate-500 hover:text-slate-900"
                )}
              >
                {isActive && (
                  <span className="absolute inset-x-3 top-0 h-0.5 rounded-b-full bg-[#1E3A5F]" />
                )}
                <Icon
                  className={cn(
                    "size-4.5",
                    isActive ? "text-[#1E3A5F]" : "text-slate-500"
                  )}
                />
                <span className="truncate max-w-full">{item.mobileLabel}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
