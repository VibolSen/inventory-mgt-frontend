"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  FiAlertTriangle,
  FiArrowUpRight,
  FiLayers,
  FiMapPin,
  FiPackage,
  FiRefreshCw,
  FiTruck,
  FiUsers,
} from "react-icons/fi";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { StatusBadge } from "@/components/StatusBadge";
import { useI18n } from "@/components/I18nProvider";
import { Button, Card, PageHeader } from "@/components/ui";
import { apiFetch, formatDateTime } from "@/lib/api";
import { DashboardStatsDTO } from "@/lib/types";

export function InventoryDashboardView({
  basePath,
  title,
  subtitle,
}: {
  basePath: string;
  title: string;
  subtitle: string;
}) {
  const { tText } = useI18n();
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
          label: tText("Total Products"),
          value: String(stats.totalProducts),
          sub: `${stats.totalCategories} categories`,
          href: `${basePath}/products`,
          icon: FiPackage,
          accent: "bg-indigo-50 text-indigo-600",
        },
        {
          label: tText("Low Stock Alerts"),
          value: String(stats.lowStockCount),
          sub: tText("Below minimum threshold"),
          href: `${basePath}/products`,
          icon: FiAlertTriangle,
          accent: stats.lowStockCount > 0 ? "bg-rose-50 text-rose-600" : "bg-emerald-50 text-emerald-600",
        },
        {
          label: tText("Pending Shipments"),
          value: String(stats.pendingShipmentsCount),
          sub: `${stats.totalSuppliers} active suppliers`,
          href: `${basePath}/shipments`,
          icon: FiTruck,
          accent: "bg-amber-50 text-amber-600",
        },
        {
          label: tText("Warehouses"),
          value: String(stats.totalWarehouses),
          sub: tText("Active facilities"),
          href: `${basePath}/warehouses`,
          icon: FiMapPin,
          accent: "bg-emerald-50 text-emerald-600",
        },
        {
          label: tText("Storage Bins"),
          value: String(stats.totalLocations),
          sub: tText("Zones, aisles & shelves"),
          href: `${basePath}/warehouses`,
          icon: FiLayers,
          accent: "bg-sky-50 text-sky-600",
        },
        {
          label: tText("Active Operators"),
          value: String(stats.totalUsers),
          sub: tText("RBAC staff accounts"),
          href: basePath === "/admin" ? "/admin/users" : `${basePath}/dashboard`,
          icon: FiUsers,
          accent: "bg-violet-50 text-violet-600",
        },
      ]
    : [];

  const lowStockChartData = (stats?.lowStockProducts ?? []).slice(0, 8).map((p) => ({
    sku: p.sku,
    Stock: p.stockQuantity,
    Minimum: p.minStockLevel,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={
          <Button variant="secondary" onClick={loadStats}>
            <FiRefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            {tText("Refresh")}
          </Button>
        }
      />

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error} — Make sure the Spring Boot backend is running on{" "}
          <code className="font-mono">http://localhost:8085</code>.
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
            {/* Operational Priority Banner + Quick Actions */}
            <div className="no-print flex flex-col gap-3 rounded-xl border border-indigo-100 bg-gradient-to-r from-indigo-50/80 via-white to-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-sm text-slate-700">
                <span className="font-semibold text-slate-900">{tText("Operational Snapshot:")}</span>{" "}
                <span className="font-semibold text-rose-600">{stats.lowStockCount}</span> SKU(s) need
                replenishment and{" "}
                <span className="font-semibold text-amber-700">{stats.pendingShipmentsCount}</span>{" "}
                inbound shipment(s) are pending receiving.
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`${basePath}/shipments`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
                >
                  <FiTruck className="h-3.5 w-3.5" />
                  {tText("Receive PO")}
                </Link>
                <Link
                  href={`${basePath}/fulfillment`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs transition hover:border-indigo-300 hover:text-indigo-700"
                >
                  <FiPackage className="h-3.5 w-3.5" />
                  {tText("Pick Lists")}
                </Link>
                <Link
                  href={`${basePath}/cycle-counts`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs transition hover:border-indigo-300 hover:text-indigo-700"
                >
                  <FiLayers className="h-3.5 w-3.5" />
                  {tText("Cycle Counts")}
                </Link>
              </div>
            </div>

            {/* Clickable KPI Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {kpis.map((kpi) => {
                const Icon = kpi.icon;
                return (
                  <Link
                    key={kpi.label}
                    href={kpi.href}
                    className="group flex items-start justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md"
                  >
                    <div>
                      <p className="flex items-center gap-1 text-xs font-medium text-slate-500 group-hover:text-indigo-600">
                        {kpi.label}
                        <FiArrowUpRight className="h-3.5 w-3.5 opacity-0 transition group-hover:opacity-100" />
                      </p>
                      <p className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900">
                        {kpi.value}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">{kpi.sub}</p>
                    </div>
                    <div className={`rounded-lg p-2.5 ${kpi.accent}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                  </Link>
                );
              })}
            </div>

            {/* Visual Stock Health Chart */}
            {lowStockChartData.length > 0 && (
              <Card className="p-5">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      Low Stock vs. Minimum Threshold
                    </h2>
                    <p className="text-xs text-slate-500">
                      SKUs currently below target buffer requiring immediate replenishment
                    </p>
                  </div>
                  <Link
                    href={basePath === "/warehouse_staff" ? `${basePath}/products` : `${basePath}/reordering`}
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                  >
                    {basePath === "/warehouse_staff" ? "View Catalog →" : "Auto Reorder →"}
                  </Link>
                </div>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={lowStockChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="sku" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar dataKey="Stock" fill="#e11d48" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="Minimum" fill="#6366f1" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            )}

            {/* Operational Tables */}
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">Low Stock Alerts</h2>
                    <p className="text-xs text-slate-500">Products at or below minimum stock level</p>
                  </div>
                  <Link
                    href={`${basePath}/products`}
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
                        <th className="px-4 py-3 text-right font-semibold">Stock</th>
                        <th className="px-4 py-3 text-right font-semibold">Min</th>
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

              <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">Recent Stock Movements</h2>
                    <p className="text-xs text-slate-500">Latest real-time audit ledger entries</p>
                  </div>
                  <Link
                    href={`${basePath}/stock`}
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
                        <th className="px-4 py-3 text-right font-semibold">Change</th>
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
                            <td className="px-5 py-3 font-medium text-slate-800">
                              {tx.productName}
                              <span className="ml-1.5 font-mono text-[11px] text-slate-400">
                                {tx.productSku}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <StatusBadge status={tx.type} />
                            </td>
                            <td
                              className={`px-4 py-3 text-right font-mono text-xs font-semibold ${
                                tx.quantityChanged >= 0 ? "text-emerald-600" : "text-rose-600"
                              }`}
                            >
                              {tx.quantityChanged >= 0
                                ? `+${tx.quantityChanged}`
                                : tx.quantityChanged}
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
    </div>
  );
}
