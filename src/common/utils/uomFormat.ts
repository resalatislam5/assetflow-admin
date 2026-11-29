export interface IProductUnitMeta {
  id?: number | string;
  variant_id?: number | string | null;
  unit_id: number | string;
  unit_name?: string;
  unit_code?: string;
  allow_decimal?: boolean;
  parent_unit_id?: number | string | null;
  parent_conversion_qty?: number | null;
  conversion_factor: number | string;
  purchase_price?: number | string;
  selling_price?: number | string;
  wholesale_price?: number | string;
  min_selling_price?: number | string;
  barcode?: string | null;
  is_default_purchase?: boolean;
  is_default_sale?: boolean;
  is_active?: boolean;
}

export interface IProductPriceTierMeta {
  id?: number | string;
  variant_id?: number | string | null;
  unit_id: number | string;
  min_qty: number | string;
  unit_price: number | string;
  is_active?: boolean;
}

export interface IResolvedUnitOption {
  unit_id: number;
  unit_name: string;
  unit_code: string;
  allow_decimal: boolean;
  conversion_factor: number;
  selling_price: number;
  purchase_price: number;
  wholesale_price: number;
  min_selling_price: number;
  is_base: boolean;
  is_default_purchase: boolean;
  is_default_sale: boolean;
}

export const formatQtyNumber = (val: number): string => {
  if (!Number.isFinite(val)) return '0';
  const rounded = Math.round(val * 1000) / 1000;
  return rounded.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  });
};

export const buildProductUnitOptions = (
  product: {
    unit_id?: number | string | null;
    unit_name?: string;
    unit?: string;
    unit_allow_decimal?: boolean;
    allow_fractional_qty?: boolean;
    base_price?: number | string;
    special_price?: number | string | null;
    purchase_price?: number | string;
    wholesale_price?: number | string;
    min_selling_price?: number | string;
    product_units?: IProductUnitMeta[];
  },
  variant?: {
    id?: number | string;
    price?: number | string;
    special_price?: number | string | null;
    purchase_price?: number | string;
    wholesale_price?: number | string;
    min_selling_price?: number | string;
  },
): IResolvedUnitOption[] => {
  const baseUnitId = product.unit_id ? Number(product.unit_id) : 0;
  const baseUnitName = product.unit_name || product.unit || 'Pieces';
  const baseUnitCode = product.unit || 'PCS';
  const baseAllowDecimal = Boolean(
    product.allow_fractional_qty || product.unit_allow_decimal,
  );
  const baseSellingPrice = Number(
    variant?.special_price ??
      variant?.price ??
      product.special_price ??
      product.base_price ??
      0,
  );
  const basePurchasePrice = Number(
    variant?.purchase_price ?? product.purchase_price ?? 0,
  );
  const baseWholesalePrice = Number(
    variant?.wholesale_price ?? product.wholesale_price ?? 0,
  );
  const baseMinSellingPrice = Number(
    variant?.min_selling_price ?? product.min_selling_price ?? 0,
  );

  const options: IResolvedUnitOption[] = [];
  if (baseUnitId > 0) {
    options.push({
      unit_id: baseUnitId,
      unit_name: baseUnitName,
      unit_code: baseUnitCode,
      allow_decimal: baseAllowDecimal,
      conversion_factor: 1,
      selling_price: baseSellingPrice,
      purchase_price: basePurchasePrice,
      wholesale_price: baseWholesalePrice,
      min_selling_price: baseMinSellingPrice,
      is_base: true,
      is_default_purchase: false,
      is_default_sale: false,
    });
  }

  const targetVariantId = variant?.id ? Number(variant.id) : null;
  const seenUnits = new Set<number>(baseUnitId > 0 ? [baseUnitId] : []);

  const rawUnits = (product.product_units || []).filter(
    (u) => u.is_active !== false,
  );
  const sortedUnits = [...rawUnits].sort((a, b) => {
    const aVarMatch = targetVariantId && Number(a.variant_id) === targetVariantId ? 0 : 1;
    const bVarMatch = targetVariantId && Number(b.variant_id) === targetVariantId ? 0 : 1;
    if (aVarMatch !== bVarMatch) return aVarMatch - bVarMatch;
    return Number(a.conversion_factor) - Number(b.conversion_factor);
  });

  for (const pu of sortedUnits) {
    if (pu.variant_id && targetVariantId && Number(pu.variant_id) !== targetVariantId) {
      continue;
    }
    if (pu.variant_id && !targetVariantId) {
      continue;
    }
    const uid = Number(pu.unit_id);
    if (!uid || seenUnits.has(uid)) continue;
    seenUnits.add(uid);

    const factor = Number(pu.conversion_factor || 1);
    options.push({
      unit_id: uid,
      unit_name: pu.unit_name || pu.unit_code || `Unit #${uid}`,
      unit_code: pu.unit_code || pu.unit_name || `U${uid}`,
      allow_decimal: Boolean(pu.allow_decimal),
      conversion_factor: factor,
      selling_price: Number(pu.selling_price || 0),
      purchase_price:
        Number(pu.purchase_price || 0) > 0
          ? Number(pu.purchase_price)
          : Number((basePurchasePrice * factor).toFixed(2)),
      wholesale_price: Number(pu.wholesale_price || 0),
      min_selling_price: Number(pu.min_selling_price || 0),
      is_base: false,
      is_default_purchase: Boolean(pu.is_default_purchase),
      is_default_sale: Boolean(pu.is_default_sale),
    });
  }

  return options;
};

