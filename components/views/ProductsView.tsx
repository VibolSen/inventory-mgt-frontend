"use client";

import React, { useEffect, useState, useCallback } from "react";
import { FiEdit2, FiEye, FiMapPin, FiPackage, FiPlus, FiPrinter, FiSearch, FiTrash2, FiX } from "react-icons/fi";
import { Button, ConfirmDialog, DetailDrawer, LabelPrintModal, LabelTarget, PageHeader, useToast } from "@/components/ui";
import { StatusBadge } from "@/components/StatusBadge";
import { useAuth } from "@/components/AuthProvider";
import { useI18n } from "@/components/I18nProvider";
import { apiFetch, formatCurrency, formatDateTime } from "@/lib/api";
import {
  CategoryDTO,
  InventoryBalanceDTO,
  ProductDTO,
  ProductStatus,
  StockTransactionDTO,
  SupplierDTO,
} from "@/lib/types";

interface ProductFormState {
  sku: string;
  name: string;
  nameKm: string;
  description: string;
  descriptionKm: string;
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
  nameKm: "",
  description: "",
  descriptionKm: "",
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
  const { tText, pickLang } = useI18n();
  const toast = useToast();
  const isAdmin = hasRole("ADMIN");
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [labelTarget, setLabelTarget] = useState<LabelTarget | null>(null);
  const [detailProduct, setDetailProduct] = useState<ProductDTO | null>(null);
  const [detailBalances, setDetailBalances] = useState<InventoryBalanceDTO[]>([]);
  const [detailTxns, setDetailTxns] = useState<StockTransactionDTO[]>([]);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const openDetail = useCallback(async (product: ProductDTO) => {
    setDetailProduct(product);
    setDetailBalances([]);
    setDetailTxns([]);
    setLoadingDetail(true);
    try {
      const [balRes, txRes] = await Promise.all([
        apiFetch<InventoryBalanceDTO[]>(`/api/warehouses/balances?productId=${product.id}`),
        apiFetch<StockTransactionDTO[]>(`/api/stock/transactions?productId=${product.id}`),
      ]);
      setDetailBalances(balRes.data || []);
      setDetailTxns((txRes.data || []).slice(0, 6));
    } catch {
      // keep drawer open with base product info even if secondary queries fail
    } finally {
      setLoadingDetail(false);
    }
  }, []);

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
      nameKm: p.nameKm || "",
      description: p.description || "",
      descriptionKm: p.descriptionKm || "",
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
        nameKm: form.nameKm || null,
        description: form.description || null,
        descriptionKm: form.descriptionKm || null,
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
            {tText("New Product")}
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
                  <tr
                    key={p.id}
                    onClick={() => openDetail(p)}
                    className="cursor-pointer hover:bg-indigo-50/40"
                  >
                    <td className="px-5 py-3">
                      <p className="font-mono text-xs font-semibold text-slate-800">{p.sku}</p>
                      {p.barcode && (
                        <p className="font-mono text-[11px] text-slate-400">{p.barcode}</p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{pickLang(p.name, p.nameKm)}</p>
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
                    <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openDetail(p)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"
                          title={tText("View Details")}
                        >
                          <FiEye className="h-4 w-4" />
                        </button>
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
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Name (EN) *</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Name (ខ្មែរ / KM)
                </label>
                <input
                  placeholder="ឈ្មោះផលិតផលជាភាសាខ្មែរ"
                  value={form.nameKm}
                  onChange={(e) => setForm({ ...form, nameKm: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Description (EN)
                </label>
                <input
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Description (ខ្មែរ / KM)
                </label>
                <input
                  placeholder="ការពិពណ៌នាជាភាសាខ្មែរ"
                  value={form.descriptionKm}
                  onChange={(e) => setForm({ ...form, descriptionKm: e.target.value })}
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

      {/* Product Detail Slide-Over Drawer */}
      <DetailDrawer
        open={detailProduct !== null}
        onClose={() => setDetailProduct(null)}
        title={detailProduct ? pickLang(detailProduct.name, detailProduct.nameKm) : "Product Details"}
        subtitle={
          detailProduct
            ? `SKU: ${detailProduct.sku}${detailProduct.barcode ? ` • Barcode: ${detailProduct.barcode}` : ""}`
            : undefined
        }
        badge={detailProduct ? <StatusBadge status={detailProduct.status} /> : undefined}
        footer={
          detailProduct && (
            <>
              <Button variant="secondary" onClick={() => setDetailProduct(null)}>
                Close
              </Button>
              <Button
                variant="secondary"
                onClick={() =>
                  setLabelTarget({
                    kind: "product",
                    id: detailProduct.id,
                    title: detailProduct.name,
                    code: detailProduct.barcode || detailProduct.sku,
                    subtitle: `SKU: ${detailProduct.sku}`,
                    meta: `${detailProduct.unitOfMeasure} • ${formatCurrency(detailProduct.unitPrice)}`,
                  })
                }
              >
                <FiPrinter className="h-4 w-4" />
                Print Label
              </Button>
              {isAdmin && (
                <Button
                  onClick={() => {
                    const target = detailProduct;
                    setDetailProduct(null);
                    openEdit(target);
                  }}
                >
                  <FiEdit2 className="h-4 w-4" />
                  Edit Product
                </Button>
              )}
            </>
          )
        }
      >
        {detailProduct && (() => {
          const marginAmt = Number(detailProduct.unitPrice) - Number(detailProduct.costPrice);
          const marginPct =
            Number(detailProduct.unitPrice) > 0
              ? (marginAmt / Number(detailProduct.unitPrice)) * 100
              : 0;
          return (
            <div className="space-y-5">
              {/* Description & Metadata */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                {(detailProduct.description || detailProduct.descriptionKm) && (
                  <p className="mb-3 text-xs leading-relaxed text-slate-600">
                    {pickLang(detailProduct.description, detailProduct.descriptionKm)}
                  </p>
                )}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <p className="text-[11px] text-slate-400">Category</p>
                    <p className="font-semibold text-slate-800">{detailProduct.categoryName || "—"}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-400">Supplier</p>
                    <p className="font-semibold text-slate-800">{detailProduct.supplierName || "—"}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-400">Unit / Lead Time</p>
                    <p className="font-semibold text-slate-800">
                      {detailProduct.unitOfMeasure} • {detailProduct.leadTimeDays ?? 7}d lead
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-400">Last Updated</p>
                    <p className="font-semibold text-slate-800">
                      {detailProduct.updatedAt ? formatDateTime(detailProduct.updatedAt) : "—"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Pricing & Margin */}
              <div>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                  {tText("Pricing & Margin")}
                </h3>
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <p className="text-[11px] text-slate-400">Unit Price</p>
                    <p className="mt-0.5 text-base font-bold text-slate-900">
                      {formatCurrency(detailProduct.unitPrice)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <p className="text-[11px] text-slate-400">Cost Price</p>
                    <p className="mt-0.5 text-base font-bold text-slate-700">
                      {formatCurrency(detailProduct.costPrice)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <p className="text-[11px] text-slate-400">Gross Margin</p>
                    <p
                      className={`mt-0.5 text-base font-bold ${
                        marginPct >= 20 ? "text-emerald-600" : "text-amber-600"
                      }`}
                    >
                      {marginPct.toFixed(1)}%
                    </p>
                  </div>
                </div>
              </div>

              {/* Stock & Reorder Policy */}
              <div>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                  {tText("Stock & Reorder Policy")}
                </h3>
                <div className="grid grid-cols-4 gap-2.5 text-center">
                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <p className="text-[11px] text-slate-400">On Hand</p>
                    <p
                      className={`mt-0.5 text-lg font-bold ${
                        detailProduct.lowStock ? "text-rose-600" : "text-slate-900"
                      }`}
                    >
                      {detailProduct.stockQuantity}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <p className="text-[11px] text-slate-400">Min Stock</p>
                    <p className="mt-0.5 text-lg font-bold text-slate-700">
                      {detailProduct.minStockLevel}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <p className="text-[11px] text-slate-400">Reorder Pt</p>
                    <p className="mt-0.5 text-lg font-bold text-indigo-600">
                      {detailProduct.reorderPoint ?? "—"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <p className="text-[11px] text-slate-400">Max Cap</p>
                    <p className="mt-0.5 text-lg font-bold text-slate-700">
                      {detailProduct.maxStockLevel ?? "—"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Multi-Location Bin Stock */}
              <div>
                <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                  <FiMapPin className="h-3.5 w-3.5" />
                  {tText("Multi-Location Bin Stock")}
                </h3>
                {loadingDetail ? (
                  <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
                ) : detailBalances.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-200 px-4 py-3 text-xs text-slate-400">
                    No warehouse bin allocations recorded for this SKU yet.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                    {detailBalances.map((b) => (
                      <div key={b.id} className="flex items-center justify-between px-3.5 py-2.5 text-xs">
                        <div>
                          <p className="font-mono font-semibold text-slate-800">{b.locationCode}</p>
                          <p className="text-[11px] text-slate-400">{b.warehouseName}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-slate-900">
                            {b.availableToPromiseQty} ATP <span className="font-normal text-slate-400">/ {b.onHandQty} on hand</span>
                          </p>
                          {b.reservedQty > 0 && (
                            <p className="text-[11px] text-amber-600">{b.reservedQty} reserved</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent Stock Movements */}
              <div>
                <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
                  <FiPackage className="h-3.5 w-3.5" />
                  {tText("Recent Stock Movements")}
                </h3>
                {loadingDetail ? (
                  <div className="h-20 animate-pulse rounded-xl bg-slate-100" />
                ) : detailTxns.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-200 px-4 py-3 text-xs text-slate-400">
                    No stock movement history recorded yet.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                    {detailTxns.map((tx) => (
                      <div key={tx.id} className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <StatusBadge status={tx.type} />
                            <span className="truncate text-slate-600">{tx.reasonCode || tx.notes || "—"}</span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-slate-400">
                            {tx.createdAt ? formatDateTime(tx.createdAt) : "—"}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p
                            className={`font-mono font-bold ${
                              tx.quantityChanged >= 0 ? "text-emerald-600" : "text-rose-600"
                            }`}
                          >
                            {tx.quantityChanged >= 0 ? `+${tx.quantityChanged}` : tx.quantityChanged}
                          </p>
                          <p className="font-mono text-[10px] text-slate-400">
                            {tx.beforeBalance ?? "—"} → {tx.balanceAfter}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })()}
      </DetailDrawer>
    </div>
  );
}
