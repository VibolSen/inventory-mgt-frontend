"use client";

import React, { useEffect, useState, useCallback } from "react";
import { FiAlertOctagon, FiCheckCircle, FiPlus, FiSend, FiSlash } from "react-icons/fi";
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
import { apiFetch, formatCurrency, formatDateTime } from "@/lib/api";
import { ProductDTO, ReturnToVendorDTO, RtvStatus, SupplierDTO } from "@/lib/types";

export function RtvView() {
  const { hasRole } = useAuth();
  const toast = useToast();
  const canCreateOrShip = hasRole("ADMIN", "WAREHOUSE_STAFF");
  const canApproveOrResolve = hasRole("ADMIN", "MANAGER");

  const [records, setRecords] = useState<ReturnToVendorDTO[]>([]);
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierDTO[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    productId: "",
    supplierId: "",
    quantity: "1",
    reason: "",
    notes: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const qs = statusFilter ? `?status=${statusFilter}` : "";
      const [rtvRes, prodRes, supRes] = await Promise.all([
        apiFetch<ReturnToVendorDTO[]>(`/api/rtv${qs}`),
        apiFetch<ProductDTO[]>("/api/products"),
        apiFetch<SupplierDTO[]>("/api/suppliers"),
      ]);
      setRecords(rtvRes.data);
      setProducts(prodRes.data);
      setSuppliers(supRes.data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load quarantine & RTV records");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiFetch("/api/rtv", {
        method: "POST",
        body: JSON.stringify({
          productId: Number(form.productId),
          supplierId: Number(form.supplierId),
          quantity: Number(form.quantity),
          reason: form.reason,
          notes: form.notes || null,
        }),
      });
      toast.success("Damaged items routed to Quarantine and RTV created");
      setCreateOpen(false);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create RTV");
    } finally {
      setSubmitting(false);
    }
  };

  const runAction = async (id: number, action: "authorize" | "ship" | "credit" | "write-off") => {
    try {
      const res = await apiFetch<ReturnToVendorDTO>(`/api/rtv/${id}/${action}`, {
        method: "POST",
        body: JSON.stringify({}),
      });
      toast.success(res.message || `RTV ${action} completed`);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : `Failed to ${action} RTV`);
    }
  };

  return (
    <div>
      <PageHeader
        title="Damaged Goods Quarantine & RTV"
        subtitle="Triage damaged inbound stock, authorize Return-to-Vendor (RMA), track vendor credits, or execute write-offs"
        actions={
          canCreateOrShip && (
            <Button
              onClick={() => {
                setForm({
                  productId: products[0] ? String(products[0].id) : "",
                  supplierId: suppliers[0] ? String(suppliers[0].id) : "",
                  quantity: "1",
                  reason: "",
                  notes: "",
                });
                setCreateOpen(true);
              }}
            >
              <FiPlus className="h-4 w-4" /> Quarantine / New RTV
            </Button>
          )
        }
      />

      <div className="mb-4 max-w-xs">
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All RTV Statuses</option>
          {(
            [
              "QUARANTINED",
              "RTV_AUTHORIZED",
              "SHIPPED_TO_VENDOR",
              "CREDITED",
              "WRITTEN_OFF",
            ] as RtvStatus[]
          ).map((st) => (
            <option key={st} value={st}>
              {st.replace(/_/g, " ")}
            </option>
          ))}
        </Select>
      </div>

      {loading ? (
        <TableSkeleton rows={4} cols={6} />
      ) : records.length === 0 ? (
        <EmptyState
          icon={FiAlertOctagon}
          title="No quarantine or RTV records"
          description="Damaged units reported during shipment check-in are automatically quarantined here."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">RTV # / RMA</th>
                  <th className="px-4 py-3 font-semibold">Product & Supplier</th>
                  <th className="px-4 py-3 font-semibold">Quarantine Bin</th>
                  <th className="px-4 py-3 text-right font-semibold">Qty / Value</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Triage Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-mono font-bold text-slate-900">{r.rtvNumber}</p>
                      {r.vendorRmaNumber && (
                        <p className="font-mono text-[11px] text-indigo-600">
                          RMA: {r.vendorRmaNumber}
                        </p>
                      )}
                      <p className="text-[11px] text-slate-400">{formatDateTime(r.createdAt)}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{r.productName}</p>
                      <p className="text-[11px] text-slate-500">
                        {r.supplierName}
                        {r.shipmentNumber ? ` • ${r.shipmentNumber}` : ""}
                      </p>
                      {r.reason && <p className="text-[11px] text-rose-600">{r.reason}</p>}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-600">
                      {r.quarantineLocationCode || "—"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <p className="font-bold text-slate-900">{r.quantity} units</p>
                      <p className="text-slate-500">{formatCurrency(r.totalValue)}</p>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        {canApproveOrResolve && r.status === "QUARANTINED" && (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => runAction(r.id, "authorize")}
                          >
                            Authorize RMA
                          </Button>
                        )}
                        {canCreateOrShip &&
                          (r.status === "QUARANTINED" || r.status === "RTV_AUTHORIZED") && (
                            <Button
                              size="sm"
                              variant="primary"
                              onClick={() => runAction(r.id, "ship")}
                            >
                              <FiSend className="h-3 w-3" /> Ship
                            </Button>
                          )}
                        {canApproveOrResolve &&
                          r.status !== "CREDITED" &&
                          r.status !== "WRITTEN_OFF" && (
                            <>
                              <Button
                                size="sm"
                                variant="success"
                                onClick={() => runAction(r.id, "credit")}
                              >
                                <FiCheckCircle className="h-3 w-3" /> Credit
                              </Button>
                              <Button
                                size="sm"
                                variant="danger"
                                onClick={() => runAction(r.id, "write-off")}
                              >
                                <FiSlash className="h-3 w-3" /> Write Off
                              </Button>
                            </>
                          )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Quarantine Damaged Goods / Create RTV"
        subtitle="Moves damaged items into the Quarantine bin and opens an RTV case"
      >
        <form onSubmit={handleCreate} className="space-y-3">
          <Select
            label="Product *"
            required
            value={form.productId}
            onChange={(e) => setForm({ ...form, productId: e.target.value })}
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.sku})
              </option>
            ))}
          </Select>
          <Select
            label="Supplier *"
            required
            value={form.supplierId}
            onChange={(e) => setForm({ ...form, supplierId: e.target.value })}
          >
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
          <Input
            label="Damaged Quantity *"
            type="number"
            min="1"
            required
            value={form.quantity}
            onChange={(e) => setForm({ ...form, quantity: e.target.value })}
          />
          <Input
            label="Damage Reason *"
            required
            placeholder="e.g. Crushed carton / water damage"
            value={form.reason}
            onChange={(e) => setForm({ ...form, reason: e.target.value })}
          />
          <Textarea
            label="Notes"
            rows={2}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              Quarantine & Open RTV
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
