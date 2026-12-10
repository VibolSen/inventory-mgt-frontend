"use client";

import React, { useCallback, useEffect, useState } from "react";
import { FiCheckCircle, FiPlus, FiRotateCcw, FiTrash2 } from "react-icons/fi";
import { StatusBadge } from "@/components/StatusBadge";
import { useAuth } from "@/components/AuthProvider";
import {
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Select,
  TableSkeleton,
  Textarea,
  useToast,
} from "@/components/ui";
import { apiFetch, formatDateTime } from "@/lib/api";
import {
  OrderReturnDTO,
  ProductDTO,
  ReturnDisposition,
  StorageLocationDTO,
} from "@/lib/types";

interface ReturnLineDraft {
  productId: string;
  quantity: string;
}

export function ReturnsView() {
  const { hasRole } = useAuth();
  const toast = useToast();
  const canOperate = hasRole("ADMIN", "MANAGER", "WAREHOUSE_STAFF");

  const [returns, setReturns] = useState<OrderReturnDTO[]>([]);
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [locations, setLocations] = useState<StorageLocationDTO[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);

  // Create Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({ orderReference: "", reason: "", notes: "" });
  const [lines, setLines] = useState<ReturnLineDraft[]>([{ productId: "", quantity: "1" }]);
  const [creating, setCreating] = useState(false);

  // Process Disposition Modal
  const [processTarget, setProcessTarget] = useState<OrderReturnDTO | null>(null);
  const [dispositions, setDispositions] = useState<Record<number, ReturnDisposition>>({});
  const [targetLocs, setTargetLocs] = useState<Record<number, string>>({});
  const [inspNotes, setInspNotes] = useState<Record<number, string>>({});
  const [processing, setProcessing] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const qs = statusFilter ? `?status=${statusFilter}` : "";
      const [rRes, pRes, lRes] = await Promise.all([
        apiFetch<OrderReturnDTO[]>(`/api/returns${qs}`),
        apiFetch<ProductDTO[]>("/api/products"),
        apiFetch<StorageLocationDTO[]>("/api/warehouses/locations"),
      ]);
      setReturns(rRes.data);
      setProducts(pRes.data);
      setLocations(lRes.data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load order returns");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const valid = lines
      .filter((l) => l.productId && Number(l.quantity) > 0)
      .map((l) => ({ productId: Number(l.productId), quantity: Number(l.quantity) }));
    if (valid.length === 0) {
      toast.error("Add at least one returned item.");
      return;
    }
    setCreating(true);
    try {
      await apiFetch("/api/returns", {
        method: "POST",
        body: JSON.stringify({
          orderReference: createForm.orderReference.trim(),
          reason: createForm.reason || null,
          notes: createForm.notes || null,
          items: valid,
        }),
      });
      toast.success("Order return (RMA) logged.");
      setCreateOpen(false);
      setCreateForm({ orderReference: "", reason: "", notes: "" });
      setLines([{ productId: "", quantity: "1" }]);
      loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to log return");
    } finally {
      setCreating(false);
    }
  };

  const openProcessModal = (ret: OrderReturnDTO) => {
    const d: Record<number, ReturnDisposition> = {};
    const l: Record<number, string> = {};
    const n: Record<number, string> = {};
    ret.items.forEach((i) => {
      d[i.id] = i.disposition === "PENDING_INSPECTION" ? "RESTOCK" : i.disposition;
      l[i.id] = i.targetLocationId ? String(i.targetLocationId) : "";
      n[i.id] = i.inspectionNotes ?? "";
    });
    setDispositions(d);
    setTargetLocs(l);
    setInspNotes(n);
    setProcessTarget(ret);
  };

  const handleProcess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!processTarget) return;
    setProcessing(true);
    try {
      await apiFetch(`/api/returns/${processTarget.id}/process`, {
        method: "POST",
        body: JSON.stringify({
          items: processTarget.items.map((i) => ({
            itemId: i.id,
            disposition: dispositions[i.id] || "RESTOCK",
            targetLocationId: targetLocs[i.id] ? Number(targetLocs[i.id]) : null,
            inspectionNotes: inspNotes[i.id] || null,
          })),
        }),
      });
      toast.success(`RMA ${processTarget.rmaNumber} processed.`);
      setProcessTarget(null);
      loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to process return");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reverse Logistics & Order Returns (RMA)"
        subtitle="Inspect returned outbound order items and apply Restock, Quarantine, or Write-Off dispositions with full audit trail."
        actions={
          canOperate ? (
            <Button onClick={() => setCreateOpen(true)}>
              <FiPlus className="h-4 w-4" />
              Log Order Return
            </Button>
          ) : undefined
        }
      />

      <div className="flex justify-end">
        <div className="w-full sm:w-56">
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="RECEIVED">Received</option>
            <option value="PROCESSED">Processed</option>
          </Select>
        </div>
      </div>

      {loading ? (
        <Card>
          <TableSkeleton rows={4} cols={5} />
        </Card>
      ) : returns.length === 0 ? (
        <Card>
          <EmptyState
            icon={FiRotateCcw}
            title="No order returns recorded"
            description="Log an incoming RMA to inspect returned units and restock, quarantine, or write them off."
            action={
              canOperate ? (
                <Button onClick={() => setCreateOpen(true)}>
                  <FiPlus className="h-4 w-4" />
                  Log Order Return
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {returns.map((ret) => (
            <Card key={ret.id} className="overflow-hidden">
              <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-semibold text-slate-900">
                      {ret.rmaNumber}
                    </span>
                    <StatusBadge status={ret.status} />
                    <span className="font-mono text-xs text-indigo-700">
                      Order: {ret.orderReference}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    Logged: {formatDateTime(ret.createdAt)}
                    {ret.reason ? ` • Reason: ${ret.reason}` : ""}
                  </div>
                </div>
                {ret.status !== "PROCESSED" && canOperate && (
                  <Button size="sm" onClick={() => openProcessModal(ret)}>
                    <FiCheckCircle className="h-3.5 w-3.5" />
                    Inspect & Process
                  </Button>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-100 text-sm">
                  <thead className="bg-white text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-2.5">SKU / Product</th>
                      <th className="px-5 py-2.5 text-right">Qty</th>
                      <th className="px-5 py-2.5">Disposition</th>
                      <th className="px-5 py-2.5">Bin</th>
                      <th className="px-5 py-2.5">Inspection Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {ret.items.map((i) => (
                      <tr key={i.id}>
                        <td className="px-5 py-3">
                          <div className="font-medium text-slate-900">{i.productName}</div>
                          <div className="font-mono text-xs text-slate-500">{i.productSku}</div>
                        </td>
                        <td className="px-5 py-3 text-right font-semibold">{i.quantity}</td>
                        <td className="px-5 py-3">
                          <StatusBadge status={i.disposition} />
                        </td>
                        <td className="px-5 py-3 font-mono text-xs text-slate-600">
                          {i.targetLocationCode || "—"}
                        </td>
                        <td className="px-5 py-3 text-xs text-slate-500">
                          {i.inspectionNotes || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create RMA Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Log Order Return (RMA)"
        subtitle="Record returned items awaiting warehouse inspection and disposition."
        size="lg"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <Input
            label="Order Reference"
            required
            placeholder="e.g. SO-2026-8801"
            value={createForm.orderReference}
            onChange={(e) => setCreateForm((f) => ({ ...f, orderReference: e.target.value }))}
          />
          <Input
            label="Return Reason"
            placeholder="e.g. Damaged in transit, Wrong size, Defective"
            value={createForm.reason}
            onChange={(e) => setCreateForm((f) => ({ ...f, reason: e.target.value }))}
          />
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-slate-700">Returned Items</label>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => setLines((prev) => [...prev, { productId: "", quantity: "1" }])}
              >
                <FiPlus className="h-3.5 w-3.5" />
                Add Item
              </Button>
            </div>
            {lines.map((line, idx) => (
              <div key={idx} className="flex items-end gap-2">
                <div className="flex-1">
                  <Select
                    label={idx === 0 ? "Product" : undefined}
                    required
                    value={line.productId}
                    onChange={(e) =>
                      setLines((prev) =>
                        prev.map((l, i) => (i === idx ? { ...l, productId: e.target.value } : l))
                      )
                    }
                  >
                    <option value="">Select product...</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.sku} — {p.name}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="w-28">
                  <Input
                    label={idx === 0 ? "Qty" : undefined}
                    type="number"
                    min={1}
                    required
                    value={line.quantity}
                    onChange={(e) =>
                      setLines((prev) =>
                        prev.map((l, i) => (i === idx ? { ...l, quantity: e.target.value } : l))
                      )
                    }
                  />
                </div>
                {lines.length > 1 && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setLines((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    <FiTrash2 className="h-4 w-4 text-rose-500" />
                  </Button>
                )}
              </div>
            ))}
          </div>
          <Textarea
            label="Notes (optional)"
            rows={2}
            value={createForm.notes}
            onChange={(e) => setCreateForm((f) => ({ ...f, notes: e.target.value }))}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={creating}>
              Log RMA
            </Button>
          </div>
        </form>
      </Modal>

      {/* Process Disposition Modal */}
      <Modal
        open={Boolean(processTarget)}
        onClose={() => setProcessTarget(null)}
        title={`Process Return — ${processTarget?.rmaNumber ?? ""}`}
        subtitle="Assign Restock, Quarantine, or Write-Off for each returned line item."
        size="lg"
      >
        {processTarget && (
          <form onSubmit={handleProcess} className="space-y-4">
            <div className="space-y-3">
              {processTarget.items.map((item) => (
                <div
                  key={item.id}
                  className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/60 p-3"
                >
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-900">
                      {item.productSku} — {item.productName}
                    </span>
                    <span className="font-semibold text-slate-700">Qty: {item.quantity}</span>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <Select
                      label="Disposition"
                      value={dispositions[item.id] || "RESTOCK"}
                      onChange={(e) =>
                        setDispositions((prev) => ({
                          ...prev,
                          [item.id]: e.target.value as ReturnDisposition,
                        }))
                      }
                    >
                      <option value="RESTOCK">Restock to Available</option>
                      <option value="QUARANTINE">Route to Quarantine</option>
                      <option value="WRITE_OFF">Write Off (Loss)</option>
                    </Select>
                    <Select
                      label="Target Bin (optional)"
                      value={targetLocs[item.id] ?? ""}
                      onChange={(e) =>
                        setTargetLocs((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                    >
                      <option value="">Default</option>
                      {locations.map((loc) => (
                        <option key={loc.id} value={loc.id}>
                          {loc.code} ({loc.type})
                        </option>
                      ))}
                    </Select>
                    <Input
                      label="Inspection Note"
                      placeholder="Condition..."
                      value={inspNotes[item.id] ?? ""}
                      onChange={(e) =>
                        setInspNotes((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setProcessTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" loading={processing}>
                Apply Dispositions
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
