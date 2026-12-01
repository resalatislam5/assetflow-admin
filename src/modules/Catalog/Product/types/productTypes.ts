import type { UploadFile } from 'antd/es/upload';

export type TBarcodeType = 'PIECE' | 'BOX' | 'INNER_PACK' | 'SUPPLIER';

export interface IProductImage {
  id?: number | string;
  image_url: string;
  alt_text?: string;
  is_primary?: boolean;
  display_order?: number;
}

export interface IProductVariant {
  id?: number | string;
  variant_name: string;
  sku: string;
  short_code?: string;
  barcode?: string;
  purchase_price?: number;
  price: number;
  mrp?: number;
  wholesale_price?: number;
  min_selling_price?: number;
  special_price?: number;
  image_url?: string | null;
  image_field?: string | null;
  upload_image?: UploadFile[];
  attributes_json?: Record<string, unknown>;
  is_active?: boolean;
  stock_quantity?: number;
}

export interface IProductBarcode {
  id?: number | string;
  variant_id?: number | string | null;
  variant_sku?: string | null;
  variant_name?: string | null;
  unit_id?: number | string | null;
  unit_name?: string;
  unit_code?: string;
  barcode: string;
  barcode_type: TBarcodeType;
  conversion_qty: number;
}

export interface IProductUnit {
  id?: number | string;
  variant_id?: number | string | null;
  variant_sku?: string | null;
  variant_name?: string | null;
  unit_id: number | string;
  unit_name?: string;
  unit_code?: string;
  allow_decimal?: boolean;
  parent_unit_id?: number | string | null;
  parent_unit_name?: string;
  parent_unit_code?: string;
  parent_conversion_qty?: number | null;
  conversion_factor: number;
  purchase_price?: number;
  selling_price: number;
  wholesale_price?: number;
  min_selling_price?: number;
  barcode?: string | null;
  is_default_purchase?: boolean;
  is_default_sale?: boolean;
  is_active?: boolean;
}

export interface IProductPriceTier {
  id?: number | string;
  variant_id?: number | string | null;
  variant_sku?: string | null;
  variant_name?: string | null;
  unit_id: number | string;
  unit_name?: string;
  unit_code?: string;
  min_qty: number;
  unit_price: number;
  is_active?: boolean;
}

export interface IProductComboItem {
  id?: number | string;
  component_product_id: number | string;
  component_variant_id?: number | string | null;
  quantity: number;
  component_title?: string;
  component_sku?: string;
  component_variant_name?: string;
  component_price?: number;
}

export interface ICreateProduct {
  title: string;
  short_code?: string;
  product_type?: 'STANDARD' | 'SERVICE' | 'COMBO';
  tracking_type?: 'NONE' | 'SERIAL' | 'BATCH';
  category_id?: number | string;
  brand_id?: number | string;
  unit_id?: number | string;
  allow_fractional_qty?: boolean;
  sku?: string;
  barcode?: string;
  short_description?: string;
  description?: string;
  purchase_price?: number;
  base_price: number;
  mrp?: number;
  wholesale_price?: number;
  min_selling_price?: number;
  special_price?: number;
  special_price_start?: string;
  special_price_end?: string;
  vat_rate?: number;
  tax_type?: 'INCLUSIVE' | 'EXCLUSIVE';
  alert_quantity?: number;
  has_warranty?: boolean;
  warranty_days?: number;
  has_variants?: boolean;
  status?: 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
  is_pos_favorite?: boolean;
  pos_display_order?: number;
  upload_thumbnail?: UploadFile[];
  upload_images?: UploadFile[];
  images?: IProductImage[];
  variants?: IProductVariant[];
  barcodes?: IProductBarcode[];
  combo_items?: IProductComboItem[];
  product_units?: IProductUnit[];
  price_tiers?: IProductPriceTier[];
}

export interface IProductList {
  id: number | string;
  title: string;
  short_code?: string;
  product_type?: 'STANDARD' | 'SERVICE' | 'COMBO';
  tracking_type?: 'NONE' | 'SERIAL' | 'BATCH';
  sku: string;
  barcode?: string;
  category_id?: number | string;
  category_name?: string;
  brand_id?: number | string;
  brand_name?: string;
  unit_id?: number | string;
  unit_name?: string;
  unit?: string;
  unit_allow_decimal?: boolean;
  allow_fractional_qty?: boolean;
  purchase_price?: number;
  base_price: number;
  mrp?: number;
  wholesale_price?: number;
  min_selling_price?: number;
  special_price?: number;
  special_price_start?: string;
  special_price_end?: string;
  vat_rate?: number;
  tax_type?: 'INCLUSIVE' | 'EXCLUSIVE';
  alert_quantity?: number;
  has_warranty?: boolean;
  warranty_days?: number;
  has_variants?: boolean;
  variants_count?: number;
  status: 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
  is_pos_favorite?: boolean;
  pos_display_order?: number;
  primary_image?: string;
  stock_quantity?: number;
  product_units?: IProductUnit[];
  price_tiers?: IProductPriceTier[];
  created_at?: string;
  updated_at?: string;
}

