"use client";

import React from "react";
import { InventoryDashboardView } from "./InventoryDashboardView";

export function ManagerDashboardView() {
  return (
    <InventoryDashboardView
      basePath="/manager"
      title="Inventory Manager Dashboard"
      subtitle="Monitor stock thresholds, supplier shipments, and warehouse movements"
    />
  );
}
