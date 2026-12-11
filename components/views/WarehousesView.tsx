"use client";

import React, { useEffect, useState, useCallback } from "react";
import { FiCompass, FiEdit2, FiGrid, FiLayers, FiMapPin, FiPlus, FiPrinter, FiTrash2, FiX } from "react-icons/fi";
import { ConfirmDialog, LabelPrintModal, LabelTarget, PageHeader, useToast } from "@/components/ui";
import { StatusBadge } from "@/components/StatusBadge";
import { useAuth } from "@/components/AuthProvider";
import { useI18n } from "@/components/I18nProvider";
import { apiFetch } from "@/lib/api";
import {
  InventoryBalanceDTO,
  LocationType,
  ProductDTO,
  StorageLocationDTO,
  WarehouseDTO,
} from "@/lib/types";

type TabKey = "locations" | "matrix" | "putaway";

export function WarehousesView() {
  const { hasRole } = useAuth();
  const { tText, pickLang } = useI18n();
  const toast = useToast();
  const isAdmin = hasRole("ADMIN");
  const canManageBins = hasRole("ADMIN", "WAREHOUSE_STAFF");

  const [tab, setTab] = useState<TabKey>("locations");
  const [warehouses, setWarehouses] = useState<WarehouseDTO[]>([]);
  const [locations, setLocations] = useState<StorageLocationDTO[]>([]);
  const [balances, setBalances] = useState<InventoryBalanceDTO[]>([]);
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [selectedWhId, setSelectedWhId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [labelTarget, setLabelTarget] = useState<LabelTarget | null>(null);

  // Modals
  const [whModal, setWhModal] = useState(false);
  const [editingWhId, setEditingWhId] = useState<number | null>(null);
  const [whForm, setWhForm] = useState({
    code: "",
    name: "",
    nameKm: "",
    address: "",
    addressKm: "",
    phone: "",
  });
  const [deleteWhId, setDeleteWhId] = useState<number | null>(null);

  const [locModal, setLocModal] = useState(false);
  const [editingLocId, setEditingLocId] = useState<number | null>(null);
  const [deleteLocId, setDeleteLocId] = useState<number | null>(null);
  const [locForm, setLocForm] = useState({
    warehouseId: "",
    zone: "A",
    aisle: "01",
    shelf: "S1",
    bin: "B1",
    type: "STORAGE" as LocationType,
    maxCapacity: "200",
  });

  const [balModal, setBalModal] = useState(false);
  const [balForm, setBalForm] = useState({
    productId: "",
    locationId: "",
    onHandQty: "0",
    reservedQty: "0",
    inTransitQty: "0",
  });

  // Putaway Finder
  const [putawayProductId, setPutawayProductId] = useState("");
  const [putawayQty, setPutawayQty] = useState("10");
  const [putawayResults, setPutawayResults] = useState<StorageLocationDTO[]>([]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const whQs = selectedWhId ? `?warehouseId=${selectedWhId}` : "";
      const [whRes, locRes, balRes, prodRes] = await Promise.all([
        apiFetch<WarehouseDTO[]>("/api/warehouses"),
        apiFetch<StorageLocationDTO[]>(
          selectedWhId ? `/api/warehouses/${selectedWhId}/locations` : "/api/warehouses/locations"
        ),
        apiFetch<InventoryBalanceDTO[]>(`/api/warehouses/balances${whQs}`),
        apiFetch<ProductDTO[]>("/api/products"),
      ]);
      setWarehouses(whRes.data);
      setLocations(locRes.data);
      setBalances(balRes.data);
      setProducts(prodRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load warehouse data");
    } finally {
      setLoading(false);
    }
  }, [selectedWhId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveWarehouse = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      if (editingWhId) {
        await apiFetch(`/api/warehouses/${editingWhId}`, {
          method: "PUT",
          body: JSON.stringify(whForm),
        });
        toast.success("Warehouse updated.");
      } else {
        await apiFetch("/api/warehouses", {
          method: "POST",
          body: JSON.stringify(whForm),
        });
        toast.success("Warehouse created.");
      }
      setWhModal(false);
      setEditingWhId(null);
      setWhForm({ code: "", name: "", nameKm: "", address: "", addressKm: "", phone: "" });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save warehouse");
    }
  };

  const confirmDeleteWarehouse = async () => {
    if (!deleteWhId) return;
    try {
      await apiFetch(`/api/warehouses/${deleteWhId}`, { method: "DELETE" });
      toast.success("Warehouse deactivated.");
      setDeleteWhId(null);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to deactivate warehouse");
    }
  };

  const handleSaveLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const payload = {
      warehouseId: Number(locForm.warehouseId),
      zone: locForm.zone,
      aisle: locForm.aisle,
      shelf: locForm.shelf,
      bin: locForm.bin,
      type: locForm.type,
      maxCapacity: locForm.maxCapacity ? Number(locForm.maxCapacity) : null,
    };
    try {
      if (editingLocId) {
        await apiFetch(`/api/warehouses/locations/${editingLocId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        toast.success("Storage bin updated.");
      } else {
        await apiFetch("/api/warehouses/locations", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        toast.success("Storage bin created.");
      }
      setLocModal(false);
      setEditingLocId(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save storage bin");
    }
  };

  const confirmDeleteLocation = async () => {
    if (!deleteLocId) return;
    try {
      await apiFetch(`/api/warehouses/locations/${deleteLocId}`, { method: "DELETE" });
      toast.success("Storage bin deactivated.");
      setDeleteLocId(null);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to deactivate bin");
    }
  };

  const handleUpsertBalance = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiFetch("/api/warehouses/balances", {
        method: "POST",
        body: JSON.stringify({
          productId: Number(balForm.productId),
          locationId: Number(balForm.locationId),
          onHandQty: Number(balForm.onHandQty),
          reservedQty: Number(balForm.reservedQty),
          inTransitQty: Number(balForm.inTransitQty),
        }),
      });
      setBalModal(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update stock balance");
    }
  };

  const handleSuggestPutaway = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const qs = new URLSearchParams({ qty: putawayQty || "1" });
      if (putawayProductId) qs.set("productId", putawayProductId);
      const res = await apiFetch<StorageLocationDTO[]>(
        `/api/warehouses/locations/suggest-putaway?${qs.toString()}`
      );
      setPutawayResults(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to suggest putaway bins");
    }
  };

  return (
    <div>
      <PageHeader title="Warehouses & Multi-Location Stock"
      subtitle="Facility hierarchy (zone/aisle/shelf/bin), multi-site stock matrix, and directed putaway"
      actions={
        <div className="flex items-center gap-2">
          {isAdmin && (
            <button
              onClick={() => {
                setEditingWhId(null);
                setWhForm({ code: "", name: "", nameKm: "", address: "", addressKm: "", phone: "" });
                setWhModal(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
              <FiPlus className="h-3.5 w-3.5" /> {tText("New Warehouse")}
            </button>
          )}
          {canManageBins && (
            <button
              onClick={() => {
                setEditingLocId(null);
                setLocForm((prev) => ({
                  ...prev,
                  warehouseId: selectedWhId || (warehouses[0] ? String(warehouses[0].id) : ""),
                }));
                setLocModal(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <FiPlus className="h-3.5 w-3.5" /> {tText("New Bin")}
            </button>
          )}
        </div>
      }
    />
      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Facility Selector + Tabs */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3">
        <div className="flex items-center gap-1">
          <button
            onClick={() => setTab("locations")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
              tab === "locations"
                ? "bg-indigo-50 text-indigo-700"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <FiLayers className="h-3.5 w-3.5" /> Facilities & Bins ({locations.length})
          </button>
          <button
            onClick={() => setTab("matrix")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
              tab === "matrix"
                ? "bg-indigo-50 text-indigo-700"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <FiGrid className="h-3.5 w-3.5" /> Multi-Location Stock ({balances.length})
          </button>
          <button
            onClick={() => setTab("putaway")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
              tab === "putaway"
                ? "bg-indigo-50 text-indigo-700"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <FiCompass className="h-3.5 w-3.5" /> Directed Putaway
          </button>
        </div>

        <select
          value={selectedWhId}
          onChange={(e) => setSelectedWhId(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
        >
          <option value="">All Facilities ({warehouses.length})</option>
          {warehouses.map((w) => (
            <option key={w.id} value={w.id}>
              {w.code} — {w.name}
            </option>
          ))}
        </select>
      </div>

      {/* TAB 1: Warehouses & Storage Locations */}
      {tab === "locations" && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {warehouses.map((w) => (
              <div
                key={w.id}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-indigo-600">{w.code}</span>
                  <div className="flex items-center gap-1.5">
                    <StatusBadge status={w.active ? "ACTIVE" : "INACTIVE"} />
                    {isAdmin && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingWhId(w.id);
                            setWhForm({
                              code: w.code,
                              name: w.name,
                              nameKm: w.nameKm || "",
                              address: w.address || "",
                              addressKm: w.addressKm || "",
                              phone: w.phone || "",
                            });
                            setWhModal(true);
                          }}
                          title="Edit Warehouse"
                          className="rounded-lg p-1 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600"
                        >
                          <FiEdit2 className="h-3.5 w-3.5" />
                        </button>
                        {w.active && (
                          <button
                            type="button"
                            onClick={() => setDeleteWhId(w.id)}
                            title="Deactivate Warehouse"
                            className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <FiTrash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
                <h3 className="mt-1 text-sm font-bold text-slate-900">
                  {pickLang(w.name, w.nameKm)}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {pickLang(w.address, w.addressKm) || "No address"}
                </p>
                <p className="mt-2 text-xs font-medium text-slate-600">
                  <FiMapPin className="mr-1 inline h-3.5 w-3.5 text-slate-400" />
                  {w.locationCount} storage bins configured
                </p>
              </div>
            ))}
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Bin Barcode / Code</th>
                    <th className="px-4 py-3 font-semibold">Facility</th>
                    <th className="px-4 py-3 font-semibold">Zone / Aisle / Shelf / Bin</th>
                    <th className="px-4 py-3 font-semibold">Type</th>
                    <th className="px-4 py-3 text-right font-semibold">Occupancy / Cap</th>
                    <th className="px-4 py-3 text-right font-semibold">Label</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                        Loading locations...
                      </td>
                    </tr>
                  ) : (
                    locations.map((loc) => (
                      <tr key={loc.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 font-mono font-bold text-slate-900">{loc.code}</td>
                        <td className="px-4 py-3 text-slate-600">{loc.warehouseName}</td>
                        <td className="px-4 py-3 text-slate-600">
                          {[loc.zone, loc.aisle, loc.shelf, loc.bin].filter(Boolean).join(" / ") ||
                            "—"}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={loc.type} />
                        </td>
                        <td className="px-4 py-3 text-right font-medium text-slate-700">
                          {loc.currentOccupancy} / {loc.maxCapacity ?? "∞"}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                setLabelTarget({
                                  kind: "location",
                                  id: loc.id,
                                  title: loc.warehouseName || "Warehouse Bin",
                                  code: loc.code,
                                  subtitle: [loc.zone, loc.aisle, loc.shelf, loc.bin]
                                    .filter(Boolean)
                                    .join(" / "),
                                  meta: `Type: ${loc.type}`,
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                              title="Print Bin QR / ZPL Label"
                            >
                              <FiPrinter className="h-3.5 w-3.5" />
                              {tText("Label")}
                            </button>
                            {canManageBins && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingLocId(loc.id);
                                  setLocForm({
                                    warehouseId: String(loc.warehouseId),
                                    zone: loc.zone || "",
                                    aisle: loc.aisle || "",
                                    shelf: loc.shelf || "",
                                    bin: loc.bin || "",
                                    type: loc.type,
                                    maxCapacity: loc.maxCapacity != null ? String(loc.maxCapacity) : "",
                                  });
                                  setLocModal(true);
                                }}
                                title="Edit Storage Bin"
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600"
                              >
                                <FiEdit2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => setDeleteLocId(loc.id)}
                                title="Deactivate Storage Bin"
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              >
                                <FiTrash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Multi-Location Stock Matrix */}
      {tab === "matrix" && (
        <div className="space-y-4">
          {canManageBins && (
            <div className="flex justify-end">
              <button
                onClick={() => {
                  setBalForm({
                    productId: products[0] ? String(products[0].id) : "",
                    locationId: locations[0] ? String(locations[0].id) : "",
                    onHandQty: "10",
                    reservedQty: "0",
                    inTransitQty: "0",
                  });
                  setBalModal(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <FiPlus className="h-3.5 w-3.5" /> Assign / Update Bin Balance
              </button>
            </div>
          )}

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Product</th>
                    <th className="px-4 py-3 font-semibold">Facility & Bin</th>
                    <th className="px-4 py-3 font-semibold">Type</th>
                    <th className="px-4 py-3 text-right font-semibold">On Hand</th>
                    <th className="px-4 py-3 text-right font-semibold">Reserved</th>
                    <th className="px-4 py-3 text-right font-semibold">In Transit</th>
                    <th className="px-4 py-3 text-right font-semibold">Available (ATP)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {balances.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                        No multi-location stock balances recorded yet.
                      </td>
                    </tr>
                  ) : (
                    balances.map((b) => (
                      <tr key={b.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-900">{b.productName}</p>
                          <p className="font-mono text-[11px] text-slate-400">{b.productSku}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-mono font-semibold text-slate-800">{b.locationCode}</p>
                          <p className="text-[11px] text-slate-400">{b.warehouseName}</p>
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={b.locationType} />
                        </td>
                        <td className="px-4 py-3 text-right font-bold text-slate-900">
                          {b.onHandQty}
                        </td>
                        <td className="px-4 py-3 text-right text-amber-600">{b.reservedQty}</td>
                        <td className="px-4 py-3 text-right text-sky-600">{b.inTransitQty}</td>
                        <td className="px-4 py-3 text-right font-bold text-emerald-600">
                          {b.availableToPromiseQty}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Directed Putaway Finder */}
      {tab === "putaway" && (
        <div className="space-y-4">
          <form
            onSubmit={handleSuggestPutaway}
            className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4"
          >
            <div className="min-w-[220px] flex-1">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Product</label>
              <select
                value={putawayProductId}
                onChange={(e) => setPutawayProductId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="">Any Product</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.sku})
                  </option>
                ))}
              </select>
            </div>
            <div className="w-32">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Incoming Qty
              </label>
              <input
                type="number"
                min="1"
                value={putawayQty}
                onChange={(e) => setPutawayQty(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Find Optimal Bins
            </button>
          </form>

          {putawayResults.length > 0 && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {putawayResults.map((bin, idx) => (
                <div
                  key={bin.id}
                  className="flex items-center justify-between rounded-xl border border-indigo-100 bg-white p-4 shadow-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white">
                        #{idx + 1}
                      </span>
                      <span className="font-mono text-sm font-bold text-slate-900">{bin.code}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {bin.warehouseName} • Zone {bin.zone || "—"} / Aisle {bin.aisle || "—"} /
                      Shelf {bin.shelf || "—"} / Bin {bin.bin || "—"}
                    </p>
                  </div>
                  <div className="text-right text-xs">
                    <p className="font-semibold text-emerald-600">
                      {bin.maxCapacity != null
                        ? `${bin.maxCapacity - bin.currentOccupancy} free`
                        : "Unlimited"}
                    </p>
                    <p className="text-slate-400">
                      {bin.currentOccupancy} / {bin.maxCapacity ?? "∞"} used
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Warehouse Modal */}
      {whModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                {editingWhId ? "Edit Warehouse / Facility" : "New Warehouse / Facility"}
              </h2>
              <button
                onClick={() => {
                  setWhModal(false);
                  setEditingWhId(null);
                }}
                className="text-slate-400"
              >
                <FiX className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveWarehouse} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Code *</label>
                <input
                  required
                  placeholder="e.g. WH-EAST"
                  value={whForm.code}
                  onChange={(e) => setWhForm({ ...whForm, code: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Name (EN) *</label>
                  <input
                    required
                    value={whForm.name}
                    onChange={(e) => setWhForm({ ...whForm, name: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Name (ខ្មែរ / KM)
                  </label>
                  <input
                    placeholder="ឈ្មោះឃ្លាំង"
                    value={whForm.nameKm}
                    onChange={(e) => setWhForm({ ...whForm, nameKm: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Address (EN)</label>
                  <input
                    value={whForm.address}
                    onChange={(e) => setWhForm({ ...whForm, address: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Address (ខ្មែរ / KM)
                  </label>
                  <input
                    placeholder="អាសយដ្ឋានឃ្លាំង"
                    value={whForm.addressKm}
                    onChange={(e) => setWhForm({ ...whForm, addressKm: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setWhModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
                >
                  {editingWhId ? tText("Save") : tText("Create")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create / Edit Location Modal */}
      {locModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                {editingLocId ? "Edit Storage Bin" : "New Storage Bin"}
              </h2>
              <button
                onClick={() => {
                  setLocModal(false);
                  setEditingLocId(null);
                }}
                className="text-slate-400"
              >
                <FiX className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveLocation} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Warehouse *
                </label>
                <select
                  required
                  value={locForm.warehouseId}
                  onChange={(e) => setLocForm({ ...locForm, warehouseId: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {warehouses.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.code} — {w.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {(["zone", "aisle", "shelf", "bin"] as const).map((field) => (
                  <div key={field}>
                    <label className="mb-1 block text-xs font-semibold capitalize text-slate-700">
                      {field}
                    </label>
                    <input
                      value={locForm[field]}
                      onChange={(e) => setLocForm({ ...locForm, [field]: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                    />
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Type</label>
                  <select
                    value={locForm.type}
                    onChange={(e) =>
                      setLocForm({ ...locForm, type: e.target.value as LocationType })
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="STORAGE">STORAGE</option>
                    <option value="RECEIVING">RECEIVING</option>
                    <option value="QUARANTINE">QUARANTINE</option>
                    <option value="SHIPPING">SHIPPING</option>
                    <option value="RETAIL">RETAIL</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Max Capacity
                  </label>
                  <input
                    type="number"
                    value={locForm.maxCapacity}
                    onChange={(e) => setLocForm({ ...locForm, maxCapacity: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setLocModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
                >
                  {editingLocId ? tText("Save") : tText("Create Bin")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Upsert Balance Modal */}
      {balModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Assign / Update Bin Balance</h2>
              <button onClick={() => setBalModal(false)} className="text-slate-400">
                <FiX className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleUpsertBalance} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Product *</label>
                <select
                  required
                  value={balForm.productId}
                  onChange={(e) => setBalForm({ ...balForm, productId: e.target.value })}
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
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Storage Bin *
                </label>
                <select
                  required
                  value={balForm.locationId}
                  onChange={(e) => setBalForm({ ...balForm, locationId: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {locations.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.code} ({l.type})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">On Hand</label>
                  <input
                    type="number"
                    min="0"
                    value={balForm.onHandQty}
                    onChange={(e) => setBalForm({ ...balForm, onHandQty: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Reserved</label>
                  <input
                    type="number"
                    min="0"
                    value={balForm.reservedQty}
                    onChange={(e) => setBalForm({ ...balForm, reservedQty: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    In Transit
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={balForm.inTransitQty}
                    onChange={(e) => setBalForm({ ...balForm, inTransitQty: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setBalModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
                >
                  Save Balance
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <LabelPrintModal target={labelTarget} onClose={() => setLabelTarget(null)} />

      <ConfirmDialog
        open={deleteWhId !== null}
        onClose={() => setDeleteWhId(null)}
        onConfirm={confirmDeleteWarehouse}
        title="Deactivate Warehouse"
        message="Deactivate this warehouse? Existing stock history will remain intact."
        confirmLabel="Confirm"
        danger
      />

      <ConfirmDialog
        open={deleteLocId !== null}
        onClose={() => setDeleteLocId(null)}
        onConfirm={confirmDeleteLocation}
        title="Deactivate Storage Bin"
        message="Deactivate this storage bin? Historical balances remain preserved."
        confirmLabel="Confirm"
        danger
      />
    </div>
  );
}
