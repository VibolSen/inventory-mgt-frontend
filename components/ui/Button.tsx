"use client";

import React from "react";
import { useI18n } from "@/components/I18nProvider";

type Variant = "primary" | "secondary" | "success" | "danger" | "ghost";
type Size = "sm" | "md" | "lg";

const VARIANT_CLASSES: Record<Variant, string> = {
  primary: "bg-indigo-600 text-white hover:bg-indigo-700 border-transparent shadow-xs",
  secondary: "bg-white text-slate-700 hover:bg-slate-50 border-slate-200 shadow-xs",
  success: "bg-emerald-600 text-white hover:bg-emerald-700 border-transparent shadow-xs",
  danger: "bg-rose-600 text-white hover:bg-rose-700 border-transparent shadow-xs",
  ghost: "bg-transparent text-slate-600 hover:bg-slate-100 border-transparent",
};

const SIZE_CLASSES: Record<Size, string> = {
  sm: "px-2.5 py-1.5 text-xs",
  md: "px-3.5 py-2 text-xs",
  lg: "px-4 py-2.5 text-sm",
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  className = "",
  children,
  ...props
}: ButtonProps) {
  const { locale, tText } = useI18n();

  const renderedChildren =
    locale === "en"
      ? children
      : React.Children.map(children, (child) => {
          if (typeof child === "string") {
            const trimmed = child.trim();
            if (!trimmed) return child;
            return tText(trimmed);
          }
          return child;
        });

  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg border font-semibold transition disabled:cursor-not-allowed disabled:opacity-55 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {loading && (
        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
      )}
      {renderedChildren}
    </button>
  );
}
