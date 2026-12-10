"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FiLogOut, FiX } from "react-icons/fi";
import { useAuth } from "@/components/AuthProvider";
import { RoleSidebarProps } from "@/components/RoleLayoutFrame";

export interface SidebarNavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

export function SidebarBase({
  items,
  roleLabel,
  mobileOpen,
  desktopOpen,
  onCloseMobile,
}: RoleSidebarProps & {
  items: SidebarNavItem[];
  roleLabel: string;
}) {
  const pathname = usePathname();
  const { logout } = useAuth();

  const renderLinks = (closeOnClick = false) => (
    <nav className="flex-1 space-y-1 p-3">
      {items.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={closeOnClick ? onCloseMobile : undefined}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
              active
                ? "bg-indigo-50 text-indigo-700"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            <Icon className={`h-4 w-4 ${active ? "text-indigo-600" : "text-slate-400"}`} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      {desktopOpen && (
        <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
          <div className="flex h-16 items-center gap-2.5 border-b border-slate-200 px-5">
            <img
              src="/logo/inventory.svg"
              alt="Inventory IMS"
              className="h-9 w-9 shrink-0 object-contain"
            />
            <div>
              <p className="text-sm font-bold tracking-tight text-slate-900">Inventory IMS</p>
              <p className="text-[11px] text-slate-500">{roleLabel}</p>
            </div>
          </div>
          {renderLinks(false)}
          <div className="border-t border-slate-200 p-4">
            <button
              type="button"
              onClick={logout}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
            >
              <FiLogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </aside>
      )}

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-900/40" onClick={onCloseMobile} />
          <aside className="relative z-10 flex w-64 flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
              <div className="flex items-center gap-2">
                <img
                  src="/logo/inventory.svg"
                  alt="Inventory IMS"
                  className="h-7 w-7 shrink-0 object-contain"
                />
                <span className="text-sm font-bold text-slate-900">Inventory IMS</span>
              </div>
              <button
                type="button"
                onClick={onCloseMobile}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <FiX className="h-5 w-5" />
              </button>
            </div>
            {renderLinks(true)}
            <div className="border-t border-slate-200 p-4">
              <button
                type="button"
                onClick={logout}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700"
              >
                <FiLogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
