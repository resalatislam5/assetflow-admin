import type {
  IProductPriceTierMeta,
  IResolvedUnitOption,
} from '../../../../common/utils/uomFormat';

export interface IPOSCartItem {
  cart_key: string;
  product_id: number;
  variant_id?: number;
  unit_id?: number;
  unit_name?: string;
  unit_code?: string;
  base_unit_code?: string;
  allow_decimal?: boolean;
  conversion_factor: number;
  base_quantity: number;
  available_units?: IResolvedUnitOption[];
  price_tiers?: IProductPriceTierMeta[];
  is_tier_applied?: boolean;
  product_title: string;
  variant_name?: string;
  sku: string;
  barcode?: string;
  unit_price: number;
  purchase_price?: number;
  quantity: number;
  available_stock: number;
  discount_amount: number;
  discount_value: number;
  discount_type: 'FIXED' | 'PERCENT';
  tax_amount: number;
  subtotal_amount: number;
  total_amount: number;
  image_url?: string;
}

export interface IHeldPOSBill {
  id: string;
  held_at: string;
  customer_id?: number;
  items: IPOSCartItem[];
  discount_value: number;
  discount_type: 'FIXED' | 'PERCENT';
  tax_amount: number;
}

export type POSPaymentMethod =
  | 'CASH'
  | 'BANK'
  | 'MOBILE_BANKING'
  | 'CARD'
  | 'CHEQUE'
  | 'OTHER';

export interface IPOSPaymentSplitPayload {
  payment_type: POSPaymentMethod;
  account_id: number;
  amount: number;
  reference?: string;
}

export interface IPOSCompletedPayment {
  receipt_number: string;
  payment_type: POSPaymentMethod;
  account_id: number;
  account_name?: string;
  tendered_amount: number;
  applied_amount: number;
  reference?: string;
}

export interface ICreatePOSInvoicePayload {
  customer_id?: number;
  branch_id?: number;
  warehouse_id?: number;
  account_id?: number;
  payment_method?: POSPaymentMethod | 'SPLIT';
  payment_type?: POSPaymentMethod;
  payments?: IPOSPaymentSplitPayload[];
  subtotal_amount?: number;
  shipping_amount?: number;
  discount_amount?: number;
  coupon_code?: string;
  coupon_approval_pin?: string;
  tax_amount?: number;
  tendered_amount: number;
  paid_amount?: number;
  customer_notes?: string;
  admin_notes?: string;
  items: Array<{
    product_id: number;
    variant_id?: number;
    unit_id?: number;
    warehouse_id?: number;
    product_title: string;
    variant_name?: string;
    sku: string;
    unit_price: number;
    purchase_price?: number;
    quantity: number;
    discount_amount?: number;
    tax_amount?: number;
  }>;
}

export interface IQuotePOSInvoicePayload {
  customer_id?: number;
  branch_id?: number;
  warehouse_id?: number;
  discount_amount?: number;
  shipping_amount?: number;
  tax_amount?: number;
  coupon_code?: string;
  items: Array<{
    product_id: number;
    variant_id?: number;
    unit_id?: number;
    warehouse_id?: number;
    unit_price: number;
    quantity: number;
    discount_amount?: number;
  }>;
}

export interface IPOSFreeItem {
  product_id: number;
  variant_id?: number;
  unit_id?: number;
  warehouse_id?: number;
  quantity: number;
  discount_amount: number;
}

export interface IPOSInvoiceQuote {
  subtotal_amount: number;
  line_discount_amount: number;
  campaign_discount_amount: number;
  coupon_discount_amount: number;
  discount_amount: number;
  promotion_id?: number;
  promotion_name?: string;
  coupon_code?: string;
  grand_total_amount: number;
  free_items: IPOSFreeItem[];
}

export interface IPOSCompletedOrder {
  id: number;
  invoice_number: string;
  order_number?: string;
  invoice_date: string;
  subtotal_amount: number;
  discount_amount: number;
  campaign_discount_amount?: number;
  coupon_discount_amount?: number;
  promotion_name?: string;
  coupon_code?: string;
  tax_amount: number;
  grand_total_amount: number;
  tendered_amount: number;
  paid_amount: number;
  due_amount?: number;
  change_amount: number;
  payment_method: string;
  payments?: IPOSCompletedPayment[];
  created_at: string;
  customer_name?: string;
  customer_phone?: string;
  branch_name?: string;
  items?: Array<{
    product_title: string;
    variant_name?: string;
    unit_name?: string;
    conversion_factor?: number;
    quantity: number;
    base_quantity?: number;
    unit_price: number;
    subtotal_amount?: number;
    discount_amount?: number;
    total_amount: number;
  }>;
}
