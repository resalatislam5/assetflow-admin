export type QuotationStatus =
  | 'DRAFT'
  | 'SENT'
  | 'ACCEPTED'
  | 'REJECTED'
  | 'EXPIRED'
  | 'CONVERTED';

export type QuotationInvoiceType = 'POS' | 'WHOLESALE';

export interface IQuotationItem {
  id: number;
  quotation_id: number;
  warehouse_id?: number;
  warehouse_name?: string;
  product_id: number;
  variant_id?: number;
  unit_id?: number | null;
  unit_name?: string;
  conversion_factor?: number;
  product_title: string;
  variant_name?: string;
  sku: string;
  unit_price: number;
  quantity: number;
  base_quantity?: number;
  discount_amount: number;
  tax_amount: number;
  subtotal_amount: number;
  total_amount: number;
  created_at?: string;
  updated_at?: string;
}

export interface IQuotationListItem {
  id: number;
  quotation_number: string;
  customer_id: number;
  customer_name: string;
  customer_phone?: string;
  branch_id?: number;
  branch_name?: string;
  warehouse_id?: number;
  quotation_date: string;
  valid_until: string;
  status: QuotationStatus;
  grand_total_amount: number;
  converted_invoice_id?: number;
  converted_invoice_number?: string;
}

export interface IQuotation extends IQuotationListItem {
  warehouse_name?: string;
  invoice_type: QuotationInvoiceType;
  currency: string;
  subtotal_amount: number;
  discount_amount: number;
  tax_amount: number;
  terms_and_conditions?: string;
  notes?: string;
  customer_email?: string;
  customer_address?: string;
  converted_at?: string;
  converted_by?: number;
  converted_by_name?: string;
  created_by?: number;
  created_by_name?: string;
  created_at: string;
  updated_at: string;
  items?: IQuotationItem[];
}

export interface IQuotationSummary {
  total_quotations: number;
  draft_count: number;
  sent_count: number;
  accepted_count: number;
  converted_count: number;
  rejected_count: number;
  expired_count: number;
  total_amount: number;
  converted_amount: number;
}

export interface IQuotationQuery {
  page?: number;
  limit?: number;
  skip?: number;
  search?: string;
  status?: QuotationStatus;
  customer_id?: number | string;
  branch_id?: number | string;
  warehouse_id?: number | string;
  from_date?: string;
  to_date?: string;
}

export interface IQuotationItemInput {
  warehouse_id?: number;
  product_id: number;
  variant_id?: number;
  unit_id?: number | null;
  product_title: string;
  variant_name?: string;
  sku: string;
  unit_price: number;
  quantity: number;
  discount_amount?: number;
  tax_amount?: number;
}

export interface ICreateQuotationPayload {
  customer_id: number;
  branch_id?: number;
  warehouse_id?: number;
  quotation_date?: string;
  valid_until: string;
  invoice_type?: QuotationInvoiceType;
  status?: 'DRAFT' | 'SENT';
  discount_amount?: number;
  tax_amount?: number;
  terms_and_conditions?: string;
  notes?: string;
  items: IQuotationItemInput[];
}

export interface IUpdateQuotationPayload {
  customer_id: number;
  branch_id?: number;
  warehouse_id?: number;
  quotation_date?: string;
  valid_until: string;
  invoice_type?: QuotationInvoiceType;
  status?: Exclude<QuotationStatus, 'CONVERTED'>;
  discount_amount?: number;
  tax_amount?: number;
  terms_and_conditions?: string;
  notes?: string;
  items: IQuotationItemInput[];
}

export interface IConvertQuotationPayload {
  branch_id?: number;
  warehouse_id?: number;
  invoice_type?: QuotationInvoiceType;
  notes?: string;
}

export interface IConvertQuotationResponse {
  id: number;
  quotation_number: string;
  invoice_id: number;
  invoice_number: string;
}
