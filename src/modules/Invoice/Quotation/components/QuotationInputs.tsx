import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import {
  Button,
  Card,
  Col,
  DatePicker,
  Form,
  InputNumber,
  Row,
  Select,
  Typography,
  type FormInstance,
} from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import FromSubmit from '../../../../common/Button/FromSubmit';
import {
  FormInputNumber,
  FormInputSelect,
  FormInputTextArea,
} from '../../../../common/Form/FormIInput';
import {
  SelectBranch,
  SelectCustomer,
  SelectWarehouse,
  useGetWarehouseSelectQuery,
} from '../../../../common/SelectWithApi';
import { useGetProductSelectQuery } from '../../../../common/SelectWithApi/SelectEndpoints';
import { useActiveLocation } from '../../../../common/hooks/useActiveLocation';
import { useGetAppConfigListQuery } from '../../../AppConfig/api/appConfigEndpoints';
import {
  buildProductUnitOptions,
  resolveTierPrice,
} from '../../../../common/utils/uomFormat';
import type { IQuotationItemInput, QuotationInvoiceType } from '../types/quotationTypes';

export interface IQuotationFormValues {
  customer_id: number;
  branch_id?: number;
  warehouse_id?: number;
  quotation_date?: Dayjs;
  valid_until: Dayjs;
  invoice_type: QuotationInvoiceType;
  status: 'DRAFT' | 'SENT';
  discount_amount: number;
  tax_amount: number;
  terms_and_conditions?: string;
  notes?: string;
  items: IQuotationItemInput[];
}

type Props = {
  form: FormInstance<IQuotationFormValues>;
  onFinish: (values: IQuotationFormValues) => void | Promise<boolean>;
  loading: boolean;
  editMode?: boolean;
};

