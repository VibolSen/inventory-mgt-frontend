"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  FiAlertTriangle,
  FiLayers,
  FiMapPin,
  FiPackage,
  FiRefreshCw,
  FiTruck,
  FiUsers,
} from "react-icons/fi";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import { apiFetch, formatDateTime } from "@/lib/api";
import { DashboardStatsDTO } from "@/lib/types";

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStatsDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<DashboardStatsDTO>("/api/dashboard/stats");
      setStats(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard stats");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const kpis = stats
    ? [
        {
          label: "Total Products",
          value: String(stats.totalProducts),
          sub: `${stats.totalCategories} categories`,
          icon: FiPackage,
          accent: "bg-indigo-50 text-indigo-600",
        },
        {
          label: "Low Stock Alerts",
          value: String(stats.lowStockCount),
          sub: "Below minimum threshold",
          icon: FiAlertTriangle,
          accent: "bg-rose-50 text-rose-600",
        },
        {
          label: "Pending Shipments",
          value: String(stats.pendingShipmentsCount),
          sub: `${stats.totalSuppliers} active suppliers`,
          icon: FiTruck,
          accent: "bg-amber-50 text-amber-600",
        },
        {
          label: "Warehouses",
          value: String(stats.totalWarehouses),
          sub: "Active operational facilities",
          icon: FiMapPin,
          accent: "bg-emerald-50 text-emerald-600",
        },
        {
          label: "Storage Locations",
          value: String(stats.totalLocations),
          sub: "Zones, aisles, shelves & bins",
          icon: FiLayers,
          accent: "bg-sky-50 text-sky-600",
        },
        {
          label: "Staff Accounts",
          value: String(stats.totalUsers),
          sub: "Active RBAC operators",
          icon: FiUsers,
          accent: "bg-violet-50 text-violet-600",
        },
      ]
    : [];

  return (
    <AppShell
      title="Inventory Dashboard"
      subtitle="Real-time warehouse stock health, low-stock alerts, and recent audit movements"
      actions={
        <button
          onClick={loadStats}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <FiRefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      }
    >
      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error} — Make sure the Spring Boot backend is running on{" "}
          <code className="font-mono">http://localhost:8080</code>.
        </div>
      )}

      {loading && !stats ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : (
        stats && (
          <div className="space-y-6">
            {/* KPI Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {kpis.map((kpi) => {
                const Icon = kpi.icon;
                return (
                  <div
                    key={kpi.label}
                    className="flex items-start justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
                  >
                    <div>
                      <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
                      <p className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900">
                        {kpi.value}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">{kpi.sub}</p>
                    </div>
                    <div className={`rounded-lg p-2.5 ${kpi.accent}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
              {/* Low Stock Table */}
              <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">Low Stock Alerts</h2>
                    <p className="text-xs text-slate-500">
                      Products at or below minimum stock level
                    </p>
                  </div>
                  <Link
                    href="/products"
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                  >
                    View Catalog →
                  </Link>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-5 py-3 font-semibold">Product</th>
                        <th className="px-4 py-3 font-semibold">SKU</th>
                        <th className="px-4 py-3 font-semibold text-right">Stock</th>
                        <th className="px-4 py-3 font-semibold text-right">Min</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {stats.lowStockProducts.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-5 py-8 text-center text-xs text-slate-400">
                            All products are above minimum stock levels.
                          </td>
                        </tr>
                      ) : (
                        stats.lowStockProducts.map((p) => (
                          <tr key={p.id} className="hover:bg-slate-50/70">
                            <td className="px-5 py-3 font-medium text-slate-800">{p.name}</td>
                            <td className="px-4 py-3 font-mono text-xs text-slate-500">{p.sku}</td>
                            <td className="px-4 py-3 text-right font-semibold text-rose-600">
                              {p.stockQuantity} {p.unitOfMeasure}
                            </td>
                            <td className="px-4 py-3 text-right text-slate-500">{p.minStockLevel}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Recent Stock Movements */}
              <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">Recent Stock Movements</h2>
                    <p className="text-xs text-slate-500">Latest real-time audit ledger entries</p>
                  </div>
                  <Link
                    href="/stock"
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                  >
                    Full Ledger →
                  </Link>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-5 py-3 font-semibold">Product</th>
                        <th className="px-4 py-3 font-semibold">Type</th>
                        <th className="px-4 py-3 font-semibold text-right">Change</th>
                        <th className="px-4 py-3 font-semibold">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {stats.recentTransactions.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-5 py-8 text-center text-xs text-slate-400">
                            No stock movements recorded yet.
                          </td>
                        </tr>
                      ) : (
                        stats.recentTransactions.map((tx) => (
                          <tr key={tx.id} className="hover:bg-slate-50/70">
                            <td className="px-5 py-3">
                              <p className="font-medium text-slate-800">{tx.productName}</p>
                              <p className="font-mono text-[11px] text-slate-400">{tx.referenceId}</p>
                            </td>
                            <td className="px-4 py-3">
                              <StatusBadge status={tx.type} />
                            </td>
                            <td
                              className={`px-4 py-3 text-right font-semibold ${
                                tx.quantityChanged >= 0 ? "text-emerald-600" : "text-rose-600"
                              }`}
                            >
                              {tx.quantityChanged >= 0 ? `+${tx.quantityChanged}` : tx.quantityChanged}
                            </td>
                            <td className="px-4 py-3 text-xs text-slate-500">
                              {formatDateTime(tx.createdAt)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )
      )}
    </AppShell>
  );
}
