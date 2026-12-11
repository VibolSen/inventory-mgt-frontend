"use client";

import React, { useCallback, useEffect, useState } from "react";
import { FiAlertTriangle, FiBarChart2, FiDollarSign, FiDownload, FiGlobe, FiTrendingUp } from "react-icons/fi";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  Button,
  Card,
  Input,
  PageHeader,
  Select,
  TableSkeleton,
  useToast,
} from "@/components/ui";
import { API_BASE_URL, apiFetch, formatCurrency, getAccessToken } from "@/lib/api";
import { ShipmentDTO } from "@/lib/types";

interface ValuationSummary {
  totalFifoValue: number;
  totalWacValue: number;
  totalRetailValue: number;
  unrealizedGrossMargin: number;
  totalUnitsOnHand: number;
  items: {
    productId: number;
    sku: string;
    name: string;
    onHandQty: number;
    wacUnitCost: number;
    wacTotalValue: number;
    fifoTotalValue: number;
    retailTotalValue: number;
  }[];
}

interface AbcRow {
  productId: number;
  sku: string;
  name: string;
  stockQuantity: number;
  inventoryValue: number;
  cumulativePercent: number;
  abcClass: string;
}

interface ForecastRow {
  productId: number;
  sku: string;
  name: string;
  currentStock: number;
  consumedInWindow: number;
  avgDailyUsage: number;
  daysOfCover: number;
  leadTimeDays: number;
  recommendedReorderPoint: number;
  recommendedMaxStock: number;
}

interface LandedResult {
  shipmentNumber: string;
  currency: string;
  exchangeRate: number;
  baseGoodsCost: number;
  totalExtraChargesBase: number;
  totalLandedCost: number;
  items: {
    sku: string;
    name: string;
    orderedQuantity: number;
    baseUnitCost: number;
    allocatedExtraPerUnit: number;
    landedUnitCost: number;
  }[];
}

