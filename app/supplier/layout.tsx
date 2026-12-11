"use client";

import React from "react";
import { RoleLayoutFrame } from "@/components/RoleLayoutFrame";
import { SupplierSidebar } from "@/components/sidebars/supplier_sidebar";

export default function SupplierLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleLayoutFrame
      allowedRoles={["SUPPLIER", "ADMIN"]}
      basePath="/supplier"
      defaultRedirect="/supplier/portal"
      headerTitle="Supplier Vendor Portal"
      SidebarComponent={SupplierSidebar}
    >
      {children}
    </RoleLayoutFrame>
  );
}
