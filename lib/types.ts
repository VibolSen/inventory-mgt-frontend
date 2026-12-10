export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  timestamp?: string;
}

export type Role = "ADMIN" | "MANAGER" | "WAREHOUSE_STAFF";
export type UserStatus = "ACTIVE" | "INACTIVE" | "SUSPENDED";
export type ProductStatus = "ACTIVE" | "INACTIVE" | "DISCONTINUED";
export type ShipmentStatus =
  | "PENDING"
  | "PARTIALLY_RECEIVED"
  | "FULLY_RECEIVED"
  | "DAMAGED"
  | "CANCELLED";
export type TransactionType = "SALE" | "RECEIVING" | "ADJUSTMENT" | "DAMAGE" | "RETURN";
export type AdjustmentReasonCode =
  | "DAMAGE"
  | "THEFT"
  | "EXPIRATION"
  | "ADMIN_ERROR"
  | "CYCLE_COUNT"
  | "INITIAL_LOAD"
  | "RECEIVING"
  | "SALE"
  | "OTHER";
export type ApprovalStatus = "APPROVED" | "PENDING_APPROVAL" | "REJECTED";
export type LocationType = "RECEIVING" | "STORAGE" | "QUARANTINE" | "SHIPPING" | "RETAIL";

export interface UserDTO {
  id: number;
  username: string;
  fullName: string;
  email?: string;
  phone?: string;
  role: Role;
  status: UserStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresInMs: number;
  user: UserDTO;
}

