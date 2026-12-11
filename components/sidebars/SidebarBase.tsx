"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FiX } from "react-icons/fi";
import { useAuth } from "@/components/AuthProvider";
import { useI18n } from "@/components/I18nProvider";
import { RoleSidebarProps } from "@/components/RoleLayoutFrame";

export interface SidebarNavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

export interface SidebarNavSection {
  title: string;
  items: SidebarNavItem[];
}

export function SidebarBase({
  sections,
  roleLabel,
  mobileOpen,
  desktopOpen,
  onCloseMobile,
}: RoleSidebarProps & {
  sections: SidebarNavSection[];
  roleLabel: string;
}) {
  const pathname = usePathname();
  const { user } = useAuth();
  const { tText } = useI18n();
  const collapsed = !desktopOpen;
  const displayRoleLabel = tText(roleLabel);

  const initials = user
    ? user.fullName
        .split(" ")
        .map((w) => w[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "U";

  const renderNav = (closeOnClick = false, iconOnly = false) => (
    <nav className={`flex-1 overflow-y-auto py-4 ${iconOnly ? "space-y-3 px-2" : "space-y-5 px-3"}`}>
      {sections.map((section, sIdx) => (
        <div key={section.title}>
          {!iconOnly ? (
            <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {tText(section.title)}
            </p>
          ) : (
            sIdx > 0 && <div className="mx-2 mb-2 border-t border-slate-100" />
          )}
          <div className="space-y-0.5">
            {section.items.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              const label = tText(item.label);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={iconOnly ? label : undefined}
                  onClick={closeOnClick ? onCloseMobile : undefined}
                  className={`group relative flex items-center rounded-lg font-medium transition-all ${
                    iconOnly
                      ? "justify-center p-2.5"
                      : "gap-2.5 px-3 py-2 text-[13px]"
                  } ${
                    active
                      ? iconOnly
                        ? "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200/80"
                        : "bg-indigo-50/90 text-indigo-700 shadow-[inset_3px_0_0_0_#4f46e5]"
                      : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 transition-colors ${
                      active ? "text-indigo-600" : "text-slate-400 group-hover:text-slate-600"
                    }`}
                  />
                  {!iconOnly && <span className="truncate">{label}</span>}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <>
      {/* Desktop Collapsible Sidebar (Expanded w-64 <-> Collapsed Icon-Only Rail w-[72px]) */}
      <aside
        className={`no-print sticky top-0 hidden h-screen shrink-0 flex-col border-r border-slate-200 bg-white transition-all duration-200 lg:flex ${
          collapsed ? "w-[72px]" : "w-64"
        }`}
      >
        <div
          className={`flex h-16 shrink-0 items-center border-b border-slate-200 ${
            collapsed ? "justify-center px-2" : "gap-2.5 px-5"
          }`}
        >
          <img
            src="/logo/inventory.svg"
            alt="Inventory IMS"
            className="h-9 w-9 shrink-0 object-contain"
          />
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-sm font-bold tracking-tight text-slate-900">
                Inventory IMS
              </p>
              <p className="truncate text-[11px] text-slate-500">{roleLabel}</p>
            </div>
          )}
        </div>

        {renderNav(false, collapsed)}

        {user && (
          <div
            className={`border-t border-slate-200/80 bg-slate-50/70 py-3 ${
              collapsed ? "flex justify-center px-2" : "px-4"
            }`}
            title={collapsed ? `${user.fullName} (${displayRoleLabel})` : undefined}
          >
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                {initials}
              </div>
              {!collapsed && (
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-slate-800">{user.fullName}</p>
                  <p className="truncate text-[11px] text-slate-500">{displayRoleLabel}</p>
                </div>
              )}
            </div>
          </div>
        )}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]" onClick={onCloseMobile} />
          <aside className="relative z-10 flex h-full w-72 flex-col bg-white shadow-2xl">
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 px-5">
              <div className="flex items-center gap-2.5">
                <img
                  src="/logo/inventory.svg"
                  alt="Inventory IMS"
                  className="h-8 w-8 shrink-0 object-contain"
                />
                <span className="text-sm font-bold text-slate-900">Inventory IMS</span>
              </div>
              <button
                type="button"
                onClick={onCloseMobile}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                aria-label="Close navigation"
              >
                <FiX className="h-5 w-5" />
              </button>
            </div>
            {renderNav(true, false)}
            {user && (
              <div className="border-t border-slate-200/80 bg-slate-50/70 px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                    {initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-slate-800">{user.fullName}</p>
                    <p className="truncate text-[11px] text-slate-500">{displayRoleLabel}</p>
                  </div>
                </div>
              </div>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
