"use client";

import React, { useCallback, useEffect, useState } from "react";
import { FiDownload, FiLink, FiPlus, FiTrash2, FiUpload } from "react-icons/fi";
import {
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Select,
  Textarea,
  useToast,
} from "@/components/ui";
import { API_BASE_URL, apiFetch, getAccessToken } from "@/lib/api";

interface WebhookSub {
  id: number;
  name: string;
  targetUrl: string;
  eventType: string;
  active: boolean;
}

interface WebhookDelivery {
  id: number;
  subscriptionId: number;
  eventType: string;
  targetUrl: string;
  httpStatus?: number;
  success: boolean;
  errorMessage?: string;
  deliveredAt?: string;
}

export function PlatformToolsView() {
  const toast = useToast();
  const [webhooks, setWebhooks] = useState<WebhookSub[]>([]);
  const [deliveries, setDeliveries] = useState<WebhookDelivery[]>([]);
  const [whOpen, setWhOpen] = useState(false);
  const [whForm, setWhForm] = useState({ name: "", targetUrl: "", eventType: "STOCK_CHANGED" });
  const [savingWh, setSavingWh] = useState(false);

  const [importJson, setImportJson] = useState(
    '[\n  { "sku": "IMP-DEMO-1", "name": "Imported Item", "unitPrice": 25.00, "costPrice": 12.00, "stockQuantity": 20 }\n]'
  );
  const [importing, setImporting] = useState(false);

  const loadWebhooks = useCallback(async () => {
    try {
      const [whRes, delRes] = await Promise.all([
        apiFetch<WebhookSub[]>("/api/platform/webhooks"),
        apiFetch<WebhookDelivery[]>("/api/platform/webhooks/deliveries"),
      ]);
      setWebhooks(whRes.data);
      setDeliveries(delRes.data);
    } catch {
      // Non-admin users won't access webhooks
    }
  }, []);

  useEffect(() => {
    loadWebhooks();
  }, [loadWebhooks]);

  const downloadCsv = async (path: string, filename: string) => {
    try {
      const token = getAccessToken();
      const res = await fetch(`${API_BASE_URL}${path}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Downloaded ${filename}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to download CSV");
    }
  };

  const handleImport = async () => {
    setImporting(true);
    try {
      const parsed = JSON.parse(importJson);
      const res = await apiFetch<{ created: number; updated: number; errors: string[] }>(
        "/api/platform/import/products",
        {
          method: "POST",
          body: JSON.stringify(parsed),
        }
      );
      toast.success(
        `Import complete: ${res.data.created} created, ${res.data.updated} updated.`
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Invalid JSON or import failed");
    } finally {
      setImporting(false);
    }
  };

  const handleAddWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingWh(true);
    try {
      await apiFetch("/api/platform/webhooks", {
        method: "POST",
        body: JSON.stringify(whForm),
      });
      toast.success("Webhook subscription created.");
      setWhOpen(false);
      setWhForm({ name: "", targetUrl: "", eventType: "STOCK_CHANGED" });
      loadWebhooks();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save webhook");
    } finally {
      setSavingWh(false);
    }
  };

  const handleDeleteWebhook = async (id: number) => {
    try {
      await apiFetch(`/api/platform/webhooks/${id}`, { method: "DELETE" });
      toast.success("Webhook deleted.");
      loadWebhooks();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete webhook");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Integrations, Import/Export & Webhooks"
        subtitle="Self-service CSV exports, batch product imports, outbound event webhooks, and offline mobile sync endpoints."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Self-Service CSV Exports */}
        <Card className="p-5 space-y-4">
          <h3 className="text-base font-semibold text-slate-900">Self-Service CSV Exports</h3>
          <p className="text-xs text-slate-500">
            Download live inventory snapshots and immutable stock audit logs for BI or ERP import.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button
              variant="secondary"
              onClick={() => downloadCsv("/api/platform/export/products.csv", "products-export.csv")}
            >
              <FiDownload className="h-4 w-4" />
              Export Products CSV
            </Button>
            <Button
              variant="secondary"
              onClick={() => downloadCsv("/api/platform/export/audit.csv", "audit-log-export.csv")}
            >
              <FiDownload className="h-4 w-4" />
              Export Stock Audit CSV
            </Button>
          </div>
        </Card>

        {/* Batch JSON Import */}
        <Card className="p-5 space-y-3">
          <h3 className="text-base font-semibold text-slate-900">Batch Product Import (JSON)</h3>
          <Textarea
            rows={5}
            value={importJson}
            onChange={(e) => setImportJson(e.target.value)}
          />
          <Button loading={importing} onClick={handleImport}>
            <FiUpload className="h-4 w-4" />
            Run Batch Import
          </Button>
        </Card>
      </div>

      {/* Webhooks */}
      <Card className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Webhook Subscriptions</h3>
            <p className="text-xs text-slate-500">
              Subscribe external ERP, e-commerce, or 3PL systems to real-time inventory events.
            </p>
          </div>
          <Button size="sm" onClick={() => setWhOpen(true)}>
            <FiPlus className="h-3.5 w-3.5" />
            Add Webhook
          </Button>
        </div>

        {webhooks.length === 0 ? (
          <EmptyState
            icon={FiLink}
            title="No webhooks configured"
            description="Add a webhook endpoint to receive real-time inventory change notifications."
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {webhooks.map((w) => (
              <div key={w.id} className="flex items-center justify-between py-3 text-sm">
                <div>
                  <div className="font-medium text-slate-900">
                    {w.name}{" "}
                    <span className="ml-2 rounded bg-indigo-50 px-2 py-0.5 font-mono text-xs text-indigo-700">
                      {w.eventType}
                    </span>
                  </div>
                  <div className="font-mono text-xs text-slate-500">{w.targetUrl}</div>
                </div>
                <Button size="sm" variant="ghost" onClick={() => handleDeleteWebhook(w.id)}>
                  <FiTrash2 className="h-4 w-4 text-rose-500" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Webhook Delivery Logs */}
      {deliveries.length > 0 && (
        <Card className="p-5 space-y-3">
          <h3 className="text-base font-semibold text-slate-900">Recent Webhook Deliveries</h3>
          <div className="divide-y divide-slate-100 text-xs">
            {deliveries.slice(0, 15).map((d) => (
              <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <div>
                  <span className="font-mono font-semibold text-indigo-700">{d.eventType}</span>{" "}
                  <span className="text-slate-500">→ {d.targetUrl}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 font-semibold ${
                      d.success ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                    }`}
                  >
                    {d.success ? `OK (${d.httpStatus ?? 200})` : `FAIL (${d.errorMessage || d.httpStatus})`}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Modal
        open={whOpen}
        onClose={() => setWhOpen(false)}
        title="Add Webhook Subscription"
      >
        <form onSubmit={handleAddWebhook} className="space-y-4">
          <Input
            label="Subscription Name"
            required
            placeholder="e.g. ERP Inventory Sync"
            value={whForm.name}
            onChange={(e) => setWhForm((f) => ({ ...f, name: e.target.value }))}
          />
          <Input
            label="Target URL"
            type="url"
            required
            placeholder="https://api.example.com/webhooks/inventory"
            value={whForm.targetUrl}
            onChange={(e) => setWhForm((f) => ({ ...f, targetUrl: e.target.value }))}
          />
          <Select
            label="Event Type"
            value={whForm.eventType}
            onChange={(e) => setWhForm((f) => ({ ...f, eventType: e.target.value }))}
          >
            <option value="STOCK_CHANGED">STOCK_CHANGED</option>
            <option value="LOW_STOCK">LOW_STOCK</option>
            <option value="SHIPMENT_RECEIVED">SHIPMENT_RECEIVED</option>
            <option value="ORDER_SHIPPED">ORDER_SHIPPED</option>
          </Select>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setWhOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={savingWh}>
              Save Webhook
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
