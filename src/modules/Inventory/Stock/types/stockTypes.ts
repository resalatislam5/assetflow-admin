import type { IProductUnitMeta } from '../../../../common/utils/uomFormat';

export type TransactionType =
  | 'PURCHASE_RECEIVED'
  | 'PURCHASE_RETURN'
  | 'POS_SALE'
  | 'POS_RETURN'
  | 'ORDER_RESERVATION'
  | 'ORDER_SHIPPED'
  | 'ORDER_CANCELLED'
  | 'ORDER_RETURNED'
  | 'TRANSFER_OUT'
  | 'TRANSFER_IN'
  | 'MANUAL_ADJUSTMENT'
  | 'DAMAGED'
  | 'EXPIRED'
  | 'OPENING_STOCK';

export type StockStatusType = 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';

export type ExpiryStatusType = 'EXPIRED' | 'NEAR_EXPIRY' | 'VALID';

export interface IStock {
  id: number | string;
  branch_id?: number | string;
  branch_name?: string;
  warehouse_id: number | string;
  product_id: number | string;
  variant_id?: number | string;
  quantity_on_hand: number;
  quantity_reserved: number;
  available_quantity?: number;
  safety_stock: number;
  bin_location?: string;
  warehouse_name?: string;
  warehouse_code?: string;
  product_title?: string;
  product_sku?: string;
  product_barcode?: string;
  unit_name?: string;
  unit_code?: string;
  product_units?: IProductUnitMeta[];
  category_name?: string;
  brand_name?: string;
  variant_name?: string;
  variant_sku?: string;
  stock_status?: StockStatusType;
  updated_at?: string;
}

export interface IAdjustStockPayload {
  stock_id?: number | string;
  branch_id?: number | string;
  warehouse_id?: number | string;
  product_id?: number | string;
  variant_id?: number | string;
  unit_id?: number | string;
  quantity_change: number;
  transaction_type: TransactionType;
  safety_stock?: number;
  bin_location?: string;
  notes?: string;
}

export interface ISetSafetyStockPayload {
  stock_id?: number | string;
  warehouse_id?: number | string;
  product_id?: number | string;
  variant_id?: number | string;
  safety_stock: number;
}

export interface IStockLog {
  id: number | string;
  stock_id: number | string;
  branch_id?: number | string;
  branch_name?: string;
  warehouse_id?: number | string;
  batch_id?: number | string;
  batch_number?: string;
  transaction_type: TransactionType;
  quantity_change: number;
  previous_quantity: number;
  new_quantity: number;
  reference_type?: string;
  reference_id?: string;
  notes?: string;
  product_title?: string;
  product_sku?: string;
  warehouse_name?: string;
  variant_name?: string;
  created_by_name?: string;
  created_by_email?: string;
  created_at: string;
}

export interface IStockBatch {
  id: number | string;
  batch_number: string;
  branch_id?: number | string | null;
  branch_name?: string | null;
  warehouse_id: number | string;
  warehouse_name?: string;
  product_id: number | string;
  product_title?: string;
  product_sku?: string;
  variant_id?: number | string | null;
  variant_name?: string;
  purchase_id?: number | string | null;
  purchase_item_id?: number | string | null;
  quantity: number;
  remaining_quantity: number;
  purchase_price: number;
  mrp?: number;
  mfg_date?: string | null;
  expiry_date?: string | null;
  is_opening_stock?: boolean;
  expiry_status?: ExpiryStatusType;
  notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface IStockBatchQuery {
  limit?: number;
  skip?: number;
  page?: number;
  search?: string;
  branch_id?: number | string;
  warehouse_id?: number | string;
  product_id?: number | string;
  batch_number?: string;
  expiry_status?: ExpiryStatusType | '';
  has_remaining?: boolean;
}

export interface IStockSerial {
  id: number | string;
  branch_id?: number | string | null;
  branch_name?: string;
  warehouse_id: number | string;
  warehouse_name?: string;
  product_id: number | string;
  product_title?: string;
  variant_id?: number | string | null;
  variant_name?: string;
  batch_id?: number | string | null;
  batch_number?: string;
  serial_number: string;
  status: 'AVAILABLE' | 'SOLD' | 'DEFECTIVE' | 'TRANSFERRED' | 'RETURNED';
  notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface IOpeningStockItemPayload {
  product_id: number | string;
  variant_id?: number | string | null;
  unit_id?: number | string | null;
  quantity: number;
  purchase_price: number;
  mrp?: number;
  mfg_date?: string | null;
  expiry_date?: string | null;
  bin_location?: string | null;
  notes?: string;
}

export interface ICreateOpeningStockPayload {
  branch_id?: number | string | null;
  warehouse_id: number | string;
  items: IOpeningStockItemPayload[];
}

export interface IStocktakeItemPayload {
  stock_id?: number | string;
  product_id: number | string;
  variant_id?: number | string | null;
  counted_quantity: number;
  notes?: string;
}

export interface IBulkStocktakePayload {
  warehouse_id: number | string;
  branch_id?: number | string | null;
  notes?: string;
  items: IStocktakeItemPayload[];
}

export interface IBulkStocktakeResult {
  total_items: number;
  adjusted_count: number;
  unchanged_count: number;
  adjustments: Array<{
    stock_id: number;
    product_id: number;
    previous_quantity: number;
    counted_quantity: number;
    variance: number;
  }>;
}

export interface IInventorySummary {
  totalWarehouses: number;
  totalStockOnHand: number;
  totalReservedStock: number;
  lowStockCount: number;
  outOfStockCount: number;
  nearExpiryBatchCount: number;
  expiredBatchCount: number;
}

export interface IStockQuery {
  limit?: number;
  skip?: number;
  page?: number;
  search?: string;
  branch_id?: number | string;
  warehouse_id?: number | string;
  product_id?: number | string;
  stock_status?: StockStatusType | '';
}
