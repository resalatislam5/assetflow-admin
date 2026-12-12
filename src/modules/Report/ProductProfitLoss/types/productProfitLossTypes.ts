export type ProductProfitStatus = 'PROFIT' | 'LOSS' | 'BREAK_EVEN';

export type ProductProfitLossSortBy =
  | 'GROSS_PROFIT'
  | 'NET_SALES'
  | 'PROFIT_MARGIN'
  | 'NET_QTY'
  | 'TOTAL_COGS'
  | 'PRODUCT_TITLE';

export type ProductProfitLossSortOrder = 'ASC' | 'DESC';

export interface IProductProfitLossQuery {
  from_date?: string;
  to_date?: string;
  product_id?: number | string;
  category_id?: number | string;
  brand_id?: number | string;
  branch_id?: number | string;
  warehouse_id?: number | string;
  profit_status?: ProductProfitStatus | '';
  sort_by?: ProductProfitLossSortBy | '';
  sort_order?: ProductProfitLossSortOrder | '';
  search?: string;
  limit?: number;
  skip?: number;
  page?: number;
}

export interface IProductProfitLossItem {
  id: number;
  product_id: number;
  product_title: string;
  sku: string;
  category_id?: number;
  category_name?: string;
  brand_id?: number;
  brand_name?: string;
  unit_name?: string;
  invoices_count: number;
  sold_qty: number;
  returned_qty: number;
  net_qty: number;
  avg_cost_price: number;
  avg_selling_price: number;
  gross_sales: number;
  total_discount: number;
  return_amount: number;
  net_sales: number;
  total_cogs: number;
  gross_profit: number;
  profit_margin: number;
  profit_status: ProductProfitStatus;
}

export interface IProductProfitLossSummary {
  total_products: number;
  profitable_products: number;
  loss_products: number;
  break_even_products: number;
  total_sold_qty: number;
  total_returned_qty: number;
  total_net_qty: number;
  total_gross_sales: number;
  total_discount: number;
  total_return_amount: number;
  total_net_sales: number;
  total_cogs: number;
  total_gross_profit: number;
  overall_profit_margin: number;
  status: ProductProfitStatus;
}
