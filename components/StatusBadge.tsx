"use client";

import React from "react";
import { useI18n } from "@/components/I18nProvider";

const STATUS_STYLES: Record<string, string> = {
  ACTIVE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  APPROVED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  PAID: "bg-emerald-50 text-emerald-700 border-emerald-200",
  FULLY_RECEIVED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  RECEIVING: "bg-emerald-50 text-emerald-700 border-emerald-200",
  PENDING: "bg-amber-50 text-amber-700 border-amber-200",
  PENDING_APPROVAL: "bg-amber-50 text-amber-700 border-amber-200",
  PARTIALLY_RECEIVED: "bg-sky-50 text-sky-700 border-sky-200",
  HELD: "bg-amber-50 text-amber-700 border-amber-200",
  ADJUSTMENT: "bg-indigo-50 text-indigo-700 border-indigo-200",
  SALE: "bg-violet-50 text-violet-700 border-violet-200",
  DAMAGED: "bg-rose-50 text-rose-700 border-rose-200",
  DAMAGE: "bg-rose-50 text-rose-700 border-rose-200",
  REJECTED: "bg-rose-50 text-rose-700 border-rose-200",
  DISCONTINUED: "bg-slate-100 text-slate-600 border-slate-200",
  INACTIVE: "bg-slate-100 text-slate-600 border-slate-200",
  SUSPENDED: "bg-rose-50 text-rose-700 border-rose-200",
  ADMIN: "bg-indigo-50 text-indigo-700 border-indigo-200",
  MANAGER: "bg-teal-50 text-teal-700 border-teal-200",
  WAREHOUSE_STAFF: "bg-amber-50 text-amber-700 border-amber-200",
  SUPPLIER: "bg-violet-50 text-violet-700 border-violet-200",
  STORAGE: "bg-indigo-50 text-indigo-700 border-indigo-200",
  QUARANTINE: "bg-rose-50 text-rose-700 border-rose-200",
  SHIPPING: "bg-sky-50 text-sky-700 border-sky-200",
  RETAIL: "bg-teal-50 text-teal-700 border-teal-200",
  EXPIRING_SOON: "bg-amber-50 text-amber-700 border-amber-200",
  EXPIRED: "bg-rose-50 text-rose-700 border-rose-200",
  QUARANTINED: "bg-rose-50 text-rose-700 border-rose-200",
  DEPLETED: "bg-slate-100 text-slate-600 border-slate-200",
  IN_STOCK: "bg-emerald-50 text-emerald-700 border-emerald-200",
  RESERVED: "bg-indigo-50 text-indigo-700 border-indigo-200",
  IN_TRANSIT: "bg-sky-50 text-sky-700 border-sky-200",
  ISSUED: "bg-slate-100 text-slate-600 border-slate-200",
  IN_SERVICE: "bg-amber-50 text-amber-700 border-amber-200",
  WRITTEN_OFF: "bg-rose-50 text-rose-700 border-rose-200",
  RTV_AUTHORIZED: "bg-indigo-50 text-indigo-700 border-indigo-200",
  SHIPPED_TO_VENDOR: "bg-sky-50 text-sky-700 border-sky-200",
  CREDITED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  DRAFT: "bg-slate-100 text-slate-700 border-slate-200",
  RECEIVED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  CANCELLED: "bg-rose-50 text-rose-700 border-rose-200",
  FULFILLED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  RELEASED: "bg-slate-100 text-slate-600 border-slate-200",
  SCHEDULED: "bg-slate-100 text-slate-700 border-slate-200",
  IN_PROGRESS: "bg-sky-50 text-sky-700 border-sky-200",
  RECOUNT_REQUIRED: "bg-amber-50 text-amber-700 border-amber-200",
  COMPLETED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  OPEN: "bg-slate-100 text-slate-700 border-slate-200",
  PICKED: "bg-indigo-50 text-indigo-700 border-indigo-200",
  PACKED: "bg-teal-50 text-teal-700 border-teal-200",
  SHIPPED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  SINGLE: "bg-slate-100 text-slate-700 border-slate-200",
  BATCH: "bg-indigo-50 text-indigo-700 border-indigo-200",
  WAVE: "bg-violet-50 text-violet-700 border-violet-200",
  PROCESSED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  INSPECTING: "bg-sky-50 text-sky-700 border-sky-200",
  PENDING_INSPECTION: "bg-amber-50 text-amber-700 border-amber-200",
  RESTOCK: "bg-emerald-50 text-emerald-700 border-emerald-200",
  WRITE_OFF: "bg-rose-50 text-rose-700 border-rose-200",
  MATCHED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  QUANTITY_MISMATCH: "bg-amber-50 text-amber-700 border-amber-200",
  PRICE_MISMATCH: "bg-rose-50 text-rose-700 border-rose-200",
  DISPUTED: "bg-rose-50 text-rose-700 border-rose-200",
  INFO: "bg-sky-50 text-sky-700 border-sky-200",
  WARNING: "bg-amber-50 text-amber-700 border-amber-200",
  CRITICAL: "bg-rose-50 text-rose-700 border-rose-200",
};

export function StatusBadge({ status }: { status?: string | null }) {
  const { locale, tText } = useI18n();
  if (!status) return <span className="text-slate-400">—</span>;
  const cls =
    STATUS_STYLES[status] || "bg-slate-100 text-slate-700 border-slate-200";
  const label = locale === "km" ? tText(status) : status.replace(/_/g, " ");
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${cls}`}
    >
      {label === status ? status.replace(/_/g, " ") : label}
    </span>
  );
}
