export type SupplierLedgerType = 'DEBIT' | 'CREDIT';

export type SupplierLedgerTransactionType =
  | 'OPENING_BALANCE'
  | 'PURCHASE_INVOICE'
  | 'PURCHASE_PAYMENT'
  | 'SUPPLIER_PAYMENT'
  | 'PURCHASE_RETURN'
  | 'BALANCE_ADJUSTMENT'
  | 'MANUAL';

export interface ISupplierLedgerItem {
  id: number;
  supplier_id: number;
  supplier_name: string;
  supplier_phone: string;
  voucher_no: string;
  transaction_date: string;
  transaction_type: SupplierLedgerTransactionType;
  purchase_id?: number;
  purchase_number?: string;
  payment_id?: number;
  payment_number?: string;
  type: SupplierLedgerType;
  amount: number;
  balance?: number;
  description?: string;
  created_by_name?: string;
  created_at: string;
}

export interface ISupplierLedgerSummary {
  total_debit: number;
  total_credit: number;
  current_balance: number;
}

export type ISupplierLedgerQuery = Partial<{
  supplier_id: string | number;
  from_date: string;
  to_date: string;
  type: SupplierLedgerType;
  transaction_type: SupplierLedgerTransactionType;
  search: string;
  limit: number;
  skip: number;
  page: number;
}>;
