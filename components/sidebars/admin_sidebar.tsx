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
  FiUserCheck,
  FiAlertOctagon,
} from "react-icons/fi";
import { RoleSidebarProps } from "@/components/RoleLayoutFrame";
import { SidebarBase, SidebarNavItem } from "./SidebarBase";

const ADMIN_NAV: SidebarNavItem[] = [
  { label: "Dashboard", href: "/admin/dashboard", icon: FiHome },
  { label: "Products", href: "/admin/products", icon: FiPackage },
  { label: "Kitting & BOM", href: "/admin/kitting", icon: FiLayers },
  { label: "Categories", href: "/admin/categories", icon: FiTag },
  { label: "Suppliers", href: "/admin/suppliers", icon: FiBox },
  { label: "Warehouses", href: "/admin/warehouses", icon: FiMapPin },
  { label: "Transfers & Allocations", href: "/admin/transfers", icon: FiRepeat },
  { label: "Fulfillment & Picks", href: "/admin/fulfillment", icon: FiList },
  { label: "Traceability", href: "/admin/traceability", icon: FiHash },
  { label: "Shipments", href: "/admin/shipments", icon: FiTruck },
  { label: "Auto Reordering", href: "/admin/reordering", icon: FiShoppingBag },
  { label: "Quarantine & RTV", href: "/admin/rtv", icon: FiAlertOctagon },
  { label: "Stock & Approvals", href: "/admin/stock", icon: FiClipboard },
  { label: "Cycle Counts", href: "/admin/cycle-counts", icon: FiCheckSquare },
  { label: "Staff & Users", href: "/admin/users", icon: FiUserCheck },
];

export function AdminSidebar(props: RoleSidebarProps) {
  return <SidebarBase {...props} items={ADMIN_NAV} roleLabel="Admin Back-Office" />;
}
