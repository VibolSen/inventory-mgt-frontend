"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { FiAlertCircle, FiAlertTriangle, FiCheckCircle, FiInfo, FiX } from "react-icons/fi";

type ToastType = "success" | "error" | "warning" | "info";

interface ToastItem {
  id: string;
  type: ToastType;
  title?: string;
  message: string;
}

interface ToastContextValue {
  show: (type: ToastType, message: string, title?: string) => void;
  success: (message: string, title?: string) => void;
  error: (message: string, title?: string) => void;
  warning: (message: string, title?: string) => void;
  info: (message: string, title?: string) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

const STYLES: Record<ToastType, { wrap: string; icon: React.ComponentType<{ className?: string }> }> = {
  success: {
    wrap: "border-emerald-200 bg-emerald-50 text-emerald-900",
    icon: FiCheckCircle,
  },
  error: {
    wrap: "border-rose-200 bg-rose-50 text-rose-900",
    icon: FiAlertCircle,
  },
  warning: {
    wrap: "border-amber-200 bg-amber-50 text-amber-900",
    icon: FiAlertTriangle,
  },
  info: {
    wrap: "border-indigo-200 bg-indigo-50 text-indigo-900",
    icon: FiInfo,
  },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const show = useCallback(
    (type: ToastType, message: string, title?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, type, title, message }]);
      setTimeout(() => dismiss(id), 4500);
    },
    [dismiss]
  );

  const value: ToastContextValue = {
    show,
    success: (m, t) => show("success", m, t),
    error: (m, t) => show("error", m, t),
    warning: (m, t) => show("warning", m, t),
    info: (m, t) => show("info", m, t),
  };

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed right-4 bottom-4 z-[100] flex w-full max-w-sm flex-col gap-2">
        <AnimatePresence>
          {toasts.map((t) => {
            const cfg = STYLES[t.type];
            const Icon = cfg.icon;
            return (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, y: 16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.96 }}
                transition={{ duration: 0.18 }}
                className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 shadow-md ${cfg.wrap}`}
              >
                <Icon className="mt-0.5 h-4 w-4 shrink-0" />
                <div className="min-w-0 flex-1 text-xs">
                  {t.title && <p className="font-bold">{t.title}</p>}
                  <p className="leading-relaxed">{t.message}</p>
                </div>
                <button
                  onClick={() => dismiss(t.id)}
                  className="rounded p-0.5 opacity-60 hover:opacity-100"
                  aria-label="Dismiss notification"
                >
                  <FiX className="h-3.5 w-3.5" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}