const QuotationInputs = ({ form, onFinish, loading, editMode = false }: Props) => {
  const { isBranch, isWarehouse } = useActiveLocation();
  const { data: appConfigRes } = useGetAppConfigListQuery();
  const currencySymbol = appConfigRes?.data?.currency_symbol || '৳';
  const { data: productData, isLoading: isProductsLoading } =
    useGetProductSelectQuery();
  const { data: warehouseData } = useGetWarehouseSelectQuery();
  const products = productData?.data || [];
  const warehouses = warehouseData?.data || [];

  const watchedItems = Form.useWatch('items', form) || [];
  const watchedDiscount = Form.useWatch('discount_amount', form);
  const watchedTax = Form.useWatch('tax_amount', form);
  const watchedQuotationDate = Form.useWatch('quotation_date', form);

  const subtotal = (watchedItems || []).reduce((sum, item) => {
    const lineSubtotal = Number(item?.unit_price || 0) * Number(item?.quantity || 0);
    const lineTotal = Math.max(
      0,
      lineSubtotal - Number(item?.discount_amount || 0) + Number(item?.tax_amount || 0),
    );
    return sum + lineTotal;
  }, 0);

  const discount = Number(watchedDiscount || 0);
  const tax = Number(watchedTax || 0);
  const grandTotal = Math.max(0, subtotal - discount + tax);

  const handleProductSelect = (index: number, productId: number | string) => {
    const selectedProduct = products.find((p) => String(p.id) === String(productId));
    if (!selectedProduct) return;

    const unitOptions = buildProductUnitOptions(selectedProduct, undefined);
    const defaultUnit =
      unitOptions.find((u) => u.is_default_sale) || unitOptions[0];
    const currentItems = form.getFieldValue('items') || [];
    const qty = Number(currentItems[index]?.quantity || 1);
    const tierPrice = resolveTierPrice(
      selectedProduct.price_tiers,
      defaultUnit?.unit_id,
      qty,
      undefined,
    );

    const updated = [...currentItems];
    updated[index] = {
      ...updated[index],
      product_id: Number(selectedProduct.id),
      variant_id: undefined,
      variant_name: '',
      product_title: selectedProduct.title,
      sku: selectedProduct.sku,
      unit_id: defaultUnit ? defaultUnit.unit_id : undefined,
      unit_price:
        tierPrice ??
        (defaultUnit
          ? defaultUnit.selling_price
          : Number(selectedProduct.base_price || 0)),
      quantity: qty,
      discount_amount: Number(updated[index]?.discount_amount || 0),
      tax_amount: Number(updated[index]?.tax_amount || 0),
    };
    form.setFieldsValue({ items: updated });
  };

  const handleVariantSelect = (index: number, variantId?: number | string) => {
    const currentItems = form.getFieldValue('items') || [];
    const item = currentItems[index];
    if (!item) return;

    const selectedProduct = products.find(
      (p) => String(p.id) === String(item.product_id),
    );
    const selectedVariant = selectedProduct?.variants?.find(
      (v) => String(v.id) === String(variantId),
    );
    const unitOptions = selectedProduct
      ? buildProductUnitOptions(selectedProduct, selectedVariant)
      : [];
    const matchedUnit =
      unitOptions.find((u) => Number(u.unit_id) === Number(item.unit_id)) ||
      unitOptions.find((u) => u.is_default_sale) ||
      unitOptions[0];
    const qty = Number(item.quantity || 1);
    const tierPrice = resolveTierPrice(
      selectedProduct?.price_tiers,
      matchedUnit?.unit_id,
      qty,
      selectedVariant ? Number(selectedVariant.id) : undefined,
    );

    const updated = [...currentItems];
    if (selectedVariant) {
      updated[index] = {
        ...updated[index],
        variant_id: Number(selectedVariant.id),
        variant_name: selectedVariant.variant_name,
        sku: selectedVariant.sku,
        unit_id: matchedUnit ? matchedUnit.unit_id : undefined,
        unit_price:
          tierPrice ??
          (matchedUnit
            ? matchedUnit.selling_price
            : selectedVariant.price !== undefined
              ? Number(selectedVariant.price)
              : updated[index]?.unit_price || 0),
      };
    } else {
      updated[index] = {
        ...updated[index],
        variant_id: undefined,
        variant_name: '',
        sku: selectedProduct?.sku || updated[index]?.sku || '',
        unit_id: matchedUnit ? matchedUnit.unit_id : undefined,
        unit_price:
          tierPrice ??
          (matchedUnit
            ? matchedUnit.selling_price
            : Number(selectedProduct?.base_price || 0)),
      };
    }
    form.setFieldsValue({ items: updated });
  };

  const handleUnitSelect = (index: number, unitId: number | string) => {
    const currentItems = form.getFieldValue('items') || [];
    const item = currentItems[index];
    if (!item) return;
    const selectedProduct = products.find(
      (p) => String(p.id) === String(item.product_id),
    );
    if (!selectedProduct) return;
    const selectedVariant = selectedProduct.variants?.find(
      (v) => String(v.id) === String(item.variant_id),
    );
    const unitOptions = buildProductUnitOptions(selectedProduct, selectedVariant);
    const matchedUnit = unitOptions.find(
      (u) => Number(u.unit_id) === Number(unitId),
    );
    if (!matchedUnit) return;

    const rawQty = Number(item.quantity || 1);
    const nextQty = matchedUnit.allow_decimal
      ? rawQty
      : Math.max(1, Math.round(rawQty));
    const tierPrice = resolveTierPrice(
      selectedProduct.price_tiers,
      matchedUnit.unit_id,
      nextQty,
      selectedVariant ? Number(selectedVariant.id) : undefined,
    );

    const updated = [...currentItems];
    updated[index] = {
      ...updated[index],
      unit_id: matchedUnit.unit_id,
      quantity: nextQty,
      unit_price: tierPrice ?? matchedUnit.selling_price,
    };
    form.setFieldsValue({ items: updated });
  };

  const handleQuantityChange = (index: number, nextQty: number) => {
    const currentItems = form.getFieldValue('items') || [];
    const item = currentItems[index];
    if (!item) return;
    const selectedProduct = products.find(
      (p) => String(p.id) === String(item.product_id),
    );
    if (!selectedProduct) return;
    const selectedVariant = selectedProduct.variants?.find(
      (v) => String(v.id) === String(item.variant_id),
    );
    const unitOptions = buildProductUnitOptions(selectedProduct, selectedVariant);
    const matchedUnit =
      unitOptions.find((u) => Number(u.unit_id) === Number(item.unit_id)) ||
      unitOptions[0];
    if (!matchedUnit) return;

    const tierPrice = resolveTierPrice(
      selectedProduct.price_tiers,
      matchedUnit.unit_id,
      nextQty,
      selectedVariant ? Number(selectedVariant.id) : undefined,
    );
    const updated = [...currentItems];
    updated[index] = {
      ...updated[index],
      unit_price: tierPrice ?? matchedUnit.selling_price,
    };
    form.setFieldsValue({ items: updated });
  };

  return (
    <Form
      form={form}
      layout='vertical'
      onFinish={onFinish}
      initialValues={{
        quotation_date: dayjs(),
        valid_until: dayjs().add(7, 'day'),
        invoice_type: 'WHOLESALE',
        status: 'DRAFT',
        discount_amount: 0,
        tax_amount: 0,
        items: [
          {
            product_id: undefined,
            variant_id: undefined,
            product_title: '',
            variant_name: '',
            sku: '',
            unit_price: 0,
            quantity: 1,
            discount_amount: 0,
            tax_amount: 0,
          },
        ],
      }}
    >
      <Card
        size='small'
        title='1. Quotation Details'
        style={{ marginBottom: 16 }}
      >
        <Row gutter={[16, 12]}>
          <SelectCustomer
            name='customer_id'
            label='Customer'
            required
            lg={6}
          />
          {!isBranch && (
            <SelectBranch
              name='branch_id'
              label='Branch'
              placeholder='Select branch'
              allowClear
              lg={6}
            />
          )}
          {!isWarehouse && (
            <SelectWarehouse
              name='warehouse_id'
              label='Preferred Warehouse'
              placeholder='Auto-assign or select warehouse'
              allowClear
              lg={6}
            />
          )}
          <Col xs={24} sm={12} lg={6}>
            <Form.Item
              name='quotation_date'
              label='Quotation Date'
              rules={[{ required: true, message: 'Quotation date is required' }]}
            >
              <DatePicker style={{ width: '100%' }} format='YYYY-MM-DD' />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Form.Item
              name='valid_until'
              label='Valid Until'
              rules={[
                { required: true, message: 'Valid until date is required' },
                () => ({
                  validator(_, value: Dayjs) {
                    if (!value || !watchedQuotationDate) {
                      return Promise.resolve();
                    }
                    if (value.startOf('day').isBefore(watchedQuotationDate.startOf('day'))) {
                      return Promise.reject(
                        new Error('Valid until must be on or after quotation date'),
                      );
                    }
                    return Promise.resolve();
                  },
                }),
              ]}
            >
              <DatePicker style={{ width: '100%' }} format='YYYY-MM-DD' />
            </Form.Item>
          </Col>
          <FormInputSelect
            name='invoice_type'
            label='Invoice Type'
            required
            options={[
              { label: 'Wholesale', value: 'WHOLESALE' },
              { label: 'POS', value: 'POS' },
            ]}
            lg={6}
          />
          {!editMode && (
            <FormInputSelect
              name='status'
              label='Initial Status'
              required
              options={[
                { label: 'Draft', value: 'DRAFT' },
                { label: 'Sent to Customer', value: 'SENT' },
              ]}
              lg={6}
            />
          )}
        </Row>
      </Card>

      <Card
        size='small'
        title='2. Quoted Items'
        style={{ marginBottom: 16 }}
      >
        <Form.List
          name='items'
          rules={[
            {
              validator: async (_, items) => {
                if (!items || items.length < 1) {
                  return Promise.reject(
                    new Error('At least one product item is required'),
                  );
                }
                return Promise.resolve();
              },
            },
          ]}
        >
          {(fields, { add, remove }, { errors }) => (
            <div>
              {fields.map(({ key, name, ...restField }, index) => {
                const currentProductId = watchedItems[index]?.product_id;
                const currentProduct = products.find(
                  (p) => String(p.id) === String(currentProductId),
                );
                const productVariants = currentProduct?.variants || [];
                const hasProductVariants = productVariants.length > 0;
                const currentVariant = productVariants.find(
                  (v) => String(v.id) === String(watchedItems[index]?.variant_id),
                );
                const unitOptions = currentProduct
                  ? buildProductUnitOptions(currentProduct, currentVariant)
                  : [];
                const activeUnit =
                  unitOptions.find(
                    (u) => Number(u.unit_id) === Number(watchedItems[index]?.unit_id),
                  ) || unitOptions[0];
                const allowDecimal = Boolean(activeUnit?.allow_decimal);
                const baseUnitCode =
                  unitOptions.find((u) => u.is_base)?.unit_code ||
                  currentProduct?.unit ||
                  'BASE';

                const qty = Number(watchedItems[index]?.quantity || 0);
                const price = Number(watchedItems[index]?.unit_price || 0);
                const itemDisc = Number(watchedItems[index]?.discount_amount || 0);
                const itemTax = Number(watchedItems[index]?.tax_amount || 0);
                const lineTotal = Math.max(0, qty * price - itemDisc + itemTax);

                return (
                  <Card
                    key={key}
                    size='small'
                    style={{
                      marginBottom: 10,
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      borderRadius: 8,
                    }}
                  >
                    <Form.Item {...restField} name={[name, 'product_title']} hidden>
                      <input />
                    </Form.Item>
                    <Form.Item {...restField} name={[name, 'variant_name']} hidden>
                      <input />
                    </Form.Item>
                    <Form.Item {...restField} name={[name, 'sku']} hidden>
                      <input />
                    </Form.Item>

                    <Row gutter={[12, 8]} align='middle'>
                      <Col xs={24} sm={hasProductVariants ? 6 : 8}>
                        <Form.Item
                          {...restField}
                          name={[name, 'product_id']}
                          label='Product'
                          rules={[{ required: true, message: 'Product is required' }]}
                          style={{ marginBottom: 0 }}
                        >
                          <Select
                            showSearch
                            placeholder='Select product'
                            loading={isProductsLoading}
                            filterOption={(input, option) =>
                              (option?.label ?? '')
                                .toLowerCase()
                                .includes(input.toLowerCase())
                            }
                            options={products.map((p) => ({
                              label: `${p.title} (${p.sku}) - ${currencySymbol}${p.base_price ?? 0}`,
                              value: p.id,
                            }))}
                            onChange={(val) => handleProductSelect(index, val)}
                          />
                        </Form.Item>
                      </Col>

                      {!isWarehouse && (
                        <Col xs={24} sm={4}>
                          <Form.Item
                            {...restField}
                            name={[name, 'warehouse_id']}
                            label='Warehouse'
                            style={{ marginBottom: 0 }}
                          >
                            <Select
                              allowClear
                              showSearch
                              placeholder='Default'
                              filterOption={(input, option) =>
                                (option?.label ?? '')
                                  .toLowerCase()
                                  .includes(input.toLowerCase())
                              }
                              options={warehouses.map((w) => ({
                                label: w.name,
                                value: w.id,
                              }))}
                            />
                          </Form.Item>
                        </Col>
                      )}

                      {hasProductVariants && (
                        <Col xs={24} sm={4}>
                          <Form.Item
                            {...restField}
                            name={[name, 'variant_id']}
                            label='Variant'
                            rules={[{ required: true, message: 'Variant is required' }]}
                            style={{ marginBottom: 0 }}
                          >
                            <Select
                              allowClear
                              placeholder='Variant'
                              options={productVariants.map((v) => ({
                                label: `${v.variant_name} (${v.sku})${
                                  v.price !== undefined ? ` - ${currencySymbol}${v.price}` : ''
                                }`,
                                value: v.id,
                              }))}
                              onChange={(val) => handleVariantSelect(index, val)}
                            />
                          </Form.Item>
                        </Col>
                      )}

                      <Col xs={12} sm={3}>
                        <Form.Item
                          {...restField}
                          name={[name, 'unit_id']}
                          label='Unit'
                          style={{ marginBottom: 0 }}
                        >
                          <Select
                            placeholder='Unit'
                            disabled={unitOptions.length === 0}
                            options={unitOptions.map((u) => ({
                              label:
                                u.conversion_factor > 1
                                  ? `${u.unit_name} (${u.conversion_factor} ${baseUnitCode})`
                                  : `${u.unit_name} (${u.unit_code})`,
                              value: u.unit_id,
                            }))}
                            onChange={(val) => handleUnitSelect(index, val)}
                          />
                        </Form.Item>
                      </Col>

                      <Col xs={12} sm={3}>
                        <Form.Item
                          {...restField}
                          name={[name, 'unit_price']}
                          label={`Unit Price (${currencySymbol})`}
                          rules={[{ required: true, message: 'Required' }]}
                          style={{ marginBottom: 0 }}
                        >
                          <InputNumber
                            min={0}
                            placeholder='Price'
                            style={{ width: '100%' }}
                          />
                        </Form.Item>
                      </Col>

                      <Col xs={12} sm={3}>
                        <Form.Item
                          {...restField}
                          name={[name, 'quantity']}
                          label='Qty'
                          rules={[{ required: true, message: 'Required' }]}
                          style={{ marginBottom: 0 }}
                        >
                          <InputNumber
                            min={allowDecimal ? 0.001 : 1}
                            precision={allowDecimal ? 3 : 0}
                            placeholder='Qty'
                            style={{ width: '100%' }}
                            onChange={(val) => {
                              if (val !== null && val !== undefined) {
                                handleQuantityChange(index, Number(val));
                              }
                            }}
                          />
                        </Form.Item>
                      </Col>

                      <Col xs={12} sm={2}>
                        <Form.Item
                          {...restField}
                          name={[name, 'discount_amount']}
                          label={`Disc (${currencySymbol})`}
                          style={{ marginBottom: 0 }}
                        >
                          <InputNumber min={0} style={{ width: '100%' }} />
                        </Form.Item>
                      </Col>

                      <Col xs={12} sm={2}>
                        <Form.Item
                          {...restField}
                          name={[name, 'tax_amount']}
                          label={`Tax (${currencySymbol})`}
                          style={{ marginBottom: 0 }}
                        >
                          <InputNumber min={0} style={{ width: '100%' }} />
                        </Form.Item>
                      </Col>

                      <Col xs={10} sm={2} style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: 11, color: '#64748b' }}>Total</div>
                        <strong style={{ color: '#0958d9', fontSize: 13 }}>
                          {currencySymbol}
                          {lineTotal.toLocaleString()}
                        </strong>
                      </Col>

                      <Col xs={2} sm={1} style={{ textAlign: 'center' }}>
                        {fields.length > 1 && (
                          <Button
                            type='text'
                            danger
                            icon={<DeleteOutlined />}
                            onClick={() => remove(name)}
                          />
                        )}
                      </Col>
                    </Row>
                  </Card>
                );
              })}

              <Form.ErrorList errors={errors} />
              <Button
                type='dashed'
                block
                icon={<PlusOutlined />}
                onClick={() =>
                  add({
                    product_id: undefined,
                    variant_id: undefined,
                    product_title: '',
                    variant_name: '',
                    sku: '',
                    unit_price: 0,
                    quantity: 1,
                    discount_amount: 0,
                    tax_amount: 0,
                  })
                }
              >
                Add Another Product
              </Button>
            </div>
          )}
        </Form.List>
      </Card>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={14}>
          <Card size='small' title='3. Terms & Notes'>
            <Row gutter={[12, 12]}>
              <FormInputTextArea
                name='terms_and_conditions'
                label='Terms & Conditions'
                placeholder='Payment terms, delivery timeline, warranty conditions...'
                rows={3}
                rules={[
                  {
                    max: 2000,
                    message:
                      'Terms & conditions must not exceed 2000 characters',
                  },
                ]}
                lg={24}
              />
              <FormInputTextArea
                name='notes'
                label='Internal / Customer Notes'
                placeholder='Optional notes for this quotation'
                rows={2}
                rules={[
                  {
                    max: 1000,
                    message: 'Notes must not exceed 1000 characters',
                  },
                ]}
                lg={24}
              />
            </Row>
          </Card>
        </Col>

        <Col xs={24} lg={10}>
          <Card size='small' title='4. Summary'>
            <Row gutter={[12, 8]}>
              <FormInputNumber
                name='discount_amount'
                label={`Overall Discount (${currencySymbol})`}
                min={0}
                lg={12}
              />
              <FormInputNumber
                name='tax_amount'
                label={`Overall Tax (${currencySymbol})`}
                min={0}
                lg={12}
              />
            </Row>
            <div
              style={{
                borderTop: '1px solid #e2e8f0',
                paddingTop: 12,
                marginTop: 4,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginBottom: 4,
                }}
              >
                <Typography.Text type='secondary'>Items Subtotal</Typography.Text>
                <Typography.Text strong>
                  {currencySymbol}
                  {subtotal.toLocaleString()}
                </Typography.Text>
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginTop: 8,
                }}
              >
                <Typography.Title level={5} style={{ margin: 0 }}>
                  Grand Total
                </Typography.Title>
                <Typography.Title
                  level={4}
                  style={{ margin: 0, color: '#1d4ed8' }}
                >
                  {currencySymbol}
                  {grandTotal.toLocaleString()}
                </Typography.Title>
              </div>
            </div>
          </Card>
        </Col>
      </Row>

      <div style={{ marginTop: 20 }}>
        <FromSubmit
          text={editMode ? 'Update Quotation' : 'Create Quotation'}
          loading={loading}
        />
      </div>
    </Form>
  );
};

export default QuotationInputs;
