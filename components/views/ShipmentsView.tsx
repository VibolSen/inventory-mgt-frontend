"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  FiAlertTriangle,
  FiBox,
  FiCheckCircle,
  FiCheckSquare,
  FiMaximize,
  FiPlus,
  FiTrash2,
  FiTruck,
  FiX,
} from "react-icons/fi";
import { ConfirmDialog, PageHeader } from "@/components/ui";
import { StatusBadge } from "@/components/StatusBadge";
import { useAuth } from "@/components/AuthProvider";
import { useI18n } from "@/components/I18nProvider";
import { apiFetch, formatCurrency, formatDateTime } from "@/lib/api";
import {
  PoScanMatchResponse,
  ProductDTO,
  ShipmentDTO,
  SupplierDTO,
  UomConversionDTO,
} from "@/lib/types";

type TabKey = "shipments" | "uom";

interface CheckInInputRow {
  received: string;
  damaged: string;
  receivedUom: string;
  allowOverReceipt: boolean;
  notes: string;
}

export function ShipmentsView() {
  const { hasRole } = useAuth();
  const { tText } = useI18n();
  const isAdmin = hasRole("ADMIN");
  const canReceive = hasRole("ADMIN", "WAREHOUSE_STAFF");
  const canCancel = hasRole("ADMIN", "MANAGER");
  const [cancelShipmentId, setCancelShipmentId] = useState<number | null>(null);

  const confirmCancelShipment = async () => {
    if (!cancelShipmentId) return;
    setError(null);
    try {
      await apiFetch(`/api/shipments/${cancelShipmentId}/cancel`, { method: "POST" });
      setCancelShipmentId(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to cancel shipment");
    }
  };

  const [tab, setTab] = useState<TabKey>("shipments");
  const [shipments, setShipments] = useState<ShipmentDTO[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierDTO[]>([]);
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [uomList, setUomList] = useState<UomConversionDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create shipment state
  const [createOpen, setCreateOpen] = useState(false);
  const [supplierId, setSupplierId] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [expectedDate, setExpectedDate] = useState("");
  const [notes, setNotes] = useState("");
  const [newItems, setNewItems] = useState<
    Array<{ productId: string; orderedQuantity: string; unitCost: string }>
  >([{ productId: "", orderedQuantity: "10", unitCost: "" }]);

  // Check-in modal + PO Scan Matcher state
  const [activeShipment, setActiveShipment] = useState<ShipmentDTO | null>(null);
  const [checkInNotes, setCheckInNotes] = useState("");
  const [checkInInputs, setCheckInInputs] = useState<Record<number, CheckInInputRow>>({});
  const [scanBarcode, setScanBarcode] = useState("");
  const [scanQty, setScanQty] = useState("1");
  const [scanResult, setScanResult] = useState<PoScanMatchResponse | null>(null);

  // UOM Create modal state
  const [uomModal, setUomModal] = useState(false);
  const [uomForm, setUomForm] = useState({
    productId: "",
    uomName: "CASE",
    barcode: "",
    conversionFactor: "12",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [shipRes, supRes, prodRes, uomRes] = await Promise.all([
        apiFetch<ShipmentDTO[]>("/api/shipments"),
        apiFetch<SupplierDTO[]>("/api/suppliers"),
        apiFetch<ProductDTO[]>("/api/products"),
        apiFetch<UomConversionDTO[]>("/api/uom-conversions"),
      ]);
      setShipments(shipRes.data);
      setSuppliers(supRes.data);
      setProducts(prodRes.data);
      setUomList(uomRes.data);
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
    setScanBarcode("");
    setScanQty("1");
    setScanResult(null);
    const init: Record<number, CheckInInputRow> = {};
    for (const item of s.items) {
      init[item.id] = {
        received: String(item.remainingQuantity),
        damaged: "0",
        receivedUom: "",
        allowOverReceipt: false,
        notes: "",
      };
    }
    setCheckInInputs(init);
  };

  const handleScanMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeShipment || !scanBarcode.trim()) return;
    setError(null);
    try {
      const res = await apiFetch<PoScanMatchResponse>(
        `/api/shipments/${activeShipment.id}/scan-match`,
        {
          method: "POST",
          body: JSON.stringify({
            barcode: scanBarcode.trim(),
            quantity: Number(scanQty) || 1,
          }),
        }
      );
      setScanResult(res.data);
      if (res.data.matched && res.data.shipmentItemId) {
        const itemId = res.data.shipmentItemId;
        setCheckInInputs((prev) => ({
          ...prev,
          [itemId]: {
            ...(prev[itemId] || { damaged: "0", allowOverReceipt: false, notes: "" }),
            received: String(res.data.scannedQuantity),
            receivedUom: res.data.conversionFactor > 1 ? res.data.scannedUom || "" : "",
          },
        }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Barcode scan match failed");
    }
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
            receivedUom: inp?.receivedUom || null,
            allowOverReceipt: inp?.allowOverReceipt || false,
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

  const handleCreateUom = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch("/api/uom-conversions", {
        method: "POST",
        body: JSON.stringify({
          productId: Number(uomForm.productId),
          uomName: uomForm.uomName,
          barcode: uomForm.barcode || null,
          conversionFactor: Number(uomForm.conversionFactor),
        }),
      });
      setUomModal(false);
      setUomForm({ productId: "", uomName: "CASE", barcode: "", conversionFactor: "12" });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create UOM conversion");
    }
  };

  return (
    <div>
      <PageHeader title="Inbound Shipments & UOM Receiving"
      subtitle="PO barcode scan matching, automatic UOM conversions, over-receipt flagging, and partial receiving"
      actions={
        canReceive && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setUomForm({
                  productId: products[0] ? String(products[0].id) : "",
                  uomName: "CASE",
                  barcode: "",
                  conversionFactor: "12",
                });
                setUomModal(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
              <FiPlus className="h-3.5 w-3.5" /> New UOM Rule
            </button>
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
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <FiPlus className="h-4 w-4" /> {tText("New Shipment")}
            </button>
          </div>
        )
      }
    />
      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="mb-5 flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-2">
        <button
          onClick={() => setTab("shipments")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
            tab === "shipments"
              ? "bg-indigo-50 text-indigo-700"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <FiTruck className="h-3.5 w-3.5" /> Inbound Shipments ({shipments.length})
        </button>
        <button
          onClick={() => setTab("uom")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
            tab === "uom"
              ? "bg-indigo-50 text-indigo-700"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <FiBox className="h-3.5 w-3.5" /> UOM Conversions ({uomList.length})
        </button>
      </div>

      {/* TAB 1: SHIPMENTS */}
      {tab === "shipments" && (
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
                    {canReceive && s.status !== "FULLY_RECEIVED" && s.status !== "CANCELLED" && (
                      <button
                        onClick={() => openCheckIn(s)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <FiCheckSquare className="h-3.5 w-3.5" /> Scan & Check In
                      </button>
                    )}
                    {canCancel && s.status === "PENDING" && (
                      <button
                        type="button"
                        onClick={() => setCancelShipmentId(s.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        <FiX className="h-3.5 w-3.5" /> {tText("Cancel")}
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
      )}

      {/* TAB 2: UOM CONVERSIONS */}
      {tab === "uom" && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Product</th>
                  <th className="px-4 py-3 font-semibold">Receiving UOM</th>
                  <th className="px-4 py-3 font-semibold">Conversion Rule</th>
                  <th className="px-4 py-3 font-semibold">Carton / Pallet Barcode</th>
                  {isAdmin && <th className="px-4 py-3 text-right font-semibold">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {uomList.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                      No UOM conversion rules defined yet.
                    </td>
                  </tr>
                ) : (
                  uomList.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{u.productName}</p>
                        <p className="font-mono text-[11px] text-slate-400">{u.productSku}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono font-bold text-indigo-700">
                          {u.uomName}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-700">
                        1 {u.uomName} = <strong>{u.conversionFactor}</strong> {u.baseUom}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-600">{u.barcode || "—"}</td>
                      {isAdmin && (
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={async () => {
                              await apiFetch(`/api/uom-conversions/${u.id}`, { method: "DELETE" });
                              await loadData();
                            }}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <FiTrash2 className="h-4 w-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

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

      {/* Delivery Check-In + PO Barcode Scanner Modal */}
      {activeShipment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  PO Scan & Delivery Check-In — {activeShipment.shipmentNumber}
                </h2>
                <p className="text-xs text-slate-500">
                  Scan product or carton/pallet barcodes to match PO lines, convert UOMs, and catch over-receipts
                </p>
              </div>
              <button onClick={() => setActiveShipment(null)} className="text-slate-400">
                <FiX className="h-5 w-5" />
              </button>
            </div>

            {/* PO Barcode Scanner Bar */}
            <form
              onSubmit={handleScanMatch}
              className="mb-4 rounded-xl border border-indigo-100 bg-indigo-50/50 p-3.5"
            >
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-indigo-900">
                <FiMaximize className="h-3.5 w-3.5" /> Dock Barcode Scanner (Product / Carton / Pallet)
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={scanBarcode}
                  onChange={(e) => setScanBarcode(e.target.value)}
                  placeholder="Scan barcode e.g. CTN-BEV-001 or 8851000101"
                  className="min-w-[200px] flex-1 rounded-lg border border-indigo-200 bg-white px-3 py-2 font-mono text-xs outline-none focus:border-indigo-500"
                />
                <input
                  type="number"
                  min="1"
                  value={scanQty}
                  onChange={(e) => setScanQty(e.target.value)}
                  className="w-20 rounded-lg border border-indigo-200 bg-white px-2.5 py-2 text-xs"
                  title="Scanned pack/unit quantity"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  Match PO Line
                </button>
              </div>
              {scanResult && (
                <div
                  className={`mt-2.5 flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${
                    !scanResult.matched
                      ? "border-rose-200 bg-rose-50 text-rose-700"
                      : scanResult.overReceiptWarning
                        ? "border-amber-300 bg-amber-50 text-amber-800"
                        : "border-emerald-200 bg-emerald-50 text-emerald-700"
                  }`}
                >
                  {scanResult.overReceiptWarning || !scanResult.matched ? (
                    <FiAlertTriangle className="h-4 w-4 shrink-0" />
                  ) : (
                    <FiCheckCircle className="h-4 w-4 shrink-0" />
                  )}
                  <span>{scanResult.message}</span>
                </div>
              )}
            </form>

            <form onSubmit={handleCheckInSubmit} className="space-y-4">
              <div className="space-y-2.5">
                {activeShipment.items.map((item) => {
                  const inp = checkInInputs[item.id] || {
                    received: "0",
                    damaged: "0",
                    receivedUom: "",
                    allowOverReceipt: false,
                    notes: "",
                  };
                  const productUoms = uomList.filter((u) => u.productId === item.productId);
                  const selectedUomObj = productUoms.find((u) => u.uomName === inp.receivedUom);
                  const factor = selectedUomObj ? selectedUomObj.conversionFactor : 1;
                  const convertedQty = (Number(inp.received) || 0) * factor;
                  const isOver = item.receivedQuantity + convertedQty > item.orderedQuantity;

                  return (
                    <div
                      key={item.id}
                      className={`rounded-xl border p-3 text-xs ${
                        isOver
                          ? "border-amber-300 bg-amber-50/40"
                          : "border-slate-200 bg-slate-50"
                      }`}
                    >
                      <div className="grid grid-cols-12 items-center gap-2">
                        <div className="col-span-4">
                          <p className="font-semibold text-slate-900">{item.productName}</p>
                          <p className="text-[11px] text-slate-500">
                            Ordered {item.orderedQuantity} • Rec {item.receivedQuantity} • Rem{" "}
                            {item.remainingQuantity}
                          </p>
                        </div>
                        <div className="col-span-3">
                          <label className="mb-0.5 block text-[10px] font-semibold text-slate-600">
                            Receiving UOM
                          </label>
                          <select
                            value={inp.receivedUom}
                            onChange={(e) =>
                              setCheckInInputs((prev) => ({
                                ...prev,
                                [item.id]: { ...inp, receivedUom: e.target.value },
                              }))
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
                          >
                            <option value="">Base Unit (×1)</option>
                            {productUoms.map((u) => (
                              <option key={u.id} value={u.uomName}>
                                {u.uomName} (×{u.conversionFactor})
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="col-span-2">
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
                        <div className="col-span-2">
                          <label className="mb-0.5 block text-[10px] font-semibold text-rose-700">
                            + Damaged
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
                        <div className="col-span-1 text-right font-mono text-[11px] font-bold text-indigo-700">
                          ={convertedQty}
                        </div>
                      </div>
                      {isOver && (
                        <div className="mt-2 flex items-center justify-between border-t border-amber-200 pt-2 text-[11px] text-amber-800">
                          <span className="font-semibold">
                            Over-receipt flagged (+
                            {item.receivedQuantity + convertedQty - item.orderedQuantity} excess)
                          </span>
                          <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium">
                            <input
                              type="checkbox"
                              checked={inp.allowOverReceipt}
                              onChange={(e) =>
                                setCheckInInputs((prev) => ({
                                  ...prev,
                                  [item.id]: { ...inp, allowOverReceipt: e.target.checked },
                                }))
                              }
                            />
                            Allow override
                          </label>
                        </div>
                      )}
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
                  placeholder="e.g. Inspected at dock #2"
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

      {/* Create UOM Conversion Modal */}
      {uomModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">New UOM Conversion Rule</h2>
              <button onClick={() => setUomModal(false)} className="text-slate-400">
                <FiX className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateUom} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Product *</label>
                <select
                  required
                  value={uomForm.productId}
                  onChange={(e) => setUomForm({ ...uomForm, productId: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.unitOfMeasure})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    UOM Name *
                  </label>
                  <input
                    required
                    placeholder="CASE / PALLET"
                    value={uomForm.uomName}
                    onChange={(e) => setUomForm({ ...uomForm, uomName: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Base Units per Pack *
                  </label>
                  <input
                    type="number"
                    min="2"
                    required
                    value={uomForm.conversionFactor}
                    onChange={(e) => setUomForm({ ...uomForm, conversionFactor: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Carton / Pallet Barcode
                </label>
                <input
                  placeholder="e.g. CTN-BEV-002"
                  value={uomForm.barcode}
                  onChange={(e) => setUomForm({ ...uomForm, barcode: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setUomModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
                >
                  Save UOM Rule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <ConfirmDialog
        open={cancelShipmentId !== null}
        onClose={() => setCancelShipmentId(null)}
        onConfirm={confirmCancelShipment}
        title="Cancel Shipment"
        message="Cancel this pending purchase order shipment? Only shipments with zero received items can be cancelled."
        confirmLabel="Confirm"
        danger
      />
    </div>
  );
}
