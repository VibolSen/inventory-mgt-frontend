"use client";

import React, { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  FiBell,
  FiCheck,
  FiCheckCircle,
  FiChevronRight,
  FiGlobe,
  FiLogOut,
  FiMenu,
  FiMoon,
  FiPackage,
  FiRefreshCw,
  FiSearch,
  FiSettings,
  FiSun,
  FiX,
} from "react-icons/fi";
import { useAuth } from "@/components/AuthProvider";
import { useI18n } from "@/components/I18nProvider";
import { useTheme } from "@/components/ThemeProvider";
import { StatusBadge } from "@/components/StatusBadge";
import { Button, useToast } from "@/components/ui";
import { API_BASE_URL, apiFetch, formatDateTime, getAccessToken } from "@/lib/api";
import { NotificationDTO, ProductDTO } from "@/lib/types";

const ROUTE_LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  products: "Products",
  kitting: "Kitting & BOM",
  categories: "Categories",
  suppliers: "Suppliers",
  "supplier-portal": "Supplier Portal",
  portal: "Supplier Portal",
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
  settings: "System Settings",
};

export function Header({
  title,
  onToggleSidebar,
}: {
  title: string;
  onToggleSidebar: () => void;
}) {
  const { user, logout, hasRole } = useAuth();
  const { locale, toggleLocale, t, tText } = useI18n();
  const { theme, toggleTheme } = useTheme();
  const toast = useToast();
  const pathname = usePathname();
  const router = useRouter();
  const canScan = hasRole("ADMIN", "MANAGER");

  // Dynamic Notification Pop-Up Drawer State
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [sseConnected, setSseConnected] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifFilter, setNotifFilter] = useState<"unread" | "all">("unread");
  const [notifications, setNotifications] = useState<NotificationDTO[]>([]);
  const [loadingNotif, setLoadingNotif] = useState(false);
  const [scanningNotif, setScanningNotif] = useState(false);

  // Global Quick Search (Ctrl+K)
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [skuHits, setSkuHits] = useState<ProductDTO[]>([]);

  const roleBasePath =
    user?.role === "ADMIN"
      ? "/admin"
      : user?.role === "MANAGER"
      ? "/manager"
      : user?.role === "SUPPLIER"
      ? "/supplier"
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

  const loadNotifications = useCallback(
    async (mode: "unread" | "all" = notifFilter) => {
      setLoadingNotif(true);
      try {
        const res = await apiFetch<NotificationDTO[]>(
          `/api/notifications?unreadOnly=${mode === "unread"}`
        );
        setNotifications(res.data);
      } catch {
        setNotifications([]);
      } finally {
        setLoadingNotif(false);
      }
    },
    [notifFilter]
  );

  useEffect(() => {
    loadUnread();
    const timer = setInterval(loadUnread, 30_000);
    return () => clearInterval(timer);
  }, [loadUnread, pathname]);

  // Real-Time Server-Sent Events (SSE) subscription for live alerts & stock changes
  useEffect(() => {
    if (!user) {
      setSseConnected(false);
      return;
    }
    const token = getAccessToken();
    if (!token || typeof EventSource === "undefined") return;

    const es = new EventSource(
      `${API_BASE_URL}/api/realtime/stream?token=${encodeURIComponent(token)}`
    );

    const onLiveEvent = () => {
      loadUnread();
      if (notifOpen) {
        loadNotifications(notifFilter);
      }
    };

    es.addEventListener("CONNECTED", () => setSseConnected(true));
    es.addEventListener("NOTIFICATION_CREATED", onLiveEvent);
    es.addEventListener("STOCK_CHANGED", onLiveEvent);
    es.onopen = () => setSseConnected(true);
    es.onerror = () => setSseConnected(false);

    return () => {
      setSseConnected(false);
      es.close();
    };
  }, [user, loadUnread, loadNotifications, notifOpen, notifFilter]);

  useEffect(() => {
    if (notifOpen) {
      loadNotifications(notifFilter);
    }
  }, [notifOpen, notifFilter, loadNotifications]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setSearchOpen(false);
        setNotifOpen(false);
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

  const handleRunScan = async () => {
    setScanningNotif(true);
    try {
      const res = await apiFetch<{ generated: number }>("/api/notifications/scan", {
        method: "POST",
      });
      toast.success(`Live scan finished — ${res.data.generated} new alert(s).`);
      await Promise.all([loadUnread(), loadNotifications(notifFilter)]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to run alert scan");
    } finally {
      setScanningNotif(false);
    }
  };

  const handleMarkRead = async (id: number) => {
    try {
      await apiFetch(`/api/notifications/${id}/read`, { method: "PATCH" });
      await Promise.all([loadUnread(), loadNotifications(notifFilter)]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to mark read");
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await apiFetch("/api/notifications/read-all", { method: "POST" });
      toast.success("All alerts marked as read.");
      await Promise.all([loadUnread(), loadNotifications(notifFilter)]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to mark all read");
    }
  };

  const segments = pathname.split("/").filter(Boolean);
  const currentSegment = segments[1] || "dashboard";
  const currentPageLabel = t(
    `route.${currentSegment}`,
    ROUTE_LABELS[currentSegment] || currentSegment
  );

  const quickNavMatches = Object.entries(ROUTE_LABELS)
    .filter(([slug, label]) => {
      if (user?.role === "SUPPLIER") {
        return ["portal", "settings"].includes(slug);
      }
      if (slug === "portal") return false;
      if (
        user?.role === "WAREHOUSE_STAFF" &&
        ["users", "platform", "analytics", "reordering", "supplier-portal", "categories", "suppliers"].includes(slug)
      ) {
        return false;
      }
      if (user?.role === "MANAGER" && ["users", "platform"].includes(slug)) {
        return false;
      }
      if (!searchTerm.trim()) return true;
      return (
        label.toLowerCase().includes(searchTerm.toLowerCase()) ||
        slug.includes(searchTerm.toLowerCase())
      );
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
            title="Collapse / Expand Sidebar"
            aria-label="Toggle sidebar"
          >
            <FiMenu className="h-5 w-5" />
          </button>

          <div className="flex min-w-0 items-center gap-1.5 text-sm">
            <span className="hidden truncate font-medium text-slate-400 sm:inline">{tText(title)}</span>
            <FiChevronRight className="hidden h-3.5 w-3.5 shrink-0 text-slate-300 sm:inline" />
            <span className="truncate font-semibold text-slate-900">{currentPageLabel}</span>
          </div>
        </div>

        {user && (
          <div className="flex items-center gap-2 sm:gap-2.5">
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
              <span className="hidden md:inline">{t("header.quickSearch")}</span>
              <kbd className="hidden rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-400 sm:inline">
                Ctrl K
              </kbd>
            </button>

            {/* Language Switcher (EN / ខ្មែរ) */}
            <button
              type="button"
              onClick={toggleLocale}
              title="Switch Language (English / Khmer)"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
            >
              <FiGlobe className="h-3.5 w-3.5" />
              <span>{locale === "en" ? "EN" : "ខ្មែរ"}</span>
            </button>

            {/* Light / Dark Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              title={theme === "dark" ? tText("Light Mode") : tText("Dark Mode")}
              aria-label="Toggle theme"
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600"
            >
              {theme === "dark" ? <FiSun className="h-4 w-4 text-amber-400" /> : <FiMoon className="h-4 w-4" />}
            </button>

            {/* Dynamic Notification Pop-Up Trigger */}
            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              title={sseConnected ? `${t("header.notifications")} (${t("header.liveConnected")})` : t("header.notifications")}
              className="relative rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600"
            >
              <FiBell className="h-4 w-4" />
              {sseConnected && (
                <span
                  aria-label="Live SSE active"
                  className="absolute bottom-1 right-1 h-1.5 w-1.5 rounded-full bg-emerald-500 ring-2 ring-white"
                />
              )}
              {unreadCount > 0 && (
                <span className="absolute -right-1.5 -top-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white shadow-xs">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </button>

            {/* Quick Settings Shortcut */}
            <button
              type="button"
              onClick={() => router.push(`${roleBasePath}/settings`)}
              title={t("header.settings")}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600"
            >
              <FiSettings className="h-4 w-4" />
            </button>

            <StatusBadge status={user.role} />

            <button
              type="button"
              onClick={logout}
              title={t("header.signOut")}
              className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
            >
              <FiLogOut className="h-4 w-4" />
            </button>
          </div>
        )}
      </header>

      {/* Dynamic Notification Pop-Up Slide-Over Drawer */}
      {notifOpen && (
        <div className="no-print fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px]"
            onClick={() => setNotifOpen(false)}
          />
          <div className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                  <FiBell className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">{t("header.notifications")}</h2>
                  <p className="text-[11px] text-slate-500">
                    {unreadCount} {t("header.unreadAlerts")}
                    {sseConnected ? " • Live" : ""}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setNotifOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <FiX className="h-5 w-5" />
              </button>
            </div>

            {/* Filter & Live Actions Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-5 py-3">
              <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setNotifFilter("unread")}
                  className={`rounded-md px-2.5 py-1 font-medium transition ${
                    notifFilter === "unread"
                      ? "bg-indigo-600 text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {t("header.unread")} ({unreadCount})
                </button>
                <button
                  type="button"
                  onClick={() => setNotifFilter("all")}
                  className={`rounded-md px-2.5 py-1 font-medium transition ${
                    notifFilter === "all"
                      ? "bg-indigo-600 text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {t("header.all")}
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                {canScan && (
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={scanningNotif}
                    onClick={handleRunScan}
                  >
                    <FiRefreshCw className="h-3.5 w-3.5" />
                    {t("header.scanNow")}
                  </Button>
                )}
                {canScan && unreadCount > 0 && (
                  <Button size="sm" variant="ghost" onClick={handleMarkAllRead}>
                    <FiCheckCircle className="h-3.5 w-3.5" />
                    {t("header.readAll")}
                  </Button>
                )}
              </div>
            </div>

            {/* Live Notification Feed */}
            <div className="flex-1 divide-y divide-slate-100 overflow-y-auto">
              {loadingNotif ? (
                <div className="space-y-3 p-5">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="h-16 animate-pulse rounded-lg bg-slate-100" />
                  ))}
                </div>
              ) : notifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                  <FiBell className="mb-2 h-8 w-8 text-slate-300" />
                  <p className="text-sm font-semibold text-slate-700">{t("header.noAlerts")}</p>
                  <p className="mt-1 text-xs text-slate-400">
                    {canScan
                      ? "Click Scan Now to check live stock levels, expiring lots, and overdue shipments."
                      : "You are completely caught up."}
                  </p>
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`p-4 transition ${n.read ? "bg-white opacity-70" : "bg-indigo-50/25"}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusBadge status={n.severity} />
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-600">
                            {n.category.replace(/_/g, " ")}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                        <p className="text-xs text-slate-600">{n.message}</p>
                        <p className="text-[11px] text-slate-400">{formatDateTime(n.createdAt)}</p>
                      </div>
                      {!n.read && (
                        <button
                          type="button"
                          onClick={() => handleMarkRead(n.id)}
                          title="Mark as read"
                          className="shrink-0 rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
                        >
                          <FiCheck className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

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
                placeholder={t("header.searchPlaceholder")}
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

            <div className="max-h-96 space-y-4 overflow-y-auto p-3">
              {skuHits.length > 0 && (
                <div>
                  <p className="mb-1.5 px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {t("header.matchingProducts")}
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
                  {t("header.quickNavigation")}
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
                      <span>{t(`route.${slug}`, label)}</span>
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
