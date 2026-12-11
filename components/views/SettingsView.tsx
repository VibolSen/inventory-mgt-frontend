"use client";

import React, { useCallback, useEffect, useState } from "react";
import { FiBell, FiLock, FiSave, FiSend, FiSettings, FiSliders, FiUser } from "react-icons/fi";
import { useAuth } from "@/components/AuthProvider";
import {
  Button,
  Card,
  Input,
  PageHeader,
  Select,
  TableSkeleton,
  useToast,
} from "@/components/ui";
import { apiFetch } from "@/lib/api";

interface SystemSettingDTO {
  id: number;
  companyName: string;
  companyEmail: string;
  companyPhone: string;
  companyAddress: string;
  defaultCurrency: string;
  defaultTimezone: string;
  lowStockThresholdDefault: number;
  adjustmentApprovalThreshold: number;
  expiryWarningDays: number;
  enableScheduledAlerts: boolean;
  enableBlindCycleCounts: boolean;
  enableExternalAlerts?: boolean;
  alertEmailRecipients?: string;
  slackWebhookUrl?: string;
  telegramBotToken?: string;
  telegramChatId?: string;
  updatedAt?: string;
}

export function SettingsView() {
  const { user, hasRole } = useAuth();
  const toast = useToast();
  const isAdmin = hasRole("ADMIN");

  const [tab, setTab] = useState<"profile" | "system" | "alerts">("profile");
  const [loading, setLoading] = useState(true);
  const [testingAlert, setTestingAlert] = useState(false);
  const [testResult, setTestResult] = useState<Record<string, string> | null>(null);

  // Profile & Password Form
  const [profileForm, setProfileForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    currentPassword: "",
    newPassword: "",
  });
  const [savingProfile, setSavingProfile] = useState(false);

  // Organization & Governance Settings Form
  const [sysForm, setSysForm] = useState({
    companyName: "Inventory IMS",
    companyEmail: "",
    companyPhone: "",
    companyAddress: "",
    defaultCurrency: "USD",
    defaultTimezone: "Asia/Phnom_Penh",
    lowStockThresholdDefault: "5",
    adjustmentApprovalThreshold: "500.00",
    expiryWarningDays: "30",
    enableScheduledAlerts: true,
    enableBlindCycleCounts: true,
    enableExternalAlerts: false,
    alertEmailRecipients: "",
    slackWebhookUrl: "",
    telegramBotToken: "",
    telegramChatId: "",
  });
  const [savingSys, setSavingSys] = useState(false);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<SystemSettingDTO>("/api/settings");
      const s = res.data;
      setSysForm({
        companyName: s.companyName || "Inventory IMS",
        companyEmail: s.companyEmail || "",
        companyPhone: s.companyPhone || "",
        companyAddress: s.companyAddress || "",
        defaultCurrency: s.defaultCurrency || "USD",
        defaultTimezone: s.defaultTimezone || "Asia/Phnom_Penh",
        lowStockThresholdDefault: String(s.lowStockThresholdDefault ?? 5),
        adjustmentApprovalThreshold: String(s.adjustmentApprovalThreshold ?? 500),
        expiryWarningDays: String(s.expiryWarningDays ?? 30),
        enableScheduledAlerts: Boolean(s.enableScheduledAlerts),
        enableBlindCycleCounts: Boolean(s.enableBlindCycleCounts),
        enableExternalAlerts: Boolean(s.enableExternalAlerts),
        alertEmailRecipients: s.alertEmailRecipients || "",
        slackWebhookUrl: s.slackWebhookUrl || "",
        telegramBotToken: s.telegramBotToken || "",
        telegramChatId: s.telegramChatId || "",
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load system settings");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    if (user) {
      setProfileForm((prev) => ({
        ...prev,
        fullName: user.fullName || "",
        email: user.email || "",
        phone: user.phone || "",
      }));
    }
    loadSettings();
  }, [user, loadSettings]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await apiFetch("/api/settings/profile", {
        method: "PUT",
        body: JSON.stringify({
          fullName: profileForm.fullName,
          email: profileForm.email,
          phone: profileForm.phone,
          currentPassword: profileForm.currentPassword || null,
          newPassword: profileForm.newPassword || null,
        }),
      });
      toast.success("Profile updated successfully.");
      setProfileForm((prev) => ({ ...prev, currentPassword: "", newPassword: "" }));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update profile");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveSystem = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSys(true);
    try {
      await apiFetch("/api/settings", {
        method: "PUT",
        body: JSON.stringify({
          companyName: sysForm.companyName,
          companyEmail: sysForm.companyEmail,
          companyPhone: sysForm.companyPhone,
          companyAddress: sysForm.companyAddress,
          defaultCurrency: sysForm.defaultCurrency,
          defaultTimezone: sysForm.defaultTimezone,
          lowStockThresholdDefault: Number(sysForm.lowStockThresholdDefault),
          adjustmentApprovalThreshold: Number(sysForm.adjustmentApprovalThreshold),
          expiryWarningDays: Number(sysForm.expiryWarningDays),
          enableScheduledAlerts: sysForm.enableScheduledAlerts,
          enableBlindCycleCounts: sysForm.enableBlindCycleCounts,
          enableExternalAlerts: sysForm.enableExternalAlerts,
          alertEmailRecipients: sysForm.alertEmailRecipients,
          slackWebhookUrl: sysForm.slackWebhookUrl,
          telegramBotToken: sysForm.telegramBotToken,
          telegramChatId: sysForm.telegramChatId,
        }),
      });
      toast.success("System settings saved to database.");
      loadSettings();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save system settings");
    } finally {
      setSavingSys(false);
    }
  };

  const handleTestAlerts = async () => {
    setTestingAlert(true);
    setTestResult(null);
    try {
      const res = await apiFetch<Record<string, string>>("/api/settings/alerts/test", {
        method: "POST",
      });
      setTestResult(res.data);
      toast.success("Test alert dispatch completed.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to send test alert");
    } finally {
      setTestingAlert(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Settings"
        subtitle="Manage your operator profile, password security, organization details, and inventory governance thresholds."
      />

      {/* Tabs */}
      <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
        <button
          type="button"
          onClick={() => setTab("profile")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
            tab === "profile"
              ? "bg-indigo-600 text-white shadow-xs"
              : "text-slate-600 hover:bg-slate-50"
          }`}
        >
          <FiUser className="h-4 w-4" />
          My Profile & Password
        </button>
        <button
          type="button"
          onClick={() => setTab("system")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
            tab === "system"
              ? "bg-indigo-600 text-white shadow-xs"
              : "text-slate-600 hover:bg-slate-50"
          }`}
        >
          <FiSliders className="h-4 w-4" />
          Organization & Inventory Rules
        </button>
        <button
          type="button"
          onClick={() => setTab("alerts")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
            tab === "alerts"
              ? "bg-indigo-600 text-white shadow-xs"
              : "text-slate-600 hover:bg-slate-50"
          }`}
        >
          <FiBell className="h-4 w-4" />
          Alert Channels (Email / Telegram / Slack)
        </button>
      </div>

      {loading ? (
        <Card>
          <TableSkeleton rows={4} cols={2} />
        </Card>
      ) : tab === "profile" ? (
        <Card className="max-w-2xl p-6">
          <form onSubmit={handleSaveProfile} className="space-y-5">
            <div>
              <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                <FiUser className="h-4 w-4 text-indigo-600" />
                Account Details
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Signed in as <strong className="font-mono">@{user?.username}</strong> ({user?.role})
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Full Name"
                required
                value={profileForm.fullName}
                onChange={(e) => setProfileForm((f) => ({ ...f, fullName: e.target.value }))}
              />
              <Input
                label="Email"
                type="email"
                value={profileForm.email}
                onChange={(e) => setProfileForm((f) => ({ ...f, email: e.target.value }))}
              />
              <Input
                label="Phone"
                value={profileForm.phone}
                onChange={(e) => setProfileForm((f) => ({ ...f, phone: e.target.value }))}
              />
            </div>

            <div className="border-t border-slate-100 pt-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <FiLock className="h-4 w-4 text-indigo-600" />
                Change Password (optional)
              </h3>
              <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Current Password"
                  type="password"
                  placeholder="Required only if changing password"
                  value={profileForm.currentPassword}
                  onChange={(e) =>
                    setProfileForm((f) => ({ ...f, currentPassword: e.target.value }))
                  }
                />
                <Input
                  label="New Password"
                  type="password"
                  placeholder="Min 6 characters"
                  value={profileForm.newPassword}
                  onChange={(e) => setProfileForm((f) => ({ ...f, newPassword: e.target.value }))}
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit" loading={savingProfile}>
                <FiSave className="h-4 w-4" />
                Save Profile
              </Button>
            </div>
          </form>
        </Card>
      ) : tab === "alerts" ? (
        <Card className="max-w-3xl p-6">
          <form onSubmit={handleSaveSystem} className="space-y-6">
            <div>
              <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                <FiBell className="h-4 w-4 text-indigo-600" />
                External Alert Channels (Email, Slack & Telegram)
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Dispatch proactive low-stock, expiring-lot, and overdue-shipment alerts automatically to external ops channels.
              </p>
            </div>

            <label className="flex items-center gap-2.5 text-sm font-medium text-slate-800">
              <input
                type="checkbox"
                disabled={!isAdmin}
                checked={sysForm.enableExternalAlerts}
                onChange={(e) =>
                  setSysForm((f) => ({ ...f, enableExternalAlerts: e.target.checked }))
                }
                className="h-4 w-4 rounded border-slate-300 text-indigo-600"
              />
              Enable External Alert Dispatch on Proactive Scans
            </label>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Input
                  label="Email Recipients (comma-separated)"
                  disabled={!isAdmin}
                  placeholder="ops@company.com, warehouse-lead@company.com"
                  value={sysForm.alertEmailRecipients}
                  onChange={(e) =>
                    setSysForm((f) => ({ ...f, alertEmailRecipients: e.target.value }))
                  }
                />
              </div>
              <div className="sm:col-span-2">
                <Input
                  label="Slack Incoming Webhook URL"
                  disabled={!isAdmin}
                  placeholder="https://hooks.slack.com/services/T000/B000/XXXX"
                  value={sysForm.slackWebhookUrl}
                  onChange={(e) =>
                    setSysForm((f) => ({ ...f, slackWebhookUrl: e.target.value }))
                  }
                />
              </div>
              <Input
                label="Telegram Bot Token"
                type="password"
                disabled={!isAdmin}
                placeholder="123456:ABC-DEF..."
                value={sysForm.telegramBotToken}
                onChange={(e) =>
                  setSysForm((f) => ({ ...f, telegramBotToken: e.target.value }))
                }
              />
              <Input
                label="Telegram Chat ID"
                disabled={!isAdmin}
                placeholder="-1001234567890"
                value={sysForm.telegramChatId}
                onChange={(e) =>
                  setSysForm((f) => ({ ...f, telegramChatId: e.target.value }))
                }
              />
            </div>

            {testResult && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Last Test Dispatch Result
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {Object.entries(testResult).map(([channel, status]) => (
                    <div
                      key={channel}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                    >
                      <span className="font-semibold uppercase text-slate-700">{channel}</span>
                      <p className="mt-0.5 font-mono text-[11px] text-slate-500">{status}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {isAdmin && (
              <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  loading={testingAlert}
                  onClick={handleTestAlerts}
                >
                  <FiSend className="h-4 w-4" />
                  Send Test Alert
                </Button>
                <Button type="submit" loading={savingSys}>
                  <FiSave className="h-4 w-4" />
                  Save Alert Channels
                </Button>
              </div>
            )}
          </form>
        </Card>
      ) : (
        <Card className="max-w-3xl p-6">
          <form onSubmit={handleSaveSystem} className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                  <FiSettings className="h-4 w-4 text-indigo-600" />
                  Organization & Operational Governance
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {isAdmin
                    ? "Changes apply live across the Inventory Management System."
                    : "Read-only view — contact a System Administrator to modify global rules."}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Company / Organization Name"
                disabled={!isAdmin}
                required
                value={sysForm.companyName}
                onChange={(e) => setSysForm((f) => ({ ...f, companyName: e.target.value }))}
              />
              <Input
                label="Operations Contact Email"
                type="email"
                disabled={!isAdmin}
                value={sysForm.companyEmail}
                onChange={(e) => setSysForm((f) => ({ ...f, companyEmail: e.target.value }))}
              />
              <Input
                label="Phone"
                disabled={!isAdmin}
                value={sysForm.companyPhone}
                onChange={(e) => setSysForm((f) => ({ ...f, companyPhone: e.target.value }))}
              />
              <Input
                label="Warehouse HQ Address"
                disabled={!isAdmin}
                value={sysForm.companyAddress}
                onChange={(e) => setSysForm((f) => ({ ...f, companyAddress: e.target.value }))}
              />
              <Select
                label="Default Currency"
                disabled={!isAdmin}
                value={sysForm.defaultCurrency}
                onChange={(e) => setSysForm((f) => ({ ...f, defaultCurrency: e.target.value }))}
              >
                <option value="USD">USD ($)</option>
                <option value="KHR">KHR (៛)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
                <option value="SGD">SGD (S$)</option>
              </Select>
              <Select
                label="Default Timezone"
                disabled={!isAdmin}
                value={sysForm.defaultTimezone}
                onChange={(e) => setSysForm((f) => ({ ...f, defaultTimezone: e.target.value }))}
              >
                <option value="Asia/Phnom_Penh">Asia/Phnom_Penh (UTC+7)</option>
                <option value="Asia/Singapore">Asia/Singapore (UTC+8)</option>
                <option value="UTC">UTC</option>
                <option value="America/New_York">America/New_York</option>
                <option value="Europe/London">Europe/London</option>
              </Select>
            </div>

            <div className="border-t border-slate-100 pt-5">
              <h4 className="mb-3 text-sm font-semibold text-slate-900">
                Inventory Thresholds & Controls
              </h4>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Input
                  label="Default Low-Stock Buffer"
                  type="number"
                  min={0}
                  disabled={!isAdmin}
                  value={sysForm.lowStockThresholdDefault}
                  onChange={(e) =>
                    setSysForm((f) => ({ ...f, lowStockThresholdDefault: e.target.value }))
                  }
                />
                <Input
                  label="Adjustment Approval ($)"
                  type="number"
                  step="0.01"
                  min={0}
                  disabled={!isAdmin}
                  value={sysForm.adjustmentApprovalThreshold}
                  onChange={(e) =>
                    setSysForm((f) => ({ ...f, adjustmentApprovalThreshold: e.target.value }))
                  }
                />
                <Input
                  label="Lot Expiry Warning (Days)"
                  type="number"
                  min={1}
                  disabled={!isAdmin}
                  value={sysForm.expiryWarningDays}
                  onChange={(e) =>
                    setSysForm((f) => ({ ...f, expiryWarningDays: e.target.value }))
                  }
                />
              </div>

              <div className="mt-4 space-y-2.5">
                <label className="flex items-center gap-2.5 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    disabled={!isAdmin}
                    checked={sysForm.enableScheduledAlerts}
                    onChange={(e) =>
                      setSysForm((f) => ({ ...f, enableScheduledAlerts: e.target.checked }))
                    }
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                  />
                  Enable Scheduled Proactive Alert Scans (low stock, expiring lots, overdue POs)
                </label>
                <label className="flex items-center gap-2.5 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    disabled={!isAdmin}
                    checked={sysForm.enableBlindCycleCounts}
                    onChange={(e) =>
                      setSysForm((f) => ({ ...f, enableBlindCycleCounts: e.target.checked }))
                    }
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                  />
                  Enforce Blind Cycle Counts by default for Warehouse Staff
                </label>
              </div>
            </div>

            {isAdmin && (
              <div className="flex justify-end pt-2">
                <Button type="submit" loading={savingSys}>
                  <FiSave className="h-4 w-4" />
                  Save System Settings
                </Button>
              </div>
            )}
          </form>
        </Card>
      )}
    </div>
  );
}
