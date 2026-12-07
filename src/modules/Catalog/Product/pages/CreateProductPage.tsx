import { Button, Form, Result, Spin } from 'antd';
import dayjs from 'dayjs';
import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import {
  useCreateProductMutation,
  useGetSingleProductQuery,
} from '../api/productEndpoints';
import useCheckPermission from '../../../../common/hooks/useCheckPermission';
import SingleContainer from '../../../../layout/components/SingleContainer';
import ProductInputs from '../components/ProductInputs';
import { buildProductFormData } from '../utils/productPayload';
import type { ICreateProduct } from '../types/productTypes';

const CreateProductPage = () => {
  const { can_create } = useCheckPermission('PRODUCT');
  const [form] = Form.useForm<ICreateProduct>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const duplicateFrom = searchParams.get('duplicateFrom');
  const { data: sourceData, isLoading: isLoadingSource } =
    useGetSingleProductQuery(duplicateFrom || '', {
      skip: !can_create || !duplicateFrom,
    });
  const [createProduct, { isLoading }] = useCreateProductMutation();

  useEffect(() => {
    if (!duplicateFrom || !sourceData?.data) return;
    const p = sourceData.data;
    const hasVariants = Boolean(
      p.has_variants || (p.variants && p.variants.length > 0),
    );
    const titlePrefix = p.title.slice(0, 240);

    form.setFieldsValue({
      title: `${titlePrefix} (Copy)`,
      short_code: undefined,
      product_type: p.product_type || 'STANDARD',
      tracking_type: p.tracking_type || 'NONE',
      category_id:
        p.category_id !== undefined && p.category_id !== null
          ? Number(p.category_id)
          : undefined,
      brand_id:
        p.brand_id !== undefined && p.brand_id !== null
          ? Number(p.brand_id)
          : undefined,
      unit_id:
        p.unit_id !== undefined && p.unit_id !== null
          ? Number(p.unit_id)
          : undefined,
      allow_fractional_qty: Boolean(p.allow_fractional_qty),
      sku: undefined,
      barcode: undefined,
      purchase_price:
        p.purchase_price !== undefined && p.purchase_price !== null
          ? Number(p.purchase_price)
          : undefined,
      base_price: Number(p.base_price),
      mrp: p.mrp !== undefined && p.mrp !== null ? Number(p.mrp) : 0,
      wholesale_price:
        p.wholesale_price !== undefined && p.wholesale_price !== null
          ? Number(p.wholesale_price)
          : 0,
      min_selling_price:
        p.min_selling_price !== undefined && p.min_selling_price !== null
          ? Number(p.min_selling_price)
          : 0,
      special_price:
        p.special_price !== undefined && p.special_price !== null
          ? Number(p.special_price)
          : undefined,
      special_price_start: p.special_price_start
        ? (dayjs(p.special_price_start) as unknown as string)
        : undefined,
      special_price_end: p.special_price_end
        ? (dayjs(p.special_price_end) as unknown as string)
        : undefined,
      vat_rate:
        p.vat_rate !== undefined && p.vat_rate !== null
          ? Number(p.vat_rate)
          : 0,
      tax_type: p.tax_type || 'INCLUSIVE',
      alert_quantity:
        p.alert_quantity !== undefined && p.alert_quantity !== null
          ? Number(p.alert_quantity)
          : 5,
      has_warranty: Boolean(p.has_warranty),
      warranty_days:
        p.warranty_days !== undefined && p.warranty_days !== null
          ? Number(p.warranty_days)
          : 0,
      status: p.status || 'ACTIVE',
      is_pos_favorite: Boolean(p.is_pos_favorite),
      pos_display_order:
        p.pos_display_order !== undefined && p.pos_display_order !== null
          ? Number(p.pos_display_order)
          : 0,
      short_description: p.short_description,
      description: p.description,
      has_variants: hasVariants,
      variants:
        p.variants?.map((v, idx) => ({
          variant_name: v.variant_name,
          sku: `COPY-${Date.now().toString().slice(-6)}-V${idx + 1}`,
          short_code: undefined,
          barcode: undefined,
          purchase_price:
            v.purchase_price !== undefined && v.purchase_price !== null
              ? Number(v.purchase_price)
              : undefined,
          price: Number(v.price),
          mrp: v.mrp !== undefined && v.mrp !== null ? Number(v.mrp) : 0,
          wholesale_price:
            v.wholesale_price !== undefined && v.wholesale_price !== null
              ? Number(v.wholesale_price)
              : 0,
          min_selling_price:
            v.min_selling_price !== undefined && v.min_selling_price !== null
              ? Number(v.min_selling_price)
              : 0,
          special_price:
            v.special_price !== undefined && v.special_price !== null
              ? Number(v.special_price)
              : undefined,
          is_active: v.is_active !== undefined ? Boolean(v.is_active) : true,
          attributes_json: v.attributes_json || {},
        })) || [],
      barcodes: [],
      product_units:
        p.product_units?.map((u) => ({
          unit_id: Number(u.unit_id),
          parent_unit_id: u.parent_unit_id ? Number(u.parent_unit_id) : undefined,
          parent_conversion_qty: u.parent_conversion_qty
            ? Number(u.parent_conversion_qty)
            : undefined,
          conversion_factor: Number(u.conversion_factor || 1),
          purchase_price: Number(u.purchase_price || 0),
          selling_price: Number(u.selling_price || 0),
          wholesale_price: Number(u.wholesale_price || 0),
          min_selling_price: Number(u.min_selling_price || 0),
          barcode: undefined,
          is_default_purchase: Boolean(u.is_default_purchase),
          is_default_sale: Boolean(u.is_default_sale),
          is_active: u.is_active !== undefined ? Boolean(u.is_active) : true,
        })) || [],
      price_tiers:
        p.price_tiers?.map((t) => ({
          unit_id: Number(t.unit_id),
          min_qty: Number(t.min_qty),
          unit_price: Number(t.unit_price),
          is_active: t.is_active !== undefined ? Boolean(t.is_active) : true,
        })) || [],
      combo_items:
        p.combo_items?.map((c) => ({
          component_product_id: Number(c.component_product_id),
          component_variant_id: c.component_variant_id
            ? Number(c.component_variant_id)
            : undefined,
          quantity: Number(c.quantity || 1),
        })) || [],
    });
  }, [duplicateFrom, sourceData, form]);

  if (!can_create) {
    return (
      <Result
        status='403'
        title='403'
        subTitle='You do not have permission to create products.'
        extra={
          <Button type='primary' onClick={() => navigate('/catalog/products')}>
            Back to Products
          </Button>
        }
      />
    );
  }

  if (duplicateFrom && isLoadingSource) {
    return (
      <div style={{ textAlign: 'center', padding: '40px 0' }}>
        <Spin size='large' />
      </div>
    );
  }

  const onFinish = (values: ICreateProduct) => {
    const formData = buildProductFormData(values);

    createProduct(formData)
      .unwrap()
      .then(() => {
        form.resetFields();
        navigate('/catalog/products');
      });
  };

  return (
    <SingleContainer title={duplicateFrom ? 'Duplicate Product' : 'Create Product'}>
      <ProductInputs form={form} onFinish={onFinish} loading={isLoading} />
    </SingleContainer>
  );
};

export default CreateProductPage;
