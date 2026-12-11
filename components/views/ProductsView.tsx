"use client";

import React, { useEffect, useState, useCallback } from "react";
import { FiEdit2, FiPlus, FiPrinter, FiSearch, FiTrash2, FiX } from "react-icons/fi";
import { ConfirmDialog, LabelPrintModal, LabelTarget, PageHeader, useToast } from "@/components/ui";
import { StatusBadge } from "@/components/StatusBadge";
import { useAuth } from "@/components/AuthProvider";
import { apiFetch, formatCurrency } from "@/lib/api";
import { CategoryDTO, ProductDTO, ProductStatus, SupplierDTO } from "@/lib/types";

interface ProductFormState {
  sku: string;
  name: string;
  description: string;
  barcode: string;
  unitPrice: string;
  costPrice: string;
  stockQuantity: string;
  minStockLevel: string;
  reorderPoint: string;
  maxStockLevel: string;
  leadTimeDays: string;
  bundle: boolean;
  unitOfMeasure: string;
  categoryId: string;
  supplierId: string;
  status: ProductStatus;
}

const EMPTY_FORM: ProductFormState = {
  sku: "",
  name: "",
  description: "",
  barcode: "",
  unitPrice: "0",
  costPrice: "0",
  stockQuantity: "0",
  minStockLevel: "5",
  reorderPoint: "",
  maxStockLevel: "",
  leadTimeDays: "7",
  bundle: false,
  unitOfMeasure: "pcs",
  categoryId: "",
  supplierId: "",
  status: "ACTIVE",
};

