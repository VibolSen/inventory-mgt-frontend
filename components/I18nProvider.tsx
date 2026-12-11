"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export type Locale = "en" | "km";

const STORAGE_KEY = "ims_locale";

const DICTIONARY: Record<Locale, Record<string, string>> = {
  en: {
    "header.quickSearch": "Quick search SKUs or pages...",
    "header.notifications": "Live Alerts & Notifications",
    "header.unreadAlerts": "unread alert(s)",
    "header.scanNow": "Scan Now",
    "header.readAll": "Read All",
    "header.unread": "Unread",
    "header.all": "All",
    "header.noAlerts": "No alerts to show",
    "header.settings": "Settings",
    "header.signOut": "Sign Out",
    "header.liveConnected": "Live SSE connected",
    "header.searchPlaceholder": "Type a module name or SKU/barcode...",
    "header.matchingProducts": "Matching Products / SKUs",
    "header.quickNavigation": "Quick Navigation",
    "footer.text": "Inventory Management System (IMS) • Real-Time Warehouse & Stock Operations",
    "route.dashboard": "Dashboard",
    "route.products": "Products",
    "route.kitting": "Kitting & BOM",
    "route.categories": "Categories",
    "route.suppliers": "Suppliers",
    "route.supplier-portal": "Supplier Portal",
    "route.portal": "Supplier Portal",
    "route.warehouses": "Warehouses & Bins",
    "route.transfers": "Transfers & Allocations",
    "route.fulfillment": "Fulfillment & Picks",
    "route.returns": "Order Returns (RMA)",
    "route.traceability": "Lot & Serial Traceability",
    "route.shipments": "Shipments & Receiving",
    "route.reordering": "Auto Reordering",
    "route.rtv": "Quarantine & RTV",
    "route.stock": "Stock & Approvals",
    "route.cycle-counts": "Cycle Counts",
    "route.notifications": "Alerts & Notifications",
    "route.analytics": "Valuation & Analytics",
    "route.platform": "Platform & Webhooks",
    "route.users": "Staff & Users",
    "route.settings": "System Settings",
  },
  km: {
    "header.quickSearch": "ស្វែងរក SKU ឬទំព័រ...",
    "header.notifications": "ការជូនដំណឹងផ្ទាល់",
    "header.unreadAlerts": "ការជូនដំណឹងមិនទាន់អាន",
    "header.scanNow": "ស្កេនឥឡូវ",
    "header.readAll": "អានទាំងអស់",
    "header.unread": "មិនទាន់អាន",
    "header.all": "ទាំងអស់",
    "header.noAlerts": "មិនមានការជូនដំណឹងទេ",
    "header.settings": "ការកំណត់",
    "header.signOut": "ចាកចេញ",
    "header.liveConnected": "ភ្ជាប់ SSE ផ្ទាល់",
    "header.searchPlaceholder": "វាយឈ្មោះមុខងារ ឬ SKU/បាកូដ...",
    "header.matchingProducts": "ផលិតផល / SKU ដែលត្រូវគ្នា",
    "header.quickNavigation": "ការចូលទៅកាន់រហ័ស",
    "footer.text": "ប្រព័ន្ធគ្រប់គ្រងស្តុក (IMS) • ប្រតិបត្តិការឃ្លាំង និងស្តុកតាមពេលវេលាជាក់ស្តែង",
    "route.dashboard": "ផ្ទាំងគ្រប់គ្រង",
    "route.products": "ផលិតផល",
    "route.kitting": "ការផ្សំ និង BOM",
    "route.categories": "ប្រភេទទំនិញ",
    "route.suppliers": "អ្នកផ្គត់ផ្គង់",
    "route.supplier-portal": "ផតថលអ្នកផ្គត់ផ្គង់",
    "route.portal": "ផតថលអ្នកផ្គត់ផ្គង់",
    "route.warehouses": "ឃ្លាំង និងទីតាំង",
    "route.transfers": "ការផ្ទេរស្តុក",
    "route.fulfillment": "ការរៀបចំបញ្ជាទិញ",
    "route.returns": "ការប្រគល់ទំនិញ (RMA)",
    "route.traceability": "តាមដានឡូត៍ និងស៊េរី",
    "route.shipments": "ការដឹកជញ្ជូន និងទទួលទំនិញ",
    "route.reordering": "បញ្ជាទិញស្វ័យប្រវត្តិ",
    "route.rtv": "ទំនិញខូច និង RTV",
    "route.stock": "ស្តុក និងការអនុម័ត",
    "route.cycle-counts": "ការរាប់ស្តុក",
    "route.notifications": "ការជូនដំណឹង",
    "route.analytics": "របាយការណ៍ និងតម្លៃស្តុក",
    "route.platform": "ប្រព័ន្ធ និង Webhooks",
    "route.users": "បុគ្គលិក និងអ្នកប្រើប្រាស់",
    "route.settings": "ការកំណត់ប្រព័ន្ធ",
  },
};

