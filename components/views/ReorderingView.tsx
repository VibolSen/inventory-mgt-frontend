"use client";

import React, { useCallback, useEffect, useState } from "react";
import { FiCheckCircle, FiEdit2, FiRefreshCw, FiShoppingBag } from "react-icons/fi";
import { useAuth } from "@/components/AuthProvider";
import {
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  TableSkeleton,
  Textarea,
  useToast,
} from "@/components/ui";
import { apiFetch, formatCurrency } from "@/lib/api";
import { ReorderSuggestionDTO, ShipmentDTO } from "@/lib/types";

export function ReorderingView() {
  const { hasRole } = useAuth();
  const toast = useToast();
  const canGenerate = hasRole("ADMIN", "MANAGER");

  const [suggestions, setSuggestions] = useState<ReorderSuggestionDTO[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [notes, setNotes] = useState("");
  const [recentPos, setRecentPos] = useState<ShipmentDTO[]>([]);

  // Edit Thresholds Modal
  const [editing, setEditing] = useState<ReorderSuggestionDTO | null>(null);
  const [thresholdForm, setThresholdForm] = useState({
    reorderPoint: "",
    maxStockLevel: "",
    leadTimeDays: "",
  });
  const [savingThreshold, setSavingThreshold] = useState(false);

  const loadSuggestions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<ReorderSuggestionDTO[]>("/api/reordering/suggestions");
      setSuggestions(res.data);
      setSelectedIds(res.data.filter((s) => s.supplierId != null).map((s) => s.productId));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load reorder suggestions");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadSuggestions();
  }, [loadSuggestions]);

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const openThresholdModal = (s: ReorderSuggestionDTO) => {
    setEditing(s);
    setThresholdForm({
      reorderPoint: String(s.effectiveReorderPoint),
      maxStockLevel: String(s.targetMaxStock),
      leadTimeDays: String(s.leadTimeDays),
    });
  };

  const handleSaveThresholds = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSavingThreshold(true);
    try {
      await apiFetch(`/api/reordering/products/${editing.productId}/thresholds`, {
        method: "PATCH",
        body: JSON.stringify({
          reorderPoint: Number(thresholdForm.reorderPoint),
          maxStockLevel: Number(thresholdForm.maxStockLevel),
          leadTimeDays: Number(thresholdForm.leadTimeDays),
        }),
      });
      toast.success(`Thresholds updated for ${editing.productSku}.`);
      setEditing(null);
      loadSuggestions();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update thresholds");
    } finally {
      setSavingThreshold(false);
    }
  };

  const handleGeneratePos = async () => {
    if (selectedIds.length === 0) {
      toast.error("Select at least one SKU with an assigned supplier.");
      return;
    }
    setGenerating(true);
    try {
      const res = await apiFetch<ShipmentDTO[]>("/api/reordering/generate-draft-pos", {
        method: "POST",
        body: JSON.stringify({
          productIds: selectedIds,
          notes: notes.trim() || null,
        }),
      });
      setRecentPos(res.data);
      setNotes("");
      toast.success(`Generated ${res.data.length} consolidated Purchase Order(s).`);
      loadSuggestions();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to generate POs");
    } finally {
      setGenerating(false);
    }
  };

  const selectedItems = suggestions.filter((s) => selectedIds.includes(s.productId));
  const totalUnits = selectedItems.reduce((sum, s) => sum + s.suggestedOrderQuantity, 0);
  const totalCost = selectedItems.reduce((sum, s) => sum + Number(s.estimatedOrderCost || 0), 0);
  const supplierCount = new Set(
    selectedItems.map((s) => s.supplierId).filter((id): id is number => id != null)
  ).size;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Automated Reordering & Draft POs"
        subtitle="Detect SKUs at or below reorder points and group replenishment quantities by supplier into consolidated Purchase Orders."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" onClick={loadSuggestions}>
              <FiRefreshCw className="h-4 w-4" />
              Refresh
            </Button>
            {canGenerate && (
              <Button
                loading={generating}
                disabled={selectedIds.length === 0}
                onClick={handleGeneratePos}
              >
                <FiShoppingBag className="h-4 w-4" />
                Generate Consolidated POs ({supplierCount})
              </Button>
            )}
          </div>
        }
      />

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <div className="text-xs font-medium uppercase tracking-wider text-amber-600">
            SKUs Below Reorder Point
          </div>
          <div className="mt-1 text-2xl font-bold text-amber-700">{suggestions.length}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-medium uppercase tracking-wider text-indigo-600">
            Selected Units to Order
          </div>
          <div className="mt-1 text-2xl font-bold text-indigo-700">{totalUnits}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Suppliers to Consolidate
          </div>
          <div className="mt-1 text-2xl font-bold text-slate-900">{supplierCount}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-medium uppercase tracking-wider text-emerald-600">
            Estimated PO Total
          </div>
          <div className="mt-1 text-2xl font-bold text-emerald-700">
            {formatCurrency(totalCost)}
          </div>
        </Card>
      </div>

      {/* Recently Generated POs Banner */}
      {recentPos.length > 0 && (
        <Card className="border-emerald-200 bg-emerald-50/70 p-4">
          <div className="flex items-start gap-3">
            <FiCheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <div className="space-y-1 text-sm">
              <div className="font-semibold text-emerald-900">
                Created {recentPos.length} Consolidated Purchase Order(s)
              </div>
              <ul className="space-y-0.5 text-xs text-emerald-800">
                {recentPos.map((po) => (
                  <li key={po.id}>
                    <span className="font-mono font-semibold">{po.shipmentNumber}</span> —{" "}
                    {po.supplierName} ({po.items.length} SKU(s), {po.totalOrderedQuantity} units,{" "}
                    {formatCurrency(po.totalCost)}, ETA {po.expectedDate || "TBD"})
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Card>
      )}

      {/* Optional PO Batch Note */}
      {canGenerate && suggestions.length > 0 && (
        <Card className="p-4">
          <Textarea
            label="Optional PO Batch Note (attached to all generated Purchase Orders)"
            rows={2}
            placeholder="e.g. Weekly replenishment run — priority delivery requested"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </Card>
      )}

      {/* Suggestions Table */}
      <Card>
        {loading ? (
          <TableSkeleton rows={5} cols={7} />
        ) : suggestions.length === 0 ? (
          <EmptyState
            icon={FiCheckCircle}
            title="All active SKUs are above their reorder points"
            description="No replenishment orders are needed right now. Adjust SKU reorder points if you want earlier restock triggers."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="w-10 px-4 py-3">Sel</th>
                  <th className="px-4 py-3">SKU / Product</th>
                  <th className="px-4 py-3">Supplier</th>
                  <th className="px-4 py-3 text-right">Stock / ROP / Max</th>
                  <th className="px-4 py-3 text-right">Lead Time</th>
                  <th className="px-4 py-3 text-right">Suggested Qty</th>
                  <th className="px-4 py-3 text-right">Est. Cost</th>
                  {canGenerate && <th className="px-4 py-3 text-right">Thresholds</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {suggestions.map((s) => {
                  const hasSupplier = s.supplierId != null;
                  return (
                    <tr key={s.productId} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5">
                        <input
                          type="checkbox"
                          disabled={!hasSupplier}
                          checked={selectedIds.includes(s.productId)}
                          onChange={() => toggleSelect(s.productId)}
                          className="h-4 w-4 rounded border-slate-300 text-indigo-600 disabled:opacity-40"
                        />
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-medium text-slate-900">{s.productName}</div>
                        <div className="font-mono text-xs text-slate-500">{s.productSku}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        {hasSupplier ? (
                          <span className="font-medium text-slate-800">{s.supplierName}</span>
                        ) : (
                          <span className="text-xs italic text-rose-600">
                            No supplier assigned
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs">
                        <span className="font-semibold text-rose-600">{s.currentStock}</span>
                        <span className="text-slate-400"> / </span>
                        <span className="text-amber-700">{s.effectiveReorderPoint}</span>
                        <span className="text-slate-400"> / </span>
                        <span className="text-slate-700">{s.targetMaxStock}</span>
                      </td>
                      <td className="px-4 py-3.5 text-right text-slate-600">
                        {s.leadTimeDays}d
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold text-indigo-700">
                        +{s.suggestedOrderQuantity}
                      </td>
                      <td className="px-4 py-3.5 text-right font-medium text-slate-900">
                        {formatCurrency(s.estimatedOrderCost)}
                      </td>
                      {canGenerate && (
                        <td className="px-4 py-3.5 text-right">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => openThresholdModal(s)}
                          >
                            <FiEdit2 className="h-3.5 w-3.5" />
                            Edit
                          </Button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Edit Thresholds Modal */}
      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={`Edit Reorder Thresholds — ${editing?.productSku ?? ""}`}
        subtitle={editing?.productName}
      >
        <form onSubmit={handleSaveThresholds} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input
              label="Reorder Point"
              type="number"
              min={0}
              required
              value={thresholdForm.reorderPoint}
              onChange={(e) =>
                setThresholdForm((f) => ({ ...f, reorderPoint: e.target.value }))
              }
            />
            <Input
              label="Max Stock Level"
              type="number"
              min={1}
              required
              value={thresholdForm.maxStockLevel}
              onChange={(e) =>
                setThresholdForm((f) => ({ ...f, maxStockLevel: e.target.value }))
              }
            />
            <Input
              label="Lead Time (Days)"
              type="number"
              min={0}
              required
              value={thresholdForm.leadTimeDays}
              onChange={(e) =>
                setThresholdForm((f) => ({ ...f, leadTimeDays: e.target.value }))
              }
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={savingThreshold}>
              Save Thresholds
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
