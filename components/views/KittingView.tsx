"use client";

import React, { useCallback, useEffect, useState } from "react";
import { FiLayers, FiMinusCircle, FiPlus, FiPlusCircle, FiTrash2 } from "react-icons/fi";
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
import { apiFetch } from "@/lib/api";
import { BundleSummaryDTO, ProductDTO, StorageLocationDTO } from "@/lib/types";

export function KittingView() {
  const { hasRole } = useAuth();
  const toast = useToast();

  const canManageBom = hasRole("ADMIN", "MANAGER");
  const canOperateKit = hasRole("ADMIN", "MANAGER", "WAREHOUSE_STAFF");

  const [bundles, setBundles] = useState<BundleSummaryDTO[]>([]);
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [locations, setLocations] = useState<StorageLocationDTO[]>([]);
  const [loading, setLoading] = useState(true);

  // Add BOM Component Modal
  const [bomModalOpen, setBomModalOpen] = useState(false);
  const [bomForm, setBomForm] = useState({
    parentProductId: "",
    componentProductId: "",
    quantityRequired: "1",
    notes: "",
  });
  const [savingBom, setSavingBom] = useState(false);

  // Assemble / Disassemble Modal
  const [opModal, setOpModal] = useState<{
    open: boolean;
    mode: "assemble" | "disassemble";
    bundle: BundleSummaryDTO | null;
  }>({ open: false, mode: "assemble", bundle: null });
  const [opForm, setOpForm] = useState({
    quantity: "1",
    locationId: "",
    notes: "",
  });
  const [submittingOp, setSubmittingOp] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [bRes, pRes, lRes] = await Promise.all([
        apiFetch<BundleSummaryDTO[]>("/api/bom/bundles"),
        apiFetch<ProductDTO[]>("/api/products"),
        apiFetch<StorageLocationDTO[]>("/api/warehouses/locations"),
      ]);
      setBundles(bRes.data);
      setProducts(pRes.data);
      setLocations(lRes.data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load BOM & kitting data");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveBom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (bomForm.parentProductId === bomForm.componentProductId) {
      toast.error("Parent bundle and component product must be different.");
      return;
    }
    setSavingBom(true);
    try {
      await apiFetch("/api/bom", {
        method: "POST",
        body: JSON.stringify({
          parentProductId: Number(bomForm.parentProductId),
          componentProductId: Number(bomForm.componentProductId),
          quantityRequired: Number(bomForm.quantityRequired),
          notes: bomForm.notes || null,
        }),
      });
      toast.success("BOM component saved.");
      setBomModalOpen(false);
      setBomForm({ parentProductId: "", componentProductId: "", quantityRequired: "1", notes: "" });
      loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save BOM item");
    } finally {
      setSavingBom(false);
    }
  };

  const handleDeleteBomItem = async (id: number) => {
    try {
      await apiFetch(`/api/bom/${id}`, { method: "DELETE" });
      toast.success("BOM component removed.");
      loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to remove BOM item");
    }
  };

  const openOpModal = (mode: "assemble" | "disassemble", bundle: BundleSummaryDTO) => {
    setOpForm({ quantity: "1", locationId: "", notes: "" });
    setOpModal({ open: true, mode, bundle });
  };

  const handleKitOperation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!opModal.bundle) return;
    setSubmittingOp(true);
    try {
      await apiFetch(`/api/bom/${opModal.bundle.parentProductId}/${opModal.mode}`, {
        method: "POST",
        body: JSON.stringify({
          quantity: Number(opForm.quantity),
          locationId: opForm.locationId ? Number(opForm.locationId) : null,
          notes: opForm.notes || null,
        }),
      });
      toast.success(
        opModal.mode === "assemble"
          ? `Assembled ${opForm.quantity}x ${opModal.bundle.parentSku}.`
          : `Disassembled ${opForm.quantity}x ${opModal.bundle.parentSku}.`
      );
      setOpModal({ open: false, mode: "assemble", bundle: null });
      loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : `Failed to ${opModal.mode} kit`);
    } finally {
      setSubmittingOp(false);
    }
  };

  const totalBundles = bundles.length;
  const totalKitStock = bundles.reduce((s, b) => s + (b.currentBundleStock || 0), 0);
  const totalBuildable = bundles.reduce((s, b) => s + (b.buildableQuantity || 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kitting & Bill of Materials (BOM)"
        subtitle="Define multi-component product bundles, track real-time buildable kit capacity, and assemble or disassemble kits with automatic component stock deduction."
        actions={
          canManageBom ? (
            <Button onClick={() => setBomModalOpen(true)}>
              <FiPlus className="h-4 w-4" />
              Add BOM Component
            </Button>
          ) : undefined
        }
      />

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <div className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Configured Bundles
          </div>
          <div className="mt-1 text-2xl font-bold text-slate-900">{totalBundles}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-medium uppercase tracking-wider text-indigo-600">
            Assembled Kits On Hand
          </div>
          <div className="mt-1 text-2xl font-bold text-indigo-700">{totalKitStock}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-medium uppercase tracking-wider text-emerald-600">
            Buildable From Component Stock
          </div>
          <div className="mt-1 text-2xl font-bold text-emerald-700">{totalBuildable}</div>
        </Card>
      </div>

      {/* Bundle Cards */}
      {loading ? (
        <Card>
          <TableSkeleton rows={4} cols={5} />
        </Card>
      ) : bundles.length === 0 ? (
        <Card>
          <EmptyState
            icon={FiLayers}
            title="No product bundles configured"
            description="Link component SKUs to a parent product to define a Bill of Materials (BOM) and enable kit assembly."
            action={
              canManageBom ? (
                <Button onClick={() => setBomModalOpen(true)}>
                  <FiPlus className="h-4 w-4" />
                  Add BOM Component
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {bundles.map((bundle) => (
            <Card key={bundle.parentProductId} className="overflow-hidden">
              <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-xs font-semibold text-indigo-700">
                      {bundle.parentSku}
                    </span>
                    <h3 className="text-base font-semibold text-slate-900">{bundle.parentName}</h3>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-4 text-xs text-slate-600">
                    <span>
                      Assembled Stock:{" "}
                      <strong className="text-slate-900">{bundle.currentBundleStock}</strong>
                    </span>
                    <span>
                      Max Buildable Now:{" "}
                      <strong className="text-emerald-700">{bundle.buildableQuantity}</strong>
                    </span>
                    <span>Components: {bundle.components.length}</span>
                  </div>
                </div>
                {canOperateKit && (
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      variant="primary"
                      disabled={bundle.buildableQuantity <= 0}
                      onClick={() => openOpModal("assemble", bundle)}
                    >
                      <FiPlusCircle className="h-3.5 w-3.5" />
                      Assemble Kits
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={bundle.currentBundleStock <= 0}
                      onClick={() => openOpModal("disassemble", bundle)}
                    >
                      <FiMinusCircle className="h-3.5 w-3.5" />
                      Disassemble
                    </Button>
                  </div>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-100 text-sm">
                  <thead className="bg-white text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-2.5">Component SKU</th>
                      <th className="px-5 py-2.5">Component Name</th>
                      <th className="px-5 py-2.5 text-right">Qty / Kit</th>
                      <th className="px-5 py-2.5 text-right">Available Stock</th>
                      <th className="px-5 py-2.5 text-right">Supports Kits</th>
                      {canManageBom && <th className="px-5 py-2.5 text-right">Remove</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {bundle.components.map((comp) => (
                      <tr key={comp.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3 font-mono text-xs text-slate-600">
                          {comp.componentSku}
                        </td>
                        <td className="px-5 py-3 font-medium text-slate-900">
                          {comp.componentName}
                          {comp.notes && (
                            <div className="text-xs font-normal text-slate-500">{comp.notes}</div>
                          )}
                        </td>
                        <td className="px-5 py-3 text-right font-semibold text-slate-900">
                          {comp.quantityRequired}
                        </td>
                        <td className="px-5 py-3 text-right text-slate-700">
                          {comp.componentAvailableStock}
                        </td>
                        <td className="px-5 py-3 text-right font-semibold text-emerald-700">
                          {comp.maxKitsFromComponent}
                        </td>
                        {canManageBom && (
                          <td className="px-5 py-3 text-right">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDeleteBomItem(comp.id)}
                              aria-label="Remove BOM component"
                            >
                              <FiTrash2 className="h-4 w-4 text-rose-500" />
                            </Button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Add BOM Component Modal */}
      <Modal
        open={bomModalOpen}
        onClose={() => setBomModalOpen(false)}
        title="Add / Update BOM Component"
        subtitle="Associates a constituent component SKU with a parent bundle product."
      >
        <form onSubmit={handleSaveBom} className="space-y-4">
          <Select
            label="Parent Bundle Product"
            required
            value={bomForm.parentProductId}
            onChange={(e) => setBomForm((f) => ({ ...f, parentProductId: e.target.value }))}
          >
            <option value="">Select parent bundle SKU...</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.sku} — {p.name}
              </option>
            ))}
          </Select>

          <Select
            label="Component Product"
            required
            value={bomForm.componentProductId}
            onChange={(e) => setBomForm((f) => ({ ...f, componentProductId: e.target.value }))}
          >
            <option value="">Select component SKU...</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.sku} — {p.name} (Stock: {p.stockQuantity})
              </option>
            ))}
          </Select>

          <Input
            label="Quantity Required per Kit"
            type="number"
            min={1}
            required
            value={bomForm.quantityRequired}
            onChange={(e) => setBomForm((f) => ({ ...f, quantityRequired: e.target.value }))}
          />

          <Textarea
            label="Notes (optional)"
            rows={2}
            placeholder="Assembly instruction or packaging note..."
            value={bomForm.notes}
            onChange={(e) => setBomForm((f) => ({ ...f, notes: e.target.value }))}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setBomModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={savingBom}>
              Save BOM Component
            </Button>
          </div>
        </form>
      </Modal>

      {/* Assemble / Disassemble Modal */}
      <Modal
        open={opModal.open}
        onClose={() => setOpModal({ open: false, mode: "assemble", bundle: null })}
        title={
          opModal.mode === "assemble"
            ? `Assemble ${opModal.bundle?.parentSku ?? ""}`
            : `Disassemble ${opModal.bundle?.parentSku ?? ""}`
        }
        subtitle={
          opModal.mode === "assemble"
            ? `Deducts component stock and adds assembled kits (max buildable: ${opModal.bundle?.buildableQuantity ?? 0}).`
            : `Deducts assembled kits and restores constituent component stock (on hand: ${opModal.bundle?.currentBundleStock ?? 0}).`
        }
      >
        <form onSubmit={handleKitOperation} className="space-y-4">
          <Input
            label="Number of Kits"
            type="number"
            min={1}
            max={
              opModal.mode === "assemble"
                ? opModal.bundle?.buildableQuantity || 1
                : opModal.bundle?.currentBundleStock || 1
            }
            required
            value={opForm.quantity}
            onChange={(e) => setOpForm((f) => ({ ...f, quantity: e.target.value }))}
          />

          <Select
            label="Warehouse Bin (optional)"
            value={opForm.locationId}
            onChange={(e) => setOpForm((f) => ({ ...f, locationId: e.target.value }))}
          >
            <option value="">Global product stock only</option>
            {locations.map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.warehouseName} — {loc.code}
              </option>
            ))}
          </Select>

          <Textarea
            label="Notes (optional)"
            rows={2}
            placeholder="Work order or batch reference..."
            value={opForm.notes}
            onChange={(e) => setOpForm((f) => ({ ...f, notes: e.target.value }))}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setOpModal({ open: false, mode: "assemble", bundle: null })}
            >
              Cancel
            </Button>
            <Button type="submit" loading={submittingOp}>
              {opModal.mode === "assemble" ? "Assemble Kits" : "Disassemble Kits"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