/** Direct English-to-Khmer phrase dictionary used across Sidebars, PageHeaders, StatusBadges, Dashboards & Views */
const KM_PHRASES: Record<string, string> = {
  // Console / Role Titles
  "Admin Back-Office": "ការគ្រប់គ្រងអ្នកគ្រប់គ្រង",
  "Admin Console": "ផ្ទាំងអ្នកគ្រប់គ្រង",
  "Inventory Manager": "អ្នកគ្រប់គ្រងស្តុក",
  "Manager Console": "ផ្ទាំងអ្នកគ្រប់គ្រងប្រតិបត្តិការ",
  "Warehouse Operations": "ប្រតិបត្តិការឃ្លាំង",
  "Supplier Portal": "ផតថលអ្នកផ្គត់ផ្គង់",
  "Supplier Vendor Portal": "ផតថលអ្នកផ្គត់ផ្គង់",

  // Sidebar Sections
  Overview: "ទិដ្ឋភាពទូទៅ",
  "Catalog & BOM": "កាតាឡុក និង BOM",
  "Inbound & Purchasing": "ការនាំចូល និងការបញ្ជាទិញ",
  "Inbound & Receiving": "ការនាំចូល និងការទទួលទំនិញ",
  "Warehouse & Fulfillment": "ឃ្លាំង និងការរៀបចំបញ្ជាទិញ",
  "Floor Operations": "ប្រតិបត្តិការឃ្លាំង",
  "Stock Control & Audit": "ការគ្រប់គ្រង និងសវនកម្មស្តុក",
  "Control & Analytics": "ការគ្រប់គ្រង និងវិភាគ",
  "Stock & Counts": "ស្តុក និងការរាប់ស្តុក",
  "Intelligence & System": "របាយការណ៍ និងប្រព័ន្ធ",
  "Vendor Self-Service": "សេវាអ្នកផ្គត់ផ្គង់",

  // Sidebar Items
  Dashboard: "ផ្ទាំងគ្រប់គ្រង",
  Products: "ផលិតផល",
  "Products Lookup": "ស្វែងរកផលិតផល",
  "Kitting & BOM": "ការផ្សំ និង BOM",
  Categories: "ប្រភេទទំនិញ",
  "Shipments & Receiving": "ការដឹកជញ្ជូន និងទទួលទំនិញ",
  "Auto Reordering": "បញ្ជាទិញស្វ័យប្រវត្តិ",
  Suppliers: "អ្នកផ្គត់ផ្គង់",
  "Quarantine & RTV": "ទំនិញខូច និង RTV",
  "Warehouses & Bins": "ឃ្លាំង និងទីតាំង",
  "Transfers & Allocations": "ការផ្ទេរ និងការកក់ស្តុក",
  "Fulfillment & Picks": "ការរៀបចំ និងរើសទំនិញ",
  "Order Returns (RMA)": "ការប្រគល់ទំនិញ (RMA)",
  Traceability: "ការតាមដានឡូត៍ និងស៊េរី",
  "Stock & Approvals": "ស្តុក និងការអនុម័ត",
  "Stock Audit": "សវនកម្មស្តុក",
  "Stock Adjustments": "ការកែសម្រួលស្តុក",
  "Cycle Counts": "ការរាប់ស្តុក",
  "Blind Cycle Counts": "ការរាប់ស្តុកដោយមិនបង្ហាញចំនួន",
  "Valuation & Analytics": "តម្លៃស្តុក និងវិភាគ",
  "Platform & Webhooks": "ប្រព័ន្ធ និង Webhooks",
  "Staff & Users": "បុគ្គលិក និងអ្នកប្រើប្រាស់",
  Settings: "ការកំណត់",
  "ASNs & Invoices": "ASN និងវិក្កយបត្រ",
  "Account Settings": "ការកំណត់គណនី",

  // Page Titles & Subtitles
  "Admin Inventory Dashboard": "ផ្ទាំងគ្រប់គ្រងស្តុកអ្នកគ្រប់គ្រង",
  "Manager Inventory Dashboard": "ផ្ទាំងគ្រប់គ្រងស្តុកអ្នកចាត់ការ",
  "Warehouse Operations Dashboard": "ផ្ទាំងប្រតិបត្តិការឃ្លាំង",
  "Full-enterprise stock health, pending shipments, low-stock alerts, and audit ledger":
    "ស្ថានភាពស្តុកទូទាំងសហគ្រាស ការដឹកជញ្ជូនរង់ចាំ ការជូនដំណឹងស្តុកទាប និងបញ្ជីសវនកម្ម",
  "Product Catalog": "កាតាឡុកផលិតផល",
  "Unified SKU catalog, pricing, barcode lookup, and real-time stock levels":
    "កាតាឡុក SKU រួម តម្លៃ ការស្វែងរកបាកូដ និងកម្រិតស្តុកផ្ទាល់",
  "Organize your product catalog into structured inventory categories":
    "រៀបចំកាតាឡុកផលិតផលជាប្រភេទទំនិញមានរចនាសម្ព័ន្ធ",
  "Manage wholesale vendors, contact details, and payment terms":
    "គ្រប់គ្រងអ្នកផ្គត់ផ្គង់ ព័ត៌មានទំនាក់ទំនង និងលក្ខខណ្ឌទូទាត់",
  "Warehouses & Multi-Location Stock": "ឃ្លាំង និងស្តុកតាមទីតាំងច្រើន",
  "Facility hierarchy (zone/aisle/shelf/bin), multi-site stock matrix, and directed putaway":
    "រចនាសម្ព័ន្ធឃ្លាំង (តំបន់/ច្រក/ធ្នើរ/ទីតាំង) តារាងស្តុក និងការដាក់ទំនិញ",
  "Inbound Shipments & UOM Receiving": "ការដឹកជញ្ជូនចូល និងការទទួលតាមឯកតា",
  "PO barcode scan matching, automatic UOM conversions, over-receipt flagging, and partial receiving":
    "ការស្កេនបាកូដ PO បម្លែងឯកតាស្វ័យប្រវត្តិ និងការទទួលទំនិញជាដំណាក់កាល",
  "Stock Audit Ledger & Approvals": "បញ្ជីសវនកម្មស្តុក និងការអនុម័ត",
  "Immutable stock movement history, reason-coded adjustments, and supervisor approval queue":
    "ប្រវត្តិចលនាស្តុក ការកែសម្រួលមានមូលហេតុ និងការរង់ចាំការអនុម័ត",
  "Blind Cycle Counts & Variance": "ការរាប់ស្តុក និងភាពខុសគ្នា",
  "Schedule blind physical stock counts, enforce mandatory recounts on discrepancies, and post audited CYCLE_COUNT adjustments.":
    "កំណត់កាលវិភាគរាប់ស្តុកជាក់ស្តែង ផ្ទៀងផ្ទាត់ភាពខុសគ្នា និងកែសម្រួលស្តុកដោយមានសវនកម្ម។",
  "Transfers & Order Allocations": "ការផ្ទេរស្តុក និងការកក់សម្រាប់បញ្ជាទិញ",
  "Move stock between warehouse bins with in-transit tracking, and reserve Available-to-Promise (ATP) stock for outbound orders.":
    "ផ្ទេរស្តុករវាងឃ្លាំងដោយតាមដានពេលដឹកជញ្ជូន និងកក់ស្តុក ATP សម្រាប់ការបញ្ជាទិញ។",
  "Warehouse Fulfillment & Pick Lists": "ការរៀបចំបញ្ជាទិញ និងបញ្ជីរើសទំនិញ",
  "Generate Single, Batch, or Wave pick lists with automated FEFO/FIFO lot & bin routing, barcode pack verification, and carrier dispatch.":
    "បង្កើតបញ្ជីរើសទំនិញតាម FEFO/FIFO ផ្ទៀងផ្ទាត់បាកូដពេលវេចខ្ចប់ និងការដឹកជញ្ជូនចេញ។",
  "Reverse Logistics & Order Returns (RMA)": "ការប្រគល់ទំនិញត្រឡប់ (RMA)",
  "Inspect returned outbound order items and apply Restock, Quarantine, or Write-Off dispositions with full audit trail.":
    "ត្រួតពិនិត្យទំនិញដែលប្រគល់ត្រឡប់ និងសម្រេចដាក់ចូលស្តុកវិញ ដាក់ដោយឡែក ឬកាត់ចោល។",
  "Lot, Expiry & Serial Traceability": "ការតាមដានឡូត៍ ថ្ងៃផុតកំណត់ និងលេខស៊េរី",
  "FEFO lot/batch expiration monitoring and serialized asset warranty & inspection history":
    "តាមដានថ្ងៃផុតកំណត់ឡូត៍តាម FEFO និងប្រវត្តិលេខស៊េរីផលិតផល",
  "Kitting & Bill of Materials (BOM)": "ការផ្សំឈុត និងបញ្ជីសមាសធាតុ (BOM)",
  "Define multi-component product bundles, track real-time buildable kit capacity, and assemble or disassemble kits with automatic component stock deduction.":
    "កំណត់ផលិតផលជាឈុត តាមដានសមត្ថភាពផ្សំ និងដំឡើងឬរុះរើឈុតដោយកាត់ស្តុកស្វ័យប្រវត្តិ។",
  "Damaged Goods Quarantine & RTV": "ទំនិញខូច និងការប្រគល់ទៅអ្នកផ្គត់ផ្គង់ (RTV)",
  "Triage damaged inbound stock, authorize Return-to-Vendor (RMA), track vendor credits, or execute write-offs":
    "គ្រប់គ្រងទំនិញខូច អនុញ្ញាតការប្រគល់ទៅអ្នកផ្គត់ផ្គង់ និងតាមដានឥណទាន។",
  "Supplier Collaboration & 3-Way Match": "កិច្ចសហការអ្នកផ្គត់ផ្គង់ និងការផ្ទៀងផ្ទាត់ ៣ ផ្លូវ",
  "Manage vendor Advance Shipping Notices (ASNs) and automate 3-way invoice matching (PO vs. Warehouse Receipt vs. Vendor Invoice).":
    "គ្រប់គ្រង ASN របស់អ្នកផ្គត់ផ្គង់ និងផ្ទៀងផ្ទាត់វិក្កយបត្រ ៣ ផ្លូវដោយស្វ័យប្រវត្តិ។",
  "Financial Valuation, Analytics & Forecasting": "តម្លៃស្តុក វិភាគ និងការព្យាករណ៍",
  "FIFO & WAC inventory valuation, General Ledger export, ABC classification, demand velocity forecasting, and multi-currency landed cost.":
    "ការគណនាតម្លៃស្តុក FIFO/WAC ការនាំចេញ GL ចំណាត់ថ្នាក់ ABC និងការព្យាករណ៍តម្រូវការ។",
  "Proactive Alerts & Notifications": "ការជូនដំណឹង និងការព្រមានផ្ទាល់",
  "Real-time alerts for low-stock breaches, expiring lots, overdue vendor shipments, and pending adjustment approvals.":
    "ការជូនដំណឹងសម្រាប់ស្តុកទាប ឡូត៍ជិតផុតកំណត់ ការដឹកជញ្ជូនយឺត និងការរង់ចាំអនុម័ត។",
  "Platform Integrations, Import/Export & Webhooks": "ការភ្ជាប់ប្រព័ន្ធ នាំចូល/នាំចេញ និង Webhooks",
  "Self-service CSV exports, batch product imports, outbound event webhooks, and offline mobile sync endpoints.":
    "ការនាំចេញ/នាំចូល CSV ការកំណត់ Webhooks និងការធ្វើសមកាលកម្មទិន្នន័យ។",
  "Staff & RBAC Users": "បុគ្គលិក និងសិទ្ធិអ្នកប្រើប្រាស់ (RBAC)",
  "Manage system administrators, inventory managers, and warehouse operators":
    "គ្រប់គ្រងអ្នកគ្រប់គ្រងប្រព័ន្ធ អ្នកចាត់ការស្តុក និងបុគ្គលិកឃ្លាំង",
  "System Settings": "ការកំណត់ប្រព័ន្ធ",
  "Manage your operator profile, password security, organization details, and inventory governance thresholds.":
    "គ្រប់គ្រងព័ត៌មានផ្ទាល់ខ្លួន ពាក្យសម្ងាត់ ព័ត៌មានស្ថាប័ន និងច្បាប់គ្រប់គ្រងស្តុក។",
  "Automated Reordering & Replenishment": "ការបញ្ជាទិញបំពេញស្តុកស្វ័យប្រវត្តិ",

  // Dashboard KPIs & Actions
  "Total Products": "ផលិតផលសរុប",
  "Low Stock Alerts": "ការជូនដំណឹងស្តុកទាប",
  "Pending Shipments": "ការដឹកជញ្ជូនរង់ចាំ",
  Warehouses: "ឃ្លាំងសរុប",
  "Storage Bins": "ទីតាំងផ្ទុក",
  "Active Operators": "បុគ្គលិកសកម្ម",
  "Below minimum threshold": "ក្រោមកម្រិតអប្បបរមា",
  "Active facilities": "ឃ្លាំងដែលកំពុងដំណើរការ",
  "Zones, aisles & shelves": "តំបន់ ច្រក និងធ្នើរ",
  "RBAC staff accounts": "គណនីបុគ្គលិក RBAC",
  "Operational Snapshot:": "សង្ខេបប្រតិបត្តិការ៖",
  "Receive PO": "ទទួលទំនិញ PO",
  "Pick Lists": "បញ្ជីរើសទំនិញ",
  Refresh: "ផ្ទុកឡើងវិញ",

  // Settings Tabs & Buttons
  "My Profile & Password": "ព័ត៌មានផ្ទាល់ខ្លួន និងពាក្យសម្ងាត់",
  "Organization & Inventory Rules": "ស្ថាប័ន និងច្បាប់ស្តុក",
  "Alert Channels (Email / Telegram / Slack)": "បណ្តាញជូនដំណឹង (Email / Telegram / Slack)",
  "Save Profile": "រក្សាទុកព័ត៌មាន",
  "Save System Settings": "រក្សាទុកការកំណត់ប្រព័ន្ធ",
  "Save Alert Channels": "រក្សាទុកបណ្តាញជូនដំណឹង",
  "Send Test Alert": "ផ្ញើការជូនដំណឹងសាកល្បង",
  Appearance: "រូបរាងប្រព័ន្ធ",
  "Light Mode": "ផ្ទៃភ្លឺ (Light)",
  "Dark Mode": "ផ្ទៃងងឹត (Dark)",

  // Stock View & Common Action Buttons
  "Adjust Stock": "កែសម្រួលស្តុក",
  "All Transaction Types": "ប្រភេទប្រតិបត្តិការទាំងអស់",
  Approve: "អនុម័ត",
  Reject: "បដិសេធ",
  Save: "រក្សាទុក",
  Cancel: "បោះបង់",
  Close: "បិទ",
  Confirm: "បញ្ជាក់",
  "Confirm Action": "បញ្ជាក់សកម្មភាព",
  Create: "បង្កើត",
  Edit: "កែប្រែ",
  Delete: "លុប",
  Discontinue: "ឈប់ប្រើ",
  Label: "ស្លាក",
  "Print Label": "បោះពុម្ពស្លាក",
  "Download ZPL": "ទាញយក ZPL",
  "View Details": "មើលព័ត៌មានលម្អិត",
  "Edit Product": "កែប្រែផលិតផល",
  "Pricing & Margin": "តម្លៃ និងប្រាក់ចំណេញ",
  "Stock & Reorder Policy": "ស្តុក និងគោលការណ៍បញ្ជាទិញ",
  "Multi-Location Bin Stock": "ស្តុកតាមទីតាំងឃ្លាំង",
  "Recent Stock Movements": "ចលនាស្តុកថ្មីៗ",
  "Product Barcode Label": "ស្លាកបាកូដផលិតផល",
  "Warehouse Bin QR Label": "ស្លាក QR ទីតាំងឃ្លាំង",
  "New Product": "បន្ថែមផលិតផល",
  "New Category": "បន្ថែមប្រភេទទំនិញ",
  "New Supplier": "បន្ថែមអ្នកផ្គត់ផ្គង់",
  "New Warehouse": "បន្ថែមឃ្លាំង",
  "New Bin": "បន្ថែមទីតាំងផ្ទុក",
  "New Shipment": "បង្កើតការដឹកជញ្ជូន",
  "New Transfer": "បង្កើតការផ្ទេរស្តុក",
  "New User": "បន្ថែមអ្នកប្រើប្រាស់",
  "Add Item": "បន្ថែមទំនិញ",
  "Add Line": "បន្ថែមជួរ",
  "Add BOM Component": "បន្ថែមសមាសធាតុ BOM",
  "Add Webhook": "បន្ថែម Webhook",
  "Create Bin": "បង្កើតទីតាំង",
  "Create Draft Transfer": "បង្កើតការផ្ទេរព្រាង",
  "Create Pick List": "បង្កើតបញ្ជីរើសទំនិញ",
  "Create Shipment": "បង្កើតការដឹកជញ្ជូន",
  "Generate Pick List": "បង្កើតបញ្ជីរើសទំនិញ",
  "Schedule Cycle Count": "កំណត់កាលវិភាគរាប់ស្តុក",
  "Schedule Session": "កំណត់កាលវិភាគ",
  "Reserve Stock": "កក់ស្តុក",
  "Submit ASN": "ដាក់ស្នើ ASN",
  "Submit Invoice": "ដាក់ស្នើវិក្កយបត្រ",
  "Submit Adjustment": "ដាក់ស្នើការកែសម្រួល",
  "Submit Count": "ដាក់ស្នើការរាប់ស្តុក",
  "Run Alert Scan": "ស្កេនការជូនដំណឹង",
  "Run 3-Way Match": "ផ្ទៀងផ្ទាត់ ៣ ផ្លូវ",
  "Run Batch Import": "នាំចូលទិន្នន័យជាក្រុម",
  "Mark Read": "សម្គាល់ថាបានអាន",
  "Mark All Read": "អានទាំងអស់",
  "Register Lot": "ចុះឈ្មោះឡូត៍",
  "Register Serial": "ចុះឈ្មោះលេខស៊េរី",
  "Log Order Return": "កត់ត្រាការប្រគល់ទំនិញ",
  "Log RMA": "កត់ត្រា RMA",
  "Inspect & Process": "ត្រួតពិនិត្យ និងដំណើរការ",
  "Apply Dispositions": "អនុវត្តការសម្រេច",
  "Quarantine & Open RTV": "ដាក់ដោយឡែក និងបើក RTV",
  "Authorize RMA": "អនុញ្ញាត RMA",
  "Pack Verify": "ផ្ទៀងផ្ទាត់ការវេចខ្ចប់",
  "Verify Scan": "ផ្ទៀងផ្ទាត់ការស្កេន",
  "Confirm Picked": "បញ្ជាក់បានរើស",
  "Confirm Shipped": "បញ្ជាក់បានដឹកជញ្ជូន",
  "Confirm Check-In": "បញ្ជាក់ការទទួលចូល",
  "Dispatch / Ship": "ដឹកជញ្ជូនចេញ",
  Ship: "ដឹកជញ្ជូន",
  Credit: "ឥណទាន",
  "Write Off": "កាត់ចោល",
  "Match PO Line": "ផ្គូផ្គង PO",
  "Find Optimal Bins": "ស្វែងរកទីតាំងសមស្រប",
  "Export GL Journal CSV": "នាំចេញ GL CSV",
  "Calculate & Apply Landed Cost": "គណនាថ្លៃដើមនាំចូល",
  "Save Product": "រក្សាទុកផលិតផល",
  "Save BOM Component": "រក្សាទុកសមាសធាតុ BOM",
  "Save Balance": "រក្សាទុកសមតុល្យ",
  "Save Log": "រក្សាទុកកំណត់ត្រា",
  "Save Supplier": "រក្សាទុកអ្នកផ្គត់ផ្គង់",
  "Save Thresholds": "រក្សាទុកកម្រិតកំណត់",
  "Save UOM Rule": "រក្សាទុកច្បាប់ឯកតា",
  "Save User": "រក្សាទុកអ្នកប្រើប្រាស់",
  "Save Webhook": "រក្សាទុក Webhook",
  "No cycle count sessions found": "មិនមានកាលវិភាគរាប់ស្តុកទេ",
  "No fulfillment pick lists found": "មិនមានបញ្ជីរើសទំនិញទេ",
  "No product bundles configured": "មិនមានឈុតផលិតផលទេ",
  "No alerts to review": "មិនមានការជូនដំណឹងទេ",
  "No webhooks configured": "មិនមាន Webhook ទេ",
  "No order returns recorded": "មិនមានការប្រគល់ទំនិញទេ",
  "No quarantine or RTV records": "មិនមានកំណត់ត្រា RTV ទេ",
  "No Advance Shipping Notices yet": "មិនទាន់មាន ASN ទេ",
  "No vendor invoices submitted": "មិនទាន់មានវិក្កយបត្រអ្នកផ្គត់ផ្គង់ទេ",
  "No stock transfers found": "មិនមានការផ្ទេរស្តុកទេ",
  "No order allocations found": "មិនមានការកក់ស្តុកទេ",

  // Login Page
  "Welcome back": "សូមស្វាគមន៍ត្រឡប់មកវិញ",
  "Sign in with your operator account to access your workspace":
    "ចូលគណនីបុគ្គលិករបស់អ្នកដើម្បីចូលប្រើប្រព័ន្ធ",
  Username: "ឈ្មោះអ្នកប្រើប្រាស់",
  Password: "ពាក្យសម្ងាត់",
  "Sign In": "ចូលប្រព័ន្ធ",
  "Signing in...": "កំពុងចូលប្រព័ន្ធ...",
  "Quick-fill demo role accounts": "ជ្រើសរើសគណនីសាកល្បងរហ័ស",
  "Enterprise Warehouse & Stock Control": "ការគ្រប់គ្រងឃ្លាំង និងស្តុកសហគ្រាស",
  "Real-time visibility from receiving dock to outbound dispatch.":
    "ការតាមដានស្តុកតាមពេលវេលាជាក់ស្តែង ពីការទទួលទំនិញរហូតដល់ការដឹកជញ្ជូនចេញ។",

  // Status Badges & Roles
  ADMIN: "អ្នកគ្រប់គ្រង",
  MANAGER: "អ្នកចាត់ការ",
  WAREHOUSE_STAFF: "បុគ្គលិកឃ្លាំង",
  SUPPLIER: "អ្នកផ្គត់ផ្គង់",
  ACTIVE: "សកម្ម",
  INACTIVE: "អសកម្ម",
  SUSPENDED: "ផ្អាក",
  APPROVED: "បានអនុម័ត",
  PENDING: "រង់ចាំ",
  PENDING_APPROVAL: "រង់ចាំការអនុម័ត",
  REJECTED: "បានបដិសេធ",
  FULLY_RECEIVED: "បានទទួលគ្រប់",
  PARTIALLY_RECEIVED: "ទទួលបានខ្លះ",
  RECEIVING: "ការទទួលទំនិញ",
  ADJUSTMENT: "ការកែសម្រួល",
  DAMAGED: "ខូចខាត",
  DAMAGE: "ខូចខាត",
  RETURN: "ប្រគល់ត្រឡប់",
  DISCONTINUED: "ឈប់ប្រើ",
  DRAFT: "ព្រាង",
  IN_TRANSIT: "កំពុងដឹកជញ្ជូន",
  RECEIVED: "បានទទួល",
  CANCELLED: "បានលុបចោល",
  COMPLETED: "បានបញ្ចប់",
  IN_PROGRESS: "កំពុងដំណើរការ",
  OPEN: "បើក",
  PICKED: "បានរើស",
  PACKED: "បានវេចខ្ចប់",
  SHIPPED: "បានដឹកជញ្ជូន",
  MATCHED: "ត្រូវគ្នា",
  INFO: "ព័ត៌មាន",
  WARNING: "ព្រមាន",
  CRITICAL: "បន្ទាន់",
  STORAGE: "ឃ្លាំងផ្ទុក",
  QUARANTINE: "ដាក់ដោយឡែក",
  SHIPPING: "ការដឹកជញ្ជូន",
  RETAIL: "លក់រាយ",
};

