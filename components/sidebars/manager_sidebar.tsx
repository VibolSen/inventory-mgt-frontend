"use client";

import React from "react";
import {
  FiBox,
  FiCheckSquare,
  FiClipboard,
  FiHash,
  FiHome,
  FiLayers,
  FiList,
  FiMapPin,
  FiPackage,
  FiRepeat,
  FiShoppingBag,
  FiTag,
  FiTruck,
  FiAlertOctagon,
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
  { label: "Traceability", href: "/manager/traceability", icon: FiHash },
  { label: "Shipments", href: "/manager/shipments", icon: FiTruck },
  { label: "Auto Reordering", href: "/manager/reordering", icon: FiShoppingBag },
  { label: "Quarantine & RTV", href: "/manager/rtv", icon: FiAlertOctagon },
  { label: "Stock Audit", href: "/manager/stock", icon: FiClipboard },
  { label: "Cycle Counts", href: "/manager/cycle-counts", icon: FiCheckSquare },
];

export function ManagerSidebar(props: RoleSidebarProps) {
  return <SidebarBase {...props} items={MANAGER_NAV} roleLabel="Inventory Manager" />;
}
