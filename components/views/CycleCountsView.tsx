"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  FiCheckCircle,
  FiCheckSquare,
  FiEyeOff,
  FiPlay,
  FiPlus,
  FiRefreshCw,
  FiXCircle,
} from "react-icons/fi";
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
import { apiFetch, formatDateTime } from "@/lib/api";
import {
  CycleCountSessionDTO,
  ProductDTO,
  StorageLocationDTO,
} from "@/lib/types";

export function CycleCountsView() {
  const { hasRole } = useAuth();
  const toast = useToast();

  const canManage = hasRole("ADMIN", "MANAGER");
  const canCount = hasRole("ADMIN", "MANAGER", "WAREHOUSE_STAFF");

  const [sessions, setSessions] = useState<CycleCountSessionDTO[]>([]);
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [locations, setLocations] = useState<StorageLocationDTO[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);

  // Create Session Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    locationId: "",
    blindMode: true,
    notes: "",
    selectedProductIds: [] as number[],
  });
  const [creating, setCreating] = useState(false);

  // Submit Count Modal
  const [countSession, setCountSession] = useState<CycleCountSessionDTO | null>(null);
  const [countValues, setCountValues] = useState<Record<number, string>>({});
  const [countNotes, setCountNotes] = useState<Record<number, string>>({});
  const [submittingCount, setSubmittingCount] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const qs = statusFilter ? `?status=${statusFilter}` : "";
      const [sRes, pRes, lRes] = await Promise.all([
        apiFetch<CycleCountSessionDTO[]>(`/api/cycle-counts${qs}`),
        apiFetch<ProductDTO[]>("/api/products"),
        apiFetch<StorageLocationDTO[]>("/api/warehouses/locations"),
      ]);
      setSessions(sRes.data);
      setProducts(pRes.data);
      setLocations(lRes.data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load cycle count sessions");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const toggleProductSelection = (id: number) => {
    setCreateForm((prev) => ({
      ...prev,
      selectedProductIds: prev.selectedProductIds.includes(id)
        ? prev.selectedProductIds.filter((pid) => pid !== id)
        : [...prev.selectedProductIds, id],
    }));
  };

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await apiFetch("/api/cycle-counts", {
        method: "POST",
        body: JSON.stringify({
          locationId: createForm.locationId ? Number(createForm.locationId) : null,
          productIds:
            createForm.selectedProductIds.length > 0 ? createForm.selectedProductIds : null,
          blindMode: createForm.blindMode,
          notes: createForm.notes || null,
        }),
      });
      toast.success("Cycle count session scheduled.");
      setCreateOpen(false);
      setCreateForm({ locationId: "", blindMode: true, notes: "", selectedProductIds: [] });
      loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create cycle count");
    } finally {
      setCreating(false);
    }
  };

  const handleSessionAction = async (
    id: number,
    action: "start" | "reconcile" | "cancel",
    msg: string
  ) => {
    setBusyId(id);
    try {
      await apiFetch(`/api/cycle-counts/${id}/${action}`, { method: "POST" });
      toast.success(msg);
      loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : `Failed to ${action} session`);
    } finally {
      setBusyId(null);
    }
  };

  const openCountModal = (session: CycleCountSessionDTO) => {
    const initialVals: Record<number, string> = {};
    const initialNotes: Record<number, string> = {};
    session.items.forEach((item) => {
      if (session.status === "RECOUNT_REQUIRED" && item.recountRequired) {
        initialVals[item.id] =
          item.recountedQuantity != null ? String(item.recountedQuantity) : "";
      } else {
        initialVals[item.id] = item.countedQuantity != null ? String(item.countedQuantity) : "";
      }
      initialNotes[item.id] = item.notes ?? "";
    });
    setCountValues(initialVals);
    setCountNotes(initialNotes);
    setCountSession(session);
  };

  const handleSubmitCounts = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!countSession) return;
    const itemsToSubmit = countSession.items
      .filter((item) => {
        if (countSession.status === "RECOUNT_REQUIRED") {
          return item.recountRequired;
        }
        return true;
      })
      .filter((item) => countValues[item.id] !== "" && countValues[item.id] !== undefined)
      .map((item) => ({
        itemId: item.id,
        countedQuantity: Number(countValues[item.id]),
        notes: countNotes[item.id] || null,
      }));

    if (itemsToSubmit.length === 0) {
      toast.error("Enter at least one counted quantity.");
      return;
    }

    setSubmittingCount(true);
    try {
      const res = await apiFetch<CycleCountSessionDTO>(
        `/api/cycle-counts/${countSession.id}/submit`,
        {
          method: "POST",
          body: JSON.stringify({ items: itemsToSubmit }),
        }
      );
      if (res.data.status === "RECOUNT_REQUIRED") {
        toast.info("Variance detected — recount required before final reconciliation.");
      } else if (res.data.status === "COMPLETED") {
        toast.success("All counts matched system stock! Session completed.");
      } else {
        toast.success("Counts recorded.");
      }
      setCountSession(null);
      loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to submit count");
    } finally {
      setSubmittingCount(false);
    }
  };

  const inProgressCount = sessions.filter((s) => s.status === "IN_PROGRESS").length;
  const recountCount = sessions.filter((s) => s.status === "RECOUNT_REQUIRED").length;
  const completedCount = sessions.filter((s) => s.status === "COMPLETED").length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Blind Cycle Counts & Variance"
        subtitle="Schedule blind physical stock counts, enforce mandatory recounts on discrepancies, and post audited CYCLE_COUNT adjustments."
        actions={
          canManage ? (
            <Button onClick={() => setCreateOpen(true)}>
              <FiPlus className="h-4 w-4" />
              Schedule Cycle Count
            </Button>
          ) : undefined
        }
      />

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <div className="text-xs font-medium uppercase tracking-wider text-sky-600">
            In Progress
          </div>
          <div className="mt-1 text-2xl font-bold text-sky-700">{inProgressCount}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-medium uppercase tracking-wider text-amber-600">
            Recount / Variance Review
          </div>
          <div className="mt-1 text-2xl font-bold text-amber-700">{recountCount}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-medium uppercase tracking-wider text-emerald-600">
            Completed & Reconciled
          </div>
          <div className="mt-1 text-2xl font-bold text-emerald-700">{completedCount}</div>
        </Card>
      </div>

      {/* Filter */}
      <div className="flex justify-end">
        <div className="w-full sm:w-60">
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Session Statuses</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="RECOUNT_REQUIRED">Recount Required</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </Select>
        </div>
      </div>

      {/* Sessions */}
      {loading ? (
        <Card>
          <TableSkeleton rows={4} cols={5} />
        </Card>
      ) : sessions.length === 0 ? (
        <Card>
          <EmptyState
            icon={FiCheckSquare}
            title="No cycle count sessions found"
            description="Schedule a blind cycle count to verify physical warehouse stock against system records."
            action={
              canManage ? (
                <Button onClick={() => setCreateOpen(true)}>
                  <FiPlus className="h-4 w-4" />
                  Schedule Cycle Count
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {sessions.map((session) => (
            <Card key={session.id} className="overflow-hidden">
              <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-semibold text-slate-900">
                      {session.sessionNumber}
                    </span>
                    <StatusBadge status={session.status} />
                    {session.blindMode && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">
                        <FiEyeOff className="h-3 w-3" />
                        Blind Count
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex flex-wrap gap-4 text-xs text-slate-500">
                    <span>
                      Scope:{" "}
                      <strong className="text-slate-700">
                        {session.locationCode
                          ? `${session.warehouseName ?? ""} / ${session.locationCode}`
                          : "Global Warehouse Stock"}
                      </strong>
                    </span>
                    <span>Created: {formatDateTime(session.createdAt)}</span>
                    {session.completedAt && (
                      <span>Completed: {formatDateTime(session.completedAt)}</span>
                    )}
                  </div>
                  {session.notes && (
                    <div className="mt-1 text-xs text-slate-600">{session.notes}</div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {session.status === "SCHEDULED" && canCount && (
                    <Button
                      size="sm"
                      variant="primary"
                      loading={busyId === session.id}
                      onClick={() =>
                        handleSessionAction(
                          session.id,
                          "start",
                          `Session ${session.sessionNumber} started.`
                        )
                      }
                    >
                      <FiPlay className="h-3.5 w-3.5" />
                      Start
                    </Button>
                  )}
                  {(session.status === "IN_PROGRESS" ||
                    session.status === "RECOUNT_REQUIRED") &&
                    canCount && (
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => openCountModal(session)}
                      >
                        <FiRefreshCw className="h-3.5 w-3.5" />
                        {session.status === "RECOUNT_REQUIRED" ? "Submit Recount" : "Enter Counts"}
                      </Button>
                    )}
                  {session.status === "RECOUNT_REQUIRED" && canManage && (
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={busyId === session.id}
                      onClick={() =>
                        handleSessionAction(
                          session.id,
                          "reconcile",
                          `Session ${session.sessionNumber} reconciled and stock adjusted.`
                        )
                      }
                    >
                      <FiCheckCircle className="h-3.5 w-3.5" />
                      Reconcile Variance
                    </Button>
                  )}
                  {session.status !== "COMPLETED" &&
                    session.status !== "CANCELLED" &&
                    canManage && (
                      <Button
                        size="sm"
                        variant="danger"
                        loading={busyId === session.id}
                        onClick={() =>
                          handleSessionAction(
                            session.id,
                            "cancel",
                            `Session ${session.sessionNumber} cancelled.`
                          )
                        }
                      >
                        <FiXCircle className="h-3.5 w-3.5" />
                        Cancel
                      </Button>
                    )}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-100 text-sm">
                  <thead className="bg-white text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-2.5">SKU / Product</th>
                      <th className="px-5 py-2.5 text-right">Expected</th>
                      <th className="px-5 py-2.5 text-right">1st Count</th>
                      <th className="px-5 py-2.5 text-right">Recount</th>
                      <th className="px-5 py-2.5 text-right">Variance</th>
                      <th className="px-5 py-2.5">Flag</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {session.items.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3">
                          <div className="font-medium text-slate-900">{item.productName}</div>
                          <div className="font-mono text-xs text-slate-500">{item.productSku}</div>
                        </td>
                        <td className="px-5 py-3 text-right text-slate-600">
                          {item.expectedQuantity != null ? (
                            item.expectedQuantity
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs italic text-slate-400">
                              <FiEyeOff className="h-3 w-3" /> Blind
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3 text-right font-medium text-slate-900">
                          {item.countedQuantity != null ? item.countedQuantity : "—"}
                        </td>
                        <td className="px-5 py-3 text-right font-medium text-slate-900">
                          {item.recountedQuantity != null ? item.recountedQuantity : "—"}
                        </td>
                        <td className="px-5 py-3 text-right font-semibold">
                          {item.variance == null ? (
                            <span className="text-slate-400">—</span>
                          ) : item.variance === 0 ? (
                            <span className="text-emerald-600">0</span>
                          ) : (
                            <span className="text-rose-600">
                              {item.variance > 0 ? `+${item.variance}` : item.variance}
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3">
                          {item.reconciled ? (
                            <span className="text-xs font-medium text-emerald-700">Reconciled</span>
                          ) : item.recountRequired ? (
                            <span className="text-xs font-semibold text-amber-700">
                              Recount Required
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400">Pending</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Schedule Cycle Count Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Schedule Blind Cycle Count"
        subtitle="Snapshots current system stock as expected baseline. Blind mode hides expected quantities from warehouse counters."
        size="lg"
      >
        <form onSubmit={handleCreateSession} className="space-y-4">
          <Select
            label="Target Storage Bin (optional)"
            value={createForm.locationId}
            onChange={(e) => setCreateForm((f) => ({ ...f, locationId: e.target.value }))}
          >
            <option value="">All Active Products (Global Stock)</option>
            {locations.map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.warehouseName} — {loc.code} ({loc.type})
              </option>
            ))}
          </Select>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={createForm.blindMode}
              onChange={(e) => setCreateForm((f) => ({ ...f, blindMode: e.target.checked }))}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600"
            />
            Enable Blind Mode (hide system expected quantities from Warehouse Staff)
          </label>

          <div>
            <div className="mb-1.5 text-sm font-medium text-slate-700">
              Select Specific Products (optional — leave empty to include all in scope)
            </div>
            <div className="max-h-44 space-y-1 overflow-y-auto rounded-lg border border-slate-200 p-2.5">
              {products.map((p) => (
                <label
                  key={p.id}
                  className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-xs hover:bg-slate-50"
                >
                  <input
                    type="checkbox"
                    checked={createForm.selectedProductIds.includes(p.id)}
                    onChange={() => toggleProductSelection(p.id)}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
                  />
                  <span className="font-mono text-slate-500">{p.sku}</span>
                  <span className="text-slate-800">{p.name}</span>
                </label>
              ))}
            </div>
          </div>

          <Textarea
            label="Notes (optional)"
            rows={2}
            placeholder="Zone A weekly audit, high-value SKUs..."
            value={createForm.notes}
            onChange={(e) => setCreateForm((f) => ({ ...f, notes: e.target.value }))}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={creating}>
              Schedule Session
            </Button>
          </div>
        </form>
      </Modal>

      {/* Enter Counts / Recount Modal */}
      <Modal
        open={Boolean(countSession)}
        onClose={() => setCountSession(null)}
        title={
          countSession?.status === "RECOUNT_REQUIRED"
            ? `Submit Recount — ${countSession.sessionNumber}`
            : `Enter Physical Counts — ${countSession?.sessionNumber ?? ""}`
        }
        subtitle="Enter the exact physical quantity counted on the shelf for each SKU."
        size="lg"
      >
        {countSession && (
          <form onSubmit={handleSubmitCounts} className="space-y-4">
            <div className="max-h-80 space-y-3 overflow-y-auto pr-1">
              {countSession.items
                .filter((item) =>
                  countSession.status === "RECOUNT_REQUIRED" ? item.recountRequired : true
                )
                .map((item) => (
                  <div
                    key={item.id}
                    className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50/50 p-3 sm:grid-cols-12 sm:items-end"
                  >
                    <div className="sm:col-span-5">
                      <div className="text-sm font-medium text-slate-900">{item.productName}</div>
                      <div className="font-mono text-xs text-slate-500">{item.productSku}</div>
                    </div>
                    <div className="sm:col-span-3">
                      <Input
                        label="Physical Qty"
                        type="number"
                        min={0}
                        required
                        value={countValues[item.id] ?? ""}
                        onChange={(e) =>
                          setCountValues((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <Input
                        label="Note"
                        placeholder="Optional note..."
                        value={countNotes[item.id] ?? ""}
                        onChange={(e) =>
                          setCountNotes((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                      />
                    </div>
                  </div>
                ))}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setCountSession(null)}
              >
                Cancel
              </Button>
              <Button type="submit" loading={submittingCount}>
                Submit Count
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