interface I18nContextValue {
  locale: Locale;
  setLocale: (loc: Locale) => void;
  toggleLocale: () => void;
  t: (key: string, fallback?: string) => string;
  tText: (englishText: string) => string;
  pickLang: (en?: string | null, km?: string | null) => string;
}

const I18nContext = createContext<I18nContextValue>({
  locale: "en",
  setLocale: () => {},
  toggleLocale: () => {},
  t: (key, fallback) => fallback ?? key,
  tText: (englishText) => englishText,
  pickLang: (en) => en || "",
});

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "en" || saved === "km") {
      setLocaleState(saved);
      document.documentElement.lang = saved;
    }
  }, []);

  const setLocale = useCallback((loc: Locale) => {
    setLocaleState(loc);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, loc);
      document.documentElement.lang = loc;
    }
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale(locale === "en" ? "km" : "en");
  }, [locale, setLocale]);

  const t = useCallback(
    (key: string, fallback?: string) => {
      return DICTIONARY[locale][key] ?? DICTIONARY.en[key] ?? fallback ?? key;
    },
    [locale]
  );

  const tText = useCallback(
    (englishText: string) => {
      if (locale === "en" || !englishText) return englishText;
      return KM_PHRASES[englishText] ?? englishText;
    },
    [locale]
  );

  const pickLang = useCallback(
    (en?: string | null, km?: string | null) => {
      if (locale === "km" && km && km.trim()) return km;
      return en || "";
    },
    [locale]
  );

  return (
    <I18nContext.Provider value={{ locale, setLocale, toggleLocale, t, tText, pickLang }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}
