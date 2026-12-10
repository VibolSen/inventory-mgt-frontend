"use client";

import React, { useEffect, useState, useCallback } from "react";
import { FiCheckSquare, FiPlus, FiTrash2, FiX } from "react-icons/fi";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import { useAuth } from "@/context/AuthContext";
import { apiFetch, formatCurrency, formatDateTime } from "@/lib/api";
import { ProductDTO, ShipmentDTO, SupplierDTO } from "@/lib/types";

export default function ShipmentsPage() {
  const { hasRole } = useAuth();
  const canReceive = hasRole("ADMIN", "WAREHOUSE_STAFF");

  const [shipments, setShipments] = useState<ShipmentDTO[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierDTO[]>([]);
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create shipment state
  const [createOpen, setCreateOpen] = useState(false);
  const [supplierId, setSupplierId] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [expectedDate, setExpectedDate] = useState("");
  const [notes, setNotes] = useState("");
  const [newItems, setNewItems] = useState<Array<{ productId: string; orderedQuantity: string; unitCost: string }>>([
    { productId: "", orderedQuantity: "10", unitCost: "" },
  ]);

  // Check-in modal state
  const [activeShipment, setActiveShipment] = useState<ShipmentDTO | null>(null);
  const [checkInNotes, setCheckInNotes] = useState("");
  const [checkInInputs, setCheckInInputs] = useState<
    Record<number, { received: string; damaged: string; notes: string }>
  >({});

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [shipRes, supRes, prodRes] = await Promise.all([
        apiFetch<ShipmentDTO[]>("/api/shipments"),
        apiFetch<SupplierDTO[]>("/api/suppliers"),
        apiFetch<ProductDTO[]>("/api/products"),
      ]);
      setShipments(shipRes.data);
      setSuppliers(supRes.data);
      setProducts(prodRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load shipments");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCheckIn = (s: ShipmentDTO) => {
    setActiveShipment(s);
    setCheckInNotes("");
    const init: Record<number, { received: string; damaged: string; notes: string }> = {};
    for (const item of s.items) {
      init[item.id] = {
        received: String(item.remainingQuantity),
        damaged: "0",
        notes: "",
      };
    }
    setCheckInInputs(init);
  };

  const handleCreateShipment = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch("/api/shipments", {
        method: "POST",
        body: JSON.stringify({
          supplierId: Number(supplierId),
          trackingNumber: trackingNumber || null,
          expectedDate: expectedDate || null,
          notes: notes || null,
          items: newItems
            .filter((i) => i.productId)
            .map((i) => ({
              productId: Number(i.productId),
              orderedQuantity: Number(i.orderedQuantity),
              unitCost: i.unitCost ? Number(i.unitCost) : null,
            })),
        }),
      });
      setCreateOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create shipment");
    }
  };

  const handleCheckInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeShipment) return;
    setError(null);
    try {
      const items = activeShipment.items
        .map((item) => {
          const inp = checkInInputs[item.id];
          return {
            itemId: item.id,
            receivedQuantity: Number(inp?.received || 0),
            damagedQuantity: Number(inp?.damaged || 0),
            notes: inp?.notes || null,
          };
        })
        .filter((i) => i.receivedQuantity > 0 || i.damagedQuantity > 0);

      await apiFetch(`/api/shipments/${activeShipment.id}/check-in`, {
        method: "POST",
        body: JSON.stringify({
          notes: checkInNotes || null,
          items,
        }),
      });
      setActiveShipment(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delivery check-in failed");
    }
  };

  return (
    <AppShell
      title="Inbound Shipments & Receiving"
      subtitle="Create supplier purchase shipments, record partial/split deliveries, and track back-orders"
      actions={
        canReceive && (
          <button
            onClick={() => {
              setSupplierId(suppliers[0] ? String(suppliers[0].id) : "");
              setTrackingNumber("");
              setExpectedDate("");
              setNotes("");
              setNewItems([
                {
                  productId: products[0] ? String(products[0].id) : "",
                  orderedQuantity: "10",
                  unitCost: "",
                },
              ]);
              setCreateOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <FiPlus className="h-4 w-4" />
            New Shipment
          </button>
        )
      }
    >
      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="space-y-4">
        {loading ? (
          <p className="text-sm text-slate-400">Loading shipments...</p>
        ) : shipments.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-400">
            No shipments found.
          </div>
        ) : (
          shipments.map((s) => (
            <div
              key={s.id}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-sm font-bold text-slate-900">
                      {s.shipmentNumber}
                    </span>
                    <StatusBadge status={s.status} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Supplier: <strong>{s.supplierName}</strong>
                    {s.trackingNumber ? ` • Tracking: ${s.trackingNumber}` : ""} • Total Cost:{" "}
                    <strong>{formatCurrency(s.totalCost)}</strong>
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right text-xs text-slate-600">
                    <span>
                      Ordered: <strong>{s.totalOrderedQuantity}</strong>
                    </span>{" "}
                    •{" "}
                    <span className="text-emerald-600">
                      Received: <strong>{s.totalReceivedQuantity}</strong>
                    </span>{" "}
                    •{" "}
                    <span className="text-amber-600">
                      Remaining: <strong>{s.totalRemainingQuantity}</strong>
                    </span>
                    {s.totalDamagedQuantity > 0 && (
                      <>
                        {" "}
                        •{" "}
                        <span className="text-rose-600">
                          Damaged: <strong>{s.totalDamagedQuantity}</strong>
                        </span>
                      </>
                    )}
                  </div>
                  {canReceive && s.status !== "FULLY_RECEIVED" && (
                    <button
                      onClick={() => openCheckIn(s)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <FiCheckSquare className="h-3.5 w-3.5" /> Check In Delivery
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-slate-400">
                    <tr>
                      <th className="py-1.5 font-semibold">Product</th>
                      <th className="py-1.5 text-right font-semibold">Ordered</th>
                      <th className="py-1.5 text-right font-semibold">Received</th>
                      <th className="py-1.5 text-right font-semibold">Damaged</th>
                      <th className="py-1.5 text-right font-semibold">Back-Order</th>
                      <th className="py-1.5 text-right font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {s.items.map((item) => (
                      <tr key={item.id}>
                        <td className="py-2 font-medium text-slate-800">
                          {item.productName}{" "}
                          <span className="font-mono text-[11px] text-slate-400">
                            ({item.productSku})
                          </span>
                        </td>
                        <td className="py-2 text-right">{item.orderedQuantity}</td>
                        <td className="py-2 text-right font-semibold text-emerald-600">
                          {item.receivedQuantity}
                        </td>
                        <td className="py-2 text-right text-rose-600">{item.damagedQuantity}</td>
                        <td className="py-2 text-right font-semibold text-amber-600">
                          {item.remainingQuantity}
                        </td>
                        <td className="py-2 text-right">
                          <StatusBadge status={item.itemStatus} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {s.receipts && s.receipts.length > 0 && (
                <div className="mt-3 rounded-lg bg-slate-50 p-3">
                  <p className="mb-1.5 text-[11px] font-bold uppercase text-slate-500">
                    Receipt History ({s.receipts.length})
                  </p>
                  <div className="space-y-1 text-xs text-slate-600">
                    {s.receipts.map((r) => (
                      <div key={r.id} className="flex justify-between">
                        <span>
                          {r.productName}: +{r.receivedQuantity} good
                          {r.damagedQuantity > 0 ? `, ${r.damagedQuantity} damaged` : ""}
                        </span>
                        <span className="text-slate-400">{formatDateTime(r.receivedAt)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Create Shipment Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Create Inbound Shipment</h2>
              <button onClick={() => setCreateOpen(false)} className="text-slate-400">
                <FiX className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateShipment} className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Supplier *
                  </label>
                  <select
                    required
                    value={supplierId}
                    onChange={(e) => setSupplierId(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Tracking #
                  </label>
                  <input
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Expected Date
                  </label>
                  <input
                    type="date"
                    value={expectedDate}
                    onChange={(e) => setExpectedDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">Line Items</span>
                  <button
                    type="button"
                    onClick={() =>
                      setNewItems((prev) => [
                        ...prev,
                        {
                          productId: products[0] ? String(products[0].id) : "",
                          orderedQuantity: "10",
                          unitCost: "",
                        },
                      ])
                    }
                    className="text-xs font-semibold text-indigo-600"
                  >
                    + Add Line
                  </button>
                </div>
                {newItems.map((row, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <select
                      value={row.productId}
                      onChange={(e) =>
                        setNewItems((prev) =>
                          prev.map((r, i) =>
                            i === idx ? { ...r, productId: e.target.value } : r
                          )
                        )
                      }
                      className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.sku})
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min="1"
                      placeholder="Qty"
                      value={row.orderedQuantity}
                      onChange={(e) =>
                        setNewItems((prev) =>
                          prev.map((r, i) =>
                            i === idx ? { ...r, orderedQuantity: e.target.value } : r
                          )
                        )
                      }
                      className="w-20 rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                    />
                    <input
                      type="number"
                      step="0.01"
                      placeholder="Unit Cost"
                      value={row.unitCost}
                      onChange={(e) =>
                        setNewItems((prev) =>
                          prev.map((r, i) =>
                            i === idx ? { ...r, unitCost: e.target.value } : r
                          )
                        )
                      }
                      className="w-24 rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                    />
                    {newItems.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setNewItems((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <FiTrash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  Create Shipment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delivery Check-In Modal */}
      {activeShipment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Delivery Check-In — {activeShipment.shipmentNumber}
                </h2>
                <p className="text-xs text-slate-500">
                  Enter quantities received in this delivery (accumulates automatically across split deliveries)
                </p>
              </div>
              <button onClick={() => setActiveShipment(null)} className="text-slate-400">
                <FiX className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCheckInSubmit} className="space-y-4">
              <div className="space-y-2">
                {activeShipment.items.map((item) => {
                  const inp = checkInInputs[item.id] || { received: "0", damaged: "0", notes: "" };
                  return (
                    <div
                      key={item.id}
                      className="grid grid-cols-12 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs"
                    >
                      <div className="col-span-5">
                        <p className="font-semibold text-slate-900">{item.productName}</p>
                        <p className="text-[11px] text-slate-500">
                          Ordered {item.orderedQuantity} • Already received {item.receivedQuantity} •
                          Remaining {item.remainingQuantity}
                        </p>
                      </div>
                      <div className="col-span-3">
                        <label className="mb-0.5 block text-[10px] font-semibold text-emerald-700">
                          + Good Qty
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={inp.received}
                          onChange={(e) =>
                            setCheckInInputs((prev) => ({
                              ...prev,
                              [item.id]: { ...inp, received: e.target.value },
                            }))
                          }
                          className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
                        />
                      </div>
                      <div className="col-span-3">
                        <label className="mb-0.5 block text-[10px] font-semibold text-rose-700">
                          + Damaged Qty
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={inp.damaged}
                          onChange={(e) =>
                            setCheckInInputs((prev) => ({
                              ...prev,
                              [item.id]: { ...inp, damaged: e.target.value },
                            }))
                          }
                          className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Receiving Dock Notes
                </label>
                <input
                  value={checkInNotes}
                  onChange={(e) => setCheckInNotes(e.target.value)}
                  placeholder="e.g. Truck 1 of 2 inspected at dock #2"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setActiveShipment(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Confirm Check-In
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
