"use client";

import React from "react";
import { FiLogOut, FiMenu } from "react-icons/fi";
import { useAuth } from "@/components/AuthProvider";
import { StatusBadge } from "@/components/StatusBadge";

export function Header({
  title,
  onToggleSidebar,
}: {
  title: string;
  onToggleSidebar: () => void;
}) {
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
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
