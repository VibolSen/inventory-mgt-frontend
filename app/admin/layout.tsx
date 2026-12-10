"use client";

import React from "react";
import { RoleLayoutFrame } from "@/components/RoleLayoutFrame";
import { AdminSidebar } from "@/components/sidebars/admin_sidebar";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleLayoutFrame
      allowedRoles={["ADMIN"]}
      basePath="/admin"
      defaultRedirect="/admin/dashboard"
      headerTitle="Admin Back-Office"
      SidebarComponent={AdminSidebar}
    >
      {children}
    </RoleLayoutFrame>
  );
}
