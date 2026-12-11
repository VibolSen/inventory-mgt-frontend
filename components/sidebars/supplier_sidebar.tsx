"use client";

import React from "react";
import { FiFileText, FiSettings } from "react-icons/fi";
import { RoleSidebarProps } from "@/components/RoleLayoutFrame";
import { SidebarBase, SidebarNavSection } from "./SidebarBase";

const SUPPLIER_SECTIONS: SidebarNavSection[] = [
  {
    title: "Vendor Self-Service",
    items: [
      { label: "ASNs & Invoices", href: "/supplier/portal", icon: FiFileText },
      { label: "Account Settings", href: "/supplier/settings", icon: FiSettings },
    ],
  },
];

export function SupplierSidebar(props: RoleSidebarProps) {
  return (
    <SidebarBase {...props} sections={SUPPLIER_SECTIONS} roleLabel="Supplier Portal" />
  );
}
