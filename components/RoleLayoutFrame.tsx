"use client";

import React, { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "motion/react";
import { useAuth } from "./AuthProvider";
import { Header } from "./nav/header";
import { Footer } from "./nav/footer";
import type { Role } from "@/lib/types";

export function getDefaultRouteForRole(role: Role): string {
  switch (role) {
    case "ADMIN":
      return "/admin/dashboard";
    case "MANAGER":
      return "/manager/dashboard";
    case "WAREHOUSE_STAFF":
      return "/warehouse_staff/dashboard";
    case "SUPPLIER":
      return "/supplier/portal";
    default:
      return "/admin/dashboard";
  }
}

export interface RoleSidebarProps {
  mobileOpen: boolean;
  desktopOpen: boolean;
  onCloseMobile: () => void;
}

export function RoleLayoutFrame({
  allowedRoles,
  basePath,
  defaultRedirect,
  headerTitle,
  SidebarComponent,
  children,
}: {
  allowedRoles: Role[];
  basePath: string;
  defaultRedirect: string;
  headerTitle: string;
  SidebarComponent: React.ComponentType<RoleSidebarProps>;
  children: React.ReactNode;
}) {
  const { user, loading, hasRole } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopOpen, setDesktopOpen] = useState(true);

  const isAllowed = Boolean(user && hasRole(...allowedRoles));

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (!isAllowed) {
      router.replace(getDefaultRouteForRole(user.role));
      return;
    }
    if (pathname === basePath) {
      router.replace(defaultRedirect);
    }
  }, [user, loading, isAllowed, pathname, basePath, defaultRedirect, router]);

  function handleToggleSidebar() {
    if (typeof window !== "undefined" && window.innerWidth >= 1024) {
      setDesktopOpen((prev) => !prev);
    } else {
      setMobileOpen((prev) => !prev);
    }
  }

  if (loading || !user || !isAllowed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-6 py-4 shadow-sm">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
          <span className="text-sm font-medium text-slate-600">Loading workspace...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <SidebarComponent
        mobileOpen={mobileOpen}
        desktopOpen={desktopOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header title={headerTitle} onToggleSidebar={handleToggleSidebar} />
        <motion.main
          key={pathname}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          className="mx-auto w-full max-w-[1440px] flex-1 p-4 lg:p-8"
        >
          {children}
        </motion.main>
        <Footer />
      </div>
    </div>
  );
}
