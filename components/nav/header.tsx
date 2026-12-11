"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  FiBell,
  FiChevronRight,
  FiLogOut,
  FiMenu,
  FiPackage,
  FiSearch,
  FiX,
} from "react-icons/fi";
import { useAuth } from "@/components/AuthProvider";
import { StatusBadge } from "@/components/StatusBadge";
import { apiFetch } from "@/lib/api";
import { NotificationDTO, ProductDTO } from "@/lib/types";

const ROUTE_LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  products: "Products",
  kitting: "Kitting & BOM",
  categories: "Categories",
  suppliers: "Suppliers",
  "supplier-portal": "Supplier Portal",
  warehouses: "Warehouses & Bins",
  transfers: "Transfers & Allocations",
  fulfillment: "Fulfillment & Picks",
  returns: "Order Returns (RMA)",
  traceability: "Lot & Serial Traceability",
  shipments: "Shipments & Receiving",
  reordering: "Auto Reordering",
  rtv: "Quarantine & RTV",
  stock: "Stock & Approvals",
  "cycle-counts": "Cycle Counts",
  notifications: "Alerts & Notifications",
  analytics: "Valuation & Analytics",
  platform: "Platform & Webhooks",
  users: "Staff & Users",
};

export function Header({
  title,
  onToggleSidebar,
}: {
  title: string;
  onToggleSidebar: () => void;
}) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [bellOpen, setBellOpen] = useState(false);
  const [recentAlerts, setRecentAlerts] = useState<NotificationDTO[]>([]);

  // Global Quick Search (Ctrl+K)
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [skuHits, setSkuHits] = useState<ProductDTO[]>([]);

  const roleBasePath =
    user?.role === "ADMIN"
      ? "/admin"
      : user?.role === "MANAGER"
      ? "/manager"
      : "/warehouse_staff";

  const loadUnread = useCallback(async () => {
    if (!user) return;
    try {
      const res = await apiFetch<{ unreadCount: number }>("/api/notifications/unread-count");
      setUnreadCount(res.data?.unreadCount ?? 0);
    } catch {
      // ignore background poll failures
    }
  }, [user]);

  useEffect(() => {
    loadUnread();
    const timer = setInterval(loadUnread, 30_000);
    return () => clearInterval(timer);
  }, [loadUnread, pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setSearchOpen(false);
        setBellOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!searchOpen || searchTerm.trim().length < 2) {
      setSkuHits([]);
      return;
    }
    const handle = setTimeout(async () => {
      try {
        const res = await apiFetch<ProductDTO[]>(
          `/api/products?query=${encodeURIComponent(searchTerm.trim())}`
        );
        setSkuHits(res.data.slice(0, 6));
      } catch {
        setSkuHits([]);
      }
    }, 220);
    return () => clearTimeout(handle);
  }, [searchOpen, searchTerm]);

  const toggleBell = async () => {
    const next = !bellOpen;
    setBellOpen(next);
    if (next) {
      try {
        const res = await apiFetch<NotificationDTO[]>("/api/notifications?unreadOnly=true");
        setRecentAlerts(res.data.slice(0, 5));
      } catch {
        setRecentAlerts([]);
      }
    }
  };

  // Build live breadcrumbs from pathname
  const segments = pathname.split("/").filter(Boolean);
  const currentSegment = segments[1] || "dashboard";
  const currentPageLabel = ROUTE_LABELS[currentSegment] || currentSegment;

  const quickNavMatches = Object.entries(ROUTE_LABELS)
    .filter(([slug, label]) => {
      if (user?.role === "WAREHOUSE_STAFF" && ["users", "platform", "analytics", "reordering", "supplier-portal", "categories", "suppliers"].includes(slug)) {
        return false;
      }
      if (user?.role === "MANAGER" && ["users", "platform"].includes(slug)) {
        return false;
      }
      if (!searchTerm.trim()) return true;
      return label.toLowerCase().includes(searchTerm.toLowerCase()) || slug.includes(searchTerm.toLowerCase());
    })
    .slice(0, 6);

  return (
    <>
      <header className="no-print sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onToggleSidebar}
            className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100"
            aria-label="Toggle sidebar"
          >
            <FiMenu className="h-5 w-5" />
          </button>

          {/* Live Breadcrumbs */}
          <div className="flex min-w-0 items-center gap-1.5 text-sm">
            <span className="hidden truncate font-medium text-slate-400 sm:inline">{title}</span>
            <FiChevronRight className="hidden h-3.5 w-3.5 shrink-0 text-slate-300 sm:inline" />
            <span className="truncate font-semibold text-slate-900">{currentPageLabel}</span>
          </div>
        </div>

        {user && (
          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Global Search Trigger */}
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                setSearchOpen(true);
              }}
              className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-500 transition hover:border-indigo-300 hover:bg-white hover:text-slate-800"
            >
              <FiSearch className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Quick search SKUs or pages...</span>
              <kbd className="hidden rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-400 sm:inline">
                Ctrl K
              </kbd>
            </button>

            {/* Notification Bell + Preview Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={toggleBell}
                title="Proactive Alerts & Notifications"
                className="relative rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600"
              >
                <FiBell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1.5 -top-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white shadow-xs">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </button>

              {bellOpen && (
                <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
                    <span className="text-xs font-bold text-slate-900">
                      Unread Alerts ({unreadCount})
                    </span>
                    <Link
                      href={`${roleBasePath}/notifications`}
                      onClick={() => setBellOpen(false)}
                      className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                    >
                      View all →
                    </Link>
                  </div>
                  <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
                    {recentAlerts.length === 0 ? (
                      <div className="px-4 py-6 text-center text-xs text-slate-400">
                        All caught up — no unread alerts.
                      </div>
                    ) : (
                      recentAlerts.map((a) => (
                        <Link
                          key={a.id}
                          href={`${roleBasePath}/notifications`}
                          onClick={() => setBellOpen(false)}
                          className="block px-4 py-3 transition hover:bg-slate-50"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-xs font-semibold text-slate-900">
                              {a.title}
                            </span>
                            <StatusBadge status={a.severity} />
                          </div>
                          <p className="mt-1 line-clamp-2 text-[11px] text-slate-500">{a.message}</p>
                        </Link>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <StatusBadge status={user.role} />

            <button
              type="button"
              onClick={logout}
              title="Sign Out"
              className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
            >
              <FiLogOut className="h-4 w-4" />
            </button>
          </div>
        )}
      </header>

      {/* Global Command Palette Modal */}
      {searchOpen && (
        <div className="no-print fixed inset-0 z-50 flex items-start justify-center bg-slate-900/40 p-4 pt-20 backdrop-blur-[1px]">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3">
              <FiSearch className="h-4 w-4 text-slate-400" />
              <input
                autoFocus
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Type a module name or SKU/barcode..."
                className="flex-1 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <FiX className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-96 overflow-y-auto p-3 space-y-4">
              {skuHits.length > 0 && (
                <div>
                  <p className="mb-1.5 px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Matching Products / SKUs
                  </p>
                  <div className="space-y-1">
                    {skuHits.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          router.push(`${roleBasePath}/products`);
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition hover:bg-indigo-50"
                      >
                        <div className="flex items-center gap-2">
                          <FiPackage className="h-3.5 w-3.5 text-indigo-500" />
                          <span className="font-mono font-semibold text-slate-700">{p.sku}</span>
                          <span className="text-slate-900">{p.name}</span>
                        </div>
                        <span className="font-semibold text-slate-500">
                          {p.stockQuantity} {p.unitOfMeasure}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <p className="mb-1.5 px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Quick Navigation
                </p>
                <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                  {quickNavMatches.map(([slug, label]) => (
                    <button
                      key={slug}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        router.push(`${roleBasePath}/${slug}`);
                      }}
                      className="flex items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 transition hover:bg-slate-100 hover:text-indigo-700"
                    >
                      <span>{label}</span>
                      <FiChevronRight className="h-3.5 w-3.5 text-slate-400" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
