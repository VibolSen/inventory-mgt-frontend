"use client";

import React from "react";
import { useI18n } from "@/components/I18nProvider";

export function Footer() {
  const { t } = useI18n();
  return (
    <footer className="border-t border-slate-200 bg-white px-6 py-3 text-center text-xs text-slate-400">
      {t("footer.text")}
    </footer>
  );
}
