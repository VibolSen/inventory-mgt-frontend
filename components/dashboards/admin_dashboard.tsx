"use client";

import React from "react";
import { InventoryDashboardView } from "./InventoryDashboardView";

export function AdminDashboardView() {
  return (
    <InventoryDashboardView
      basePath="/admin"
      title="Admin Inventory Dashboard"
      subtitle="Full-enterprise stock health, pending shipments, low-stock alerts, and audit ledger"
    />
  );
}
