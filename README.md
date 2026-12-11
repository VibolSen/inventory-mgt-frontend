# Inventory Management Frontend (`inventory-mgt-frontend`)

Modern, **100% Dynamic (`force-dynamic`)** web application for the **Inventory Management System**, built with **Next.js 16 App Router**, **React 19**, **Tailwind CSS 4**, **Recharts**, **React Icons**, and **Motion** — featuring **Dark / Light Theme** and full **English / Khmer (`EN / ខ្មែរ`)** static & dynamic bilingual support with `Kantumruy Pro`.

> **Companion Backend Repository:** [VibolSen/inventory-mgt-backend](https://github.com/VibolSen/inventory-mgt-backend)

---

## Key UI & Role-Based Features
- **Enterprise Navigation Shell:**
  - Role-scoped App Router workspaces (`/admin/*`, `/manager/*`, `/warehouse_staff/*`, `/supplier/*`) across **61 dynamic routes** with automatic role guards.
  - **Collapsible Icon-Rail Sidebar** (`w-64` expanded ↔ `w-[72px]` icon-only rail with tooltips) organized into operational domains.
  - **Enterprise Header:** Live breadcrumbs, **`Ctrl+K` Global Command Search**, **`EN / ខ្មែរ` Language Switcher**, **Dark / Light Theme Toggle**, **Real-Time SSE Notification Pop-Up Drawer** (live push updates, scan now, unread/all filter, mark read/all read), and Settings shortcut.
  - **Split-Screen Login (`/login`):** Light/Dark adaptive brand panel, 4 role quick-fill demo accounts (`Admin`, `Manager`, `Warehouse`, `Supplier`), show/hide password toggle, automatic JWT refresh, and 401 session-expiry redirect.
- **Action-First Dashboard & Detail Views:** Operational snapshot banner, clickable drill-down KPI cards, live Recharts bar chart, **Product Detail Slide-Over Drawer (`DetailDrawer`)** (pricing/margin, reorder policy, live multi-location ATP bin stock, recent movements), and **Printable Barcode / Bin QR & Zebra ZPL II Label Modal**.
- **Full Warehouse & Supply Chain Views:**
  - **Bilingual Catalog & Kitting:** Products, Categories, Suppliers, and Warehouses support both **English (`EN`)** and **Khmer (`ខ្មែរ`)** names/descriptions/addresses dynamically, plus Kitting & BOM assembly/disassembly.
  - **Inbound & Purchasing:** Shipments & Receiving (barcode scan-match, UOM conversion, partial receipts, pending PO cancel), Auto Reordering & Consolidated Draft POs, Suppliers, Supplier Portal (ASNs & 3-Way Match Invoices), Quarantine & RTV.
  - **Warehouse & Fulfillment:** Warehouses & Bins (full CRUD + Directed Putaway + QR/ZPL labels), Inter-Location Transfers & ATP Allocations, Fulfillment Pick Lists (FEFO/FIFO routing, **Camera Barcode Scanner** pack verification, **Print Pick Slip**), Order Returns (RMA), Lot (incl. Edit Lot) & Serial Traceability.
  - **Control, Intelligence & Settings:** Stock Ledger & Supervisor Approvals, Blind Cycle Counts, Valuation & Analytics (FIFO/WAC, GL CSV export, Recharts ABC Pareto chart, Aging, Shrinkage, Demand Forecasting, Multi-Currency Landed Cost), Platform & Webhooks, Staff & Users (with `SUPPLIER` & branch assignment), and **System Settings** (vertical sub-sidebar: Profile/Appearance, Organization Rules, and Email/Slack/Telegram Alert Channels).
- **Testing & DevOps:** Playwright E2E suite (`npm run test:e2e`, 5 tests in `e2e/inventory.spec.ts`), multi-stage [Dockerfile](./Dockerfile), and GitHub Actions CI ([.github/workflows/ci.yml](./.github/workflows/ci.yml)).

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

### Lint, E2E & Production Build
```bash
npm run lint
npm run build
npm run test:e2e
npm run start
```
