"use client";

import React from "react";
import {
  FiAlertOctagon,
  FiBarChart2,
  FiBell,
  FiBox,
  FiCheckSquare,
  FiClipboard,
  FiCpu,
  FiFileText,
  FiHash,
  FiHome,
  FiLayers,
  FiList,
  FiMapPin,
  FiPackage,
  FiRepeat,
  FiRotateCcw,
  FiShoppingBag,
  FiTag,
  FiTruck,
  FiUserCheck,
} from "react-icons/fi";
import { RoleSidebarProps } from "@/components/RoleLayoutFrame";
import { SidebarBase, SidebarNavSection } from "./SidebarBase";

const ADMIN_SECTIONS: SidebarNavSection[] = [
  {
    title: "Overview",
    items: [
      { label: "Dashboard", href: "/admin/dashboard", icon: FiHome },
      { label: "Alerts & Notifications", href: "/admin/notifications", icon: FiBell },
    ],
  },
  {
    title: "Catalog & BOM",
    items: [
      { label: "Products", href: "/admin/products", icon: FiPackage },
      { label: "Kitting & BOM", href: "/admin/kitting", icon: FiLayers },
      { label: "Categories", href: "/admin/categories", icon: FiTag },
    ],
  },
  {
    title: "Inbound & Purchasing",
    items: [
      { label: "Shipments & Receiving", href: "/admin/shipments", icon: FiTruck },
      { label: "Auto Reordering", href: "/admin/reordering", icon: FiShoppingBag },
      { label: "Suppliers", href: "/admin/suppliers", icon: FiBox },
      { label: "Supplier Portal", href: "/admin/supplier-portal", icon: FiFileText },
      { label: "Quarantine & RTV", href: "/admin/rtv", icon: FiAlertOctagon },
    ],
  },
  {
    title: "Warehouse & Fulfillment",
    items: [
      { label: "Warehouses & Bins", href: "/admin/warehouses", icon: FiMapPin },
      { label: "Transfers & Allocations", href: "/admin/transfers", icon: FiRepeat },
      { label: "Fulfillment & Picks", href: "/admin/fulfillment", icon: FiList },
      { label: "Order Returns (RMA)", href: "/admin/returns", icon: FiRotateCcw },
      { label: "Traceability", href: "/admin/traceability", icon: FiHash },
    ],
  },
  {
    title: "Stock Control & Audit",
    items: [
      { label: "Stock & Approvals", href: "/admin/stock", icon: FiClipboard },
      { label: "Cycle Counts", href: "/admin/cycle-counts", icon: FiCheckSquare },
    ],
  },
  {
    title: "Intelligence & System",
    items: [
      { label: "Valuation & Analytics", href: "/admin/analytics", icon: FiBarChart2 },
      { label: "Platform & Webhooks", href: "/admin/platform", icon: FiCpu },
      { label: "Staff & Users", href: "/admin/users", icon: FiUserCheck },
    ],
  },
];

export function AdminSidebar(props: RoleSidebarProps) {
  return <SidebarBase {...props} sections={ADMIN_SECTIONS} roleLabel="Admin Back-Office" />;
}
