"use client";

import React, { useCallback, useEffect, useState } from "react";
import { FiBell, FiLock, FiMoon, FiSave, FiSend, FiSettings, FiSliders, FiSun, FiUser } from "react-icons/fi";
import { useAuth } from "@/components/AuthProvider";
import { useI18n } from "@/components/I18nProvider";
import { useTheme } from "@/components/ThemeProvider";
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
  const { tText } = useI18n();
  const { theme, setTheme } = useTheme();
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

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        {/* Settings Sub-Sidebar */}
        <aside className="w-full shrink-0 rounded-xl border border-slate-200 bg-white p-2 shadow-xs lg:sticky lg:top-20 lg:w-64">
          <p className="px-3 pb-1.5 pt-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            {tText("Settings")}
          </p>
          <nav className="space-y-1">
            {[
              {
                id: "profile" as const,
                label: tText("My Profile & Password"),
                desc: "Account details & password",
                icon: FiUser,
              },
              {
                id: "system" as const,
                label: tText("Organization & Inventory Rules"),
                desc: "Company, currency & thresholds",
                icon: FiSliders,
              },
              {
                id: "alerts" as const,
                label: tText("Alert Channels (Email / Telegram / Slack)"),
                desc: "External alert webhooks & bots",
                icon: FiBell,
              },
            ].map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex w-full items-start gap-2.5 rounded-lg px-3 py-2.5 text-left transition ${
                    active
                      ? "bg-indigo-50/90 text-indigo-700 shadow-[inset_3px_0_0_0_#4f46e5]"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  <Icon
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      active ? "text-indigo-600" : "text-slate-400"
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold">{item.label}</p>
                    <p className="truncate text-[11px] text-slate-400">{item.desc}</p>
                  </div>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Active Settings Content Panel */}
        <div className="min-w-0 flex-1">
      {loading ? (
        <Card>
          <TableSkeleton rows={4} cols={2} />
        </Card>
      ) : tab === "profile" ? (
        <Card className="max-w-3xl p-6">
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

            <div className="border-t border-slate-100 pt-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                {theme === "dark" ? (
                  <FiMoon className="h-4 w-4 text-indigo-600" />
                ) : (
                  <FiSun className="h-4 w-4 text-indigo-600" />
                )}
                {tText("Appearance")}
              </h3>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setTheme("light")}
                  className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
                    theme === "light"
                      ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <FiSun className="h-3.5 w-3.5" />
                  {tText("Light Mode")}
                </button>
                <button
                  type="button"
                  onClick={() => setTheme("dark")}
                  className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
                    theme === "dark"
                      ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <FiMoon className="h-3.5 w-3.5" />
                  {tText("Dark Mode")}
                </button>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit" loading={savingProfile}>
                <FiSave className="h-4 w-4" />
                {tText("Save Profile")}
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
                  {tText("Send Test Alert")}
                </Button>
                <Button type="submit" loading={savingSys}>
                  <FiSave className="h-4 w-4" />
                  {tText("Save Alert Channels")}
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
                  {tText("Save System Settings")}
                </Button>
              </div>
            )}
          </form>
        </Card>
      )}
        </div>
      </div>
    </div>
  );
}