export interface IProductLocationStock {
  id: number;
  branch_id?: number | null;
  branch_name?: string | null;
  warehouse_id: number;
  warehouse_name: string;
  warehouse_code: string;
  variant_id?: number | null;
  variant_name?: string | null;
  variant_sku?: string | null;
  quantity_on_hand: number;
  quantity_reserved: number;
  safety_stock: number;
  bin_location?: string | null;
  updated_at: string;
}

export interface IProductStockLog {
  id: number;
  branch_id?: number | null;
  branch_name?: string | null;
  warehouse_id?: number | null;
  warehouse_name?: string | null;
  transaction_type: string;
  quantity_change: number;
  previous_quantity: number;
  new_quantity: number;
  reference_type?: string | null;
  reference_id?: string | null;
  notes?: string | null;
  created_by_name?: string | null;
  created_at: string;
}

export interface IBulkUpdateProductStatusPayload {
  ids: Array<number | string>;
  status?: 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
  is_pos_favorite?: boolean;
}

export interface IViewProduct extends IProductList {
  min_selling_price?: number;
  short_description?: string;
  description?: string;
  images?: IProductImage[];
  variants?: IProductVariant[];
  barcodes?: IProductBarcode[];
  combo_items?: IProductComboItem[];
  product_units?: IProductUnit[];
  price_tiers?: IProductPriceTier[];
  location_stocks?: IProductLocationStock[];
  recent_stock_logs?: IProductStockLog[];
}

export type IProductQuery = Partial<{
  limit: number;
  page: number;
  search: string;
  status: 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
  product_type: 'STANDARD' | 'SERVICE' | 'COMBO';
  tracking_type: 'NONE' | 'SERIAL' | 'BATCH';
  category_id: string | number;
  brand_id: string | number;
  unit_id: string | number;
  is_pos_favorite: boolean | string;
}>;

export interface IPOSBarcodeMatch {
  product_id: number;
  title: string;
  sku: string;
  barcode?: string;
  product_type?: 'STANDARD' | 'SERVICE' | 'COMBO';
  base_price: number;
  purchase_price?: number;
  special_price?: number;
  special_price_start?: string;
  special_price_end?: string;
  has_variants?: boolean;
  variant_id?: number | null;
  variant_name?: string | null;
  variant_sku?: string | null;
  variant_barcode?: string | null;
  variant_price?: number | null;
  variant_purchase_price?: number | null;
  variant_special_price?: number | null;
  variant_image_url?: string | null;
  matched_barcode?: string;
  barcode_type: TBarcodeType;
  conversion_qty: number;
  base_unit_id?: number | null;
  base_unit_name?: string | null;
  base_unit_code?: string | null;
  allow_fractional_qty?: boolean;
  matched_unit_id?: number | null;
  matched_unit_name?: string | null;
  matched_unit_code?: string | null;
  unit_allow_decimal?: boolean;
  unit_selling_price?: number | null;
  unit_purchase_price?: number | null;
  unit_min_selling_price?: number | null;
  product_units?: IProductUnit[];
  price_tiers?: IProductPriceTier[];
  primary_image?: string;
  stock_quantity: number;
}

export interface IBulkImportProductRow {
  title: string;
  sku?: string;
  barcode?: string;
  short_code?: string;
  category_name?: string;
  brand_name?: string;
  unit_code?: string;
  product_type?: 'STANDARD' | 'SERVICE' | 'COMBO';
  tracking_type?: 'NONE' | 'SERIAL' | 'BATCH';
  purchase_price?: number;
  base_price: number;
  mrp?: number;
  wholesale_price?: number;
  min_selling_price?: number;
  vat_rate?: number;
  tax_type?: 'INCLUSIVE' | 'EXCLUSIVE';
  alert_quantity?: number;
  status?: 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
}

export interface IBulkImportProductPayload {
  items: IBulkImportProductRow[];
}

export interface IBulkImportResult {
  imported_count: number;
  ids: number[];
}
