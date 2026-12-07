export type CashDrawerStatus = 'OPEN' | 'CLOSED';

export type CashDrawerMovementType = 'CASH_IN' | 'CASH_OUT';

export interface IDenominationItem {
  denomination: number;
  count: number;
}

export interface INonCashAccountBreakdown {
  account_id: number;
  account_name: string;
  account_type: 'MOBILE_BANKING' | 'BANK';
  in_amount: number;
  out_amount: number;
  net_amount: number;
}

export interface ICashDrawerMovement {
  id: number;
  session_id: number;
  movement_number: string;
  branch_id: number | null;
  account_id: number;
  type: CashDrawerMovementType;
  amount: number;
  reason: string;
  notes: string | null;
  created_by: number | null;
  created_by_name?: string | null;
  created_at: string;
}

export interface ICashDrawerListItem {
  id: number;
  session_number: string;
  branch_id: number | null;
  branch_name: string | null;
  account_id: number;
  account_name: string;
  opened_by: number;
  opened_by_name: string | null;
  closed_by_name: string | null;
  opened_at: string;
  closed_at: string | null;
  opening_cash: number;
  expected_cash: number;
  closing_cash: number | null;
  variance_amount: number;
  status: CashDrawerStatus;
}

export interface ICashDrawerSingle extends ICashDrawerListItem {
  closed_by: number | null;
  total_cash_sales: number;
  total_cash_receipts: number;
  total_cash_refunds: number;
  total_cash_expenses: number;
  total_cash_in: number;
  total_cash_out: number;
  total_mobile_banking_in: number;
  total_mobile_banking_out: number;
  total_bank_in: number;
  total_bank_out: number;
  variance_posted_to_ledger: boolean;
  opening_denominations: IDenominationItem[] | null;
  closing_denominations: IDenominationItem[] | null;
  opening_notes: string | null;
  closing_notes: string | null;
  created_at: string;
  updated_at: string;
  non_cash_accounts: INonCashAccountBreakdown[];
  movements: ICashDrawerMovement[];
}

export interface ICashDrawerSummary {
  open_drawers_count: number;
  closed_today_count: number;
  total_opening_cash: number;
  total_expected_cash: number;
  total_closing_cash: number;
  net_variance_amount: number;
}

export interface ICashDrawerQuery {
  limit?: number;
  skip?: number;
  search?: string;
  status?: CashDrawerStatus;
  account_id?: number;
  start_date?: string;
  end_date?: string;
}

export interface IOpenCashDrawerPayload {
  account_id: number;
  opening_cash: number;
  opening_denominations?: IDenominationItem[] | null;
  opening_notes?: string | null;
}

export interface ICashDrawerMovementPayload {
  type: CashDrawerMovementType;
  amount: number;
  reason: string;
  notes?: string | null;
}

export interface ICloseCashDrawerPayload {
  closing_cash: number;
  closing_denominations?: IDenominationItem[] | null;
  closing_notes?: string | null;
  post_variance_to_ledger?: boolean;
}
