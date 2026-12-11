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
import { SidebarBase, SidebarNavSection } from "./SidebarBase";

const MANAGER_SECTIONS: SidebarNavSection[] = [
  {
    title: "Overview",
    items: [
      { label: "Dashboard", href: "/manager/dashboard", icon: FiHome },
      { label: "Alerts & Notifications", href: "/manager/notifications", icon: FiBell },
    ],
  },
  {
    title: "Catalog & BOM",
    items: [
      { label: "Products", href: "/manager/products", icon: FiPackage },
      { label: "Kitting & BOM", href: "/manager/kitting", icon: FiLayers },
      { label: "Categories", href: "/manager/categories", icon: FiTag },
    ],
  },
  {
    title: "Inbound & Purchasing",
    items: [
      { label: "Shipments & Receiving", href: "/manager/shipments", icon: FiTruck },
      { label: "Auto Reordering", href: "/manager/reordering", icon: FiShoppingBag },
      { label: "Suppliers", href: "/manager/suppliers", icon: FiBox },
      { label: "Supplier Portal", href: "/manager/supplier-portal", icon: FiFileText },
      { label: "Quarantine & RTV", href: "/manager/rtv", icon: FiAlertOctagon },
    ],
  },
  {
    title: "Warehouse & Fulfillment",
    items: [
      { label: "Warehouses & Bins", href: "/manager/warehouses", icon: FiMapPin },
      { label: "Transfers & Allocations", href: "/manager/transfers", icon: FiRepeat },
      { label: "Fulfillment & Picks", href: "/manager/fulfillment", icon: FiList },
      { label: "Order Returns (RMA)", href: "/manager/returns", icon: FiRotateCcw },
      { label: "Traceability", href: "/manager/traceability", icon: FiHash },
    ],
  },
  {
    title: "Control & Analytics",
    items: [
      { label: "Stock Audit", href: "/manager/stock", icon: FiClipboard },
      { label: "Cycle Counts", href: "/manager/cycle-counts", icon: FiCheckSquare },
      { label: "Valuation & Analytics", href: "/manager/analytics", icon: FiBarChart2 },
    ],
  },
];

export function ManagerSidebar(props: RoleSidebarProps) {
  return <SidebarBase {...props} sections={MANAGER_SECTIONS} roleLabel="Inventory Manager" />;
}