export function AnalyticsValuationView() {
  const toast = useToast();
  const [tab, setTab] = useState<"valuation" | "abc" | "shrinkage" | "forecast" | "landed">("valuation");
  const [loading, setLoading] = useState(true);

  const [valuation, setValuation] = useState<ValuationSummary | null>(null);
  const [abc, setAbc] = useState<AbcRow[]>([]);
  const [shrinkage, setShrinkage] = useState<
    { reasonCode: string; unitsLost: number; financialImpact: number }[]
  >([]);
  const [turnover, setTurnover] = useState<Record<string, number>>({});
  const [aging, setAging] = useState<Record<string, number>>({});
  const [forecast, setForecast] = useState<ForecastRow[]>([]);
  const [shipments, setShipments] = useState<ShipmentDTO[]>([]);

  // Landed cost calculator form
  const [landedForm, setLandedForm] = useState({
    shipmentId: "",
    currency: "EUR",
    exchangeRate: "1.10",
    freightCost: "0",
    customsDuty: "0",
    insuranceCost: "0",
  });
  const [landedResult, setLandedResult] = useState<LandedResult | null>(null);
  const [calculating, setCalculating] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [vRes, aRes, tRes, agRes, shRes, fRes, sRes] = await Promise.all([
        apiFetch<ValuationSummary>("/api/valuation/summary"),
        apiFetch<AbcRow[]>("/api/reports/abc"),
        apiFetch<Record<string, number>>("/api/reports/turnover"),
        apiFetch<Record<string, number>>("/api/reports/aging"),
        apiFetch<{ reasonCode: string; unitsLost: number; financialImpact: number }[]>(
          "/api/reports/shrinkage"
        ),
        apiFetch<ForecastRow[]>("/api/forecasting/recommendations?days=30"),
        apiFetch<ShipmentDTO[]>("/api/shipments"),
      ]);
      setValuation(vRes.data);
      setAbc(aRes.data);
      setTurnover(tRes.data);
      setAging(agRes.data);
      setShrinkage(shRes.data);
      setForecast(fRes.data);
      setShipments(sRes.data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load analytics & valuation");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDownloadGlCsv = async () => {
    try {
      const token = getAccessToken();
      const res = await fetch(`${API_BASE_URL}/api/valuation/gl-export.csv`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error("Failed to export GL CSV");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "gl-journal-export.csv";
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Downloaded GL Journal CSV.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Export failed");
    }
  };

  const handleCalculateLanded = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!landedForm.shipmentId) return;
    setCalculating(true);
    try {
      const res = await apiFetch<LandedResult>(
        `/api/landed-cost/shipments/${landedForm.shipmentId}`,
        {
          method: "POST",
          body: JSON.stringify({
            currency: landedForm.currency,
            exchangeRate: Number(landedForm.exchangeRate),
            freightCost: Number(landedForm.freightCost),
            customsDuty: Number(landedForm.customsDuty),
            insuranceCost: Number(landedForm.insuranceCost),
          }),
        }
      );
      setLandedResult(res.data);
      toast.success("Landed cost calculated and saved to shipment.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to calculate landed cost");
    } finally {
      setCalculating(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Financial Valuation, Analytics & Forecasting"
        subtitle="FIFO & WAC inventory valuation, General Ledger export, ABC classification, demand velocity forecasting, and multi-currency landed cost."
        actions={
          <Button variant="secondary" onClick={handleDownloadGlCsv}>
            <FiDownload className="h-4 w-4" />
            Export GL Journal CSV
          </Button>
        }
      />

      {/* Executive KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <div className="text-xs font-medium uppercase tracking-wider text-slate-500">
            FIFO Inventory Value
          </div>
          <div className="mt-1 text-2xl font-bold text-slate-900">
            {formatCurrency(valuation?.totalFifoValue ?? 0)}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-medium uppercase tracking-wider text-indigo-600">
            WAC Inventory Value
          </div>
          <div className="mt-1 text-2xl font-bold text-indigo-700">
            {formatCurrency(valuation?.totalWacValue ?? 0)}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-medium uppercase tracking-wider text-emerald-600">
            Unrealized Gross Margin
          </div>
          <div className="mt-1 text-2xl font-bold text-emerald-700">
            {formatCurrency(valuation?.unrealizedGrossMargin ?? 0)}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-medium uppercase tracking-wider text-amber-600">
            Turnover Ratio
          </div>
          <div className="mt-1 text-2xl font-bold text-amber-700">
            {turnover.turnoverRatio ?? 0}x
          </div>
        </Card>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
        {[
          { id: "valuation", label: "FIFO / WAC Valuation", icon: FiDollarSign },
          { id: "abc", label: "ABC & Aging", icon: FiBarChart2 },
          { id: "shrinkage", label: "Shrinkage", icon: FiAlertTriangle },
          { id: "forecast", label: "Demand Forecasting", icon: FiTrendingUp },
          { id: "landed", label: "Multi-Currency Landed Cost", icon: FiGlobe },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
                tab === t.id
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <Card>
          <TableSkeleton rows={5} cols={6} />
        </Card>
      ) : tab === "valuation" ? (
        <Card className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">SKU / Product</th>
                <th className="px-4 py-3 text-right">On Hand</th>
                <th className="px-4 py-3 text-right">WAC Unit</th>
                <th className="px-4 py-3 text-right">WAC Total</th>
                <th className="px-4 py-3 text-right">FIFO Total</th>
                <th className="px-4 py-3 text-right">Retail Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {(valuation?.items ?? []).map((row) => (
                <tr key={row.productId} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">{row.name}</div>
                    <div className="font-mono text-xs text-slate-500">{row.sku}</div>
                  </td>
                  <td className="px-4 py-3 text-right font-semibold">{row.onHandQty}</td>
                  <td className="px-4 py-3 text-right">{formatCurrency(row.wacUnitCost)}</td>
                  <td className="px-4 py-3 text-right font-medium text-indigo-700">
                    {formatCurrency(row.wacTotalValue)}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-slate-900">
                    {formatCurrency(row.fifoTotalValue)}
                  </td>
                  <td className="px-4 py-3 text-right text-emerald-700">
                    {formatCurrency(row.retailTotalValue)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : tab === "abc" ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {Object.entries(aging).map(([band, qty]) => (
              <Card key={band} className="p-4">
                <div className="text-xs font-medium uppercase text-slate-500">
                  Aging {band.replace(/_/g, " ")}
                </div>
                <div className="mt-1 text-xl font-bold text-slate-900">{qty} units</div>
              </Card>
            ))}
          </div>
          <Card className="p-5">
            <h3 className="mb-3 text-sm font-semibold text-slate-900">
              Top SKUs by Inventory Value (ABC Pareto)
            </h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={abc.slice(0, 10)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="sku" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="inventoryValue" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
          <Card className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Class</th>
                  <th className="px-4 py-3">SKU / Product</th>
                  <th className="px-4 py-3 text-right">Stock</th>
                  <th className="px-4 py-3 text-right">Inventory Value</th>
                  <th className="px-4 py-3 text-right">Cumulative %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {abc.map((r) => (
                  <tr key={r.productId}>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                          r.abcClass === "A"
                            ? "bg-emerald-100 text-emerald-800"
                            : r.abcClass === "B"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {r.abcClass}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{r.name}</div>
                      <div className="font-mono text-xs text-slate-500">{r.sku}</div>
                    </td>
                    <td className="px-4 py-3 text-right">{r.stockQuantity}</td>
                    <td className="px-4 py-3 text-right font-semibold">
                      {formatCurrency(r.inventoryValue)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs">
                      {r.cumulativePercent}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      ) : tab === "shrinkage" ? (
        <Card className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Reason Code</th>
                <th className="px-4 py-3 text-right">Units Lost</th>
                <th className="px-4 py-3 text-right">Financial Impact</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {shrinkage.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-4 py-8 text-center text-sm text-slate-500">
                    No shrinkage or write-off variance recorded yet.
                  </td>
                </tr>
              ) : (
                shrinkage.map((s) => (
                  <tr key={s.reasonCode}>
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-800">
                      {s.reasonCode}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-rose-600">
                      {s.unitsLost}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900">
                      {formatCurrency(s.financialImpact)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </Card>
      ) : tab === "forecast" ? (
        <Card className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">SKU / Product</th>
                <th className="px-4 py-3 text-right">Current</th>
                <th className="px-4 py-3 text-right">30d Usage</th>
                <th className="px-4 py-3 text-right">Daily Velocity</th>
                <th className="px-4 py-3 text-right">Days Cover</th>
                <th className="px-4 py-3 text-right">Rec. ROP / Max</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {forecast.map((f) => (
                <tr key={f.productId}>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">{f.name}</div>
                    <div className="font-mono text-xs text-slate-500">{f.sku}</div>
                  </td>
                  <td className="px-4 py-3 text-right font-semibold">{f.currentStock}</td>
                  <td className="px-4 py-3 text-right">{f.consumedInWindow}</td>
                  <td className="px-4 py-3 text-right font-mono text-xs">{f.avgDailyUsage}/day</td>
                  <td className="px-4 py-3 text-right font-semibold text-indigo-700">
                    {f.daysOfCover >= 999 ? "∞" : `${f.daysOfCover}d`}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs">
                    {f.recommendedReorderPoint} / {f.recommendedMaxStock}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card className="p-5">
            <h3 className="text-base font-semibold text-slate-900">
              Multi-Currency Landed Cost Calculator
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Convert foreign-currency POs and allocate freight, customs duty, and insurance across
              shipment line items.
            </p>
            <form onSubmit={handleCalculateLanded} className="mt-4 space-y-4">
              <Select
                label="Shipment / PO"
                required
                value={landedForm.shipmentId}
                onChange={(e) => setLandedForm((f) => ({ ...f, shipmentId: e.target.value }))}
              >
                <option value="">Select shipment...</option>
                {shipments.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.shipmentNumber} — {s.supplierName} ({formatCurrency(s.totalCost)})
                  </option>
                ))}
              </Select>
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Currency"
                  value={landedForm.currency}
                  onChange={(e) => setLandedForm((f) => ({ ...f, currency: e.target.value }))}
                />
                <Input
                  label="Exchange Rate to USD"
                  type="number"
                  step="0.0001"
                  required
                  value={landedForm.exchangeRate}
                  onChange={(e) => setLandedForm((f) => ({ ...f, exchangeRate: e.target.value }))}
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <Input
                  label="Freight"
                  type="number"
                  step="0.01"
                  value={landedForm.freightCost}
                  onChange={(e) => setLandedForm((f) => ({ ...f, freightCost: e.target.value }))}
                />
                <Input
                  label="Customs Duty"
                  type="number"
                  step="0.01"
                  value={landedForm.customsDuty}
                  onChange={(e) => setLandedForm((f) => ({ ...f, customsDuty: e.target.value }))}
                />
                <Input
                  label="Insurance"
                  type="number"
                  step="0.01"
                  value={landedForm.insuranceCost}
                  onChange={(e) => setLandedForm((f) => ({ ...f, insuranceCost: e.target.value }))}
                />
              </div>
              <Button type="submit" loading={calculating}>
                Calculate & Apply Landed Cost
              </Button>
            </form>
          </Card>

          <Card className="p-5">
            <h3 className="text-base font-semibold text-slate-900">Landed Cost Breakdown</h3>
            {!landedResult ? (
              <p className="mt-4 text-sm text-slate-500">
                Select a shipment and click Calculate to view per-SKU landed unit cost.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                <div className="grid grid-cols-3 gap-3 text-xs">
                  <div className="rounded-lg bg-slate-50 p-3">
                    <div className="text-slate-500">Base Goods</div>
                    <div className="mt-1 text-base font-bold text-slate-900">
                      {formatCurrency(landedResult.baseGoodsCost)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-amber-50 p-3">
                    <div className="text-amber-700">Extra Charges</div>
                    <div className="mt-1 text-base font-bold text-amber-800">
                      {formatCurrency(landedResult.totalExtraChargesBase)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-indigo-50 p-3">
                    <div className="text-indigo-700">Total Landed</div>
                    <div className="mt-1 text-base font-bold text-indigo-800">
                      {formatCurrency(landedResult.totalLandedCost)}
                    </div>
                  </div>
                </div>
                <div className="divide-y divide-slate-100 text-xs">
                  {landedResult.items.map((item) => (
                    <div key={item.sku} className="flex items-center justify-between py-2">
                      <div>
                        <span className="font-mono font-semibold text-slate-800">{item.sku}</span>{" "}
                        — {item.name} (×{item.orderedQuantity})
                      </div>
                      <div className="font-mono font-semibold text-indigo-700">
                        {formatCurrency(item.landedUnitCost)} / unit
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
