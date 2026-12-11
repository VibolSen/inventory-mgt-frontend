"use client";

import React, { useEffect, useState, useCallback } from "react";
import { FiEdit2, FiPlus, FiTrash2, FiX } from "react-icons/fi";
import { PageHeader } from "@/components/ui";
import { useAuth } from "@/components/AuthProvider";
import { useI18n } from "@/components/I18nProvider";
import { apiFetch } from "@/lib/api";
import { CategoryDTO } from "@/lib/types";

export function CategoriesView() {
  const { hasRole } = useAuth();
  const { tText, pickLang } = useI18n();
  const isAdmin = hasRole("ADMIN");
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryDTO | null>(null);
  const [name, setName] = useState("");
  const [nameKm, setNameKm] = useState("");
  const [description, setDescription] = useState("");
  const [descriptionKm, setDescriptionKm] = useState("");

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<CategoryDTO[]>("/api/categories");
      setCategories(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load categories");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const payload = {
        name,
        nameKm: nameKm || null,
        description,
        descriptionKm: descriptionKm || null,
      };
      if (editing) {
        await apiFetch(`/api/categories/${editing.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch("/api/categories", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
      setModalOpen(false);
      await loadCategories();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save category");
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this category?")) return;
    try {
      await apiFetch(`/api/categories/${id}`, { method: "DELETE" });
      await loadCategories();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete category");
    }
  };

  return (
    <div>
      <PageHeader title="Categories"
      subtitle="Organize your product catalog into structured inventory categories"
      actions={
        isAdmin && (
          <button
            onClick={() => {
              setEditing(null);
              setName("");
              setNameKm("");
              setDescription("");
              setDescriptionKm("");
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700">
            <FiPlus className="h-4 w-4" />
            {tText("New Category")}
          </button>
        )
      }
    />
      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {loading ? (
          <p className="text-sm text-slate-400">Loading categories...</p>
        ) : (
          categories.map((cat) => (
            <div
              key={cat.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {pickLang(cat.name, cat.nameKm)}
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  {pickLang(cat.description, cat.descriptionKm) || "No description provided."}
                </p>
              </div>
              {isAdmin && (
                <div className="mt-4 flex justify-end gap-2 border-t border-slate-100 pt-3">
                  <button
                    onClick={() => {
                      setEditing(cat);
                      setName(cat.name);
                      setNameKm(cat.nameKm || "");
                      setDescription(cat.description || "");
                      setDescriptionKm(cat.descriptionKm || "");
                      setModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    <FiEdit2 className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button
                    onClick={() => handleDelete(cat.id)}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-700"
                  >
                    <FiTrash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                {editing ? "Edit Category" : "New Category"}
              </h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400">
                <FiX className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Name (EN) *</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Name (ខ្មែរ / KM)
                  </label>
                  <input
                    placeholder="ឈ្មោះប្រភេទទំនិញ"
                    value={nameKm}
                    onChange={(e) => setNameKm(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Description (EN)
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Description (ខ្មែរ / KM)
                </label>
                <textarea
                  rows={2}
                  placeholder="ការពិពណ៌នាជាភាសាខ្មែរ"
                  value={descriptionKm}
                  onChange={(e) => setDescriptionKm(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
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
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
