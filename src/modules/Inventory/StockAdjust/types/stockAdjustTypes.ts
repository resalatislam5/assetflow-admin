import type { Response } from '../../../../common/types/common.type';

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

export interface IStockAdjustment {
  id: number;
  stock_id?: number;
  batch_id?: number | null;
  batch_number?: string | null;
  branch_id?: number | null;
  branch_name?: string | null;
  branch_code?: string | null;
  warehouse_id?: number | null;
  warehouse_name?: string | null;
  warehouse_code?: string | null;
  product_id?: number;
  product_title: string;
  product_sku: string;
  product_image?: string;
  variant_id?: number | null;
  variant_name?: string | null;
  variant_sku?: string | null;
  transaction_type: TransactionType;
  quantity_change: number;
  previous_quantity: number;
  new_quantity: number;
  reference_type?: string | null;
  reference_id?: string | null;
  notes?: string | null;
  created_by?: number | null;
  created_by_name?: string | null;
  created_by_email?: string | null;
  created_at: string;
}

export interface IStockAdjustmentSummary {
  total_added: number;
  total_deducted: number;
  net_variance: number;
}

export interface IStockAdjustmentListResponse
  extends Response<IStockAdjustment[]> {
  summary?: IStockAdjustmentSummary;
}

export interface ICreateStockAdjustmentPayload {
  stock_id?: number;
  branch_id?: number;
  warehouse_id?: number;
  product_id: number;
  variant_id?: number;
  unit_id?: number;
  batch_id?: number;
  transaction_type: 'MANUAL_ADJUSTMENT' | 'DAMAGED' | 'EXPIRED';
  quantity_change: number;
  safety_stock?: number;
  notes?: string;
}

export interface IStockAdjustmentQuery {
  page?: number;
  limit?: number;
  search?: string;
  branch_id?: number | string;
  warehouse_id?: number | string;
  product_id?: number | string;
  transaction_type?: string;
  start_date?: string;
  end_date?: string;
}
