"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  FiAlertTriangle,
  FiCalendar,
  FiCpu,
  FiEdit2,
  FiPlus,
  FiSearch,
  FiTool,
  FiX,
} from "react-icons/fi";
import { PageHeader } from "@/components/ui";
import { StatusBadge } from "@/components/StatusBadge";
import { useAuth } from "@/components/AuthProvider";
import { useI18n } from "@/components/I18nProvider";
import { apiFetch } from "@/lib/api";
import {
  InventoryLotDTO,
  ProductDTO,
  SerialAssetDTO,
  SerialStatus,
  StorageLocationDTO,
} from "@/lib/types";

type TabKey = "lots" | "serials";

export function TraceabilityView() {
  const { hasRole } = useAuth();
  const { tText } = useI18n();
  const canEdit = hasRole("ADMIN", "WAREHOUSE_STAFF");

  const [tab, setTab] = useState<TabKey>("lots");
  const [lots, setLots] = useState<InventoryLotDTO[]>([]);
  const [expiringLots, setExpiringLots] = useState<InventoryLotDTO[]>([]);
  const [serials, setSerials] = useState<SerialAssetDTO[]>([]);
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [locations, setLocations] = useState<StorageLocationDTO[]>([]);
  const [query, setQuery] = useState("");
  const [expiringOnly, setExpiringOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Register Lot Modal
  const [lotModal, setLotModal] = useState(false);
  const [lotForm, setLotForm] = useState({
    lotNumber: "",
    batchCode: "",
    productId: "",
    locationId: "",
    quantity: "10",
    manufacturedDate: "",
    expiryDate: "",
    notes: "",
  });

  // Register Serial Modal
  const [serialModal, setSerialModal] = useState(false);
  const [serialForm, setSerialForm] = useState({
    serialNumber: "",
    productId: "",
    locationId: "",
    warrantyStartDate: "",
    warrantyExpiryDate: "",
    notes: "",
  });

  // Service Log Modal
  const [serviceAsset, setServiceAsset] = useState<SerialAssetDTO | null>(null);
  const [serviceEntry, setServiceEntry] = useState("");

  // Edit Lot Modal
  const [editingLot, setEditingLot] = useState<InventoryLotDTO | null>(null);
  const [editLotForm, setEditLotForm] = useState({
    quantity: "",
    expiryDate: "",
    status: "ACTIVE",
    notes: "",
  });

  const handleUpdateLot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLot) return;
    setError(null);
    try {
      await apiFetch(`/api/traceability/lots/${editingLot.id}`, {
        method: "PUT",
        body: JSON.stringify({
          quantity: Number(editLotForm.quantity),
          expiryDate: editLotForm.expiryDate || null,
          status: editLotForm.status,
          notes: editLotForm.notes || null,
        }),
      });
      setEditingLot(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update lot");
    }
  };
  const [serviceStatus, setServiceStatus] = useState<SerialStatus>("IN_STOCK");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = query.trim() ? `?query=${encodeURIComponent(query.trim())}` : "";
      const [lotRes, expRes, serRes, prodRes, locRes] = await Promise.all([
        apiFetch<InventoryLotDTO[]>(
          expiringOnly ? "/api/traceability/lots/expiring?days=30" : `/api/traceability/lots${qs}`
        ),
        apiFetch<InventoryLotDTO[]>("/api/traceability/lots/expiring?days=30"),
        apiFetch<SerialAssetDTO[]>(`/api/traceability/serials${qs}`),
        apiFetch<ProductDTO[]>("/api/products"),
        apiFetch<StorageLocationDTO[]>("/api/warehouses/locations"),
      ]);
      setLots(lotRes.data);
      setExpiringLots(expRes.data);
      setSerials(serRes.data);
      setProducts(prodRes.data);
      setLocations(locRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load traceability records");
    } finally {
      setLoading(false);
    }
  }, [query, expiringOnly]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateLot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch("/api/traceability/lots", {
        method: "POST",
        body: JSON.stringify({
          lotNumber: lotForm.lotNumber,
          batchCode: lotForm.batchCode || null,
          productId: Number(lotForm.productId),
          locationId: lotForm.locationId ? Number(lotForm.locationId) : null,
          quantity: Number(lotForm.quantity),
          manufacturedDate: lotForm.manufacturedDate || null,
          expiryDate: lotForm.expiryDate || null,
          notes: lotForm.notes || null,
        }),
      });
      setLotModal(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to register lot");
    }
  };

  const handleCreateSerial = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch("/api/traceability/serials", {
        method: "POST",
        body: JSON.stringify({
          serialNumber: serialForm.serialNumber,
          productId: Number(serialForm.productId),
          locationId: serialForm.locationId ? Number(serialForm.locationId) : null,
          warrantyStartDate: serialForm.warrantyStartDate || null,
          warrantyExpiryDate: serialForm.warrantyExpiryDate || null,
          notes: serialForm.notes || null,
        }),
      });
      setSerialModal(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to register serial number");
    }
  };

  const handleAddServiceLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!serviceAsset) return;
    setError(null);
    try {
      await apiFetch(`/api/traceability/serials/${serviceAsset.id}/service-log`, {
        method: "POST",
        body: JSON.stringify({
          entry: serviceEntry,
          newStatus: serviceStatus,
        }),
      });
      setServiceAsset(null);
      setServiceEntry("");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to log service entry");
    }
  };

  return (
    <div>
      <PageHeader title="Lot, Expiry & Serial Traceability"
      subtitle="FEFO lot/batch expiration monitoring and serialized asset warranty & inspection history"
      actions={
        canEdit && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setLotForm({
                  lotNumber: "",
                  batchCode: "",
                  productId: products[0] ? String(products[0].id) : "",
                  locationId: locations[0] ? String(locations[0].id) : "",
                  quantity: "10",
                  manufacturedDate: "",
                  expiryDate: "",
                  notes: "",
                });
                setLotModal(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
              <FiPlus className="h-3.5 w-3.5" /> {tText("Register Lot")}
            </button>
            <button
              onClick={() => {
                setSerialForm({
                  serialNumber: "",
                  productId: products[0] ? String(products[0].id) : "",
                  locationId: locations[0] ? String(locations[0].id) : "",
                  warrantyStartDate: "",
                  warrantyExpiryDate: "",
                  notes: "",
                });
                setSerialModal(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <FiPlus className="h-3.5 w-3.5" /> {tText("Register Serial")}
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

      {/* Expiring Soon Alert Banner */}
      {expiringLots.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <FiAlertTriangle className="h-4 w-4 text-amber-600" />
            <span>
              <strong>{expiringLots.length}</strong> active lot(s) expiring within 30 days or already
              expired — prioritize FEFO dispatch or quarantine.
            </span>
          </div>
          <button
            onClick={() => {
              setTab("lots");
              setExpiringOnly((prev) => !prev);
            }}
            className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 font-semibold text-amber-800 hover:bg-amber-100"
          >
            {expiringOnly ? "Show All Lots" : "Filter Expiring Lots"}
          </button>
        </div>
      )}

      {/* Tabs + Search */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3">
        <div className="flex items-center gap-1">
          <button
            onClick={() => setTab("lots")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold ${
              tab === "lots" ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <FiCalendar className="h-3.5 w-3.5" /> Lots & Expiry ({lots.length})
          </button>
          <button
            onClick={() => setTab("serials")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold ${
              tab === "serials"
                ? "bg-indigo-50 text-indigo-700"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <FiCpu className="h-3.5 w-3.5" /> Serial & Assets ({serials.length})
          </button>
        </div>

        <div className="relative min-w-[220px]">
          <FiSearch className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search lot, batch, serial, or product..."
            className="w-full rounded-lg border border-slate-200 py-1.5 pl-8 pr-3 text-xs outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      {/* TAB 1: LOTS */}
      {tab === "lots" && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Lot / Batch</th>
                  <th className="px-4 py-3 font-semibold">Product</th>
                  <th className="px-4 py-3 font-semibold">Bin</th>
                  <th className="px-4 py-3 text-right font-semibold">Qty</th>
                  <th className="px-4 py-3 font-semibold">Expiry Date</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  {canEdit && <th className="px-4 py-3 text-right font-semibold">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                      Loading lots...
                    </td>
                  </tr>
                ) : lots.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                      No lot records found.
                    </td>
                  </tr>
                ) : (
                  lots.map((l) => (
                    <tr key={l.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-mono font-bold text-slate-900">{l.lotNumber}</p>
                        {l.batchCode && (
                          <p className="font-mono text-[11px] text-slate-400">{l.batchCode}</p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-800">{l.productName}</p>
                        <p className="font-mono text-[11px] text-slate-400">{l.productSku}</p>
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-600">
                        {l.locationCode || "—"}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-slate-900">{l.quantity}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-800">{l.expiryDate || "No expiry"}</p>
                        {l.daysUntilExpiry != null && (
                          <p
                            className={`text-[11px] font-semibold ${
                              l.daysUntilExpiry < 0
                                ? "text-rose-600"
                                : l.daysUntilExpiry <= 30
                                  ? "text-amber-600"
                                  : "text-emerald-600"
                            }`}
                          >
                            {l.daysUntilExpiry < 0
                              ? `Expired ${Math.abs(l.daysUntilExpiry)}d ago`
                              : `${l.daysUntilExpiry}d remaining`}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={l.status} />
                      </td>
                      {canEdit && (
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingLot(l);
                              setEditLotForm({
                                quantity: String(l.quantity),
                                expiryDate: l.expiryDate || "",
                                status: l.status,
                                notes: l.notes || "",
                              });
                            }}
                            title="Edit Lot"
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600"
                          >
                            <FiEdit2 className="h-3.5 w-3.5" />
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

      {/* TAB 2: SERIALS */}
      {tab === "serials" && (
        <div className="space-y-3">
          {serials.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-400">
              No serialized assets found.
            </div>
          ) : (
            serials.map((s) => (
              <div
                key={s.id}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-bold text-slate-900">
                        {s.serialNumber}
                      </span>
                      <StatusBadge status={s.status} />
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          s.underWarranty
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {s.underWarranty
                          ? `Warranty until ${s.warrantyExpiryDate}`
                          : "Out of warranty"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      <strong>{s.productName}</strong> ({s.productSku}) • Bin:{" "}
                      <span className="font-mono">{s.locationCode || "Unassigned"}</span>
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setServiceAsset(s);
                      setServiceEntry("");
                      setServiceStatus(s.status);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    <FiTool className="h-3.5 w-3.5" /> Log Inspection / Service
                  </button>
                </div>
                {s.serviceHistory && (
                  <pre className="mt-3 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 font-mono text-[11px] text-slate-600">
                    {s.serviceHistory}
                  </pre>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Register Lot Modal */}
      {lotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Register Inventory Lot</h2>
              <button onClick={() => setLotModal(false)} className="text-slate-400">
                <FiX className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateLot} className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Lot Number *
                </label>
                <input
                  required
                  value={lotForm.lotNumber}
                  onChange={(e) => setLotForm({ ...lotForm, lotNumber: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Batch Code</label>
                <input
                  value={lotForm.batchCode}
                  onChange={(e) => setLotForm({ ...lotForm, batchCode: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div className="col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">Product *</label>
                <select
                  required
                  value={lotForm.productId}
                  onChange={(e) => setLotForm({ ...lotForm, productId: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.sku})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Bin</label>
                <select
                  value={lotForm.locationId}
                  onChange={(e) => setLotForm({ ...lotForm, locationId: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">Unassigned</option>
                  {locations.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.code}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Quantity *</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={lotForm.quantity}
                  onChange={(e) => setLotForm({ ...lotForm, quantity: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Mfg Date</label>
                <input
                  type="date"
                  value={lotForm.manufacturedDate}
                  onChange={(e) => setLotForm({ ...lotForm, manufacturedDate: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Expiry Date
                </label>
                <input
                  type="date"
                  value={lotForm.expiryDate}
                  onChange={(e) => setLotForm({ ...lotForm, expiryDate: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="col-span-2 flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setLotModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
                >
                  Register Lot
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Register Serial Modal */}
      {serialModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Register Serialized Asset</h2>
              <button onClick={() => setSerialModal(false)} className="text-slate-400">
                <FiX className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateSerial} className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Serial Number *
                </label>
                <input
                  required
                  value={serialForm.serialNumber}
                  onChange={(e) => setSerialForm({ ...serialForm, serialNumber: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div className="col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">Product *</label>
                <select
                  required
                  value={serialForm.productId}
                  onChange={(e) => setSerialForm({ ...serialForm, productId: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.sku})
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">Bin</label>
                <select
                  value={serialForm.locationId}
                  onChange={(e) => setSerialForm({ ...serialForm, locationId: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">Unassigned</option>
                  {locations.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.code}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Warranty Start
                </label>
                <input
                  type="date"
                  value={serialForm.warrantyStartDate}
                  onChange={(e) =>
                    setSerialForm({ ...serialForm, warrantyStartDate: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Warranty Expiry
                </label>
                <input
                  type="date"
                  value={serialForm.warrantyExpiryDate}
                  onChange={(e) =>
                    setSerialForm({ ...serialForm, warrantyExpiryDate: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="col-span-2 flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSerialModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
                >
                  Register Serial
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Service / Inspection Log Modal */}
      {serviceAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                Service Log — {serviceAsset.serialNumber}
              </h2>
              <button onClick={() => setServiceAsset(null)} className="text-slate-400">
                <FiX className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAddServiceLog} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">New Status</label>
                <select
                  value={serviceStatus}
                  onChange={(e) => setServiceStatus(e.target.value as SerialStatus)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {(
                    [
                      "IN_STOCK",
                      "RESERVED",
                      "IN_TRANSIT",
                      "ISSUED",
                      "QUARANTINED",
                      "IN_SERVICE",
                      "WRITTEN_OFF",
                    ] as SerialStatus[]
                  ).map((st) => (
                    <option key={st} value={st}>
                      {st.replace(/_/g, " ")}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Inspection / Service Entry *
                </label>
                <textarea
                  required
                  rows={3}
                  value={serviceEntry}
                  onChange={(e) => setServiceEntry(e.target.value)}
                  placeholder="e.g. Replaced battery, passed QA check"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setServiceAsset(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
                >
                  Save Log
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Edit Lot Modal */}
      {editingLot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                Edit Lot — <span className="font-mono">{editingLot.lotNumber}</span>
              </h2>
              <button onClick={() => setEditingLot(null)} className="text-slate-400">
                <FiX className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleUpdateLot} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Quantity</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={editLotForm.quantity}
                    onChange={(e) => setEditLotForm({ ...editLotForm, quantity: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Status</label>
                  <select
                    value={editLotForm.status}
                    onChange={(e) => setEditLotForm({ ...editLotForm, status: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="EXPIRING_SOON">EXPIRING_SOON</option>
                    <option value="EXPIRED">EXPIRED</option>
                    <option value="QUARANTINED">QUARANTINED</option>
                    <option value="DEPLETED">DEPLETED</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Expiry Date</label>
                <input
                  type="date"
                  value={editLotForm.expiryDate}
                  onChange={(e) => setEditLotForm({ ...editLotForm, expiryDate: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Notes</label>
                <textarea
                  rows={2}
                  value={editLotForm.notes}
                  onChange={(e) => setEditLotForm({ ...editLotForm, notes: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingLot(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700"
                >
                  {tText("Cancel")}
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
                >
                  {tText("Save")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
