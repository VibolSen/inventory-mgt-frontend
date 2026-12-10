"use client";

import React from "react";
import { FiAlertOctagon, FiBell, FiCheckSquare, FiClipboard, FiHash, FiHome, FiLayers, FiList, FiMapPin, FiPackage, FiRepeat, FiRotateCcw, FiTruck } from "react-icons/fi";
import { RoleSidebarProps } from "@/components/RoleLayoutFrame";
import { SidebarBase, SidebarNavItem } from "./SidebarBase";

const WAREHOUSE_NAV: SidebarNavItem[] = [
  { label: "Dashboard", href: "/warehouse_staff/dashboard", icon: FiHome },
  { label: "Products", href: "/warehouse_staff/products", icon: FiPackage },
  { label: "Kitting & BOM", href: "/warehouse_staff/kitting", icon: FiLayers },
  { label: "Warehouses & Bins", href: "/warehouse_staff/warehouses", icon: FiMapPin },
  { label: "Transfers & Allocations", href: "/warehouse_staff/transfers", icon: FiRepeat },
  { label: "Fulfillment & Picks", href: "/warehouse_staff/fulfillment", icon: FiList },
  { label: "Order Returns (RMA)", href: "/warehouse_staff/returns", icon: FiRotateCcw },
  { label: "Traceability", href: "/warehouse_staff/traceability", icon: FiHash },
  { label: "Shipments & Receiving", href: "/warehouse_staff/shipments", icon: FiTruck },
  { label: "Quarantine & RTV", href: "/warehouse_staff/rtv", icon: FiAlertOctagon },
  { label: "Stock Adjustments", href: "/warehouse_staff/stock", icon: FiClipboard },
  { label: "Cycle Counts", href: "/warehouse_staff/cycle-counts", icon: FiCheckSquare },
  { label: "Alerts & Notifications", href: "/warehouse_staff/notifications", icon: FiBell },
];

export function WarehouseStaffSidebar(props: RoleSidebarProps) {
  return <SidebarBase {...props} items={WAREHOUSE_NAV} roleLabel="Warehouse Operations" />;
}
