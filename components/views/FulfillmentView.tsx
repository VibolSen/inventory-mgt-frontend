"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  FiCamera,
  FiCheckCircle,
  FiList,
  FiPackage,
  FiPlus,
  FiPrinter,
  FiSend,
  FiTrash2,
  FiXCircle,
} from "react-icons/fi";
import { StatusBadge } from "@/components/StatusBadge";
import { useAuth } from "@/components/AuthProvider";
import {
  BarcodeScannerModal,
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
import { PickListDTO, PickStrategy, ProductDTO } from "@/lib/types";

interface PickLineDraft {
  productId: string;
  requestedQuantity: string;
}

export function FulfillmentView() {
  const { hasRole } = useAuth();
  const toast = useToast();
  const canOperate = hasRole("ADMIN", "MANAGER", "WAREHOUSE_STAFF");
  const canCancel = hasRole("ADMIN", "MANAGER");

  const [pickLists, setPickLists] = useState<PickListDTO[]>([]);
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);

  // Create Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    strategy: "SINGLE" as PickStrategy,
    routingPolicy: "FEFO",
    orderReferences: "",
    notes: "",
  });
  const [lines, setLines] = useState<PickLineDraft[]>([{ productId: "", requestedQuantity: "1" }]);
  const [creating, setCreating] = useState(false);

  // Pack Verify Modal
  const [packTarget, setPackTarget] = useState<PickListDTO | null>(null);
  const [scanInput, setScanInput] = useState("");
  const [scannerOpen, setScannerOpen] = useState(false);
  const [verifying, setVerifying] = useState(false);

  // Ship Modal
  const [shipTarget, setShipTarget] = useState<PickListDTO | null>(null);
  const [shipForm, setShipForm] = useState({
    carrierName: "",
    trackingNumber: "",
    shippingLabelRef: "",
  });
  const [shipping, setShipping] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const qs = statusFilter ? `?status=${statusFilter}` : "";
      const [plRes, prodRes] = await Promise.all([
        apiFetch<PickListDTO[]>(`/api/fulfillment/pick-lists${qs}`),
        apiFetch<ProductDTO[]>("/api/products"),
      ]);
      setPickLists(plRes.data);
      setProducts(prodRes.data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load pick lists");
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
      .filter((l) => l.productId && Number(l.requestedQuantity) > 0)
      .map((l) => ({ productId: Number(l.productId), requestedQuantity: Number(l.requestedQuantity) }));
    if (valid.length === 0) {
      toast.error("Add at least one valid product line.");
      return;
    }
    setCreating(true);
    try {
      await apiFetch("/api/fulfillment/pick-lists", {
        method: "POST",
        body: JSON.stringify({
          strategy: createForm.strategy,
          routingPolicy: createForm.routingPolicy,
          orderReferences: createForm.orderReferences || null,
          notes: createForm.notes || null,
          items: valid,
        }),
      });
      toast.success("Pick list generated with FEFO/FIFO lot routing.");
      setCreateOpen(false);
      setCreateForm({ strategy: "SINGLE", routingPolicy: "FEFO", orderReferences: "", notes: "" });
      setLines([{ productId: "", requestedQuantity: "1" }]);
      loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create pick list");
    } finally {
      setCreating(false);
    }
  };

  const handleConfirmAllPicked = async (pl: PickListDTO) => {
    setBusyId(pl.id);
    try {
      await apiFetch(`/api/fulfillment/pick-lists/${pl.id}/pick`, {
        method: "POST",
        body: JSON.stringify({
          items: pl.items.map((i) => ({ itemId: i.id, pickedQuantity: i.requestedQuantity })),
        }),
      });
      toast.success(`Pick list ${pl.pickListNumber} marked PICKED.`);
      loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to confirm pick");
    } finally {
      setBusyId(null);
    }
  };

  const handlePackVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!packTarget || !scanInput.trim()) return;
    setVerifying(true);
    try {
      const res = await apiFetch<PickListDTO>(
        `/api/fulfillment/pick-lists/${packTarget.id}/pack-verify`,
        {
          method: "POST",
          body: JSON.stringify({ barcodeOrSku: scanInput.trim() }),
        }
      );
      setPackTarget(res.data);
      setScanInput("");
      if (res.data.status === "PACKED") {
        toast.success(`All items verified! ${res.data.pickListNumber} is PACKED.`);
        setPackTarget(null);
      } else {
        toast.success("Item barcode verified.");
      }
      loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Barcode scan did not match");
    } finally {
      setVerifying(false);
    }
  };

  const handleShip = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shipTarget) return;
    setShipping(true);
    try {
      await apiFetch(`/api/fulfillment/pick-lists/${shipTarget.id}/ship`, {
        method: "POST",
        body: JSON.stringify({
          carrierName: shipForm.carrierName || null,
          trackingNumber: shipForm.trackingNumber || null,
          shippingLabelRef: shipForm.shippingLabelRef || null,
        }),
      });
      toast.success(`Pick list ${shipTarget.pickListNumber} shipped and stock deducted.`);
      setShipTarget(null);
      setShipForm({ carrierName: "", trackingNumber: "", shippingLabelRef: "" });
      loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to ship pick list");
    } finally {
      setShipping(false);
    }
  };

  const handleCancel = async (id: number, num: string) => {
    setBusyId(id);
    try {
      await apiFetch(`/api/fulfillment/pick-lists/${id}/cancel`, { method: "POST" });
      toast.success(`Pick list ${num} cancelled.`);
      loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to cancel pick list");
    } finally {
      setBusyId(null);
    }
  };

  const openCount = pickLists.filter((p) => p.status === "OPEN" || p.status === "IN_PROGRESS").length;
  const packedCount = pickLists.filter((p) => p.status === "PACKED" || p.status === "PICKED").length;
  const shippedCount = pickLists.filter((p) => p.status === "SHIPPED").length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Warehouse Fulfillment & Pick Lists"
        subtitle="Generate Single, Batch, or Wave pick lists with automated FEFO/FIFO lot & bin routing, barcode pack verification, and carrier dispatch."
        actions={
          canOperate ? (
            <Button onClick={() => setCreateOpen(true)}>
              <FiPlus className="h-4 w-4" />
              Create Pick List
            </Button>
          ) : undefined
        }
      />

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <div className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Open / In Progress
          </div>
          <div className="mt-1 text-2xl font-bold text-slate-900">{openCount}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-medium uppercase tracking-wider text-indigo-600">
            Picked / Packed (Ready to Ship)
          </div>
          <div className="mt-1 text-2xl font-bold text-indigo-700">{packedCount}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-medium uppercase tracking-wider text-emerald-600">
            Shipped
          </div>
          <div className="mt-1 text-2xl font-bold text-emerald-700">{shippedCount}</div>
        </Card>
      </div>

      {/* Filter */}
      <div className="flex justify-end">
        <div className="w-full sm:w-56">
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="OPEN">Open</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="PICKED">Picked</option>
            <option value="PACKED">Packed</option>
            <option value="SHIPPED">Shipped</option>
            <option value="CANCELLED">Cancelled</option>
          </Select>
        </div>
      </div>

      {/* Pick Lists */}
      {loading ? (
        <Card>
          <TableSkeleton rows={4} cols={5} />
        </Card>
      ) : pickLists.length === 0 ? (
        <Card>
          <EmptyState
            icon={FiList}
            title="No fulfillment pick lists found"
            description="Create a pick list to route warehouse staff to optimal FEFO/FIFO lots and bins."
            action={
              canOperate ? (
                <Button onClick={() => setCreateOpen(true)}>
                  <FiPlus className="h-4 w-4" />
                  Create Pick List
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {pickLists.map((pl) => (
            <Card key={pl.id} className="overflow-hidden">
              <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-semibold text-slate-900">
                      {pl.pickListNumber}
                    </span>
                    <StatusBadge status={pl.status} />
                    <StatusBadge status={pl.strategy} />
                    <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 font-mono text-xs text-slate-600">
                      {pl.routingPolicy}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-4 text-xs text-slate-500">
                    {pl.orderReferences && (
                      <span>
                        Orders: <strong className="text-slate-700">{pl.orderReferences}</strong>
                      </span>
                    )}
                    <span>Created: {formatDateTime(pl.createdAt)}</span>
                    {pl.carrierName && (
                      <span>
                        Carrier: <strong className="text-slate-700">{pl.carrierName}</strong>{" "}
                        {pl.trackingNumber ? `(${pl.trackingNumber})` : ""}
                      </span>
                    )}
                  </div>
                </div>

                <div className="no-print flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => window.print()}
                    title="Print Pick / Packing Slip"
                  >
                    <FiPrinter className="h-3.5 w-3.5" />
                    Print Slip
                  </Button>
                  {(pl.status === "OPEN" || pl.status === "IN_PROGRESS") && canOperate && (
                    <Button
                      size="sm"
                      variant="primary"
                      loading={busyId === pl.id}
                      onClick={() => handleConfirmAllPicked(pl)}
                    >
                      <FiCheckCircle className="h-3.5 w-3.5" />
                      Confirm Picked
                    </Button>
                  )}
                  {pl.status === "PICKED" && canOperate && (
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => {
                        setPackTarget(pl);
                        setScanInput("");
                      }}
                    >
                      <FiPackage className="h-3.5 w-3.5" />
                      Pack Verify
                    </Button>
                  )}
                  {(pl.status === "PACKED" || pl.status === "PICKED") && canOperate && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setShipTarget(pl);
                        setShipForm({ carrierName: "", trackingNumber: "", shippingLabelRef: "" });
                      }}
                    >
                      <FiSend className="h-3.5 w-3.5" />
                      Dispatch / Ship
                    </Button>
                  )}
                  {pl.status !== "SHIPPED" && pl.status !== "CANCELLED" && canCancel && (
                    <Button
                      size="sm"
                      variant="danger"
                      loading={busyId === pl.id}
                      onClick={() => handleCancel(pl.id, pl.pickListNumber)}
                    >
                      <FiXCircle className="h-3.5 w-3.5" />
                      Cancel
                    </Button>
                  )}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-100 text-sm">
                  <thead className="bg-white text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-2.5">Seq</th>
                      <th className="px-5 py-2.5">SKU / Product</th>
                      <th className="px-5 py-2.5">Bin</th>
                      <th className="px-5 py-2.5">Routed Lot (FEFO/FIFO)</th>
                      <th className="px-5 py-2.5 text-right">Picked / Req</th>
                      <th className="px-5 py-2.5 text-right">Pack Check</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {pl.items.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3 font-mono text-xs text-slate-400">
                          #{item.pickOrder}
                        </td>
                        <td className="px-5 py-3">
                          <div className="font-medium text-slate-900">{item.productName}</div>
                          <div className="font-mono text-xs text-slate-500">
                            {item.productSku}
                            {item.productBarcode ? ` • ${item.productBarcode}` : ""}
                          </div>
                        </td>
                        <td className="px-5 py-3 font-mono text-xs text-slate-700">
                          {item.locationCode || "—"}
                        </td>
                        <td className="px-5 py-3 text-xs">
                          {item.lotNumber ? (
                            <div>
                              <span className="font-mono font-medium text-indigo-700">
                                {item.lotNumber}
                              </span>
                              {item.lotExpiryDate && (
                                <span className="ml-2 text-slate-500">
                                  (Exp: {item.lotExpiryDate})
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-400">Standard Stock</span>
                          )}
                        </td>
                        <td className="px-5 py-3 text-right font-semibold text-slate-900">
                          {item.pickedQuantity} / {item.requestedQuantity}
                        </td>
                        <td className="px-5 py-3 text-right">
                          {item.packedVerified ? (
                            <span className="text-xs font-semibold text-emerald-700">Verified</span>
                          ) : (
                            <span className="text-xs text-slate-400">Pending</span>
                          )}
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

      {/* Create Pick List Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Fulfillment Pick List"
        subtitle="Automatically routes each SKU to its earliest-expiring (FEFO) or earliest-received (FIFO) lot and sorts stops by bin code."
        size="lg"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Picking Strategy"
              value={createForm.strategy}
              onChange={(e) =>
                setCreateForm((f) => ({ ...f, strategy: e.target.value as PickStrategy }))
              }
            >
              <option value="SINGLE">Single Order</option>
              <option value="BATCH">Batch Picking</option>
              <option value="WAVE">Wave Picking</option>
            </Select>
            <Select
              label="Lot Routing Policy"
              value={createForm.routingPolicy}
              onChange={(e) => setCreateForm((f) => ({ ...f, routingPolicy: e.target.value }))}
            >
              <option value="FEFO">FEFO (First-Expired, First-Out)</option>
              <option value="FIFO">FIFO (First-In, First-Out)</option>
            </Select>
          </div>

          <Input
            label="Order References"
            placeholder="e.g. SO-2026-101, SO-2026-102"
            value={createForm.orderReferences}
            onChange={(e) => setCreateForm((f) => ({ ...f, orderReferences: e.target.value }))}
          />

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-slate-700">Items to Pick</label>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() =>
                  setLines((prev) => [...prev, { productId: "", requestedQuantity: "1" }])
                }
              >
                <FiPlus className="h-3.5 w-3.5" />
                Add Line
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
                        {p.sku} — {p.name} (Stock: {p.stockQuantity})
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
                    value={line.requestedQuantity}
                    onChange={(e) =>
                      setLines((prev) =>
                        prev.map((l, i) =>
                          i === idx ? { ...l, requestedQuantity: e.target.value } : l
                        )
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
              Generate Pick List
            </Button>
          </div>
        </form>
      </Modal>

      {/* Barcode Pack Verification Modal */}
      <Modal
        open={Boolean(packTarget)}
        onClose={() => setPackTarget(null)}
        title={`Pack Verification — ${packTarget?.pickListNumber ?? ""}`}
        subtitle="Scan or enter each item's SKU or Barcode to confirm packing accuracy before dispatch."
      >
        {packTarget && (
          <form onSubmit={handlePackVerify} className="space-y-4">
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <Input
                  label="Scan Barcode or SKU"
                  autoFocus
                  required
                  placeholder="Scan barcode or type SKU..."
                  value={scanInput}
                  onChange={(e) => setScanInput(e.target.value)}
                />
              </div>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setScannerOpen(true)}
                title="Open Camera Barcode Scanner"
              >
                <FiCamera className="h-4 w-4" />
                Camera
              </Button>
            </div>
            <div className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
              {packTarget.items.map((item) => (
                <div key={item.id} className="flex items-center justify-between">
                  <span>
                    <strong className="font-mono">{item.productSku}</strong> — {item.productName} (×
                    {item.pickedQuantity})
                  </span>
                  {item.packedVerified ? (
                    <span className="font-semibold text-emerald-700">Verified</span>
                  ) : (
                    <span className="text-amber-700">Awaiting Scan</span>
                  )}
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setPackTarget(null)}>
                Close
              </Button>
              <Button type="submit" loading={verifying}>
                Verify Scan
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Ship / Dispatch Modal */}
      <Modal
        open={Boolean(shipTarget)}
        onClose={() => setShipTarget(null)}
        title={`Dispatch & Ship — ${shipTarget?.pickListNumber ?? ""}`}
        subtitle="Deducts fulfilled stock from inventory & lots and records carrier tracking metadata."
      >
        <form onSubmit={handleShip} className="space-y-4">
          <Input
            label="Carrier Name"
            placeholder="e.g. DHL Express, FedEx, Local Fleet"
            value={shipForm.carrierName}
            onChange={(e) => setShipForm((f) => ({ ...f, carrierName: e.target.value }))}
          />
          <Input
            label="Tracking Number"
            placeholder="e.g. TRK-99887766"
            value={shipForm.trackingNumber}
            onChange={(e) => setShipForm((f) => ({ ...f, trackingNumber: e.target.value }))}
          />
          <Input
            label="Shipping Label Reference (optional)"
            placeholder="e.g. LBL-2026-001.pdf"
            value={shipForm.shippingLabelRef}
            onChange={(e) => setShipForm((f) => ({ ...f, shippingLabelRef: e.target.value }))}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setShipTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={shipping}>
              Confirm Shipped
            </Button>
          </div>
        </form>
      </Modal>
      <BarcodeScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onDetected={(code) => setScanInput(code)}
        title="Scan Item Barcode for Pack Verification"
      />
    </div>
  );
}
