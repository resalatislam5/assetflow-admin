import {
  BarcodeOutlined,
  ClearOutlined,
  DeleteOutlined,
  DollarOutlined,
  EnvironmentOutlined,
  EyeOutlined,
  GlobalOutlined,
  HistoryOutlined,
  LockOutlined,
  MinusOutlined,
  PauseCircleOutlined,
  PlusOutlined,
  PrinterOutlined,
  ShoppingCartOutlined,
  SwapOutlined,
  UnlockOutlined,
} from '@ant-design/icons';
import {
  Alert,
  Badge,
  Button,
  Card,
  Col,
  Divider,
  Empty,
  Input,
  InputNumber,
  List,
  Modal,
  Row,
  Segmented,
  Select,
  Space,
  Table,
  Tag,
  Tooltip,
  Typography,
  message,
  type InputRef,
} from 'antd';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useActiveLocation } from '../../../../common/hooks/useActiveLocation';
import useCheckPermission from '../../../../common/hooks/useCheckPermission';
import { imageUrl } from '../../../../common/utils/quarry';
import {
  SelectCustomer,
  TreeSelectCategory,
} from '../../../../common/SelectWithApi';
import {
  useGetPOSProductListQuery,
  useLazyGetPOSProductDetailsQuery,
  useLazyGetPOSProductListQuery,
} from '../api/posTerminalEndpoints';
import { useLazyLookupProductByBarcodeQuery } from '../../../Catalog/Product/api/productEndpoints';
import {
  buildProductUnitOptions,
  formatQtyNumber,
  formatStockBreakdown,
  resolveTierPrice,
  type IProductPriceTierMeta,
  type IResolvedUnitOption,
} from '../../../../common/utils/uomFormat';
import POSPaymentModal from '../components/POSPaymentModal';
import POSThermalReceiptModal from '../components/POSThermalReceiptModal';
import POSVariantPickerModal from '../components/POSVariantPickerModal';
import POSQuickCustomerModal from '../components/POSQuickCustomerModal';
import { useGetActiveCashDrawerQuery } from '../../../Account/CashDrawer/api/cashDrawerEndpoints';
import OpenCashDrawerModal from '../../../Account/CashDrawer/components/OpenCashDrawerModal';
import CashDrawerMovementModal from '../../../Account/CashDrawer/components/CashDrawerMovementModal';
import CloseCashDrawerModal from '../../../Account/CashDrawer/components/CloseCashDrawerModal';
import PrintCashDrawerReport from '../../../Account/CashDrawer/components/PrintCashDrawerReport';
import type {
  IHeldPOSBill,
  IPOSCartItem,
  IPOSCompletedOrder,
} from '../types/posTerminalTypes';
import type {
  IProductList,
  IProductVariant,
  IViewProduct,
} from '../../../Catalog/Product/types/productTypes';

interface ICostRow {
  label: string;
  variant_name?: string;
  unit_name?: string;
  purchase_price: number;
  selling_price: number;
}

const HELD_BILLS_STORAGE_KEY = 'assetflow_pos_held_bills';

const resolveProductImageUrl = (src: string): string =>
  /^https?:\/\//i.test(src) ? src : `${imageUrl}${src.replace(/^\/+/, '')}`;

