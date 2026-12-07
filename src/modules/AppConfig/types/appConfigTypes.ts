import type { UploadFile } from 'antd';

export type TReceiptPaperSize = '58MM' | '80MM' | 'A4';

export interface IAppConfig {
  id: number;
  company_name: string;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  logo?: string | null;
  favicon?: string | null;
  currency?: string;
  currency_symbol?: string;
  default_locale?: string;
  safety_stock?: number;
  invoice_footer_text?: string | null;
  tax_registration_no?: string | null;
  default_tax_rate?: number;
  tax_inclusive?: boolean;
  receipt_paper_size?: TReceiptPaperSize;
  auto_print_receipt?: boolean;
  show_logo_on_receipt?: boolean;
  allow_negative_stock?: boolean;
  require_open_cash_drawer?: boolean;
  blind_cash_drawer_close?: boolean;
  fiscal_year_start_month?: number;
  date_format?: string;
  timezone?: string;
}

export interface ICreateAppConfig {
  company_name?: string;
  phone?: string;
  email?: string;
  address?: string;
  logo?: File | string | UploadFile[];
  favicon?: File | string | UploadFile[];
  currency?: string;
  currency_symbol?: string;
  default_locale?: string;
  safety_stock?: number;
  invoice_footer_text?: string;
  tax_registration_no?: string;
  default_tax_rate?: number;
  tax_inclusive?: boolean;
  receipt_paper_size?: TReceiptPaperSize;
  auto_print_receipt?: boolean;
  show_logo_on_receipt?: boolean;
  allow_negative_stock?: boolean;
  require_open_cash_drawer?: boolean;
  blind_cash_drawer_close?: boolean;
  fiscal_year_start_month?: number;
  date_format?: string;
  timezone?: string;
}
