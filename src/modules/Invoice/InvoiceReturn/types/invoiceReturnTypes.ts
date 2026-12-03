export type ReturnStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'COMPLETED';

export type ReturnReason =
  | 'DEFECTIVE'
  | 'WRONG_ITEM'
  | 'EXCHANGE'
  | 'CUSTOMER_RETURN'
  | 'OTHER';

export type RefundStatus = 'PENDING' | 'COMPLETED' | 'REJECTED';

export type ReturnItemCondition = 'GOOD' | 'DAMAGED';

export interface IInvoiceReturnItem {
  id: number | string;
  return_id: number | string;
  invoice_item_id?: number | string;
  unit_id?: number | null;
  unit_name?: string | null;
  conversion_factor?: number;
  quantity: number;
  base_quantity?: number;
  refund_amount: number;
  item_condition?: ReturnItemCondition;
  batch_id?: number | null;
  batch_number?: string | null;
  serial_numbers?: string[];
  reason?: string;
  product_title?: string;
  sku?: string;
  variant_name?: string | null;
  unit_price?: number;
}

export interface IInvoiceReturn {
  id: number | string;
  return_number: string;
  invoice_id?: number | string;
  branch_id?: number | string;
  branch_name?: string;
  warehouse_id?: number | string;
  warehouse_name?: string;
  customer_id?: number | string;
  return_date?: string;
  return_reason: ReturnReason;
  status: ReturnStatus;
  refund_status: RefundStatus;
  refund_amount: number;
  notes?: string;
  processed_by?: number | string;
  processed_by_name?: string;
  created_at: string;
  updated_at?: string;
  invoice_number?: string;
  customer_code?: string;
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string;
  items?: IInvoiceReturnItem[];
}

export interface ICreateInvoiceReturnItem {
  invoice_item_id: number | string;
  unit_id?: number | string | null;
  quantity: number;
  refund_amount: number;
  item_condition?: ReturnItemCondition;
  batch_id?: number | string | null;
  serial_numbers?: string[];
  reason?: string;
}

export interface ICreateInvoiceReturn {
  invoice_id: number | string;
  branch_id?: number | string;
  warehouse_id?: number | string;
  customer_id?: number | string;
  return_date?: string;
  return_reason: ReturnReason;
  refund_amount?: number;
  notes?: string;
  items: ICreateInvoiceReturnItem[];
}

export interface IUpdateReturnStatus {
  status: ReturnStatus;
  refund_status?: RefundStatus;
  refund_amount?: number;
  notes?: string;
}

export interface IInvoiceReturnQuery {
  limit?: number;
  skip?: number;
  page?: number;
  search?: string;
  status?: ReturnStatus | '';
  refund_status?: RefundStatus | '';
  invoice_id?: number | string;
  branch_id?: number | string;
  warehouse_id?: number | string;
  customer_id?: number | string;
}

export interface IInvoiceReturnSummary {
  totalReturns: number;
  pendingReturns: number;
  requestedReturns: number;
  approvedReturns: number;
  rejectedReturns: number;
  refundedReturns: number;
  completedReturns: number;
  totalRefundAmount: number;
}

export interface IReturnableInvoiceBatch {
  batch_id: number;
  batch_number: string;
  quantity: number;
  purchase_price: number;
}

export interface IReturnableInvoiceItem {
  id: number;
  invoice_item_id: number;
  product_id: number;
  variant_id: number | null;
  warehouse_id: number | null;
  unit_id: number | null;
  unit_name: string | null;
  conversion_factor: number;
  product_title: string;
  variant_name: string | null;
  sku: string;
  unit_price: number;
  sold_quantity: number;
  sold_base_quantity: number;
  already_returned_base_quantity: number;
  remaining_returnable_base_quantity: number;
  remaining_returnable_quantity: number;
  total_amount: number;
  batches: IReturnableInvoiceBatch[];
  serials: string[];
}

export interface IReturnableInvoice {
  id: number;
  invoice_number: string;
  customer_id: number | null;
  customer_name: string | null;
  customer_phone: string | null;
  branch_id: number | null;
  branch_name: string | null;
  warehouse_id: number | null;
  warehouse_name: string | null;
  status: string;
  payment_status: string;
  grand_total_amount: number;
  paid_amount: number;
  due_amount: number;
  items: IReturnableInvoiceItem[];
}

export type IOrderReturn = IInvoiceReturn;
export type IOrderReturnItem = IInvoiceReturnItem;
export type ICreateOrderReturn = ICreateInvoiceReturn;
export type IUpdateInvoiceReturnStatus = IUpdateReturnStatus;
export type IOrderReturnQuery = IInvoiceReturnQuery;
export type IOrderReturnSummary = IInvoiceReturnSummary;
