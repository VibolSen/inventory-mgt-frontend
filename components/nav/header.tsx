"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { FiBell, FiLogOut, FiMenu } from "react-icons/fi";
import { useAuth } from "@/components/AuthProvider";
import { StatusBadge } from "@/components/StatusBadge";
import { apiFetch } from "@/lib/api";

export function Header({
  title,
  onToggleSidebar,
}: {
  title: string;
  onToggleSidebar: () => void;
}) {
  const { user, logout } = useAuth();
  const [unreadCount, setUnreadCount] = useState<number>(0);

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
    const timer = setInterval(loadUnread, 60_000);
    return () => clearInterval(timer);
  }, [loadUnread]);

  const roleBasePath =
    user?.role === "ADMIN"
      ? "/admin"
      : user?.role === "MANAGER"
      ? "/manager"
      : "/warehouse_staff";

  return (
    <header className="no-print sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
          aria-label="Toggle sidebar"
        >
          <FiMenu className="h-5 w-5" />
        </button>
        <span className="text-sm font-bold tracking-tight text-slate-900">{title}</span>
      </div>

      {user && (
        <div className="flex items-center gap-3">
          <Link
            href={`${roleBasePath}/notifications`}
            title="Proactive Alerts & Notifications"
            className="relative rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600"
          >
            <FiBell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute -right-1.5 -top-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white shadow-xs">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </Link>

          <div className="hidden text-right sm:block">
            <p className="text-xs font-semibold text-slate-800">{user.fullName}</p>
            <p className="text-[11px] text-slate-400">@{user.username}</p>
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
  );
}
