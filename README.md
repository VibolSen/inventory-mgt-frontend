# Inventory Management Frontend (`inventory-mgt-frontend`)

Modern, **100% Dynamic (`force-dynamic`)** web application for the **Inventory Management System**, built with **Next.js 16 App Router**, **React 19**, **Tailwind CSS 4**, **Recharts**, **React Icons**, and **Motion** (light theme).

> **Companion Backend Repository:** [VibolSen/inventory-mgt-backend](https://github.com/VibolSen/inventory-mgt-backend)

---

## Key UI & Role-Based Features
- **Enterprise Navigation Shell:**
  - Role-scoped App Router workspaces (`/admin/*`, `/manager/*`, `/warehouse_staff/*`) with automatic role guards.
  - **Collapsible Icon-Rail Sidebar** (`w-64` expanded ↔ `w-[72px]` icon-only rail with tooltips) organized into operational domains (`Overview`, `Catalog & BOM`, `Inbound & Purchasing`, `Warehouse & Fulfillment`, `Stock Control & Audit`, `Intelligence & System`).
  - **Enterprise Header:** Live breadcrumbs, **`Ctrl+K` Global Command Search** (instant SKU/barcode lookup & module jump), **Dynamic Notification Pop-Up Drawer** (live scan, unread/all filter, mark read/all read), and Settings shortcut.
  - **Split-Screen Login (`/login`):** Brand panel, show/hide password toggle, automatic JWT refresh, and 401 session-expiry redirect.
- **Action-First Dashboard:** Operational snapshot banner, clickable drill-down KPI cards, live **Low Stock vs. Minimum Threshold** Recharts bar chart, low-stock table, and real-time audit movements.
- **Full Warehouse & Supply Chain Views:**
  - **Catalog & Kitting:** Products (with reorder/max/lead-time/BOM flags & `ConfirmDialog`), Kitting & BOM assembly/disassembly, Categories.
  - **Inbound & Purchasing:** Shipments & Receiving (barcode scan-match, UOM conversion, partial receipts), Auto Reordering & Consolidated Draft POs, Suppliers, Supplier Portal (ASNs & 3-Way Match Invoices), Quarantine & RTV.
  - **Warehouse & Fulfillment:** Warehouses & Bins (Directed Putaway), Inter-Location Transfers & ATP Allocations, Fulfillment Pick Lists (FEFO/FIFO routing, **Camera Barcode Scanner** pack verification, **Print Pick Slip**), Order Returns (RMA), Lot & Serial Traceability.
  - **Control, Intelligence & Settings:** Stock Ledger & Supervisor Approvals, Blind Cycle Counts, Valuation & Analytics (FIFO/WAC, GL CSV export, Recharts ABC Pareto chart, Aging, Shrinkage, Demand Forecasting, Multi-Currency Landed Cost), Platform & Webhooks (CSV exports, batch import, webhook delivery logs), Staff & Users, and **System Settings** (profile/password + global governance rules).
- **DevOps:** Multi-stage [Dockerfile](./Dockerfile) and GitHub Actions CI ([.github/workflows/ci.yml](./.github/workflows/ci.yml)).

---

## Getting Started

### Prerequisites
- Node.js 20+
- Running backend API from [VibolSen/inventory-mgt-backend](https://github.com/VibolSen/inventory-mgt-backend) (default: `http://localhost:8085`)

### Local Setup
1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure `.env.local` in the project root:
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:8085
   ```
3. Start development server (`http://localhost:3000`):
   ```bash
   npm run dev
   ```

### Lint & Production Build
```bash
npm run lint
npm run build
npm run start
```