export interface CategoryDTO {
  id: number;
  name: string;
  description?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface SupplierDTO {
  id: number;
  name: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  address?: string;
  paymentTerms?: string;
  notes?: string;
  createdAt?: string;
}

export type RtvStatus =
  | "QUARANTINED"
  | "RTV_AUTHORIZED"
  | "SHIPPED_TO_VENDOR"
  | "CREDITED"
  | "WRITTEN_OFF";

export interface ReturnToVendorDTO {
  id: number;
  rtvNumber: string;
  shipmentId?: number;
  shipmentNumber?: string;
  supplierId: number;
  supplierName: string;
  productId: number;
  productSku: string;
  productName: string;
  quarantineLocationId?: number;
  quarantineLocationCode?: string;
  quantity: number;
  unitCost: number;
  totalValue: number;
  status: RtvStatus;
  reason?: string;
  vendorRmaNumber?: string;
  creditAmount?: number;
  notes?: string;
  resolvedAt?: string;
  createdAt?: string;
}

export interface ProductDTO {
  id: number;
  sku: string;
  name: string;
  description?: string;
  barcode?: string;
  unitPrice: number;
  costPrice: number;
  stockQuantity: number;
  minStockLevel: number;
  unitOfMeasure: string;
  categoryId?: number;
  categoryName?: string;
  supplierId?: number;
  supplierName?: string;
  status: ProductStatus;
  lowStock: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ShipmentItemDTO {
  id: number;
  productId: number;
  productName: string;
  productSku: string;
  orderedQuantity: number;
  receivedQuantity: number;
  damagedQuantity: number;
  remainingQuantity: number;
  unitCost: number;
  itemStatus: ShipmentStatus;
  notes?: string;
}

export interface ShipmentReceiptDTO {
  id: number;
  shipmentItemId: number;
  productId: number;
  productName: string;
  productSku: string;
  receivedQuantity: number;
  damagedQuantity: number;
  unitCost: number;
  notes?: string;
  receivedAt?: string;
}

export interface ShipmentDTO {
  id: number;
  shipmentNumber: string;
  supplierId: number;
  supplierName: string;
  trackingNumber?: string;
  userId?: number;
  userName?: string;
  status: ShipmentStatus;
  totalCost: number;
  expectedDate?: string;
  receivedDate?: string;
  notes?: string;
  totalOrderedQuantity: number;
  totalReceivedQuantity: number;
  totalDamagedQuantity: number;
  totalRemainingQuantity: number;
  items: ShipmentItemDTO[];
  receipts: ShipmentReceiptDTO[];
  createdAt?: string;
}

export interface StockTransactionDTO {
  id: number;
  productId: number;
  productName: string;
  productSku: string;
  type: TransactionType;
  beforeBalance?: number;
  quantityChanged: number;
  balanceAfter: number;
  reasonCode?: AdjustmentReasonCode;
  deviceId?: string;
  financialImpact?: number;
  approvalStatus: ApprovalStatus;
  approvedByUserId?: number;
  approvedByUserName?: string;
  approvedAt?: string;
  approvalNotes?: string;
  referenceType?: string;
  referenceId?: string;
  userId?: number;
  userName?: string;
  notes?: string;
  createdAt?: string;
}

export type RtvStatus =
  | "QUARANTINED"
  | "RTV_AUTHORIZED"
  | "SHIPPED_TO_VENDOR"
  | "CREDITED"
  | "WRITTEN_OFF";

export interface ReturnToVendorDTO {
  id: number;
  rtvNumber: string;
  shipmentId?: number;
  shipmentNumber?: string;
  supplierId: number;
  supplierName: string;
  productId: number;
  productSku: string;
  productName: string;
  quarantineLocationId?: number;
  quarantineLocationCode?: string;
  quantity: number;
  unitCost: number;
  totalValue: number;
  status: RtvStatus;
  reason?: string;
  vendorRmaNumber?: string;
  creditAmount?: number;
  notes?: string;
  resolvedAt?: string;
  createdAt?: string;
}

export interface DashboardStatsDTO {
  totalProducts: number;
  totalCategories: number;
  totalSuppliers: number;
  totalWarehouses: number;
  totalLocations: number;
  totalUsers: number;
  lowStockCount: number;
  pendingShipmentsCount: number;
  lowStockProducts: ProductDTO[];
  recentTransactions: StockTransactionDTO[];
}

export interface WarehouseDTO {
  id: number;
  code: string;
  name: string;
  address?: string;
  phone?: string;
  active: boolean;
  locationCount: number;
  createdAt?: string;
}

export interface StorageLocationDTO {
  id: number;
  warehouseId: number;
  warehouseCode: string;
  warehouseName: string;
  code: string;
  zone?: string;
  aisle?: string;
  shelf?: string;
  bin?: string;
  type: LocationType;
  maxCapacity?: number;
  currentOccupancy: number;
  active: boolean;
}

export interface InventoryBalanceDTO {
  id: number;
  productId: number;
  productSku: string;
  productName: string;
  warehouseId: number;
  warehouseCode: string;
  warehouseName: string;
  locationId: number;
  locationCode: string;
  locationType: LocationType;
  onHandQty: number;
  reservedQty: number;
  inTransitQty: number;
  availableToPromiseQty: number;
  updatedAt?: string;
}

export interface UomConversionDTO {
  id: number;
  productId: number;
  productSku: string;
  productName: string;
  baseUom: string;
  uomName: string;
  barcode?: string;
  conversionFactor: number;
  active: boolean;
}

export interface PoScanMatchResponse {
  matched: boolean;
  shipmentItemId?: number;
  productId?: number;
  productSku?: string;
  productName?: string;
  baseUom?: string;
  scannedUom?: string;
  conversionFactor: number;
  scannedQuantity: number;
  convertedBaseQuantity: number;
  orderedQuantity: number;
  alreadyReceivedQuantity: number;
  remainingQuantity: number;
  overReceiptWarning: boolean;
  overReceiptQuantity: number;
  message: string;
}

export type LotStatus = "ACTIVE" | "EXPIRING_SOON" | "EXPIRED" | "QUARANTINED" | "DEPLETED";
export type SerialStatus =
  | "IN_STOCK"
  | "RESERVED"
  | "IN_TRANSIT"
  | "ISSUED"
  | "QUARANTINED"
  | "IN_SERVICE"
  | "WRITTEN_OFF";

export interface InventoryLotDTO {
  id: number;
  lotNumber: string;
  batchCode?: string;
  productId: number;
  productSku: string;
  productName: string;
  locationId?: number;
  locationCode?: string;
  quantity: number;
  manufacturedDate?: string;
  expiryDate?: string;
  daysUntilExpiry?: number;
  status: LotStatus;
  notes?: string;
  createdAt?: string;
}


export type RtvStatus =
  | "QUARANTINED"
  | "RTV_AUTHORIZED"
  | "SHIPPED_TO_VENDOR"
  | "CREDITED"
  | "WRITTEN_OFF";

export interface ReturnToVendorDTO {
  id: number;
  rtvNumber: string;
  shipmentId?: number;
  shipmentNumber?: string;
  supplierId: number;
  supplierName: string;
  productId: number;
  productSku: string;
  productName: string;
  quarantineLocationId?: number;
  quarantineLocationCode?: string;
  quantity: number;
  unitCost: number;
  totalValue: number;
  status: RtvStatus;
  reason?: string;
  vendorRmaNumber?: string;
  creditAmount?: number;
  notes?: string;
  resolvedAt?: string;
  createdAt?: string;
}

export type RtvStatus =
  | "QUARANTINED"
  | "RTV_AUTHORIZED"
  | "SHIPPED_TO_VENDOR"
  | "CREDITED"
  | "WRITTEN_OFF";

export interface ReturnToVendorDTO {
  id: number;
  rtvNumber: string;
  shipmentId?: number;
  shipmentNumber?: string;
  supplierId: number;
  supplierName: string;
  productId: number;
  productSku: string;
  productName: string;
  quarantineLocationId?: number;
  quarantineLocationCode?: string;
  quantity: number;
  unitCost: number;
  totalValue: number;
  status: RtvStatus;
  reason?: string;
  vendorRmaNumber?: string;
  creditAmount?: number;
  notes?: string;
  resolvedAt?: string;
  createdAt?: string;
}

export interface SerialAssetDTO {
  id: number;
  serialNumber: string;
  productId: number;
  productSku: string;
  productName: string;
  locationId?: number;
  locationCode?: string;
  status: SerialStatus;
  warrantyStartDate?: string;
  warrantyExpiryDate?: string;
  underWarranty: boolean;
  lastInspectionDate?: string;
  serviceHistory?: string;
  notes?: string;
  createdAt?: string;
}

export type RtvStatus =
  | "QUARANTINED"
  | "RTV_AUTHORIZED"
  | "SHIPPED_TO_VENDOR"
  | "CREDITED"
  | "WRITTEN_OFF";

export interface ReturnToVendorDTO {
  id: number;
  rtvNumber: string;
  shipmentId?: number;
  shipmentNumber?: string;
  supplierId: number;
  supplierName: string;
  productId: number;
  productSku: string;
  productName: string;
  quarantineLocationId?: number;
  quarantineLocationCode?: string;
  quantity: number;
  unitCost: number;
  totalValue: number;
  status: RtvStatus;
  reason?: string;
  vendorRmaNumber?: string;
  creditAmount?: number;
  notes?: string;
  resolvedAt?: string;
  createdAt?: string;
}