const loadHeldBills = (): IHeldPOSBill[] => {
  try {
    const raw = localStorage.getItem(HELD_BILLS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return (parsed as IHeldPOSBill[]).map((bill) => ({
      ...bill,
      items: bill.items.map((item) => ({
        ...item,
        discount_value: Number(item.discount_value || item.discount_amount || 0),
        discount_type:
          item.discount_type === 'PERCENT' ? 'PERCENT' : 'FIXED',
      })),
    }));
  } catch {
    return [];
  }
};

const POSTerminalPage = () => {
  const { isBranch, isWarehouse, locationName, selectedBranchId } =
    useActiveLocation();
  const isSelectionBlocked = !isBranch;
  const {
    can_read: canReadDrawer,
    can_create: canCreateDrawer,
    can_update: canUpdateDrawer,
  } = useCheckPermission('CASH_DRAWER');

  const { data: activeDrawerData } = useGetActiveCashDrawerQuery(undefined, {
    skip: !canReadDrawer || isWarehouse,
  });
  const activeDrawer = activeDrawerData?.data ?? null;
  const [openDrawerModal, setOpenDrawerModal] = useState(false);
  const [movementDrawerModal, setMovementDrawerModal] = useState(false);
  const [closeDrawerModal, setCloseDrawerModal] = useState(false);
  const [xReportModal, setXReportModal] = useState(false);

  const [search, setSearch] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<number | undefined>(
    undefined,
  );
  const [cartItems, setCartItems] = useState<IPOSCartItem[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<
    number | undefined
  >(undefined);
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [discountType, setDiscountType] = useState<'FIXED' | 'PERCENT'>('FIXED');
  const [taxAmount, setTaxAmount] = useState<number>(0);
  const [paymentModalOpen, setPaymentModalOpen] = useState<boolean>(false);
  const [receiptModalOpen, setReceiptModalOpen] = useState<boolean>(false);
  const [completedOrder, setCompletedOrder] =
    useState<IPOSCompletedOrder | null>(null);
  const [costModalProduct, setCostModalProduct] =
    useState<IViewProduct | null>(null);
  const [heldBills, setHeldBills] = useState<IHeldPOSBill[]>(loadHeldBills);
  const [heldBillsModalOpen, setHeldBillsModalOpen] = useState<boolean>(false);
  const [variantModalProduct, setVariantModalProduct] =
    useState<IViewProduct | null>(null);
  const [quickCustomerModalOpen, setQuickCustomerModalOpen] =
    useState<boolean>(false);

  const barcodeInputRef = useRef<InputRef>(null);

  const { data: productData, isLoading: isProductsLoading } =
    useGetPOSProductListQuery({
      search: search || undefined,
      category_id: selectedCategory,
      status: 'ACTIVE',
      limit: 100,
    });

  const [triggerPOSProductSearch] = useLazyGetPOSProductListQuery();
  const [triggerProductDetails, { isFetching: isFetchingVariants }] =
    useLazyGetPOSProductDetailsQuery();
  const [triggerBarcodeLookup] = useLazyLookupProductByBarcodeQuery();

  const products: IProductList[] = productData?.data || [];

  useEffect(() => {
    try {
      localStorage.setItem(HELD_BILLS_STORAGE_KEY, JSON.stringify(heldBills));
    } catch (err) {
      void err;
    }
  }, [heldBills]);

  const [prevSelectionBlocked, setPrevSelectionBlocked] = useState<boolean>(
    isSelectionBlocked,
  );

  if (isSelectionBlocked !== prevSelectionBlocked) {
    setPrevSelectionBlocked(isSelectionBlocked);
    if (isSelectionBlocked) {
      setCartItems([]);
      setDiscountValue(0);
      setDiscountType('FIXED');
      setTaxAmount(0);
      setSelectedCustomerId(undefined);
      setVariantModalProduct(null);
      setPaymentModalOpen(false);
    }
  }

  const handleOpenCostModal = useCallback(
    async (e: React.MouseEvent, productId: number | string) => {
      e.stopPropagation();
      try {
        const response = await triggerProductDetails(productId).unwrap();
        if (response.data) {
          setCostModalProduct(response.data);
        }
      } catch {
        return;
      }
    },
    [triggerProductDetails],
  );

  const getOtherCartBaseQty = (
    items: IPOSCartItem[],
    productId: number,
    variantId?: number,
    excludeCartKey?: string,
  ): number =>
    items.reduce((sum, entry) => {
      if (
        entry.product_id === productId &&
        (entry.variant_id ?? undefined) === (variantId ?? undefined) &&
        entry.cart_key !== excludeCartKey
      ) {
        return sum + entry.quantity * (entry.conversion_factor || 1);
      }
      return sum;
    }, 0);

  const calculateLineDiscount = (
    subtotal: number,
    discountType: 'FIXED' | 'PERCENT',
    discountValue: number,
  ): number => {
    if (discountType === 'PERCENT') {
      const percentage = Math.min(100, Math.max(0, discountValue));
      return Number(((subtotal * percentage) / 100).toFixed(2));
    }
    return Math.min(subtotal, Math.max(0, discountValue));
  };

  const addResolvedItemToCart = useCallback(
    (itemInput: {
      product_id: number;
      variant_id?: number;
      unit_id?: number;
      unit_name?: string;
      unit_code?: string;
      base_unit_code?: string;
      allow_decimal?: boolean;
      conversion_factor?: number;
      available_units?: IResolvedUnitOption[];
      price_tiers?: IProductPriceTierMeta[];
      product_title: string;
      variant_name?: string;
      sku: string;
      barcode?: string;
      unit_price: number;
      purchase_price?: number;
      available_stock: number;
      image_url?: string;
      quantity?: number;
    }) => {
      const factor = Math.max(0.0001, Number(itemInput.conversion_factor || 1));
      const allowDecimal = Boolean(itemInput.allow_decimal);
      const rawAddQty = Number(itemInput.quantity || 1);
      const addQty = allowDecimal
        ? Math.max(0.001, Math.round(rawAddQty * 1000) / 1000)
        : Math.max(1, Math.floor(rawAddQty));

      if (itemInput.available_stock <= 0) {
        message.warning(
          `Cannot add "${itemInput.product_title}": Product is out of stock.`,
        );
        return;
      }

      const unitId = itemInput.unit_id ? Number(itemInput.unit_id) : undefined;
      const baseUnitCode = itemInput.base_unit_code || 'PCS';
      const cartKey = `${itemInput.product_id}-${itemInput.variant_id ?? 'base'}-${unitId ?? 'base'}`;

      setCartItems((prev) => {
        const otherBaseQty = getOtherCartBaseQty(
          prev,
          itemInput.product_id,
          itemInput.variant_id,
          cartKey,
        );
        const remainingBaseStock = Math.max(
          0,
          Math.round((itemInput.available_stock - otherBaseQty) * 1000) / 1000,
        );

        const existingIdx = prev.findIndex((item) => item.cart_key === cartKey);

        if (existingIdx >= 0) {
          const next = [...prev];
          const existing = next[existingIdx];
          const existingFactor = Math.max(
            0.0001,
            existing.conversion_factor || factor,
          );
          const newQty = Math.round((existing.quantity + addQty) * 1000) / 1000;
          const neededBase = Math.round(newQty * existingFactor * 1000) / 1000;
          if (neededBase > remainingBaseStock + 1e-6) {
            message.warning(
              `Maximum available stock (${formatQtyNumber(existing.available_stock)} ${existing.base_unit_code || baseUnitCode}) reached for "${existing.product_title}"`,
            );
            return prev;
          }

          const matchedUnit = existing.available_units?.find(
            (u) => Number(u.unit_id) === Number(existing.unit_id),
          );
          const defaultUnitPrice =
            matchedUnit?.selling_price ?? existing.unit_price;
          const tierPrice = resolveTierPrice(
            existing.price_tiers,
            existing.unit_id,
            newQty,
            existing.variant_id,
          );
          const effectiveUnitPrice =
            tierPrice !== undefined ? tierPrice : defaultUnitPrice;
          const subtotal = Math.round(newQty * effectiveUnitPrice * 100) / 100;
          const discountAmount = calculateLineDiscount(
            subtotal,
            existing.discount_type,
            existing.discount_value,
          );
          const total = Math.max(0, subtotal - discountAmount);
          next[existingIdx] = {
            ...existing,
            quantity: newQty,
            base_quantity: neededBase,
            unit_price: effectiveUnitPrice,
            is_tier_applied: tierPrice !== undefined,
            subtotal_amount: subtotal,
            discount_amount: discountAmount,
            total_amount: total,
          };
          return next;
        }

        const maxUnitsPossible = allowDecimal
          ? Math.floor((remainingBaseStock / factor) * 1000) / 1000
          : Math.floor((remainingBaseStock + 1e-6) / factor);
        if (maxUnitsPossible <= 0) {
          message.warning(
            `Not enough ${baseUnitCode} in stock for 1 ${itemInput.unit_name || itemInput.unit_code || 'unit'} of "${itemInput.product_title}" (remaining: ${formatQtyNumber(remainingBaseStock)} ${baseUnitCode}).`,
          );
          return prev;
        }

        const initialQty = Math.min(addQty, maxUnitsPossible);
        const initialBaseQty = Math.round(initialQty * factor * 1000) / 1000;
        const tierPrice = resolveTierPrice(
          itemInput.price_tiers,
          unitId,
          initialQty,
          itemInput.variant_id,
        );
        const effectiveUnitPrice =
          tierPrice !== undefined ? tierPrice : itemInput.unit_price;
        const initialSubtotal =
          Math.round(initialQty * effectiveUnitPrice * 100) / 100;

        const newItem: IPOSCartItem = {
          cart_key: cartKey,
          product_id: itemInput.product_id,
          variant_id: itemInput.variant_id,
          unit_id: unitId,
          unit_name: itemInput.unit_name,
          unit_code: itemInput.unit_code,
          base_unit_code: baseUnitCode,
          allow_decimal: allowDecimal,
          conversion_factor: factor,
          base_quantity: initialBaseQty,
          available_units: itemInput.available_units,
          price_tiers: itemInput.price_tiers,
          is_tier_applied: tierPrice !== undefined,
          product_title: itemInput.product_title,
          variant_name: itemInput.variant_name,
          sku: itemInput.sku,
          barcode: itemInput.barcode,
          unit_price: effectiveUnitPrice,
          purchase_price: itemInput.purchase_price,
          quantity: initialQty,
          available_stock: itemInput.available_stock,
          discount_amount: 0,
          discount_value: 0,
          discount_type: 'FIXED',
          tax_amount: 0,
          subtotal_amount: initialSubtotal,
          total_amount: initialSubtotal,
          image_url: itemInput.image_url,
        };

        return [newItem, ...prev];
      });
    },
    [],
  );

  const handleProductClick = useCallback(
    async (product: IProductList, preferredUnitId?: number) => {
      if (isSelectionBlocked) {
        message.warning(
          'Please select a specific Branch in the top navbar before selecting products.',
        );
        return;
      }
      const isNonStockCheckProduct =
        product.product_type === 'SERVICE' || product.product_type === 'COMBO';
      const stock = isNonStockCheckProduct
        ? 999999
        : Number(product.stock_quantity ?? 0);
      if (stock <= 0) {
        message.warning(
          `Cannot add "${product.title}": Product is out of stock.`,
        );
        return;
      }

      if (product.has_variants) {
        try {
          const res = await triggerProductDetails(product.id).unwrap();
          const details = res.data;
          const activeVariants = (details?.variants || []).filter(
            (v) => v.is_active !== false,
          );
          if (details && activeVariants.length > 0) {
            setVariantModalProduct({ ...details, variants: activeVariants });
            return;
          }
        } catch {
          return;
        }
      }

      const unitOptions = buildProductUnitOptions(product);
      const chosenUnit =
        (preferredUnitId
          ? unitOptions.find((u) => Number(u.unit_id) === Number(preferredUnitId))
          : undefined) ||
        unitOptions.find((u) => u.is_default_sale) ||
        unitOptions[0];

      const fallbackPrice = Number(
        product.special_price ||
          product.base_price ||
          product.mrp ||
          product.wholesale_price ||
          0,
      );
      const unitPrice = chosenUnit
        ? Number(chosenUnit.selling_price || fallbackPrice)
        : fallbackPrice;
      const unitPurchasePrice = chosenUnit
        ? Number(chosenUnit.purchase_price || 0)
        : Number(product.purchase_price || 0);

      addResolvedItemToCart({
        product_id: Number(product.id),
        unit_id: chosenUnit?.unit_id,
        unit_name: chosenUnit?.unit_name || product.unit_name,
        unit_code: chosenUnit?.unit_code || product.unit || 'PCS',
        base_unit_code: product.unit || 'PCS',
        allow_decimal:
          chosenUnit?.allow_decimal ??
          Boolean(product.allow_fractional_qty || product.unit_allow_decimal),
        conversion_factor: chosenUnit?.conversion_factor ?? 1,
        available_units: unitOptions,
        price_tiers: product.price_tiers,
        product_title: product.title,
        sku: product.sku,
        barcode: product.barcode,
        unit_price: unitPrice,
        purchase_price: unitPurchasePrice,
        available_stock: stock,
        image_url: product.primary_image,
      });
    },
    [addResolvedItemToCart, isSelectionBlocked, triggerProductDetails],
  );

  const handleSelectVariant = (variant: IProductVariant) => {
    if (isSelectionBlocked) {
      message.warning(
        'Please select a specific Branch in the top navbar before selecting products.',
      );
      return;
    }
    if (!variantModalProduct) return;
    const isNonStockCheckProduct =
      variantModalProduct.product_type === 'SERVICE' ||
      variantModalProduct.product_type === 'COMBO';
    const stock = isNonStockCheckProduct
      ? 999999
      : Number(variant.stock_quantity ?? variantModalProduct.stock_quantity ?? 0);
    if (!isNonStockCheckProduct && stock <= 0) {
      message.warning(`"${variant.variant_name}" is out of stock.`);
      return;
    }

    const unitOptions = buildProductUnitOptions(variantModalProduct, variant);
    const chosenUnit =
      unitOptions.find((u) => u.is_default_sale) || unitOptions[0];
    const fallbackPrice = Number(
      variant.special_price ||
        variant.price ||
        variant.mrp ||
        variantModalProduct.base_price ||
        0,
    );
    const unitPrice = chosenUnit
      ? Number(chosenUnit.selling_price || fallbackPrice)
      : fallbackPrice;
    const unitPurchasePrice = chosenUnit
      ? Number(chosenUnit.purchase_price || 0)
      : Number(variant.purchase_price ?? variantModalProduct.purchase_price ?? 0);

    addResolvedItemToCart({
      product_id: Number(variantModalProduct.id),
      variant_id: variant.id ? Number(variant.id) : undefined,
      unit_id: chosenUnit?.unit_id,
      unit_name: chosenUnit?.unit_name || variantModalProduct.unit_name,
      unit_code: chosenUnit?.unit_code || variantModalProduct.unit || 'PCS',
      base_unit_code: variantModalProduct.unit || 'PCS',
      allow_decimal:
        chosenUnit?.allow_decimal ??
        Boolean(
          variantModalProduct.allow_fractional_qty ||
            variantModalProduct.unit_allow_decimal,
        ),
      conversion_factor: chosenUnit?.conversion_factor ?? 1,
      available_units: unitOptions,
      price_tiers: variantModalProduct.price_tiers,
      product_title: variantModalProduct.title,
      variant_name: variant.variant_name,
      sku: variant.sku || variantModalProduct.sku,
      barcode: variant.barcode || variantModalProduct.barcode,
      unit_price: unitPrice,
      purchase_price: unitPurchasePrice,
      available_stock: stock,
      image_url: variant.image_url || variantModalProduct.primary_image,
    });
    setVariantModalProduct(null);
  };

  const handleBarcodeSubmit = async (barcode: string) => {
    const trimmed = barcode.trim();
    if (!trimmed) return;
    if (isSelectionBlocked) {
      message.warning(
        'Please select a specific Branch in the top navbar before adding products.',
      );
      return;
    }

    try {
      const lookupRes = await triggerBarcodeLookup(trimmed).unwrap();
      const match = lookupRes?.data;
      if (match) {
        const isNonStockCheckProduct =
          match.product_type === 'SERVICE' || match.product_type === 'COMBO';
        const availableStock = isNonStockCheckProduct
          ? 999999
          : Number(match.stock_quantity ?? 0);

        const now = new Date();
        const isSpecialStarted =
          !match.special_price_start ||
          new Date(match.special_price_start) <= now;
        const isSpecialNotEnded =
          !match.special_price_end ||
          new Date(match.special_price_end) >= now;
        const activeSpecialPrice =
          match.special_price && isSpecialStarted && isSpecialNotEnded
            ? match.special_price
            : undefined;

        const unitOptions = buildProductUnitOptions(
          {
            unit_id: match.base_unit_id,
            unit_name: match.base_unit_name || undefined,
            unit: match.base_unit_code || undefined,
            allow_fractional_qty: match.allow_fractional_qty,
            unit_allow_decimal: match.unit_allow_decimal,
            base_price: match.base_price,
            special_price: activeSpecialPrice,
            purchase_price: match.purchase_price,
            product_units: match.product_units,
          },
          match.variant_id
            ? {
                id: match.variant_id,
                price: match.variant_price ?? undefined,
                special_price: match.variant_special_price ?? undefined,
                purchase_price: match.variant_purchase_price ?? undefined,
              }
            : undefined,
        );

        const matchedUnit = match.matched_unit_id
          ? unitOptions.find(
              (u) => Number(u.unit_id) === Number(match.matched_unit_id),
            )
          : unitOptions.find((u) => u.is_default_sale) || unitOptions[0];

        const fallbackBasePrice = Number(
          match.variant_special_price ||
            match.variant_price ||
            activeSpecialPrice ||
            match.base_price ||
            0,
        );
        const unitPrice = match.matched_unit_id
          ? Number(
              match.unit_selling_price ??
                matchedUnit?.selling_price ??
                fallbackBasePrice,
            )
          : Number(matchedUnit?.selling_price ?? fallbackBasePrice);
        const unitPurchasePrice = match.matched_unit_id
          ? Number(
              match.unit_purchase_price ??
                matchedUnit?.purchase_price ??
                match.variant_purchase_price ??
                match.purchase_price ??
                0,
            )
          : Number(
              matchedUnit?.purchase_price ??
                match.variant_purchase_price ??
                match.purchase_price ??
                0,
            );

        const legacyPackQty =
          !match.matched_unit_id && Number(match.conversion_qty || 1) > 1
            ? Number(match.conversion_qty)
            : 1;

        addResolvedItemToCart({
          product_id: Number(match.product_id),
          variant_id: match.variant_id ? Number(match.variant_id) : undefined,
          unit_id: matchedUnit?.unit_id,
          unit_name:
            match.matched_unit_name ||
            matchedUnit?.unit_name ||
            match.base_unit_name ||
            undefined,
          unit_code:
            match.matched_unit_code ||
            matchedUnit?.unit_code ||
            match.base_unit_code ||
            'PCS',
          base_unit_code: match.base_unit_code || 'PCS',
          allow_decimal:
            match.matched_unit_id && match.unit_allow_decimal !== undefined
              ? Boolean(match.unit_allow_decimal)
              : matchedUnit?.allow_decimal ?? Boolean(match.allow_fractional_qty),
          conversion_factor: matchedUnit?.conversion_factor ?? 1,
          available_units: unitOptions,
          price_tiers: match.price_tiers,
          product_title: match.title,
          variant_name: match.variant_name || undefined,
          sku: match.variant_sku || match.sku,
          barcode: match.matched_barcode || match.barcode,
          unit_price: unitPrice,
          purchase_price: unitPurchasePrice,
          available_stock: availableStock,
          image_url: match.variant_image_url || match.primary_image,
          quantity: legacyPackQty,
        });
        setSearch('');
        const unitSuffix = matchedUnit
          ? ` (${matchedUnit.unit_name})`
          : legacyPackQty > 1
            ? ` (×${legacyPackQty})`
            : '';
        message.success(`Added: ${match.title}${unitSuffix}`);
        return;
      }
    } catch (err) {
      void err;
    }

    const findMatch = (list: IProductList[]) =>
      list.find(
        (p) =>
          (p.barcode && p.barcode.toLowerCase() === trimmed.toLowerCase()) ||
          (p.sku && p.sku.toLowerCase() === trimmed.toLowerCase()) ||
          (p.short_code &&
            p.short_code.toLowerCase() === trimmed.toLowerCase()),
      );

    let matched = findMatch(products);

    if (!matched) {
      try {
        const res = await triggerPOSProductSearch({
          search: trimmed,
          status: 'ACTIVE',
          limit: 20,
        }).unwrap();
        const remoteList = res.data || [];
        matched = findMatch(remoteList) || (remoteList.length === 1 ? remoteList[0] : undefined);
      } catch {
        return;
      }
    }

    if (matched) {
      await handleProductClick(matched);
      setSearch('');
      message.success(`Added: ${matched.title}`);
    } else {
      message.warning(`No product found for barcode: ${trimmed}`);
    }
  };

  const handleUpdateQuantity = (cartKey: string, delta: number) => {
    setCartItems((prev) => {
      return prev
        .map((item) => {
          if (item.cart_key === cartKey) {
            const factor = Math.max(0.0001, item.conversion_factor || 1);
            const otherBaseQty = getOtherCartBaseQty(
              prev,
              item.product_id,
              item.variant_id,
              cartKey,
            );
            const rawNewQty = Math.round((item.quantity + delta) * 1000) / 1000;
            const newBaseQty = Math.round(rawNewQty * factor * 1000) / 1000;
            if (otherBaseQty + newBaseQty > item.available_stock + 1e-6) {
              message.warning(
                `Only ${formatQtyNumber(item.available_stock)} ${item.base_unit_code || 'PCS'} available in stock`,
              );
              return item;
            }
            const clampedQty = Math.max(0, rawNewQty);
            const clampedBaseQty =
              Math.round(clampedQty * factor * 1000) / 1000;
            const matchedUnit = item.available_units?.find(
              (u) => Number(u.unit_id) === Number(item.unit_id),
            );
            const baseSellingPrice = matchedUnit?.selling_price ?? item.unit_price;
            const tierPrice = resolveTierPrice(
              item.price_tiers,
              item.unit_id,
              clampedQty,
              item.variant_id,
            );
            const effectiveUnitPrice =
              tierPrice !== undefined ? tierPrice : baseSellingPrice;
            const subtotal =
              Math.round(clampedQty * effectiveUnitPrice * 100) / 100;
            const discountAmount = calculateLineDiscount(
              subtotal,
              item.discount_type,
              item.discount_value,
            );
            const total = Math.max(0, subtotal - discountAmount);
            return {
              ...item,
              quantity: clampedQty,
              base_quantity: clampedBaseQty,
              unit_price: effectiveUnitPrice,
              is_tier_applied: tierPrice !== undefined,
              subtotal_amount: subtotal,
              discount_amount: discountAmount,
              total_amount: total,
            };
          }
          return item;
        })
        .filter((item) => item.quantity > 0);
    });
  };

  const handleSetQuantity = (cartKey: string, exactQty: number) => {
    setCartItems((prev) =>
      prev.map((item) => {
        if (item.cart_key !== cartKey) return item;
        const factor = Math.max(0.0001, item.conversion_factor || 1);
        const allowDecimal = Boolean(item.allow_decimal);
        const otherBaseQty = getOtherCartBaseQty(
          prev,
          item.product_id,
          item.variant_id,
          cartKey,
        );
        const remainingBase = Math.max(
          0,
          Math.round((item.available_stock - otherBaseQty) * 1000) / 1000,
        );
        const maxUnitQty = allowDecimal
          ? Math.floor((remainingBase / factor) * 1000) / 1000
          : Math.floor((remainingBase + 1e-6) / factor);
        const normalizedInput = allowDecimal
          ? Math.max(0.001, Math.round((exactQty || 0.001) * 1000) / 1000)
          : Math.max(1, Math.floor(exactQty || 1));
        const clamped = Math.min(normalizedInput, Math.max(allowDecimal ? 0.001 : 1, maxUnitQty));
        if (normalizedInput * factor > remainingBase + 1e-6) {
          message.warning(
            `Only ${formatQtyNumber(item.available_stock)} ${item.base_unit_code || 'PCS'} available in stock`,
          );
        }
        const clampedBaseQty = Math.round(clamped * factor * 1000) / 1000;
        const matchedUnit = item.available_units?.find(
          (u) => Number(u.unit_id) === Number(item.unit_id),
        );
        const baseSellingPrice = matchedUnit?.selling_price ?? item.unit_price;
        const tierPrice = resolveTierPrice(
          item.price_tiers,
          item.unit_id,
          clamped,
          item.variant_id,
        );
        const effectiveUnitPrice =
          tierPrice !== undefined ? tierPrice : baseSellingPrice;
        const subtotal = Math.round(clamped * effectiveUnitPrice * 100) / 100;
        const discountAmount = calculateLineDiscount(
          subtotal,
          item.discount_type,
          item.discount_value,
        );
        const total = Math.max(0, subtotal - discountAmount);
        return {
          ...item,
          quantity: clamped,
          base_quantity: clampedBaseQty,
          unit_price: effectiveUnitPrice,
          is_tier_applied: tierPrice !== undefined,
          subtotal_amount: subtotal,
          discount_amount: discountAmount,
          total_amount: total,
        };
      }),
    );
  };

  const handleChangeCartUnit = (cartKey: string, newUnitId: number) => {
    setCartItems((prev) => {
      const target = prev.find((i) => i.cart_key === cartKey);
      if (!target) return prev;
      const newUnit = target.available_units?.find(
        (u) => Number(u.unit_id) === Number(newUnitId),
      );
      if (!newUnit) return prev;

      const newCartKey = `${target.product_id}-${target.variant_id ?? 'base'}-${newUnit.unit_id}`;
      const existingSameUnit =
        newCartKey !== cartKey
          ? prev.find((i) => i.cart_key === newCartKey)
          : undefined;

      const nextFactor = Math.max(0.0001, Number(newUnit.conversion_factor || 1));
      const baseQtyWanted = target.allow_decimal || newUnit.allow_decimal
        ? target.quantity
        : Math.max(1, Math.floor(target.quantity));
      const combinedQty = existingSameUnit
        ? Math.round((existingSameUnit.quantity + baseQtyWanted) * 1000) / 1000
        : baseQtyWanted;

      const otherBaseQty = prev.reduce((sum, entry) => {
        if (
          entry.product_id === target.product_id &&
          (entry.variant_id ?? undefined) === (target.variant_id ?? undefined) &&
          entry.cart_key !== cartKey &&
          entry.cart_key !== newCartKey
        ) {
          return sum + entry.quantity * (entry.conversion_factor || 1);
        }
        return sum;
      }, 0);

      const neededBase = Math.round(combinedQty * nextFactor * 1000) / 1000;
      if (otherBaseQty + neededBase > target.available_stock + 1e-6) {
        message.warning(
          `Not enough stock for ${formatQtyNumber(combinedQty)} ${newUnit.unit_name} (available: ${formatQtyNumber(target.available_stock - otherBaseQty)} ${target.base_unit_code || 'PCS'})`,
        );
        return prev;
      }

      const tierPrice = resolveTierPrice(
        target.price_tiers,
        newUnit.unit_id,
        combinedQty,
        target.variant_id,
      );
      const effectivePrice =
        tierPrice !== undefined ? tierPrice : Number(newUnit.selling_price || 0);
      const mergedDiscountValue =
        target.discount_value + (existingSameUnit?.discount_value || 0);
      const mergedDiscountType =
        target.discount_type === existingSameUnit?.discount_type
          ? target.discount_type
          : 'FIXED';
      const subtotal = Math.round(combinedQty * effectivePrice * 100) / 100;
      const mergedDiscount = calculateLineDiscount(
        subtotal,
        mergedDiscountType,
        mergedDiscountValue,
      );
      const total = Math.max(0, subtotal - mergedDiscount);

      return prev
        .filter((i) => i.cart_key !== newCartKey || i.cart_key === cartKey)
        .map((i) => {
          if (i.cart_key !== cartKey) return i;
          return {
            ...i,
            cart_key: newCartKey,
            unit_id: newUnit.unit_id,
            unit_name: newUnit.unit_name,
            unit_code: newUnit.unit_code,
            allow_decimal: newUnit.allow_decimal,
            conversion_factor: nextFactor,
            quantity: combinedQty,
            base_quantity: neededBase,
            unit_price: effectivePrice,
            purchase_price: newUnit.purchase_price,
            is_tier_applied: tierPrice !== undefined,
            discount_amount: mergedDiscount,
            discount_value: mergedDiscountValue,
            discount_type: mergedDiscountType,
            subtotal_amount: subtotal,
            total_amount: total,
          };
        });
    });
  };

  const handleRemoveItem = (cartKey: string) => {
    setCartItems((prev) => prev.filter((item) => item.cart_key !== cartKey));
  };

  const handleSetLineDiscount = (
    cartKey: string,
    discountType: 'FIXED' | 'PERCENT',
    discountValue: number,
  ) => {
    setCartItems((prev) =>
      prev.map((item) => {
        if (item.cart_key !== cartKey) return item;
        const subtotal = Number(
          (item.quantity * item.unit_price).toFixed(2),
        );
        const normalizedValue =
          discountType === 'PERCENT'
            ? Math.min(100, Math.max(0, discountValue))
            : Math.min(subtotal, Math.max(0, discountValue));
        const discountAmount = calculateLineDiscount(
          subtotal,
          discountType,
          normalizedValue,
        );
        return {
          ...item,
          discount_value: normalizedValue,
          discount_type: discountType,
          discount_amount: discountAmount,
          subtotal_amount: subtotal,
          total_amount: Math.max(0, subtotal - discountAmount),
        };
      }),
    );
  };

  const handleClearCart = () => {
    setCartItems([]);
    setDiscountValue(0);
    setDiscountType('FIXED');
    setTaxAmount(0);
    setSelectedCustomerId(undefined);
  };

  const handleHoldBill = () => {
    if (cartItems.length === 0) return;
    const newHeldBill: IHeldPOSBill = {
      id: `HOLD-${Date.now()}`,
      held_at: new Date().toLocaleTimeString(),
      customer_id: selectedCustomerId,
      items: cartItems,
      discount_value: discountValue,
      discount_type: discountType,
      tax_amount: taxAmount,
    };
    setHeldBills((prev) => [newHeldBill, ...prev]);
    handleClearCart();
    message.success('Bill parked to Held Bills');
  };

  const handleRestoreHeldBill = (bill: IHeldPOSBill) => {
    if (isSelectionBlocked) {
      message.warning(
        'Please select a specific Branch in the top navbar before restoring a held bill.',
      );
      return;
    }
    if (cartItems.length > 0) {
      message.warning('Clear or hold the current cart before restoring a held bill');
      return;
    }
    setCartItems(bill.items);
    setSelectedCustomerId(bill.customer_id);
    setDiscountValue(bill.discount_value);
    setDiscountType(bill.discount_type);
    setTaxAmount(bill.tax_amount);
    setHeldBills((prev) => prev.filter((b) => b.id !== bill.id));
    setHeldBillsModalOpen(false);
    message.success('Held bill restored to cart');
  };

  const handleDeleteHeldBill = (billId: string) => {
    setHeldBills((prev) => prev.filter((b) => b.id !== billId));
  };

  const subtotal = useMemo(() => {
    return Number(
      cartItems
        .reduce((sum, item) => sum + item.quantity * item.unit_price, 0)
        .toFixed(2),
    );
  }, [cartItems]);

  const lineDiscountAmount = useMemo(() => {
    return Number(
      cartItems
        .reduce(
          (sum, item) =>
            sum +
            Math.min(
              Number(item.discount_amount || 0),
              Number(item.quantity) * Number(item.unit_price),
            ),
          0,
        )
        .toFixed(2),
    );
  }, [cartItems]);

  const maxGlobalDiscount = useMemo(() => {
    return Math.max(0, Number((subtotal - lineDiscountAmount).toFixed(2)));
  }, [subtotal, lineDiscountAmount]);

  const discountAmount = useMemo(() => {
    if (discountType === 'PERCENT') {
      const pct = Math.min(100, Math.max(0, discountValue));
      return Number(((maxGlobalDiscount * pct) / 100).toFixed(2));
    }
    return Math.min(maxGlobalDiscount, Math.max(0, discountValue));
  }, [maxGlobalDiscount, discountType, discountValue]);

  const grandTotal = useMemo(() => {
    return Math.max(
      0,
      Number(
        (subtotal - lineDiscountAmount - discountAmount + taxAmount).toFixed(2),
      ),
    );
  }, [subtotal, lineDiscountAmount, discountAmount, taxAmount]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        barcodeInputRef.current?.focus();
      } else if (e.key === 'F4') {
        e.preventDefault();
        if (isSelectionBlocked) {
          message.warning(
            'Please select a specific Branch in the top navbar before checkout.',
          );
          return;
        }
        if (cartItems.length > 0) {
          setPaymentModalOpen(true);
        } else {
          message.warning('Cart is empty');
        }
      } else if (e.key === 'Escape') {
        setPaymentModalOpen(false);
        setReceiptModalOpen(false);
        setVariantModalProduct(null);
        setHeldBillsModalOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cartItems.length, isSelectionBlocked]);

  const handleCheckoutSuccess = (order: IPOSCompletedOrder) => {
    setCompletedOrder(order);
    setPaymentModalOpen(false);
    setReceiptModalOpen(true);
    handleClearCart();
  };

  return (
    <div style={{ padding: 16, background: '#f0f2f5', minHeight: '100vh' }}>
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={15} xl={16}>
          <Card
            size='small'
            bordered={false}
            style={{ borderRadius: 8, marginBottom: 16 }}
          >
            <Row gutter={[12, 12]} align='middle'>
              <Col xs={24} sm={12} md={10}>
                <Input
                  ref={barcodeInputRef}
                  prefix={<BarcodeOutlined style={{ color: '#1677ff' }} />}
                  placeholder='Scan Barcode or SKU (F2 to focus)...'
                  allowClear
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onPressEnter={(e) =>
                    handleBarcodeSubmit((e.target as HTMLInputElement).value)
                  }
                  size='large'
                />
              </Col>
              <Col xs={12} sm={6} md={8}>
                <TreeSelectCategory
                  standalone
                  size='large'
                  placeholder='Filter by Category'
                  value={selectedCategory}
                  onChange={(val) =>
                    setSelectedCategory(val ? Number(val) : undefined)
                  }
                />
              </Col>
              <Col xs={12} sm={6} md={6} style={{ textAlign: 'right' }}>
                {isBranch ? (
                  <Tag
                    color='blue'
                    style={{
                      padding: '6px 14px',
                      fontSize: 13,
                      borderRadius: 6,
                      fontWeight: 500,
                    }}
                  >
                    <EnvironmentOutlined style={{ marginRight: 6 }} />
                    {locationName}
                  </Tag>
                ) : isWarehouse ? (
                  <Tag
                    color='cyan'
                    style={{
                      padding: '6px 14px',
                      fontSize: 13,
                      borderRadius: 6,
                      fontWeight: 500,
                    }}
                  >
                    <EnvironmentOutlined style={{ marginRight: 6 }} />
                    {locationName}
                  </Tag>
                ) : (
                  <Tag
                    color='gold'
                    style={{
                      padding: '6px 14px',
                      fontSize: 13,
                      borderRadius: 6,
                      fontWeight: 500,
                    }}
                  >
                    <GlobalOutlined style={{ marginRight: 6 }} />
                    All Locations (Global)
                  </Tag>
                )}
              </Col>
              {canReadDrawer && !isWarehouse && (
                <Col flex='none'>
                  {activeDrawer ? (
                    <Space size={6}>
                      <Tag
                        color='green'
                        style={{
                          padding: '6px 12px',
                          fontSize: 13,
                          borderRadius: 6,
                          fontWeight: 500,
                          marginRight: 0,
                        }}
                      >
                        <UnlockOutlined style={{ marginRight: 6 }} />
                        Drawer Open: ৳{Number(activeDrawer.expected_cash || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </Tag>
                      <Tooltip title='X-Report (Mid-Shift)'>
                        <Button
                          size='middle'
                          icon={<PrinterOutlined />}
                          onClick={() => setXReportModal(true)}
                        >
                          X-Report
                        </Button>
                      </Tooltip>
                      {canUpdateDrawer && (
                        <>
                          <Tooltip title='Cash In / Out'>
                            <Button
                              size='middle'
                              icon={<SwapOutlined />}
                              onClick={() => setMovementDrawerModal(true)}
                            />
                          </Tooltip>
                          <Tooltip title='Close Cash Drawer'>
                            <Button
                              size='middle'
                              danger
                              icon={<LockOutlined />}
                              onClick={() => setCloseDrawerModal(true)}
                            >
                              Close
                            </Button>
                          </Tooltip>
                        </>
                      )}
                    </Space>
                  ) : (
                    canCreateDrawer &&
                    (isBranch ? (
                      <Button
                        type='default'
                        icon={<UnlockOutlined />}
                        onClick={() => setOpenDrawerModal(true)}
                      >
                        Open Drawer
                      </Button>
                    ) : (
                      <Tooltip title='Select a specific Branch in the top navbar to open a cash drawer'>
                        <Button type='default' icon={<UnlockOutlined />} disabled>
                          Open Drawer
                        </Button>
                      </Tooltip>
                    ))
                  )}
                </Col>
              )}
            </Row>
          </Card>

          <Card
            bordered={false}
            loading={isProductsLoading || isFetchingVariants}
            style={{ borderRadius: 8, minHeight: 520 }}
            styles={{ body: { padding: 12 } }}
          >
            {isSelectionBlocked && (
              <Alert
                type='warning'
                showIcon
                message={
                  isWarehouse
                    ? 'Warehouse view is active. POS sales are only available for Branches. Please select a specific Branch from the top navbar to select products and process sales.'
                    : 'Global view is active. Please select a specific Branch from the top navbar to select products and process sales.'
                }
                style={{ marginBottom: 12 }}
              />
            )}
            {products.length === 0 ? (
              <Empty description='No active products found' />
            ) : (
              <Row gutter={[12, 12]}>
                {products.map((product) => {
                  const price = Number(
                    product.special_price ||
                      product.base_price ||
                      product.mrp ||
                      product.wholesale_price ||
                      0,
                  );
                  const stock = Number(product.stock_quantity ?? 0);
                  const isOutOfStock = stock <= 0;
                  const isCardDisabled = isOutOfStock || isSelectionBlocked;
                  const stockInfo = formatStockBreakdown(
                    stock,
                    product.unit || 'PCS',
                    product.product_units,
                  );
                  const unitOptions = buildProductUnitOptions(product);

                  return (
                    <Col xs={12} sm={8} md={6} xl={4} key={product.id}>
                      <Card
                        hoverable={!isCardDisabled}
                        size='small'
                        onClick={() => handleProductClick(product)}
                        style={{
                          height: '100%',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          borderRadius: 8,
                          textAlign: 'center',
                          border: isOutOfStock
                            ? '1px dashed #ffccc7'
                            : '1px solid #f0f0f0',
                          position: 'relative',
                          overflow: 'hidden',
                          opacity: isCardDisabled ? 0.72 : 1,
                          cursor: isCardDisabled ? 'not-allowed' : 'pointer',
                        }}
                        cover={
                          <div
                            style={{
                              position: 'relative',
                              height: 110,
                              background: '#fafafa',
                            }}
                          >
                            <div
                              style={{
                                position: 'absolute',
                                top: 6,
                                left: 6,
                                zIndex: 2,
                              }}
                            >
                              {stock > 10 ? (
                                <Tooltip title={stockInfo.combinedText}>
                                  <Tag
                                    color='success'
                                    style={{
                                      fontSize: 10,
                                      margin: 0,
                                      padding: '0 6px',
                                      fontWeight: 600,
                                      borderRadius: 4,
                                      maxWidth: 130,
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                      whiteSpace: 'nowrap',
                                    }}
                                  >
                                    {stockInfo.breakdownText}
                                  </Tag>
                                </Tooltip>
                              ) : stock > 0 ? (
                                <Tooltip title={stockInfo.combinedText}>
                                  <Tag
                                    color='warning'
                                    style={{
                                      fontSize: 10,
                                      margin: 0,
                                      padding: '0 6px',
                                      fontWeight: 600,
                                      borderRadius: 4,
                                      maxWidth: 130,
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                      whiteSpace: 'nowrap',
                                    }}
                                  >
                                    Low: {stockInfo.breakdownText}
                                  </Tag>
                                </Tooltip>
                              ) : (
                                <Tag
                                  color='error'
                                  style={{
                                    fontSize: 10,
                                    margin: 0,
                                    padding: '0 6px',
                                    fontWeight: 600,
                                    borderRadius: 4,
                                  }}
                                >
                                  Out of Stock
                                </Tag>
                              )}
                            </div>

                            {product.has_variants && (
                              <div
                                style={{
                                  position: 'absolute',
                                  bottom: 4,
                                  left: 6,
                                  zIndex: 2,
                                }}
                              >
                                <Tag
                                  color='geekblue'
                                  style={{
                                    fontSize: 9,
                                    margin: 0,
                                    padding: '0 5px',
                                    borderRadius: 4,
                                  }}
                                >
                                  Variants
                                </Tag>
                              </div>
                            )}

                            <div
                              style={{
                                position: 'absolute',
                                top: 4,
                                right: 4,
                                zIndex: 2,
                              }}
                            >
                              <Tooltip
                                title='View All Purchase Costs'
                              >
                                <Button
                                  type='text'
                                  size='small'
                                  shape='circle'
                                  icon={
                                    <EyeOutlined
                                      style={{
                                        color: '#722ed1',
                                        fontSize: 13,
                                      }}
                                    />
                                  }
                                  onClick={(e) =>
                                    handleOpenCostModal(e, product.id)
                                  }
                                  style={{
                                    width: 24,
                                    height: 24,
                                    minWidth: 24,
                                    background: 'rgba(255,255,255,0.85)',
                                    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                                  }}
                                />
                              </Tooltip>
                            </div>

                            {product.primary_image ? (
                              <img
                                alt={product.title}
                                src={resolveProductImageUrl(product.primary_image)}
                                style={{
                                  width: '100%',
                                  height: '100%',
                                  objectFit: 'contain',
                                  padding: 8,
                                }}
                              />
                            ) : (
                              <div
                                style={{
                                  width: '100%',
                                  height: '100%',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  color: '#bfbfbf',
                                }}
                              >
                                <BarcodeOutlined style={{ fontSize: 36 }} />
                              </div>
                            )}
                          </div>
                        }
                      >
                        <div
                          style={{
                            fontWeight: 600,
                            fontSize: 13,
                            lineHeight: 1.3,
                            height: 34,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            marginBottom: 4,
                            color: '#262626',
                          }}
                          title={product.title}
                        >
                          {product.title}
                        </div>
                        <div
                          style={{
                            fontSize: 10,
                            color: '#8c8c8c',
                            marginBottom: 6,
                          }}
                        >
                          {product.sku}
                        </div>
                        <div
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          <div
                            style={{
                              fontWeight: 700,
                              fontSize: 14,
                              color: '#0958d9',
                            }}
                          >
                            ৳{price.toLocaleString()}
                            {product.unit ? (
                              <span style={{ fontSize: 10, fontWeight: 500, color: '#8c8c8c' }}>
                                {' '}
                                / {product.unit}
                              </span>
                            ) : null}
                          </div>

                          {!product.has_variants && unitOptions.length > 1 && !isOutOfStock && (
                            <div
                              style={{
                                display: 'flex',
                                flexWrap: 'wrap',
                                gap: 3,
                                justifyContent: 'center',
                              }}
                              onClick={(e) => e.stopPropagation()}
                            >
                              {unitOptions.map((uOpt) => (
                                <Tag
                                  key={uOpt.unit_id}
                                  color={uOpt.is_default_sale ? 'blue' : 'default'}
                                  style={{
                                    fontSize: 10,
                                    margin: 0,
                                    padding: '0 5px',
                                    cursor: isSelectionBlocked
                                      ? 'not-allowed'
                                      : 'pointer',
                                    borderRadius: 4,
                                  }}
                                  onClick={() => handleProductClick(product, uOpt.unit_id)}
                                >
                                  {uOpt.unit_name}: ৳{uOpt.selling_price.toLocaleString()}
                                </Tag>
                              ))}
                            </div>
                          )}

                        </div>
                      </Card>
                    </Col>
                  );
                })}
              </Row>
            )}
          </Card>
        </Col>

        <Col xs={24} lg={9} xl={8}>
          <Card
            bordered={false}
            style={{ borderRadius: 8 }}
            styles={{ body: { padding: 16 } }}
            title={
              <Space>
                <ShoppingCartOutlined style={{ color: '#0958d9' }} />
                <span>Current Cart</span>
                <Badge count={cartItems.length} showZero color='#0958d9' />
              </Space>
            }
            extra={
              <Space size={6}>
                <Badge count={heldBills.length} size='small'>
                  <Button
                    size='small'
                    icon={<HistoryOutlined />}
                    onClick={() => setHeldBillsModalOpen(true)}
                  >
                    Held
                  </Button>
                </Badge>
                <Button
                  size='small'
                  icon={<PauseCircleOutlined />}
                  onClick={handleHoldBill}
                  disabled={cartItems.length === 0}
                >
                  Hold
                </Button>
                <Button
                  size='small'
                  danger
                  icon={<ClearOutlined />}
                  onClick={handleClearCart}
                  disabled={cartItems.length === 0}
                >
                  Clear
                </Button>
              </Space>
            }
          >
            <div style={{ marginBottom: 12 }}>
              <Space.Compact style={{ width: '100%' }}>
                <SelectCustomer
                  name='customer_id'
                  label='Customer'
                  placeholder='Select Customer'
                  allowClear
                  standalone
                  value={selectedCustomerId}
                  onChange={(val) =>
                    setSelectedCustomerId(val ? Number(val) : undefined)
                  }
                  style={{ flex: 1 }}
                />
                <Button
                  icon={<PlusOutlined />}
                  onClick={() => setQuickCustomerModalOpen(true)}
                >
                  New
                </Button>
                <Button
                  type={selectedCustomerId ? 'default' : 'primary'}
                  onClick={() => setSelectedCustomerId(undefined)}
                >
                  Walk-in
                </Button>
              </Space.Compact>
            </div>

            <div
              style={{
                maxHeight: 340,
                overflowY: 'auto',
                marginBottom: 16,
              }}
            >
              <Table<IPOSCartItem>
                dataSource={cartItems}
                rowKey='cart_key'
                size='small'
                pagination={false}
                columns={[
                  {
                    title: 'Item',
                    key: 'item',
                    render: (_, item) => (
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 12 }}>
                          {item.product_title}
                        </div>
                        {item.variant_name && (
                          <div style={{ fontSize: 10, color: '#0958d9' }}>
                            {item.variant_name}
                          </div>
                        )}
                        {(item.available_units?.length ?? 0) > 1 && item.unit_id ? (
                          <div style={{ marginTop: 2, marginBottom: 2 }}>
                            <Select
                              size='small'
                              value={item.unit_id}
                              style={{ minWidth: 96, fontSize: 11 }}
                              onChange={(val) =>
                                handleChangeCartUnit(item.cart_key, Number(val))
                              }
                              options={(item.available_units || []).map((u) => ({
                                label: `${u.unit_name} (৳${u.selling_price})`,
                                value: u.unit_id,
                              }))}
                            />
                            {item.is_tier_applied && (
                              <Tag
                                color='green'
                                style={{
                                  fontSize: 9,
                                  marginLeft: 4,
                                  padding: '0 4px',
                                  lineHeight: '16px',
                                }}
                              >
                                Tier
                              </Tag>
                            )}
                          </div>
                        ) : item.unit_name ? (
                          <div style={{ fontSize: 10, color: '#595959' }}>
                            Unit: {item.unit_name}
                            {item.is_tier_applied && (
                              <Tag
                                color='green'
                                style={{
                                  fontSize: 9,
                                  marginLeft: 4,
                                  padding: '0 4px',
                                  lineHeight: '16px',
                                }}
                              >
                                Tier
                              </Tag>
                            )}
                          </div>
                        ) : null}
                        <div style={{ fontSize: 10, color: '#8c8c8c' }}>
                          ৳{item.unit_price.toLocaleString()} ×{' '}
                          {formatQtyNumber(item.quantity)} {item.unit_code || 'PCS'}
                          {item.conversion_factor > 1
                            ? ` (= ${formatQtyNumber(item.base_quantity)} ${item.base_unit_code || 'PCS'})`
                            : ''}{' '}
                          (Stock: {formatQtyNumber(item.available_stock)}{' '}
                          {item.base_unit_code || 'PCS'})
                        </div>
                      </div>
                    ),
                  },
                  {
                    title: 'Qty',
                    key: 'qty',
                    width: 132,
                    align: 'center',
                    render: (_, item) => {
                      const otherBaseQty = getOtherCartBaseQty(
                        cartItems,
                        item.product_id,
                        item.variant_id,
                        item.cart_key,
                      );
                      const factor = Math.max(0.0001, item.conversion_factor || 1);
                      const remainingBase = Math.max(
                        0,
                        item.available_stock - otherBaseQty,
                      );
                      const maxUnitQty = item.allow_decimal
                        ? Math.floor((remainingBase / factor) * 1000) / 1000
                        : Math.floor((remainingBase + 1e-6) / factor);
                      return (
                        <Space size={2}>
                          <Button
                            size='small'
                            icon={<MinusOutlined />}
                            onClick={() =>
                              handleUpdateQuantity(
                                item.cart_key,
                                item.allow_decimal ? -0.5 : -1,
                              )
                            }
                          />
                          <InputNumber
                            size='small'
                            min={item.allow_decimal ? 0.001 : 1}
                            max={Math.max(item.allow_decimal ? 0.001 : 1, maxUnitQty)}
                            step={item.allow_decimal ? 0.5 : 1}
                            precision={item.allow_decimal ? 3 : 0}
                            value={item.quantity}
                            onChange={(val) =>
                              handleSetQuantity(
                                item.cart_key,
                                Number(val || (item.allow_decimal ? 0.001 : 1)),
                              )
                            }
                            controls={false}
                            style={{ width: 52, textAlign: 'center' }}
                          />
                          <Button
                            size='small'
                            icon={<PlusOutlined />}
                            disabled={item.quantity >= maxUnitQty}
                            onClick={() =>
                              handleUpdateQuantity(
                                item.cart_key,
                                item.allow_decimal ? 0.5 : 1,
                              )
                            }
                          />
                        </Space>
                      );
                    },
                  },
                  {
                    title: 'Discount',
                    key: 'discount',
                    width: 118,
                    align: 'center',
                    render: (_, item) => (
                      <Space direction='vertical' size={2}>
                        <Segmented
                          size='small'
                          value={item.discount_type}
                          onChange={(value) =>
                            handleSetLineDiscount(
                              item.cart_key,
                              value as 'FIXED' | 'PERCENT',
                              item.discount_value,
                            )
                          }
                          options={[
                            { label: '৳', value: 'FIXED' },
                            { label: '%', value: 'PERCENT' },
                          ]}
                        />
                        <InputNumber
                          size='small'
                          min={0}
                          max={
                            item.discount_type === 'PERCENT'
                              ? 100
                              : item.quantity * item.unit_price
                          }
                          precision={item.discount_type === 'PERCENT' ? 2 : 2}
                          value={item.discount_value}
                          onChange={(value) =>
                            handleSetLineDiscount(
                              item.cart_key,
                              item.discount_type,
                              Number(value || 0),
                            )
                          }
                          style={{ width: 82 }}
                        />
                      </Space>
                    ),
                  },
                  {
                    title: 'Total',
                    key: 'total',
                    width: 75,
                    align: 'right',
                    render: (_, item) => (
                      <strong style={{ fontSize: 12 }}>
                        ৳{item.total_amount.toLocaleString()}
                      </strong>
                    ),
                  },
                  {
                    title: '',
                    key: 'action',
                    width: 32,
                    align: 'center',
                    render: (_, item) => (
                      <Button
                        size='small'
                        type='text'
                        danger
                        icon={<DeleteOutlined />}
                        onClick={() => handleRemoveItem(item.cart_key)}
                      />
                    ),
                  },
                ]}
                locale={{
                  emptyText: (
                    <Empty
                      image={Empty.PRESENTED_IMAGE_SIMPLE}
                      description='Cart is empty. Scan barcode or click products.'
                    />
                  ),
                }}
              />
            </div>

            <Divider style={{ margin: '12px 0' }} />

            <div style={{ marginBottom: 12 }}>
              <Row gutter={8} align='middle' style={{ marginBottom: 6 }}>
                <Col span={12}>
                  <span style={{ fontSize: 12, color: '#595959' }}>
                    Subtotal:
                  </span>
                </Col>
                <Col span={12} style={{ textAlign: 'right' }}>
                  <strong>৳{subtotal.toLocaleString()}</strong>
                </Col>
              </Row>

              {lineDiscountAmount > 0 && (
                <Row gutter={8} align='middle' style={{ marginBottom: 6 }}>
                  <Col span={12}>
                    <span style={{ fontSize: 12, color: '#595959' }}>
                      Item Discount:
                    </span>
                  </Col>
                  <Col span={12} style={{ textAlign: 'right' }}>
                    <strong style={{ color: '#cf1322' }}>
                      -৳{lineDiscountAmount.toLocaleString()}
                    </strong>
                  </Col>
                </Row>
              )}

              <Row gutter={8} align='middle' style={{ marginBottom: 6 }}>
                <Col span={10}>
                  <Space size={6}>
                    <span style={{ fontSize: 12, color: '#595959' }}>
                      Discount:
                    </span>
                    <Segmented
                      size='small'
                      value={discountType}
                      onChange={(val) => {
                        setDiscountType(val as 'FIXED' | 'PERCENT');
                        setDiscountValue(0);
                      }}
                      options={[
                        { label: '৳', value: 'FIXED' },
                        { label: '%', value: 'PERCENT' },
                      ]}
                    />
                  </Space>
                </Col>
                <Col span={14} style={{ textAlign: 'right' }}>
                  <InputNumber
                    size='small'
                    min={0}
                    max={discountType === 'PERCENT' ? 100 : maxGlobalDiscount}
                    value={discountValue}
                    onChange={(val) => setDiscountValue(Number(val || 0))}
                    style={{ width: 110 }}
                  />
                </Col>
              </Row>

              <Row gutter={8} align='middle' style={{ marginBottom: 6 }}>
                <Col span={12}>
                  <span style={{ fontSize: 12, color: '#595959' }}>
                    Tax / VAT (৳):
                  </span>
                </Col>
                <Col span={12} style={{ textAlign: 'right' }}>
                  <InputNumber
                    size='small'
                    min={0}
                    value={taxAmount}
                    onChange={(val) => setTaxAmount(Number(val || 0))}
                    style={{ width: 110 }}
                  />
                </Col>
              </Row>

              <Divider style={{ margin: '8px 0' }} />

              <Row gutter={8} align='middle'>
                <Col span={12}>
                  <Typography.Title level={4} style={{ margin: 0 }}>
                    Grand Total:
                  </Typography.Title>
                </Col>
                <Col span={12} style={{ textAlign: 'right' }}>
                  <Typography.Title
                    level={3}
                    style={{ margin: 0, color: '#0958d9' }}
                  >
                    ৳{grandTotal.toLocaleString()}
                  </Typography.Title>
                </Col>
              </Row>
            </div>

            <Button
              type='primary'
              size='large'
              block
              disabled={cartItems.length === 0 || isSelectionBlocked}
              icon={<DollarOutlined />}
              onClick={() => setPaymentModalOpen(true)}
              style={{
                background: '#52c41a',
                borderColor: '#52c41a',
                height: 48,
                fontSize: 16,
                fontWeight: 600,
              }}
            >
              Pay Now (F4)
            </Button>

            <div
              style={{
                marginTop: 10,
                textAlign: 'center',
                fontSize: 11,
                color: '#8c8c8c',
              }}
            >
              Shortcuts: <strong>F2</strong> (Search/Scan) &nbsp;|&nbsp;{' '}
              <strong>F4</strong> (Checkout) &nbsp;|&nbsp; <strong>Esc</strong>{' '}
              (Close)
            </div>
          </Card>
        </Col>
      </Row>

      <POSVariantPickerModal
        product={variantModalProduct}
        onClose={() => setVariantModalProduct(null)}
        onSelectVariant={handleSelectVariant}
      />

      <POSQuickCustomerModal
        open={quickCustomerModalOpen}
        onClose={() => setQuickCustomerModalOpen(false)}
        onCreated={(customer) => {
          setSelectedCustomerId(customer.id);
          setQuickCustomerModalOpen(false);
        }}
      />

      <Modal
        open={Boolean(costModalProduct)}
        onCancel={() => setCostModalProduct(null)}
        footer={[
          <Button key='close' onClick={() => setCostModalProduct(null)}>
            Close
          </Button>,
        ]}
        title={
          costModalProduct
            ? `Purchase Costs — ${costModalProduct.title}`
            : 'Purchase Costs'
        }
        width={620}
        centered
      >
        {costModalProduct && (
          <Table<ICostRow>
            size='small'
            pagination={false}
            rowKey={(row) =>
              `${row.label}-${row.variant_name || ''}-${row.unit_name || ''}`
            }
            dataSource={[
              {
                label: 'Base Product',
                variant_name: undefined,
                unit_name: costModalProduct.unit_name || costModalProduct.unit,
                purchase_price: Number(costModalProduct.purchase_price || 0),
                selling_price: Number(costModalProduct.base_price || 0),
              },
              ...(costModalProduct.variants || []).map((variant) => ({
                label: 'Variant',
                variant_name: variant.variant_name,
                unit_name: costModalProduct.unit_name || costModalProduct.unit,
                purchase_price: Number(variant.purchase_price || 0),
                selling_price: Number(
                  variant.special_price || variant.price || variant.mrp || 0,
                ),
              })),
              ...(costModalProduct.product_units || []).map((unit) => ({
                label: 'Unit',
                variant_name: unit.variant_name || undefined,
                unit_name:
                  unit.unit_name || unit.unit_code || `Unit ${unit.unit_id}`,
                purchase_price: Number(unit.purchase_price || 0),
                selling_price: Number(unit.selling_price || 0),
              })),
            ]}
            columns={[
              {
                title: 'Price Type',
                dataIndex: 'label',
                width: 110,
              },
              {
                title: 'Variant',
                dataIndex: 'variant_name',
                render: (value: string | undefined) => value || '-',
              },
              {
                title: 'Unit',
                dataIndex: 'unit_name',
                render: (value: string | undefined) => value || '-',
              },
              {
                title: 'Purchase Price',
                dataIndex: 'purchase_price',
                align: 'right',
                render: (value: number) => `৳${value.toLocaleString()}`,
              },
              {
                title: 'Selling Price',
                dataIndex: 'selling_price',
                align: 'right',
                render: (value: number) => `৳${value.toLocaleString()}`,
              },
            ]}
          />
        )}
      </Modal>

      <Modal
        open={heldBillsModalOpen}
        onCancel={() => setHeldBillsModalOpen(false)}
        footer={null}
        title={`Held Bills (${heldBills.length})`}
        width={520}
        centered
      >
        {heldBills.length === 0 ? (
          <Empty description='No held bills' />
        ) : (
          <List
            dataSource={heldBills}
            renderItem={(bill) => {
              const billSubtotal = bill.items.reduce(
                (sum, item) => sum + item.quantity * item.unit_price,
                0,
              );
              return (
                <List.Item
                  actions={[
                    <Button
                      key='restore'
                      type='primary'
                      size='small'
                      disabled={isSelectionBlocked}
                      onClick={() => handleRestoreHeldBill(bill)}
                    >
                      Restore
                    </Button>,
                    <Button
                      key='delete'
                      danger
                      size='small'
                      onClick={() => handleDeleteHeldBill(bill.id)}
                    >
                      Delete
                    </Button>,
                  ]}
                >
                  <List.Item.Meta
                    title={`Held at ${bill.held_at} (${bill.items.length} items)`}
                    description={`Subtotal: ৳${billSubtotal.toLocaleString()}`}
                  />
                </List.Item>
              );
            }}
          />
        )}
      </Modal>

      <POSPaymentModal
        open={paymentModalOpen}
        onClose={() => setPaymentModalOpen(false)}
        subtotal={subtotal}
        discountAmount={discountAmount}
        taxAmount={taxAmount}
        cartItems={cartItems}
        customerId={selectedCustomerId}
        branchId={selectedBranchId ? Number(selectedBranchId) : undefined}
        onSuccess={handleCheckoutSuccess}
      />

      <POSThermalReceiptModal
        open={receiptModalOpen}
        onClose={() => setReceiptModalOpen(false)}
        order={completedOrder}
      />

      <OpenCashDrawerModal
        open={openDrawerModal}
        onClose={() => setOpenDrawerModal(false)}
      />

      <CashDrawerMovementModal
        open={movementDrawerModal}
        sessionId={activeDrawer?.id ?? null}
        sessionNumber={activeDrawer?.session_number}
        onClose={() => setMovementDrawerModal(false)}
      />

      <CloseCashDrawerModal
        open={closeDrawerModal}
        sessionId={activeDrawer?.id ?? null}
        onClose={() => setCloseDrawerModal(false)}
      />

      <PrintCashDrawerReport
        open={xReportModal}
        session={activeDrawer}
        onClose={() => setXReportModal(false)}
      />
    </div>
  );
};

export default POSTerminalPage;
