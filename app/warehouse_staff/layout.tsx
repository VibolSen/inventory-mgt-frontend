"use client";

import React from "react";
import { RoleLayoutFrame } from "@/components/RoleLayoutFrame";
import { WarehouseStaffSidebar } from "@/components/sidebars/warehouse_staff_sidebar";

export default function WarehouseStaffLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleLayoutFrame
      allowedRoles={["ADMIN", "MANAGER", "WAREHOUSE_STAFF"]}
      basePath="/warehouse_staff"
      defaultRedirect="/warehouse_staff/dashboard"
      headerTitle="Warehouse Operations"
      SidebarComponent={WarehouseStaffSidebar}
    >
      {children}
    </RoleLayoutFrame>
  );
}
