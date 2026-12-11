"use client";

import React, { useEffect, useState, useCallback } from "react";
import { FiEdit2, FiMail, FiPhone, FiPlus, FiTrash2, FiX } from "react-icons/fi";
import { PageHeader } from "@/components/ui";
import { useAuth } from "@/components/AuthProvider";
import { useI18n } from "@/components/I18nProvider";
import { apiFetch } from "@/lib/api";
import { SupplierDTO } from "@/lib/types";

const EMPTY_SUPPLIER = {
  name: "",
  nameKm: "",
  contactPerson: "",
  email: "",
  phone: "",
  address: "",
  paymentTerms: "Net 30",
  notes: "",
};

export function SuppliersView() {
  const { hasRole } = useAuth();
  const { tText, pickLang } = useI18n();
  const isAdmin = hasRole("ADMIN");
  const [suppliers, setSuppliers] = useState<SupplierDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_SUPPLIER);

  const loadSuppliers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<SupplierDTO[]>("/api/suppliers");
      setSuppliers(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load suppliers");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSuppliers();
  }, [loadSuppliers]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      if (editingId) {
        await apiFetch(`/api/suppliers/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(form),
        });
      } else {
        await apiFetch("/api/suppliers", {
          method: "POST",
          body: JSON.stringify(form),
        });
      }
      setModalOpen(false);
      await loadSuppliers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save supplier");
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this supplier?")) return;
    try {
      await apiFetch(`/api/suppliers/${id}`, { method: "DELETE" });
      await loadSuppliers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete supplier");
    }
  };

  return (
    <div>
      <PageHeader title="Suppliers"
      subtitle="Manage wholesale vendors, contact details, and payment terms"
      actions={
        isAdmin && (
          <button
            onClick={() => {
              setEditingId(null);
              setForm(EMPTY_SUPPLIER);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700">
            <FiPlus className="h-4 w-4" />
            {tText("New Supplier")}
          </button>
        )
      }
    />
      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {loading ? (
          <p className="text-sm text-slate-400">Loading suppliers...</p>
        ) : (
          suppliers.map((s) => (
            <div
              key={s.id}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {pickLang(s.name, s.nameKm)}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Contact: {s.contactPerson || "—"} • Terms: {s.paymentTerms || "—"}
                  </p>
                </div>
                {isAdmin && (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        setEditingId(s.id);
                        setForm({
                          name: s.name,
                          nameKm: s.nameKm || "",
                          contactPerson: s.contactPerson || "",
                          email: s.email || "",
                          phone: s.phone || "",
                          address: s.address || "",
                          paymentTerms: s.paymentTerms || "",
                          notes: s.notes || "",
                        });
                        setModalOpen(true);
                      }}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600"
                    >
                      <FiEdit2 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(s.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <FiTrash2 className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
              <div className="mt-3 space-y-1 text-xs text-slate-600">
                {s.email && (
                  <p className="flex items-center gap-2">
                    <FiMail className="h-3.5 w-3.5 text-slate-400" /> {s.email}
                  </p>
                )}
                {s.phone && (
                  <p className="flex items-center gap-2">
                    <FiPhone className="h-3.5 w-3.5 text-slate-400" /> {s.phone}
                  </p>
                )}
                {s.address && <p className="text-slate-500">{s.address}</p>}
              </div>
            </div>
          ))
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                {editingId ? "Edit Supplier" : "New Supplier"}
              </h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400">
                <FiX className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                  placeholder="ឈ្មោះអ្នកផ្គត់ផ្គង់"
                  value={form.nameKm}
                  onChange={(e) => setForm({ ...form, nameKm: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Contact Person
                </label>
                <input
                  value={form.contactPerson}
                  onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Payment Terms
                </label>
                <input
                  value={form.paymentTerms}
                  onChange={(e) => setForm({ ...form, paymentTerms: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Phone</label>
                <input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">Address</label>
                <input
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  Save Supplier
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
