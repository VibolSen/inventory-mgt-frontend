"use client";

import React, { useEffect, useState, useCallback } from "react";
import { FiCheck, FiPlus, FiShield, FiX } from "react-icons/fi";
import { PageHeader } from "@/components/ui";
import { StatusBadge } from "@/components/StatusBadge";
import { useAuth } from "@/components/AuthProvider";
import { useI18n } from "@/components/I18nProvider";
import { apiFetch, formatCurrency, formatDateTime } from "@/lib/api";
import {
  AdjustmentReasonCode,
  ProductDTO,
  StockTransactionDTO,
  TransactionType,
} from "@/lib/types";

const REASON_CODES: AdjustmentReasonCode[] = [
  "DAMAGE",
  "THEFT",
  "EXPIRATION",
  "ADMIN_ERROR",
  "CYCLE_COUNT",
  "OTHER",
];

export function StockView() {
  const { hasRole } = useAuth();
  const { tText } = useI18n();
  const isAdmin = hasRole("ADMIN");
  const canAdjust = hasRole("ADMIN", "WAREHOUSE_STAFF");

  const [transactions, setTransactions] = useState<StockTransactionDTO[]>([]);
  const [pendingApprovals, setPendingApprovals] = useState<StockTransactionDTO[]>([]);
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [typeFilter, setTypeFilter] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [productId, setProductId] = useState("");
  const [quantityChange, setQuantityChange] = useState("0");
  const [reasonCode, setReasonCode] = useState<AdjustmentReasonCode>("ADMIN_ERROR");
  const [deviceId, setDeviceId] = useState("WEB-CONSOLE");
  const [notes, setNotes] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = typeFilter ? `?type=${typeFilter}` : "";
      const [txRes, prodRes] = await Promise.all([
        apiFetch<StockTransactionDTO[]>(`/api/stock/transactions${qs}`),
        apiFetch<ProductDTO[]>("/api/products"),
      ]);
      setTransactions(txRes.data);
      setProducts(prodRes.data);

      if (isAdmin) {
        const pendRes = await apiFetch<StockTransactionDTO[]>("/api/stock/adjustments/pending");
        setPendingApprovals(pendRes.data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load stock ledger");
    } finally {
      setLoading(false);
    }
  }, [typeFilter, isAdmin]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      const res = await apiFetch<StockTransactionDTO>("/api/stock/adjust", {
        method: "POST",
        body: JSON.stringify({
          productId: Number(productId),
          quantityChange: Number(quantityChange),
          type: Number(quantityChange) < 0 && reasonCode === "DAMAGE" ? "DAMAGE" : "ADJUSTMENT",
          reasonCode,
          deviceId,
          notes,
        }),
      });
      setMessage(res.message || "Adjustment submitted");
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Adjustment failed");
    }
  };

  const handleApproval = async (id: number, approve: boolean) => {
    setError(null);
    setMessage(null);
    try {
      const res = await apiFetch<StockTransactionDTO>(
        `/api/stock/adjustments/${id}/${approve ? "approve" : "reject"}`,
        {
          method: "POST",
          body: JSON.stringify({
            notes: approve ? "Approved by supervisor" : "Rejected by supervisor",
          }),
        }
      );
      setMessage(res.message || "Updated");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Approval action failed");
    }
  };

  return (
    <div>
      <PageHeader title="Stock Audit Ledger & Approvals"
      subtitle="Immutable stock movement history, reason-coded adjustments, and supervisor approval queue"
      actions={
        canAdjust && (
          <button
            onClick={() => {
              setProductId(products[0] ? String(products[0].id) : "");
              setQuantityChange("0");
              setNotes("");
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700">
            <FiPlus className="h-4 w-4" />
            {tText("Adjust Stock")}
          </button>
        )
      }
    />
      {message && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {message}
        </div>
      )}
      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Pending Approval Queue (ADMIN only) */}
      {isAdmin && pendingApprovals.length > 0 && (
        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50/60 p-5">
          <div className="mb-3 flex items-center gap-2">
            <FiShield className="h-4 w-4 text-amber-700" />
            <h2 className="text-sm font-bold text-amber-900">
              Pending Supervisor Approvals ({pendingApprovals.length})
            </h2>
          </div>
          <div className="space-y-2">
            {pendingApprovals.map((tx) => (
              <div
                key={tx.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-white px-4 py-3 text-xs"
              >
                <div>
                  <p className="font-semibold text-slate-900">
                    {tx.productName} ({tx.quantityChanged >= 0 ? `+${tx.quantityChanged}` : tx.quantityChanged} units)
                  </p>
                  <p className="text-slate-500">
                    Reason: <strong>{tx.reasonCode}</strong> • Impact:{" "}
                    <strong>{formatCurrency(tx.financialImpact)}</strong> • Requested by:{" "}
                    {tx.userName || "Staff"} • {tx.notes}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleApproval(tx.id, false)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    <FiX className="h-3.5 w-3.5" /> {tText("Reject")}
                  </button>
                  <button
                    onClick={() => handleApproval(tx.id, true)}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700"
                  >
                    <FiCheck className="h-3.5 w-3.5" /> {tText("Approve")}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="mb-4 flex items-center gap-3">
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
        >
          <option value="">{tText("All Transaction Types")}</option>
          {(["RECEIVING", "ADJUSTMENT", "DAMAGE", "RETURN"] as TransactionType[]).map(
            (t) => (
              <option key={t} value={t}>
                {t}
              </option>
            )
          )}
        </select>
      </div>

      {/* Audit Ledger Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 font-semibold">Product</th>
                <th className="px-4 py-3 font-semibold">Type / Reason</th>
                <th className="px-4 py-3 text-right font-semibold">Before → After</th>
                <th className="px-4 py-3 text-right font-semibold">Change</th>
                <th className="px-4 py-3 text-right font-semibold">Impact</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-5 py-8 text-center text-slate-400">
                    Loading audit ledger...
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 whitespace-nowrap text-slate-500">
                      {formatDateTime(tx.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{tx.productName}</p>
                      <p className="font-mono text-[11px] text-slate-400">{tx.productSku}</p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        <StatusBadge status={tx.type} />
                        {tx.reasonCode && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                            {tx.reasonCode}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-600">
                      {tx.beforeBalance ?? "—"} → <strong>{tx.balanceAfter}</strong>
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-bold ${
                        tx.quantityChanged >= 0 ? "text-emerald-600" : "text-rose-600"
                      }`}
                    >
                      {tx.quantityChanged >= 0 ? `+${tx.quantityChanged}` : tx.quantityChanged}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600">
                      {tx.financialImpact != null ? formatCurrency(tx.financialImpact) : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={tx.approvalStatus} />
                    </td>
                    <td className="max-w-xs truncate px-4 py-3 text-slate-500">{tx.notes || "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Adjust Stock Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Manual Stock Adjustment</h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400">
                <FiX className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAdjust} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Product *</label>
                <select
                  required
                  value={productId}
                  onChange={(e) => setProductId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (Current: {p.stockQuantity})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Qty Change (+ / -) *
                  </label>
                  <input
                    type="number"
                    required
                    value={quantityChange}
                    onChange={(e) => setQuantityChange(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Reason Code *
                  </label>
                  <select
                    value={reasonCode}
                    onChange={(e) => setReasonCode(e.target.value as AdjustmentReasonCode)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {REASON_CODES.map((rc) => (
                      <option key={rc} value={rc}>
                        {rc.replace(/_/g, " ")}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Device ID</label>
                <input
                  value={deviceId}
                  onChange={(e) => setDeviceId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Notes *</label>
                <textarea
                  required
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Explain the reason for this inventory adjustment"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <p className="text-[11px] text-amber-700">
                Note: Adjustments with financial impact over $500 require secondary supervisor approval.
              </p>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  Submit Adjustment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
