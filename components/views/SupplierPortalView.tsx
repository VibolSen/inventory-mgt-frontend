"use client";

import React, { useCallback, useEffect, useState } from "react";
import { FiCheckCircle, FiFileText, FiPlus, FiTruck, FiXCircle } from "react-icons/fi";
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
import { ShipmentDTO, SupplierAsnDTO, SupplierInvoiceDTO } from "@/lib/types";

export function SupplierPortalView() {
  const { hasRole } = useAuth();
  const toast = useToast();
  const canManage = hasRole("ADMIN", "MANAGER");
  const canSubmitAsn = hasRole("ADMIN", "MANAGER", "WAREHOUSE_STAFF", "SUPPLIER");
  const canSubmitInvoice = hasRole("ADMIN", "MANAGER", "SUPPLIER");

  const [tab, setTab] = useState<"asns" | "invoices">("asns");
  const [asns, setAsns] = useState<SupplierAsnDTO[]>([]);
  const [invoices, setInvoices] = useState<SupplierInvoiceDTO[]>([]);
  const [shipments, setShipments] = useState<ShipmentDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);

  const [asnModal, setAsnModal] = useState(false);
  const [asnForm, setAsnForm] = useState({
    shipmentId: "",
    carrierName: "",
    trackingNumber: "",
    estimatedArrivalDate: "",
    shippedQuantity: "1",
    notes: "",
  });
  const [savingAsn, setSavingAsn] = useState(false);

  const [invModal, setInvModal] = useState(false);
  const [invForm, setInvForm] = useState({
    shipmentId: "",
    invoiceNumber: "",
    invoicedQuantity: "1",
    invoicedAmount: "0",
    notes: "",
  });
  const [savingInv, setSavingInv] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [aRes, iRes, sRes] = await Promise.all([
        apiFetch<SupplierAsnDTO[]>("/api/portal/supplier/asns"),
        apiFetch<SupplierInvoiceDTO[]>("/api/portal/supplier/invoices"),
        apiFetch<ShipmentDTO[]>("/api/shipments"),
      ]);
      setAsns(aRes.data);
      setInvoices(iRes.data);
      setShipments(sRes.data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load supplier portal data");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmitAsn = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAsn(true);
    try {
      await apiFetch("/api/portal/supplier/asns", {
        method: "POST",
        body: JSON.stringify({
          shipmentId: Number(asnForm.shipmentId),
          carrierName: asnForm.carrierName || null,
          trackingNumber: asnForm.trackingNumber || null,
          estimatedArrivalDate: asnForm.estimatedArrivalDate || null,
          shippedQuantity: Number(asnForm.shippedQuantity),
          notes: asnForm.notes || null,
        }),
      });
      toast.success("Advance Shipping Notice (ASN) submitted.");
      setAsnModal(false);
      setAsnForm({
        shipmentId: "",
        carrierName: "",
        trackingNumber: "",
        estimatedArrivalDate: "",
        shippedQuantity: "1",
        notes: "",
      });
      loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to submit ASN");
    } finally {
      setSavingAsn(false);
    }
  };

  const handleSubmitInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingInv(true);
    try {
      const res = await apiFetch<SupplierInvoiceDTO>("/api/portal/supplier/invoices", {
        method: "POST",
        body: JSON.stringify({
          shipmentId: Number(invForm.shipmentId),
          invoiceNumber: invForm.invoiceNumber.trim(),
          invoicedQuantity: Number(invForm.invoicedQuantity),
          invoicedAmount: Number(invForm.invoicedAmount),
          notes: invForm.notes || null,
        }),
      });
      toast.success(`Invoice submitted — 3-Way Match: ${res.data.matchStatus.replace(/_/g, " ")}`);
      setInvModal(false);
      setInvForm({
        shipmentId: "",
        invoiceNumber: "",
        invoicedQuantity: "1",
        invoicedAmount: "0",
        notes: "",
      });
      loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to submit invoice");
    } finally {
      setSavingInv(false);
    }
  };

  const handleInvoiceAction = async (id: number, action: "approve" | "dispute") => {
    setBusyId(id);
    try {
      await apiFetch(`/api/portal/supplier/invoices/${id}/${action}`, { method: "POST" });
      toast.success(action === "approve" ? "Invoice approved." : "Invoice marked disputed.");
      loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : `Failed to ${action} invoice`);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Supplier Collaboration & 3-Way Match"
        subtitle="Manage vendor Advance Shipping Notices (ASNs) and automate 3-way invoice matching (PO vs. Warehouse Receipt vs. Vendor Invoice)."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {canSubmitAsn && (
              <Button variant="secondary" onClick={() => setAsnModal(true)}>
                <FiTruck className="h-4 w-4" />
                Submit ASN
              </Button>
            )}
            {canSubmitInvoice && (
              <Button onClick={() => setInvModal(true)}>
                <FiPlus className="h-4 w-4" />
                Submit Invoice
              </Button>
            )}
          </div>
        }
      />

      <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
        <button
          type="button"
          onClick={() => setTab("asns")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
            tab === "asns"
              ? "bg-indigo-600 text-white shadow-xs"
              : "text-slate-600 hover:bg-slate-50"
          }`}
        >
          <FiTruck className="h-4 w-4" />
          Advance Shipping Notices ({asns.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("invoices")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
            tab === "invoices"
              ? "bg-indigo-600 text-white shadow-xs"
              : "text-slate-600 hover:bg-slate-50"
          }`}
        >
          <FiFileText className="h-4 w-4" />
          3-Way Match Invoices ({invoices.length})
        </button>
      </div>

      <Card>
        {loading ? (
          <TableSkeleton rows={4} cols={6} />
        ) : tab === "asns" ? (
          asns.length === 0 ? (
            <EmptyState
              icon={FiTruck}
              title="No Advance Shipping Notices yet"
              description="Submit an ASN to attach vendor carrier tracking and updated ETA to an open Purchase Order."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">ASN #</th>
                    <th className="px-4 py-3">PO / Supplier</th>
                    <th className="px-4 py-3">Carrier / Tracking</th>
                    <th className="px-4 py-3 text-right">Shipped Qty</th>
                    <th className="px-4 py-3">ETA</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {asns.map((a) => (
                    <tr key={a.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5 font-mono text-xs font-semibold text-slate-900">
                        {a.asnNumber}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-mono text-xs font-semibold text-indigo-700">
                          {a.shipmentNumber}
                        </div>
                        <div className="text-xs text-slate-600">{a.supplierName}</div>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <div className="font-medium text-slate-800">{a.carrierName || "—"}</div>
                        <div className="font-mono text-slate-500">{a.trackingNumber || "—"}</div>
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold">{a.shippedQuantity}</td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {a.estimatedArrivalDate || "TBD"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : invoices.length === 0 ? (
          <EmptyState
            icon={FiFileText}
            title="No vendor invoices submitted"
            description="Submit a vendor invoice against a PO to run automated 3-way quantity and price verification."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Invoice #</th>
                  <th className="px-4 py-3">PO / Supplier</th>
                  <th className="px-4 py-3 text-right">Qty (Inv / Rcv)</th>
                  <th className="px-4 py-3 text-right">Amount (Inv / PO)</th>
                  <th className="px-4 py-3">3-Way Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <div className="font-mono text-xs font-semibold text-slate-900">
                        {inv.invoiceNumber}
                      </div>
                      <div className="text-xs text-slate-400">{formatDateTime(inv.createdAt)}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-mono text-xs font-semibold text-indigo-700">
                        {inv.shipmentNumber}
                      </div>
                      <div className="text-xs text-slate-600">{inv.supplierName}</div>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs">
                      <strong>{inv.invoicedQuantity}</strong> / {inv.receivedQuantitySnapshot}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs">
                      <strong>{formatCurrency(inv.invoicedAmount)}</strong> /{" "}
                      {formatCurrency(inv.poExpectedAmount)}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={inv.matchStatus} />
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {canManage && inv.matchStatus !== "APPROVED" ? (
                        <div className="inline-flex gap-1.5">
                          <Button
                            size="sm"
                            loading={busyId === inv.id}
                            onClick={() => handleInvoiceAction(inv.id, "approve")}
                          >
                            <FiCheckCircle className="h-3.5 w-3.5" />
                            Approve
                          </Button>
                          {inv.matchStatus !== "DISPUTED" && (
                            <Button
                              size="sm"
                              variant="danger"
                              loading={busyId === inv.id}
                              onClick={() => handleInvoiceAction(inv.id, "dispute")}
                            >
                              <FiXCircle className="h-3.5 w-3.5" />
                              Dispute
                            </Button>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">
                          {inv.approvedAt ? formatDateTime(inv.approvedAt) : "—"}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* ASN Modal */}
      <Modal
        open={asnModal}
        onClose={() => setAsnModal(false)}
        title="Submit Advance Shipping Notice (ASN)"
        subtitle="Updates the linked PO with carrier tracking and estimated arrival date."
      >
        <form onSubmit={handleSubmitAsn} className="space-y-4">
          <Select
            label="Purchase Order / Shipment"
            required
            value={asnForm.shipmentId}
            onChange={(e) => setAsnForm((f) => ({ ...f, shipmentId: e.target.value }))}
          >
            <option value="">Select PO...</option>
            {shipments.map((s) => (
              <option key={s.id} value={s.id}>
                {s.shipmentNumber} — {s.supplierName} ({s.status})
              </option>
            ))}
          </Select>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Carrier"
              placeholder="e.g. Maersk, DHL"
              value={asnForm.carrierName}
              onChange={(e) => setAsnForm((f) => ({ ...f, carrierName: e.target.value }))}
            />
            <Input
              label="Tracking Number"
              placeholder="TRK-..."
              value={asnForm.trackingNumber}
              onChange={(e) => setAsnForm((f) => ({ ...f, trackingNumber: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Estimated Arrival"
              type="date"
              value={asnForm.estimatedArrivalDate}
              onChange={(e) => setAsnForm((f) => ({ ...f, estimatedArrivalDate: e.target.value }))}
            />
            <Input
              label="Shipped Quantity"
              type="number"
              min={1}
              required
              value={asnForm.shippedQuantity}
              onChange={(e) => setAsnForm((f) => ({ ...f, shippedQuantity: e.target.value }))}
            />
          </div>
          <Textarea
            label="Notes"
            rows={2}
            value={asnForm.notes}
            onChange={(e) => setAsnForm((f) => ({ ...f, notes: e.target.value }))}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setAsnModal(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={savingAsn}>
              Submit ASN
            </Button>
          </div>
        </form>
      </Modal>

      {/* Invoice Modal */}
      <Modal
        open={invModal}
        onClose={() => setInvModal(false)}
        title="Submit Vendor Invoice for 3-Way Match"
        subtitle="Automatically compares invoiced quantity & amount against the PO and actual warehouse receipt."
      >
        <form onSubmit={handleSubmitInvoice} className="space-y-4">
          <Select
            label="Purchase Order / Shipment"
            required
            value={invForm.shipmentId}
            onChange={(e) => setInvForm((f) => ({ ...f, shipmentId: e.target.value }))}
          >
            <option value="">Select PO...</option>
            {shipments.map((s) => (
              <option key={s.id} value={s.id}>
                {s.shipmentNumber} — {s.supplierName} (Rcv: {s.totalReceivedQuantity}, Cost:{" "}
                {formatCurrency(s.totalCost)})
              </option>
            ))}
          </Select>
          <Input
            label="Vendor Invoice Number"
            required
            placeholder="e.g. INV-2026-0091"
            value={invForm.invoiceNumber}
            onChange={(e) => setInvForm((f) => ({ ...f, invoiceNumber: e.target.value }))}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Invoiced Quantity"
              type="number"
              min={1}
              required
              value={invForm.invoicedQuantity}
              onChange={(e) => setInvForm((f) => ({ ...f, invoicedQuantity: e.target.value }))}
            />
            <Input
              label="Invoiced Amount ($)"
              type="number"
              step="0.01"
              min={0}
              required
              value={invForm.invoicedAmount}
              onChange={(e) => setInvForm((f) => ({ ...f, invoicedAmount: e.target.value }))}
            />
          </div>
          <Textarea
            label="Notes"
            rows={2}
            value={invForm.notes}
            onChange={(e) => setInvForm((f) => ({ ...f, notes: e.target.value }))}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setInvModal(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={savingInv}>
              Run 3-Way Match
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
