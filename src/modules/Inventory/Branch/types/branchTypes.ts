export interface IBranch {
  id: number;
  name: string;
  code: string;
  phone?: string | null;
  email?: string | null;
  address: string;
  city?: string | null;
  manager_id?: number | null;
  manager_name?: string | null;
  invoice_prefix?: string | null;
  tax_number?: string | null;
  receipt_footer?: string | null;
  is_main_branch: boolean;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface IBranchWarehouseSummary {
  id: number;
  name: string;
  code: string;
  type: string;
  is_active: boolean;
}

export interface IBranchOperationalSummary {
  warehouses_count: number;
  active_staff_count: number;
  total_stock_items: number;
  total_stock_value: number;
  accounts_count: number;
  total_account_balance: number;
}

export interface IBranchDetail extends IBranch {
  manager_email?: string | null;
  manager_phone?: string | null;
  warehouses: IBranchWarehouseSummary[];
  summary: IBranchOperationalSummary;
}

export interface ICreateBranch {
  name: string;
  code: string;
  phone?: string | null;
  email?: string | null;
  address: string;
  city?: string | null;
  manager_id?: number | null;
  invoice_prefix?: string | null;
  tax_number?: string | null;
  receipt_footer?: string | null;
  is_main_branch?: boolean;
  is_active?: boolean;
}

export type IUpdateBranch = Partial<ICreateBranch>;

export interface IBranchQuery {
  limit?: number;
  skip?: number;
  page?: number;
  search?: string;
  is_active?: boolean | string;
  is_main_branch?: boolean | string;
}
