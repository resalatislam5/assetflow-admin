export type MoneyReceiptPaymentType =
  | 'CASH'
  | 'BANK'
  | 'MOBILE_BANKING'
  | 'CARD'
  | 'CHEQUE'
  | 'OTHER';
export type MoneyReceiptChargeType = 'PERCENTAGE' | 'FIXED';
export type MoneyReceiptMode = 'INVOICE' | 'MULTI_INVOICE' | 'ADVANCE';
export type MoneyReceiptStatus = 'CLEARED' | 'PENDING_CLEARANCE' | 'BOUNCED';

export interface IMoneyReceiptAllocationInput {
  invoice_id: number | string;
  amount: number;
}

export interface IMoneyReceiptAllocation {
  id: number;
  invoice_id: number;
  invoice_number: string;
  invoice_grand_total: number;
  invoice_paid_amount: number;
  invoice_due_amount: number;
  invoice_payment_status: string;
  allocated_amount: number;
}

export interface ICreateMoneyReceipt {
  receipt_mode?: MoneyReceiptMode;
  order_id?: number | string;
  invoice_id?: number | string;
  customer_id?: number | string;
  branch_id?: number | string;
  account_id: number | string;
  payment_type: MoneyReceiptPaymentType;
  amount: number;
  charge_type?: MoneyReceiptChargeType;
  charge_rate?: number;
  payment_date?: string;
  reference?: string;
  cheque_number?: string;
  cheque_bank_name?: string;
  cheque_date?: string;
  status?: 'CLEARED' | 'PENDING_CLEARANCE';
  auto_allocate_fifo?: boolean;
  allocations?: IMoneyReceiptAllocationInput[] | string;
  notes?: string;
  image?: string;
}

export interface IUpdateMoneyReceiptStatus {
  status: 'CLEARED' | 'BOUNCED';
  cleared_date?: string;
  bounce_reason?: string;
}

export interface IMoneyReceiptList {
  id: number;
  receipt_number: string;
  receipt_mode: MoneyReceiptMode;
  status: MoneyReceiptStatus;
  invoice_id?: number | null;
  order_id?: number | null;
  branch_id?: number;
  branch_name?: string;
  warehouse_id?: number | null;
  invoice_number?: string;
  order_number?: string;
  order_grand_total?: number;
  customer_id?: number | null;
  customer_name?: string;
  customer_phone?: string;
  customer_email?: string;
  account_id: number;
  account_name: string;
  account_number?: string;
  payment_type: MoneyReceiptPaymentType;
  amount: number;
  charge_amount: number;
  net_amount: number;
  payment_date: string;
  reference?: string;
  cheque_number?: string;
  cheque_date?: string;
  allocation_count: number;
  created_by_name?: string;
}

export interface IViewMoneyReceipt extends IMoneyReceiptList {
  order_paid_amount?: number;
  order_due_amount?: number;
  order_payment_status?: string;
  order_status?: string;
  customer_code?: string;
  account_type: string;
  charge_type: MoneyReceiptChargeType;
  charge_rate: number;
  cheque_bank_name?: string;
  cleared_at?: string;
  cleared_by_name?: string;
  bounce_reason?: string;
  notes?: string;
  image?: string;
  created_by?: number | string;
  created_at: string;
  allocations?: IMoneyReceiptAllocation[];
}

export interface IMoneyReceiptSummary {
  totalPayments: number;
  totalNet: number;
  totalCharges: number;
  totalCount: number;
  cashTotal: number;
  bankTotal: number;
  mobileBankingTotal: number;
  cardTotal: number;
  chequeTotal: number;
  otherTotal: number;
  pendingChequeCount: number;
  pendingChequeTotal: number;
}

export type IMoneyReceiptQuery = Partial<{
  limit: number;
  skip: number;
  page: number;
  search: string;
  order_id: number | string;
  invoice_id: number | string;
  branch_id: number | string;
  customer_id: number | string;
  account_id: number | string;
  payment_type: MoneyReceiptPaymentType | '';
  status: MoneyReceiptStatus | '';
  receipt_mode: MoneyReceiptMode | '';
  from_date: string;
  to_date: string;
}>;
