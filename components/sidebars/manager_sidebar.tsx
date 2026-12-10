"use client";

import React from "react";
import {
  FiAlertOctagon,
  FiBarChart2,
  FiBell,
  FiBox,
  FiCheckSquare,
  FiClipboard,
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
} from "react-icons/fi";
import { RoleSidebarProps } from "@/components/RoleLayoutFrame";
import { SidebarBase, SidebarNavItem } from "./SidebarBase";

const MANAGER_NAV: SidebarNavItem[] = [
  { label: "Dashboard", href: "/manager/dashboard", icon: FiHome },
  { label: "Products", href: "/manager/products", icon: FiPackage },
  { label: "Kitting & BOM", href: "/manager/kitting", icon: FiLayers },
  { label: "Categories", href: "/manager/categories", icon: FiTag },
  { label: "Suppliers", href: "/manager/suppliers", icon: FiBox },
  { label: "Warehouses", href: "/manager/warehouses", icon: FiMapPin },
  { label: "Transfers & Allocations", href: "/manager/transfers", icon: FiRepeat },
  { label: "Fulfillment & Picks", href: "/manager/fulfillment", icon: FiList },
  { label: "Order Returns (RMA)", href: "/manager/returns", icon: FiRotateCcw },
  { label: "Traceability", href: "/manager/traceability", icon: FiHash },
  { label: "Shipments", href: "/manager/shipments", icon: FiTruck },
  { label: "Supplier Portal", href: "/manager/supplier-portal", icon: FiFileText },
  { label: "Auto Reordering", href: "/manager/reordering", icon: FiShoppingBag },
  { label: "Quarantine & RTV", href: "/manager/rtv", icon: FiAlertOctagon },
  { label: "Stock Audit", href: "/manager/stock", icon: FiClipboard },
  { label: "Cycle Counts", href: "/manager/cycle-counts", icon: FiCheckSquare },
  { label: "Alerts & Notifications", href: "/manager/notifications", icon: FiBell },
  { label: "Valuation & Analytics", href: "/manager/analytics", icon: FiBarChart2 },
];

export function ManagerSidebar(props: RoleSidebarProps) {
  return <SidebarBase {...props} items={MANAGER_NAV} roleLabel="Inventory Manager" />;
}