export function ProductsView() {
  const { hasRole } = useAuth();
  const toast = useToast();
  const isAdmin = hasRole("ADMIN");
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [labelTarget, setLabelTarget] = useState<LabelTarget | null>(null);

  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierDTO[]>([]);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set("query", query.trim());
      if (categoryFilter) params.set("categoryId", categoryFilter);

      const endpoint = lowStockOnly
        ? "/api/products/low-stock"
        : `/api/products${params.toString() ? `?${params.toString()}` : ""}`;

      const [prodRes, catRes, supRes] = await Promise.all([
        apiFetch<ProductDTO[]>(endpoint),
        apiFetch<CategoryDTO[]>("/api/categories"),
        apiFetch<SupplierDTO[]>("/api/suppliers"),
      ]);
      setProducts(prodRes.data);
      setCategories(catRes.data);
      setSuppliers(supRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load products");
    } finally {
      setLoading(false);
    }
  }, [query, categoryFilter, lowStockOnly]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      categoryId: categories[0] ? String(categories[0].id) : "",
      supplierId: suppliers[0] ? String(suppliers[0].id) : "",
    });
    setModalOpen(true);
  };

  const openEdit = (p: ProductDTO) => {
    setEditingId(p.id);
    setForm({
      sku: p.sku,
      name: p.name,
      description: p.description || "",
      barcode: p.barcode || "",
      unitPrice: String(p.unitPrice),
      costPrice: String(p.costPrice),
      stockQuantity: String(p.stockQuantity),
      minStockLevel: String(p.minStockLevel),
      reorderPoint: p.reorderPoint != null ? String(p.reorderPoint) : "",
      maxStockLevel: p.maxStockLevel != null ? String(p.maxStockLevel) : "",
      leadTimeDays: p.leadTimeDays != null ? String(p.leadTimeDays) : "7",
      bundle: Boolean(p.bundle),
      unitOfMeasure: p.unitOfMeasure || "pcs",
      categoryId: p.categoryId ? String(p.categoryId) : "",
      supplierId: p.supplierId ? String(p.supplierId) : "",
      status: p.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        sku: form.sku,
        name: form.name,
        description: form.description || null,
        barcode: form.barcode || null,
        unitPrice: Number(form.unitPrice),
        costPrice: Number(form.costPrice),
        stockQuantity: Number(form.stockQuantity),
        minStockLevel: Number(form.minStockLevel),
        reorderPoint: form.reorderPoint ? Number(form.reorderPoint) : null,
        maxStockLevel: form.maxStockLevel ? Number(form.maxStockLevel) : null,
        leadTimeDays: form.leadTimeDays ? Number(form.leadTimeDays) : 7,
        bundle: form.bundle,
        unitOfMeasure: form.unitOfMeasure,
        categoryId: Number(form.categoryId),
        supplierId: form.supplierId ? Number(form.supplierId) : null,
        status: form.status,
      };
      if (editingId) {
        await apiFetch(`/api/products/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch("/api/products", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save product");
    } finally {
      setSaving(false);
    }
  };

  const handleDiscontinue = (id: number) => {
    setConfirmDeleteId(id);
  };

  const confirmDiscontinue = async () => {
    if (!confirmDeleteId) return;
    try {
      await apiFetch(`/api/products/${confirmDeleteId}`, { method: "DELETE" });
      toast.success("Product discontinued.");
      setConfirmDeleteId(null);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to discontinue product");
    }
  };

  return (
    <div>
      <PageHeader title="Product Catalog"
      subtitle="Unified SKU catalog, pricing, barcode lookup, and real-time stock levels"
      actions={
        isAdmin && (
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700">
            <FiPlus className="h-4 w-4" />
            New Product
          </button>
        )
      }
    />
      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Filters */}
      <div className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="relative min-w-[220px] flex-1">
          <FiSearch className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by SKU, name, or barcode..."
            className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-500"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-indigo-500"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700">
          <input
            type="checkbox"
            checked={lowStockOnly}
            onChange={(e) => setLowStockOnly(e.target.checked)}
            className="rounded border-slate-300 text-indigo-600"
          />
          Low Stock Only
        </label>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3 font-semibold">SKU / Barcode</th>
                <th className="px-4 py-3 font-semibold">Product</th>
                <th className="px-4 py-3 font-semibold">Category</th>
                <th className="px-4 py-3 font-semibold text-right">Price</th>
                <th className="px-4 py-3 font-semibold text-right">Cost</th>
                <th className="px-4 py-3 font-semibold text-right">Stock</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-5 py-8 text-center text-xs text-slate-400">
                    Loading products...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-8 text-center text-xs text-slate-400">
                    No products found.
                  </td>
                </tr>
              ) : (
                products.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3">
                      <p className="font-mono text-xs font-semibold text-slate-800">{p.sku}</p>
                      {p.barcode && (
                        <p className="font-mono text-[11px] text-slate-400">{p.barcode}</p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{p.name}</p>
                      {p.supplierName && (
                        <p className="text-xs text-slate-400">{p.supplierName}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{p.categoryName || "—"}</td>
                    <td className="px-4 py-3 text-right font-medium text-slate-900">
                      {formatCurrency(p.unitPrice)}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-500">
                      {formatCurrency(p.costPrice)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span
                        className={`font-semibold ${
                          p.lowStock ? "text-rose-600" : "text-slate-900"
                        }`}
                      >
                        {p.stockQuantity} {p.unitOfMeasure}
                      </span>
                      <p className="text-[11px] text-slate-400">min {p.minStockLevel}</p>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setLabelTarget({
                              kind: "product",
                              id: p.id,
                              title: p.name,
                              code: p.barcode || p.sku,
                              subtitle: `SKU: ${p.sku}`,
                              meta: `${p.unitOfMeasure} • ${formatCurrency(p.unitPrice)}`,
                            })
                          }
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"
                          title="Print Barcode / ZPL Label"
                        >
                          <FiPrinter className="h-4 w-4" />
                        </button>
                        {isAdmin && (
                          <>
                            <button
                              onClick={() => openEdit(p)}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"
                              title="Edit"
                            >
                              <FiEdit2 className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDiscontinue(p.id)}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                              title="Discontinue"
                            >
                              <FiTrash2 className="h-4 w-4" />
                            </button>
                          </>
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

      {/* Create/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                {editingId ? "Edit Product" : "Create Product"}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <FiX className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">SKU *</label>
                <input
                  required
                  value={form.sku}
                  onChange={(e) => setForm({ ...form, sku: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Barcode</label>
                <input
                  value={form.barcode}
                  onChange={(e) => setForm({ ...form, barcode: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">Name *</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Category *</label>
                <select
                  required
                  value={form.categoryId}
                  onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">Select category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Supplier</label>
                <select
                  value={form.supplierId}
                  onChange={(e) => setForm({ ...form, supplierId: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">None</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Unit Price ($)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={form.unitPrice}
                  onChange={(e) => setForm({ ...form, unitPrice: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Cost Price ($)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={form.costPrice}
                  onChange={(e) => setForm({ ...form, costPrice: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              {!editingId && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Initial Stock
                  </label>
                  <input
                    type="number"
                    value={form.stockQuantity}
                    onChange={(e) => setForm({ ...form, stockQuantity: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              )}
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Min Stock Level
                </label>
                <input
                  type="number"
                  value={form.minStockLevel}
                  onChange={(e) => setForm({ ...form, minStockLevel: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">UOM</label>
                <input
                  value={form.unitOfMeasure}
                  onChange={(e) => setForm({ ...form, unitOfMeasure: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Reorder Point
                </label>
                <input
                  type="number"
                  min={0}
                  placeholder="Optional"
                  value={form.reorderPoint}
                  onChange={(e) => setForm({ ...form, reorderPoint: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Max Stock Level
                </label>
                <input
                  type="number"
                  min={1}
                  placeholder="Optional"
                  value={form.maxStockLevel}
                  onChange={(e) => setForm({ ...form, maxStockLevel: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Lead Time (Days)
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.leadTimeDays}
                  onChange={(e) => setForm({ ...form, leadTimeDays: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex items-center pt-5">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.bundle}
                    onChange={(e) => setForm({ ...form, bundle: e.target.checked })}
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                  />
                  Kit / Bundle Product (BOM)
                </label>
              </div>
              <div className="sm:col-span-2 mt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmDeleteId !== null}
        onClose={() => setConfirmDeleteId(null)}
        onConfirm={confirmDiscontinue}
        title="Discontinue Product"
        message="Are you sure you want to discontinue this SKU? Historical stock transactions will remain intact."
        confirmLabel="Discontinue"
        danger
      />
      <LabelPrintModal target={labelTarget} onClose={() => setLabelTarget(null)} />
    </div>
  );
}
