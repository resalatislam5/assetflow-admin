export interface IExpenseVoucherItem {
  id?: number;
  expense_id?: number;
  head_id: number;
  head_name?: string;
  head_code?: string;
  expense_head_name?: string;
  expense_head_code?: string;
  amount: number | string;
  description?: string;
}

export interface IExpense {
  id: number;
  expense_number: string;
  voucher_no: string;
  account_id: number;
  account_name: string;
  account_type?: string;
  branch_id?: number | null;
  branch_name?: string;
  warehouse_id?: number | null;
  warehouse_name?: string;
  expense_date: string;
  total_amount: number | string;
  total_items: number;
  reference_no?: string;
  notes?: string;
  receipt_image?: string;
  created_by?: number;
  created_by_name?: string;
  created_at: string;
  updated_at?: string;
  expense_head_names?: string[];
  items?: IExpenseVoucherItem[];
}

export interface IExpenseSummary {
  totalExpenses: number;
  totalAmount: number;
  thisMonthAmount: number;
  todayAmount: number;
}

export interface IExpenseQuery {
  limit?: number;
  skip?: number;
  page?: number;
  search?: string;
  account_id?: number | string;
  head_id?: number | string;
  from_date?: string;
  to_date?: string;
}

export interface ICreateExpenseItemBody {
  head_id: number;
  amount: number;
  description?: string;
}

export interface ICreateExpenseBody {
  account_id: number;
  expense_date: string;
  reference_no?: string;
  notes?: string;
  receipt_image?: File | string;
  items: ICreateExpenseItemBody[];
}
