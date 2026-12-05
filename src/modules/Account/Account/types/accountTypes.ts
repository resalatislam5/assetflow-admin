export type AccountType = 'CASH' | 'BANK' | 'MOBILE_BANKING';
export type AccountStatus = 'ACTIVE' | 'INACTIVE';

export interface IAccountList {
  id: number;
  head_id: number;
  head_name?: string;
  account_category?: string;
  branch_id?: number | null;
  branch_display_name?: string;
  is_global: boolean;
  name: string;
  account_type: AccountType;
  account_number?: string | null;
  bank_name?: string | null;
  branch_name?: string | null;
  current_balance: string | number;
  status: AccountStatus;
  created_at: string;
}

export interface IAccountSingle extends IAccountList {
  opening_balance: string | number;
  created_by?: number;
  created_by_name?: string;
  updated_at: string;
}

export type IAccountQuery = Partial<{
  limit: number;
  page: number;
  skip: number;
  search: string;
  status: AccountStatus;
  head_id: number | string;
  branch_id: number | string;
  account_type: AccountType;
  account_category: string;
}>;

export interface ICreateAccount {
  head_id?: number;
  branch_id?: number | null;
  is_global?: boolean;
  name: string;
  account_type: AccountType;
  account_number?: string;
  bank_name?: string;
  branch_name?: string;
  opening_balance?: number | string;
  status?: AccountStatus;
}

export type IUpdateAccount = Omit<Partial<ICreateAccount>, 'opening_balance'>;

export interface IAccountSummary {
  totalAccounts: number;
  totalBalance: number;
  totalCash: number;
  totalBank: number;
  totalMobileBanking: number;
}

export interface IAccountMiniLedgerItem {
  id: number;
  account_id: number;
  voucher_no: string;
  type: 'DEBIT' | 'CREDIT';
  amount: number;
  date: string;
  description: string;
  source_type: string;
  source_id?: string;
  last_balance: number;
}

export interface IAccountMiniLedgerResponse {
  transactions: IAccountMiniLedgerItem[];
  total_last_balance: number;
}

export const ACCOUNT_TYPE_OPTIONS = [
  { label: 'Cash Account', value: 'CASH' },
  { label: 'Bank Account', value: 'BANK' },
  { label: 'Mobile Banking', value: 'MOBILE_BANKING' },
];

export const ACCOUNT_STATUS_OPTIONS = [
  { label: 'ACTIVE', value: 'ACTIVE' },
  { label: 'INACTIVE', value: 'INACTIVE' },
];

export const ACCOUNT_CATEGORY_OPTIONS = [
  { label: 'ASSET', value: 'ASSET' },
  { label: 'LIABILITY', value: 'LIABILITY' },
  { label: 'EQUITY', value: 'EQUITY' },
  { label: 'REVENUE', value: 'REVENUE' },
  { label: 'EXPENSE', value: 'EXPENSE' },
];
