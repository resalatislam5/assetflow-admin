import dayjs from 'dayjs';
import { sanitizeFormData } from '../../../../common/utils/sanitizeFormData';
import { cleanImageKey } from '../../../../common/utils/toUploadFileList ';
import type { ICreateProduct, IProductImage } from '../types/productTypes';

const toOptionalNumber = (value: unknown): number | undefined => {
  if (value === undefined || value === null || value === '') return undefined;
  const num = Number(value);
  return Number.isNaN(num) ? undefined : num;
};

const toNumberOrDefault = (value: unknown, fallback: number): number => {
  const num = toOptionalNumber(value);
  return num !== undefined ? num : fallback;
};

const resolveVariantSelection = (val: unknown) => {
  if (typeof val === 'string' && val.startsWith('SKU:')) {
    return {
      variant_id: null,
      variant_sku: val.slice(4).trim(),
    };
  }
  return {
    variant_id: val ? Number(val) : null,
    variant_sku: null,
  };
};

export const buildProductFormData = (
  values: ICreateProduct,
  existingImages?: IProductImage[],
  options?: { editMode?: boolean },
): FormData => {
  const payload: ICreateProduct = {
    ...values,
    purchase_price: toOptionalNumber(values.purchase_price),
    base_price: Number(values.base_price),
    mrp: toNumberOrDefault(values.mrp, 0),
    wholesale_price: toNumberOrDefault(values.wholesale_price, 0),
    min_selling_price: toNumberOrDefault(values.min_selling_price, 0),
    special_price: toOptionalNumber(values.special_price),
    special_price_start: values.special_price_start
      ? dayjs(values.special_price_start).toISOString()
      : undefined,
    special_price_end: values.special_price_end
      ? dayjs(values.special_price_end).toISOString()
      : undefined,
    vat_rate: toNumberOrDefault(values.vat_rate, 0),
    alert_quantity: toNumberOrDefault(values.alert_quantity, 5),
    has_warranty: Boolean(values.has_warranty),
    warranty_days: toNumberOrDefault(values.warranty_days, 0),
    allow_fractional_qty: Boolean(values.allow_fractional_qty),
    is_pos_favorite: Boolean(values.is_pos_favorite),
    pos_display_order: toNumberOrDefault(values.pos_display_order, 0),
    has_variants: Boolean(values.has_variants),
    variants:
      values.has_variants && values.variants?.length
        ? values.variants.map((v) => ({
            ...v,
            id: v.id ? Number(v.id) : undefined,
            purchase_price: toOptionalNumber(v.purchase_price),
            price: Number(v.price),
            mrp: toNumberOrDefault(v.mrp, 0),
            wholesale_price: toNumberOrDefault(v.wholesale_price, 0),
            min_selling_price: toNumberOrDefault(v.min_selling_price, 0),
            special_price: toOptionalNumber(v.special_price),
            image_url: v.image_url ? cleanImageKey(v.image_url) : undefined,
            attributes_json: v.attributes_json || {},
            is_active: v.is_active !== undefined ? Boolean(v.is_active) : true,
          }))
        : [],
    barcodes: (values.barcodes || [])
      .filter((b) => b.barcode?.trim())
      .map((b) => {
        const varRef = resolveVariantSelection(b.variant_id);
        return {
          ...b,
          barcode: b.barcode.trim(),
          barcode_type: b.barcode_type || 'PIECE',
          conversion_qty: toNumberOrDefault(b.conversion_qty, 1),
          variant_id: varRef.variant_id,
          variant_sku: varRef.variant_sku || b.variant_sku || null,
          unit_id: b.unit_id ? Number(b.unit_id) : null,
        };
      }),
    product_units: (values.product_units || [])
      .filter((u) => u.unit_id)
      .map((u) => {
        const varRef = resolveVariantSelection(u.variant_id);
        return {
          ...u,
          id: u.id ? Number(u.id) : undefined,
          variant_id: varRef.variant_id,
          variant_sku: varRef.variant_sku || u.variant_sku || null,
          unit_id: Number(u.unit_id),
          parent_unit_id: u.parent_unit_id ? Number(u.parent_unit_id) : null,
          parent_conversion_qty: toOptionalNumber(u.parent_conversion_qty) ?? null,
          conversion_factor: Number(u.conversion_factor || 1),
          purchase_price: toNumberOrDefault(u.purchase_price, 0),
          selling_price: Number(u.selling_price || 0),
          wholesale_price: toNumberOrDefault(u.wholesale_price, 0),
          min_selling_price: toNumberOrDefault(u.min_selling_price, 0),
          barcode: u.barcode?.trim() || null,
          is_default_purchase: Boolean(u.is_default_purchase),
          is_default_sale: Boolean(u.is_default_sale),
          is_active: u.is_active !== undefined ? Boolean(u.is_active) : true,
        };
      }),
    price_tiers: (values.price_tiers || [])
      .filter((t) => t.unit_id && Number(t.min_qty) > 0)
      .map((t) => {
        const varRef = resolveVariantSelection(t.variant_id);
        return {
          ...t,
          id: t.id ? Number(t.id) : undefined,
          variant_id: varRef.variant_id,
          variant_sku: varRef.variant_sku || t.variant_sku || null,
          unit_id: Number(t.unit_id),
          min_qty: Number(t.min_qty),
          unit_price: Number(t.unit_price || 0),
          is_active: t.is_active !== undefined ? Boolean(t.is_active) : true,
        };
      }),
    combo_items:
      values.product_type === 'COMBO' && values.combo_items?.length
        ? values.combo_items
            .filter((c) => c.component_product_id && Number(c.quantity) > 0)
            .map((c) => ({
              component_product_id: Number(c.component_product_id),
              component_variant_id: c.component_variant_id
                ? Number(c.component_variant_id)
                : null,
              quantity: Number(c.quantity),
            }))
        : [],
    ...(existingImages !== undefined ? { images: existingImages } : {}),
  };

  const formData = sanitizeFormData(
    {
      ...payload,
      variants:
        payload.variants?.map((v, idx) => {
          const { upload_image, ...restVariant } = v;
          const firstFile = upload_image?.[0];
          if (firstFile?.originFileObj instanceof File) {
            return {
              ...restVariant,
              image_url: undefined,
              image_field: `variant_image_${idx}`,
            };
          }
          if (firstFile?.url) {
            const existingKey = cleanImageKey(
              firstFile.response ? String(firstFile.response) : firstFile.url,
            );
            return {
              ...restVariant,
              image_url: existingKey || null,
              image_field: undefined,
            };
          }
          return {
            ...restVariant,
            image_url: null,
            image_field: undefined,
          };
        }) || [],
    },
    {
      fileKeys: ['upload_thumbnail', 'upload_images'],
    },
  );

  (payload.variants || []).forEach((v, idx) => {
    const file = v.upload_image?.[0]?.originFileObj;
    if (file instanceof File) {
      formData.append(`variant_image_${idx}`, file);
    }
  });

  if (options?.editMode) {
    const clearableKeys: Array<keyof ICreateProduct> = [
      'category_id',
      'brand_id',
      'unit_id',
      'barcode',
      'short_code',
      'special_price',
      'special_price_start',
      'special_price_end',
      'short_description',
      'description',
      'purchase_price',
    ];
    clearableKeys.forEach((key) => {
      if (!formData.has(key)) {
        formData.append(key, '');
      }
    });
  }

  return formData;
};
