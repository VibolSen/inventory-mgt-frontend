"use client";

import React from "react";
import { RoleLayoutFrame } from "@/components/RoleLayoutFrame";
import { ManagerSidebar } from "@/components/sidebars/manager_sidebar";

export default function ManagerLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleLayoutFrame
      allowedRoles={["ADMIN", "MANAGER"]}
      basePath="/manager"
      defaultRedirect="/manager/dashboard"
      headerTitle="Inventory Manager"
      SidebarComponent={ManagerSidebar}
    >
      {children}
    </RoleLayoutFrame>
  );
}