export const resolveTierPrice = (
  tiers: IProductPriceTierMeta[] | undefined,
  unitId: number | undefined,
  qty: number,
  variantId?: number,
): number | undefined => {
  if (!tiers || !tiers.length || !unitId || qty <= 0) return undefined;

  const matching = tiers
    .filter((t) => {
      if (t.is_active === false) return false;
      if (Number(t.unit_id) !== Number(unitId)) return false;
      if (t.variant_id && variantId && Number(t.variant_id) !== Number(variantId)) {
        return false;
      }
      if (t.variant_id && !variantId) return false;
      return Number(t.min_qty) <= qty + 1e-6;
    })
    .sort((a, b) => {
      const aVar = a.variant_id ? 1 : 0;
      const bVar = b.variant_id ? 1 : 0;
      if (aVar !== bVar) return bVar - aVar;
      return Number(b.min_qty) - Number(a.min_qty);
    });

  return matching.length > 0 ? Number(matching[0].unit_price) : undefined;
};

export const formatStockBreakdown = (
  baseQtyInput: number | string | undefined,
  baseUnitCode: string | undefined,
  productUnits?: IProductUnitMeta[],
  variantId?: number | string | null,
): {
  breakdownText: string;
  baseText: string;
  combinedText: string;
  hasPacks: boolean;
} => {
  const totalBase = Number(baseQtyInput || 0);
  const unitLabel = baseUnitCode || 'PCS';
  const baseText = `${formatQtyNumber(totalBase)} ${unitLabel}`;

  const targetVarId = variantId ? Number(variantId) : null;
  const activePacks = (productUnits || [])
    .filter((pu) => {
      if (pu.is_active === false) return false;
      if (Number(pu.conversion_factor) <= 1) return false;
      if (pu.variant_id && targetVarId && Number(pu.variant_id) !== targetVarId) {
        return false;
      }
      if (pu.variant_id && !targetVarId) return false;
      return true;
    })
    .sort((a, b) => Number(b.conversion_factor) - Number(a.conversion_factor));

  if (!activePacks.length || totalBase <= 0) {
    return {
      breakdownText: baseText,
      baseText,
      combinedText: baseText,
      hasPacks: false,
    };
  }

  let remaining = Math.round(totalBase * 1000) / 1000;
  const parts: string[] = [];

  for (const pack of activePacks) {
    const factor = Number(pack.conversion_factor);
    if (factor <= 1) continue;
    const wholePacks = Math.floor((remaining + 1e-6) / factor);
    if (wholePacks > 0) {
      const packName = pack.unit_name || pack.unit_code || 'Pack';
      parts.push(`${wholePacks.toLocaleString('en-US')} ${packName}`);
      remaining = Math.round((remaining - wholePacks * factor) * 1000) / 1000;
    }
  }

  if (remaining > 0.0001) {
    parts.push(`${formatQtyNumber(remaining)} ${unitLabel}`);
  }

  const breakdownText = parts.length > 0 ? parts.join(' ') : baseText;
  const combinedText =
    parts.length > 0 && !(parts.length === 1 && breakdownText === baseText)
      ? `${breakdownText} (${baseText})`
      : baseText;

  return {
    breakdownText,
    baseText,
    combinedText,
    hasPacks: parts.length > 0 && breakdownText !== baseText,
  };
};
