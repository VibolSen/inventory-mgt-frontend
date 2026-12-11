"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import {
  FiAlertCircle,
  FiCheckCircle,
  FiEye,
  FiEyeOff,
  FiGlobe,
  FiLock,
  FiMoon,
  FiSun,
  FiUser,
} from "react-icons/fi";
import { useAuth } from "@/components/AuthProvider";
import { useI18n } from "@/components/I18nProvider";
import { useTheme } from "@/components/ThemeProvider";

const DEMO_ACCOUNTS = [
  { label: "Admin", role: "Back-Office", username: "admin", password: "admin123" },
  { label: "Manager", role: "Operations", username: "manager1", password: "manager123" },
  { label: "Warehouse", role: "Floor Staff", username: "warehouse1", password: "warehouse123" },
  { label: "Supplier", role: "Vendor Portal", username: "supplier1", password: "supplier123" },
];

const HIGHLIGHTS = [
  "Multi-warehouse bin locations & real-time ATP reservations",
  "FEFO/FIFO guided picking, barcode verification & blind cycle counts",
  "Automated replenishment POs, 3-way invoice match & FIFO/WAC valuation",
];

export default function LoginPage() {
  const { login } = useAuth();
  const { locale, toggleLocale, tText } = useI18n();
  const { theme, toggleTheme } = useTheme();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(username, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid username or password");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen grid-cols-1 bg-slate-50 lg:grid-cols-12">
      {/* Left Enterprise Brand Panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden border-r border-slate-200 bg-gradient-to-br from-indigo-50 via-white to-sky-50 p-12 text-slate-900 lg:col-span-5 lg:flex">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-indigo-200/40 blur-3xl" />
        <div className="absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-sky-200/40 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white p-1.5 shadow-xs ring-1 ring-slate-200">
            <img
              src="/logo/inventory.svg"
              alt="Inventory IMS"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <p className="text-base font-bold tracking-tight text-slate-900">Inventory IMS</p>
            <p className="text-xs text-slate-500">{tText("Enterprise Warehouse & Stock Control")}</p>
          </div>
        </div>

        <div className="relative space-y-6">
          <h2 className="text-3xl font-bold leading-tight tracking-tight text-slate-900">
            {tText("Real-time visibility from receiving dock to outbound dispatch.")}
          </h2>
          <ul className="space-y-3 text-sm text-slate-600">
            {HIGHLIGHTS.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <FiCheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative text-xs text-slate-500">
          Role-Based Access Control • Immutable Audit Ledger • JWT Secured
        </div>
      </div>

      {/* Right Sign-In Form */}
      <div className="relative flex items-center justify-center p-6 lg:col-span-7">
        <div className="absolute right-6 top-6 flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            title={theme === "dark" ? tText("Light Mode") : tText("Dark Mode")}
            aria-label="Toggle theme"
            className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-600 shadow-xs transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
          >
            {theme === "dark" ? <FiSun className="h-3.5 w-3.5 text-amber-400" /> : <FiMoon className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={toggleLocale}
            title="Switch Language (English / Khmer)"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 shadow-xs transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
          >
            <FiGlobe className="h-3.5 w-3.5" />
            <span>{locale === "en" ? "EN" : "ខ្មែរ"}</span>
          </button>
        </div>
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
          className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm"
        >
          <div className="mb-6 flex flex-col items-center text-center lg:items-start lg:text-left">
            <img
              src="/logo/inventory.svg"
              alt="Inventory IMS"
              className="mb-3 h-12 w-12 object-contain lg:hidden"
            />
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {tText("Welcome back")}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {tText("Sign in with your operator account to access your workspace")}
            </p>
          </div>

          {error && (
            <div className="mb-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              <FiAlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                {tText("Username")}
              </label>
              <div className="relative">
                <FiUser className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. admin"
                  className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                {tText("Password")}
              </label>
              <div className="relative">
                <FiLock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-10 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <FiEyeOff className="h-4 w-4" /> : <FiEye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? tText("Signing in...") : tText("Sign In")}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-5">
            <p className="mb-2.5 text-xs font-medium text-slate-500">
              {tText("Quick-fill demo role accounts")}
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.username}
                  type="button"
                  onClick={() => {
                    setUsername(acc.username);
                    setPassword(acc.password);
                  }}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-left transition hover:border-indigo-300 hover:bg-indigo-50"
                >
                  <div className="text-xs font-semibold text-slate-800">{acc.label}</div>
                  <div className="text-[10px] text-slate-500">{acc.role}</div>
                </button>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
