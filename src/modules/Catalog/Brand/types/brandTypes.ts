import type { UploadFile } from 'antd/es/upload';

export interface ICreateBrand {
  name: string;
  logo?: string | UploadFile[];
  remove_logo?: boolean;
  website?: string;
  description?: string;
  status?: 'ACTIVE' | 'INACTIVE';
}

export interface IBrandSummary {
  total_products: number;
  total_stock_qty: number;
  total_stock_value: number;
  total_sold_qty: number;
  total_sales_amount: number;
}

export interface IBrandList {
  id: number | string;
  name: string;
  logo?: string;
  website?: string;
  description?: string;
  status: 'ACTIVE' | 'INACTIVE';
  products_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface IViewBrand extends IBrandList {
  summary?: IBrandSummary;
}

export type IBrandQuery = Partial<{
  limit: number;
  skip: number;
  page: number;
  search: string;
  status: 'ACTIVE' | 'INACTIVE';
}>;
