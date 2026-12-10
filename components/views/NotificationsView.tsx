"use client";

import React, { useCallback, useEffect, useState } from "react";
import { FiBell, FiCheck, FiCheckCircle, FiRefreshCw } from "react-icons/fi";
import { StatusBadge } from "@/components/StatusBadge";
import { Button, Card, EmptyState, PageHeader, TableSkeleton, useToast } from "@/components/ui";
import { apiFetch, formatDateTime } from "@/lib/api";
import { NotificationDTO } from "@/lib/types";

export function NotificationsView() {
  const toast = useToast();
  const [notifications, setNotifications] = useState<NotificationDTO[]>([]);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<NotificationDTO[]>(
        `/api/notifications?unreadOnly=${unreadOnly}`
      );
      setNotifications(res.data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load notifications");
    } finally {
      setLoading(false);
    }
  }, [unreadOnly, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleScan = async () => {
    setScanning(true);
    try {
      const res = await apiFetch<{ generated: number }>("/api/notifications/scan", {
        method: "POST",
      });
      toast.success(`Proactive scan complete — ${res.data.generated} new alert(s) generated.`);
      loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to run alert scan");
    } finally {
      setScanning(false);
    }
  };

  const handleMarkRead = async (id: number) => {
    try {
      await apiFetch(`/api/notifications/${id}/read`, { method: "PATCH" });
      loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to mark read");
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await apiFetch("/api/notifications/read-all", { method: "POST" });
      toast.success("All alerts marked as read.");
      loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to mark all read");
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Proactive Alerts & Notifications"
        subtitle="Real-time alerts for low-stock breaches, expiring lots, overdue vendor shipments, and pending adjustment approvals."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" loading={scanning} onClick={handleScan}>
              <FiRefreshCw className="h-4 w-4" />
              Run Alert Scan
            </Button>
            {unreadCount > 0 && (
              <Button onClick={handleMarkAllRead}>
                <FiCheckCircle className="h-4 w-4" />
                Mark All Read ({unreadCount})
              </Button>
            )}
          </div>
        }
      />

      <div className="flex items-center justify-between">
        <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={unreadOnly}
            onChange={(e) => setUnreadOnly(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-indigo-600"
          />
          Show unread alerts only
        </label>
      </div>

      <Card>
        {loading ? (
          <TableSkeleton rows={4} cols={4} />
        ) : notifications.length === 0 ? (
          <EmptyState
            icon={FiBell}
            title="No alerts to review"
            description="Run a proactive alert scan to check for low stock, expiring lots, overdue shipments, or pending approvals."
            action={
              <Button loading={scanning} onClick={handleScan}>
                <FiRefreshCw className="h-4 w-4" />
                Run Alert Scan
              </Button>
            }
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between ${
                  n.read ? "bg-white opacity-75" : "bg-indigo-50/30"
                }`}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={n.severity} />
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-600">
                      {n.category.replace(/_/g, " ")}
                    </span>
                    <span className="text-sm font-semibold text-slate-900">{n.title}</span>
                  </div>
                  <p className="text-sm text-slate-600">{n.message}</p>
                  <div className="text-xs text-slate-400">{formatDateTime(n.createdAt)}</div>
                </div>
                {!n.read && (
                  <Button size="sm" variant="secondary" onClick={() => handleMarkRead(n.id)}>
                    <FiCheck className="h-3.5 w-3.5" />
                    Mark Read
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
