"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  FiCheckCircle,
  FiLock,
  FiPlus,
  FiRepeat,
  FiSend,
  FiTrash2,
  FiUnlock,
  FiXCircle,
} from "react-icons/fi";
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
  ProductDTO,
  StockAllocationDTO,
  StockTransferDTO,
  StorageLocationDTO,
} from "@/lib/types";

type ActiveTab = "transfers" | "allocations";

interface TransferItemDraft {
  productId: string;
  quantity: string;
}

export function TransfersView() {
  const { hasRole } = useAuth();
  const toast = useToast();

  const canCreate = hasRole("ADMIN", "MANAGER", "WAREHOUSE_STAFF");
  const canDispatchOrReceive = hasRole("ADMIN", "WAREHOUSE_STAFF");
  const canCancelTransfer = hasRole("ADMIN", "MANAGER");
  const canFulfillAllocation = hasRole("ADMIN", "WAREHOUSE_STAFF");

  const [activeTab, setActiveTab] = useState<ActiveTab>("transfers");
  const [transfers, setTransfers] = useState<StockTransferDTO[]>([]);
  const [allocations, setAllocations] = useState<StockAllocationDTO[]>([]);
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [locations, setLocations] = useState<StorageLocationDTO[]>([]);
  const [transferStatusFilter, setTransferStatusFilter] = useState<string>("");
  const [allocationStatusFilter, setAllocationStatusFilter] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [actionBusyId, setActionBusyId] = useState<number | null>(null);

  // Create Transfer Modal
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [transferForm, setTransferForm] = useState({
    sourceLocationId: "",
    destinationLocationId: "",
    notes: "",
  });
  const [transferItems, setTransferItems] = useState<TransferItemDraft[]>([
    { productId: "", quantity: "1" },
  ]);
  const [submittingTransfer, setSubmittingTransfer] = useState(false);

  // Create Allocation Modal
  const [allocationModalOpen, setAllocationModalOpen] = useState(false);
  const [allocationForm, setAllocationForm] = useState({
    orderReference: "",
    productId: "",
    locationId: "",
    quantity: "1",
    notes: "",
  });
  const [submittingAllocation, setSubmittingAllocation] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const tQs = transferStatusFilter ? `?status=${transferStatusFilter}` : "";
      const aQs = allocationStatusFilter ? `?status=${allocationStatusFilter}` : "";
      const [tRes, aRes, pRes, lRes] = await Promise.all([
        apiFetch<StockTransferDTO[]>(`/api/transfers${tQs}`),
        apiFetch<StockAllocationDTO[]>(`/api/allocations${aQs}`),
        apiFetch<ProductDTO[]>("/api/products"),
        apiFetch<StorageLocationDTO[]>("/api/warehouses/locations"),
      ]);
      setTransfers(tRes.data);
      setAllocations(aRes.data);
      setProducts(pRes.data);
      setLocations(lRes.data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load transfers and allocations");
    } finally {
      setLoading(false);
    }
  }, [transferStatusFilter, allocationStatusFilter, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAddTransferItem = () => {
    setTransferItems((prev) => [...prev, { productId: "", quantity: "1" }]);
  };

  const handleRemoveTransferItem = (index: number) => {
    setTransferItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpdateTransferItem = (
    index: number,
    field: keyof TransferItemDraft,
    value: string
  ) => {
    setTransferItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  const handleCreateTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (transferForm.sourceLocationId === transferForm.destinationLocationId) {
      toast.error("Source and destination locations must be different.");
      return;
    }
    const validItems = transferItems
      .filter((i) => i.productId && Number(i.quantity) > 0)
      .map((i) => ({ productId: Number(i.productId), quantity: Number(i.quantity) }));

    if (validItems.length === 0) {
      toast.error("Add at least one valid product and quantity.");
      return;
    }

    setSubmittingTransfer(true);
    try {
      await apiFetch("/api/transfers", {
        method: "POST",
        body: JSON.stringify({
          sourceLocationId: Number(transferForm.sourceLocationId),
          destinationLocationId: Number(transferForm.destinationLocationId),
          notes: transferForm.notes || null,
          items: validItems,
        }),
      });
      toast.success("Stock transfer created in DRAFT.");
      setTransferModalOpen(false);
      setTransferForm({ sourceLocationId: "", destinationLocationId: "", notes: "" });
      setTransferItems([{ productId: "", quantity: "1" }]);
      loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create transfer");
    } finally {
      setSubmittingTransfer(false);
    }
  };

  const handleTransferAction = async (
    id: number,
    action: "dispatch" | "receive" | "cancel",
    successMsg: string
  ) => {
    setActionBusyId(id);
    try {
      await apiFetch(`/api/transfers/${id}/${action}`, { method: "POST" });
      toast.success(successMsg);
      loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : `Failed to ${action} transfer`);
    } finally {
      setActionBusyId(null);
    }
  };

  const handleCreateAllocation = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingAllocation(true);
    try {
      await apiFetch("/api/allocations", {
        method: "POST",
        body: JSON.stringify({
          orderReference: allocationForm.orderReference.trim(),
          productId: Number(allocationForm.productId),
          locationId: Number(allocationForm.locationId),
          quantity: Number(allocationForm.quantity),
          notes: allocationForm.notes || null,
        }),
      });
      toast.success("Stock reserved for order allocation.");
      setAllocationModalOpen(false);
      setAllocationForm({
        orderReference: "",
        productId: "",
        locationId: "",
        quantity: "1",
        notes: "",
      });
      loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to reserve stock");
    } finally {
      setSubmittingAllocation(false);
    }
  };

  const handleAllocationAction = async (
    id: number,
    action: "fulfill" | "release",
    successMsg: string
  ) => {
    setActionBusyId(id);
    try {
      await apiFetch(`/api/allocations/${id}/${action}`, { method: "POST" });
      toast.success(successMsg);
      loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : `Failed to ${action} allocation`);
    } finally {
      setActionBusyId(null);
    }
  };

  const inTransitCount = transfers.filter((t) => t.status === "IN_TRANSIT").length;
  const draftCount = transfers.filter((t) => t.status === "DRAFT").length;
  const reservedCount = allocations.filter((a) => a.status === "RESERVED").length;
  const reservedUnits = allocations
    .filter((a) => a.status === "RESERVED")
    .reduce((sum, a) => sum + a.quantity, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Transfers & Order Allocations"
        subtitle="Move stock between warehouse bins with in-transit tracking, and reserve Available-to-Promise (ATP) stock for outbound orders."
        actions={
          canCreate ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                onClick={() => setAllocationModalOpen(true)}
              >
                <FiLock className="h-4 w-4" />
                Reserve Stock
              </Button>
              <Button
                onClick={() => setTransferModalOpen(true)}
              >
                <FiPlus className="h-4 w-4" />
                New Transfer
              </Button>
            </div>
          ) : undefined
        }
      />

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <div className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Draft Transfers
          </div>
          <div className="mt-1 text-2xl font-bold text-slate-900">{draftCount}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-medium uppercase tracking-wider text-sky-600">
            In-Transit Transfers
          </div>
          <div className="mt-1 text-2xl font-bold text-sky-700">{inTransitCount}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-medium uppercase tracking-wider text-indigo-600">
            Active Reservations
          </div>
          <div className="mt-1 text-2xl font-bold text-indigo-700">{reservedCount}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Total Reserved Units
          </div>
          <div className="mt-1 text-2xl font-bold text-slate-900">{reservedUnits}</div>
        </Card>
      </div>

      {/* Tabs + Filter Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
          <button
            type="button"
            onClick={() => setActiveTab("transfers")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
              activeTab === "transfers"
                ? "bg-indigo-600 text-white shadow-xs"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <FiRepeat className="h-4 w-4" />
            Inter-Location Transfers ({transfers.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("allocations")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
              activeTab === "allocations"
                ? "bg-indigo-600 text-white shadow-xs"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <FiLock className="h-4 w-4" />
            Order Allocations ({allocations.length})
          </button>
        </div>

        <div className="w-full sm:w-56">
          {activeTab === "transfers" ? (
            <Select
              value={transferStatusFilter}
              onChange={(e) => setTransferStatusFilter(e.target.value)}
            >
              <option value="">All Transfer Statuses</option>
              <option value="DRAFT">Draft</option>
              <option value="IN_TRANSIT">In Transit</option>
              <option value="RECEIVED">Received</option>
              <option value="CANCELLED">Cancelled</option>
            </Select>
          ) : (
            <Select
              value={allocationStatusFilter}
              onChange={(e) => setAllocationStatusFilter(e.target.value)}
            >
              <option value="">All Allocation Statuses</option>
              <option value="RESERVED">Reserved</option>
              <option value="FULFILLED">Fulfilled</option>
              <option value="RELEASED">Released</option>
            </Select>
          )}
        </div>
      </div>

      {/* Main Table Card */}
      <Card>
        {loading ? (
          <TableSkeleton rows={5} cols={6} />
        ) : activeTab === "transfers" ? (
          transfers.length === 0 ? (
            <EmptyState
              icon={FiRepeat}
              title="No stock transfers found"
              description="Create an inter-location transfer to move stock between warehouses or storage bins."
              action={
                canCreate ? (
                  <Button onClick={() => setTransferModalOpen(true)}>
                    <FiPlus className="h-4 w-4" />
                    New Transfer
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Transfer #</th>
                    <th className="px-4 py-3">Route</th>
                    <th className="px-4 py-3">Items</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Timeline</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {transfers.map((tr) => (
                    <tr key={tr.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5 align-top">
                        <div className="font-semibold text-slate-900">{tr.transferNumber}</div>
                        {tr.notes && (
                          <div className="mt-0.5 max-w-xs truncate text-xs text-slate-500">
                            {tr.notes}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <div className="font-medium text-slate-800">
                          {tr.sourceLocationCode}{" "}
                          <span className="text-slate-400">→</span>{" "}
                          {tr.destinationLocationCode}
                        </div>
                        <div className="text-xs text-slate-500">
                          {tr.sourceWarehouseName} → {tr.destinationWarehouseName}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <ul className="space-y-1 text-xs">
                          {tr.items.map((item) => (
                            <li key={item.id} className="text-slate-700">
                              <span className="font-mono text-slate-500">{item.productSku}</span>{" "}
                              {item.productName}{" "}
                              <span className="font-semibold text-slate-900">×{item.quantity}</span>
                            </li>
                          ))}
                        </ul>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <StatusBadge status={tr.status} />
                      </td>
                      <td className="px-4 py-3.5 align-top text-xs text-slate-500 space-y-0.5">
                        <div>Created: {formatDateTime(tr.createdAt)}</div>
                        {tr.dispatchedAt && (
                          <div>Dispatched: {formatDateTime(tr.dispatchedAt)}</div>
                        )}
                        {tr.receivedAt && <div>Received: {formatDateTime(tr.receivedAt)}</div>}
                      </td>
                      <td className="px-4 py-3.5 align-top text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          {tr.status === "DRAFT" && canDispatchOrReceive && (
                            <Button
                              size="sm"
                              variant="primary"
                              loading={actionBusyId === tr.id}
                              onClick={() =>
                                handleTransferAction(
                                  tr.id,
                                  "dispatch",
                                  `Transfer ${tr.transferNumber} dispatched (IN_TRANSIT).`
                                )
                              }
                            >
                              <FiSend className="h-3.5 w-3.5" />
                              Dispatch
                            </Button>
                          )}
                          {tr.status === "IN_TRANSIT" && canDispatchOrReceive && (
                            <Button
                              size="sm"
                              variant="primary"
                              loading={actionBusyId === tr.id}
                              onClick={() =>
                                handleTransferAction(
                                  tr.id,
                                  "receive",
                                  `Transfer ${tr.transferNumber} received at destination.`
                                )
                              }
                            >
                              <FiCheckCircle className="h-3.5 w-3.5" />
                              Receive
                            </Button>
                          )}
                          {(tr.status === "DRAFT" || tr.status === "IN_TRANSIT") &&
                            canCancelTransfer && (
                              <Button
                                size="sm"
                                variant="danger"
                                loading={actionBusyId === tr.id}
                                onClick={() =>
                                  handleTransferAction(
                                    tr.id,
                                    "cancel",
                                    `Transfer ${tr.transferNumber} cancelled.`
                                  )
                                }
                              >
                                <FiXCircle className="h-3.5 w-3.5" />
                                Cancel
                              </Button>
                            )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : allocations.length === 0 ? (
          <EmptyState
            icon={FiLock}
            title="No order allocations found"
            description="Reserve Available-to-Promise (ATP) stock at a specific bin for outbound sales or fulfillment orders."
            action={
              canCreate ? (
                <Button onClick={() => setAllocationModalOpen(true)}>
                  <FiLock className="h-4 w-4" />
                  Reserve Stock
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Allocation #</th>
                  <th className="px-4 py-3">Order Ref</th>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Bin / Warehouse</th>
                  <th className="px-4 py-3 text-right">Qty</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {allocations.map((alloc) => (
                  <tr key={alloc.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-900">{alloc.allocationNumber}</div>
                      <div className="text-xs text-slate-500">{formatDateTime(alloc.createdAt)}</div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs font-medium text-indigo-700">
                      {alloc.orderReference}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-slate-900">{alloc.productName}</div>
                      <div className="font-mono text-xs text-slate-500">{alloc.productSku}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-slate-800">{alloc.locationCode}</div>
                      <div className="text-xs text-slate-500">{alloc.warehouseName}</div>
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold text-slate-900">
                      {alloc.quantity}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={alloc.status} />
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {alloc.status === "RESERVED" ? (
                        <div className="inline-flex gap-1.5">
                          {canFulfillAllocation && (
                            <Button
                              size="sm"
                              variant="primary"
                              loading={actionBusyId === alloc.id}
                              onClick={() =>
                                handleAllocationAction(
                                  alloc.id,
                                  "fulfill",
                                  `Allocation ${alloc.allocationNumber} fulfilled.`
                                )
                              }
                            >
                              <FiCheckCircle className="h-3.5 w-3.5" />
                              Fulfill
                            </Button>
                          )}
                          {canCreate && (
                            <Button
                              size="sm"
                              variant="secondary"
                              loading={actionBusyId === alloc.id}
                              onClick={() =>
                                handleAllocationAction(
                                  alloc.id,
                                  "release",
                                  `Allocation ${alloc.allocationNumber} released back to ATP.`
                                )
                              }
                            >
                              <FiUnlock className="h-3.5 w-3.5" />
                              Release
                            </Button>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">
                          {alloc.resolvedAt ? formatDateTime(alloc.resolvedAt) : "Resolved"}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* New Transfer Modal */}
      <Modal
        open={transferModalOpen}
        onClose={() => setTransferModalOpen(false)}
        title="Create Inter-Location Transfer"
        subtitle="Creates a DRAFT transfer. Dispatching moves units into IN_TRANSIT; receiving adds them to the destination bin."
        size="lg"
      >
        <form onSubmit={handleCreateTransfer} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Source Location"
              required
              value={transferForm.sourceLocationId}
              onChange={(e) =>
                setTransferForm((f) => ({ ...f, sourceLocationId: e.target.value }))
              }
            >
              <option value="">Select source bin...</option>
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.warehouseName} — {loc.code} ({loc.type})
                </option>
              ))}
            </Select>
            <Select
              label="Destination Location"
              required
              value={transferForm.destinationLocationId}
              onChange={(e) =>
                setTransferForm((f) => ({ ...f, destinationLocationId: e.target.value }))
              }
            >
              <option value="">Select destination bin...</option>
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.warehouseName} — {loc.code} ({loc.type})
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-slate-700">Transfer Line Items</label>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={handleAddTransferItem}
              >
                <FiPlus className="h-3.5 w-3.5" />
                Add Item
              </Button>
            </div>
            <div className="space-y-2">
              {transferItems.map((item, idx) => (
                <div key={idx} className="flex items-end gap-2">
                  <div className="flex-1">
                    <Select
                      label={idx === 0 ? "Product" : undefined}
                      required
                      value={item.productId}
                      onChange={(e) =>
                        handleUpdateTransferItem(idx, "productId", e.target.value)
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
                      value={item.quantity}
                      onChange={(e) =>
                        handleUpdateTransferItem(idx, "quantity", e.target.value)
                      }
                    />
                  </div>
                  {transferItems.length > 1 && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => handleRemoveTransferItem(idx)}
                      aria-label="Remove line"
                    >
                      <FiTrash2 className="h-4 w-4 text-rose-500" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <Textarea
            label="Notes (optional)"
            rows={2}
            placeholder="Reason for transfer, carrier, or handling notes..."
            value={transferForm.notes}
            onChange={(e) => setTransferForm((f) => ({ ...f, notes: e.target.value }))}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setTransferModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={submittingTransfer}>
              Create Draft Transfer
            </Button>
          </div>
        </form>
      </Modal>

      {/* Reserve Stock Allocation Modal */}
      <Modal
        open={allocationModalOpen}
        onClose={() => setAllocationModalOpen(false)}
        title="Reserve Stock for Order"
        subtitle="Locks Available-to-Promise (ATP) units at a bin so they cannot be double-allocated to other orders."
      >
        <form onSubmit={handleCreateAllocation} className="space-y-4">
          <Input
            label="Order Reference"
            required
            placeholder="e.g. SO-2026-0042"
            value={allocationForm.orderReference}
            onChange={(e) =>
              setAllocationForm((f) => ({ ...f, orderReference: e.target.value }))
            }
          />
          <Select
            label="Product"
            required
            value={allocationForm.productId}
            onChange={(e) =>
              setAllocationForm((f) => ({ ...f, productId: e.target.value }))
            }
          >
            <option value="">Select product...</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.sku} — {p.name} (Stock: {p.stockQuantity})
              </option>
            ))}
          </Select>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Storage Bin"
              required
              value={allocationForm.locationId}
              onChange={(e) =>
                setAllocationForm((f) => ({ ...f, locationId: e.target.value }))
              }
            >
              <option value="">Select bin...</option>
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.warehouseName} — {loc.code}
                </option>
              ))}
            </Select>
            <Input
              label="Quantity to Reserve"
              type="number"
              min={1}
              required
              value={allocationForm.quantity}
              onChange={(e) =>
                setAllocationForm((f) => ({ ...f, quantity: e.target.value }))
              }
            />
          </div>
          <Textarea
            label="Notes (optional)"
            rows={2}
            placeholder="Customer priority, pick wave, or delivery window..."
            value={allocationForm.notes}
            onChange={(e) =>
              setAllocationForm((f) => ({ ...f, notes: e.target.value }))
            }
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setAllocationModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={submittingAllocation}>
              Reserve Stock
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
