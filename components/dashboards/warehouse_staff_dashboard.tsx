"use client";

import React from "react";
import { InventoryDashboardView } from "./InventoryDashboardView";

export function WarehouseStaffDashboardView() {
  return (
    <InventoryDashboardView
      basePath="/warehouse_staff"
      title="Warehouse Operations Dashboard"
      subtitle="Dock receiving queue, low-stock bin alerts, and recent stock movements"
    />
  );
}
