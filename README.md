# Inventory Management Frontend (`inventory-mgt-frontend`)

Modern web interface for the **Inventory Management System**, built with **Next.js 16**, **React 19**, **Tailwind CSS 4**, **React Icons**, and **Motion** (light theme by default).

> **Companion Backend Repository:** [VibolSen/inventory-mgt-backend](https://github.com/VibolSen/inventory-mgt-backend)

---

## Key Pages & Features
- **Authentication (`/login`):** JWT sign-in with automatic token refresh, role-aware sidebar navigation, and quick-fill demo accounts.
- **Inventory Dashboard (`/`):** Real-time KPIs (Products, Low Stock Alerts, Pending Shipments, Warehouses, Storage Bins, Staff), low-stock table, and recent stock audit movements.
- **Catalog Management (`/products`, `/categories`, `/suppliers`):** Search by SKU/name/barcode, filter by category or low-stock status, and Admin CRUD modals.
- **Warehouses & Multi-Location Stock (`/warehouses`):** Facility & bin hierarchy manager, multi-location stock matrix (on-hand, reserved, in-transit, ATP), and Directed Putaway bin finder.
- **Inbound Shipments & Receiving (`/shipments`):** Create supplier shipments, run cumulative partial delivery check-ins, track back-order balances, and review receipt history.
- **Stock Audit & Approvals (`/stock`):** Filterable stock ledger, reason-coded manual adjustments, and Admin Supervisor Approval queue for high-value adjustments.
- **Staff & RBAC (`/users`):** Admin management of `ADMIN`, `MANAGER`, and `WAREHOUSE_STAFF` accounts.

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
3. Start the development server (`http://localhost:3000`):
   ```bash
   npm run dev
   ```

### Production Build
```bash
npm run build
npm start
```
