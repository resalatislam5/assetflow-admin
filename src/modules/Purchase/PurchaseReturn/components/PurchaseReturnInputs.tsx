import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import {
  Button,
  Card,
  Col,
  Form,
  Row,
  Select,
  Typography,
  type FormInstance,
} from 'antd';
import dayjs from 'dayjs';
import { useEffect, useMemo, useState } from 'react';
import FromSubmit from '../../../../common/Button/FromSubmit';
import {
  FormInputDate,
  FormInputNumber,
  FormInputSelect,
  FormInputText,
  FormInputTextArea,
} from '../../../../common/Form/FormIInput';
import {
  PaymentMethodWithAccount,
  SelectBranch,
  SelectSupplier,
  SelectWarehouse,
} from '../../../../common/SelectWithApi';
import { useActiveLocation } from '../../../../common/hooks/useActiveLocation';
import {
  useGetPurchaseListQuery,
  useGetSinglePurchaseQuery,
} from '../../PurchaseInvoice/api/purchaseEndpoints';
import type { ICreatePurchaseReturn } from '../types/purchaseReturnTypes';

type Props = {
  onFinish: (values: ICreatePurchaseReturn) => void;
  loading: boolean;
  form: FormInstance<ICreatePurchaseReturn>;
};

const PurchaseReturnInputs = ({ onFinish, loading, form }: Props) => {
  const { isBranch, isWarehouse } = useActiveLocation();
  const selectedPurchaseId = Form.useWatch('purchase_id', form);
  const items = Form.useWatch('items', form) || [];
  const refundAmount = Number(Form.useWatch('refund_amount', form) || 0);

  const watchedBranchId = Form.useWatch('branch_id', form);
  const watchedWarehouseId = Form.useWatch('warehouse_id', form);
  const [destinationType, setDestinationType] = useState<'WAREHOUSE' | 'BRANCH'>(() => {
    if (isBranch) return 'BRANCH';
    return 'WAREHOUSE';
  });
  const [purchaseSearch, setPurchaseSearch] = useState('');

  useEffect(() => {
    if (watchedBranchId && !watchedWarehouseId && destinationType !== 'BRANCH') {
      setDestinationType('BRANCH');
    } else if (watchedWarehouseId && !watchedBranchId && destinationType !== 'WAREHOUSE') {
      setDestinationType('WAREHOUSE');
    }
  }, [watchedBranchId, watchedWarehouseId, destinationType]);

  const { data: purchaseListRes, isLoading: isPurchasesLoading } =
    useGetPurchaseListQuery({ limit: 50, search: purchaseSearch || undefined });
  const { data: singlePurchaseRes, isFetching: isSinglePurchaseLoading } =
    useGetSinglePurchaseQuery(selectedPurchaseId || 0, {
      skip: !selectedPurchaseId,
    });

  const invoiceItems = useMemo(
    () => singlePurchaseRes?.data?.items || [],
    [singlePurchaseRes],
  );

  const invoiceProductOptions = useMemo(() => {
    const map = new Map<
      number,
      {
        product_id: number;
        label: string;
        variants: Array<{ id: number; name: string; sku?: string }>;
      }
    >();
    invoiceItems.forEach((it) => {
      const existing = map.get(it.product_id);
      const baseLabel = `${it.product_title || `Product #${it.product_id}`}${it.product_sku ? ` (${it.product_sku})` : ''}`;
      if (!existing) {
        map.set(it.product_id, {
          product_id: it.product_id,
          label: baseLabel,
          variants: it.variant_id
            ? [
                {
                  id: it.variant_id,
                  name: it.variant_name || `Variant #${it.variant_id}`,
                  sku: it.variant_sku,
                },
              ]
            : [],
        });
      } else if (
        it.variant_id &&
        !existing.variants.some((v) => v.id === it.variant_id)
      ) {
        existing.variants.push({
          id: it.variant_id,
          name: it.variant_name || `Variant #${it.variant_id}`,
          sku: it.variant_sku,
        });
      }
    });
    return Array.from(map.values());
  }, [invoiceItems]);

  const invoiceProductMap = useMemo(() => {
    const map = new Map<number, (typeof invoiceProductOptions)[number]>();
    invoiceProductOptions.forEach((p) => {
      map.set(p.product_id, p);
    });
    return map;
  }, [invoiceProductOptions]);

  useEffect(() => {
    if (singlePurchaseRes?.data) {
      const p = singlePurchaseRes.data;
      form.setFieldsValue({
        supplier_id: p.supplier_id,
        branch_id: p.branch_id,
        warehouse_id: p.warehouse_id,
      });

      if (p.items && p.items.length > 0) {
        form.setFieldValue(
          'items',
          p.items.map((it) => ({
            purchase_item_id: it.id,
            product_id: it.product_id,
            variant_id: it.variant_id,
            unit_id: it.unit_id,
            unit_name: it.unit_name,
            quantity: 1,
            unit_cost: Number(it.unit_cost || it.purchase_price || 0),
            reason: '',
          })),
        );
      }
    }
  }, [singlePurchaseRes, form]);

  const totalReturnAmount = items.reduce((sum, item) => {
    const qty = Number(item?.quantity || 0);
    const cost = Number(item?.unit_cost || 0);
    return sum + qty * cost;
  }, 0);

  const netPayableReduction = Math.max(0, totalReturnAmount - refundAmount);

  return (
    <Form<ICreatePurchaseReturn>
      form={form}
      onFinish={onFinish}
      layout='vertical'
      initialValues={{
        return_date: dayjs(),
        status: 'COMPLETED',
        refund_amount: 0,
        items: [
          {
            product_id: undefined,
            variant_id: undefined,
            quantity: 1,
            unit_cost: 0,
            reason: '',
          },
        ],
      }}
    >
      <Row gutter={[16, 0]}>
        <Col xs={24} sm={24} md={12} lg={8}>
          <Form.Item
            name='purchase_id'
            label='Target Purchase Invoice'
            rules={[{ required: true, message: 'Please select purchase invoice' }]}
          >
            <Select
              showSearch
              placeholder='Select purchase invoice'
              loading={isPurchasesLoading}
              filterOption={false}
              onSearch={(val) => setPurchaseSearch(val)}
              options={
                purchaseListRes?.data
                  ?.filter((p) => p.status === 'RECEIVED' || p.status === 'PARTIALLY_RECEIVED')
                  ?.map((p) => ({
                    label: `${p.purchase_number} - ${p.supplier_name} (৳${p.grand_total})`,
                    value: p.id,
                  })) || []
              }
            />
          </Form.Item>
        </Col>

        <SelectSupplier
          name='supplier_id'
          label='Supplier'
          required
          disabled
          md={12}
          lg={8}
        />
        {!isBranch && !isWarehouse && (
          <Col xs={24} sm={12} md={12} lg={8}>
            <Form.Item label='Return Destination' style={{ marginBottom: 16 }}>
              <Select
                disabled
                value={destinationType}
                onChange={(val: 'WAREHOUSE' | 'BRANCH') => {
                  setDestinationType(val);
                  if (val === 'WAREHOUSE') {
                    form.setFieldValue('branch_id', undefined);
                  } else {
                    form.setFieldValue('warehouse_id', undefined);
                  }
                }}
                options={[
                  { label: 'Warehouse', value: 'WAREHOUSE' },
                  { label: 'Branch', value: 'BRANCH' },
                ]}
              />
            </Form.Item>
          </Col>
        )}
        {!isBranch && (!isWarehouse ? destinationType === 'BRANCH' : false) && (
          <SelectBranch
            name='branch_id'
            label='Return Branch'
            disabled
            md={12}
            lg={8}
          />
        )}
        {!isWarehouse && (!isBranch ? destinationType === 'WAREHOUSE' : false) && (
          <SelectWarehouse
            name='warehouse_id'
            label='Return Warehouse'
            disabled
            md={12}
            lg={8}
          />
        )}
        <FormInputDate
          name='return_date'
          label='Return Date'
          required
          md={12}
          lg={8}
        />
        <FormInputSelect
          name='status'
          label='Return Status'
          required
          md={12}
          lg={8}
          options={[
            { label: 'Completed', value: 'COMPLETED' },
            { label: 'Pending', value: 'PENDING' },
            { label: 'Approved', value: 'APPROVED' },
            { label: 'Cancelled', value: 'CANCELLED' },
          ]}
        />
      </Row>

      <Typography.Title level={5} style={{ marginTop: 12, marginBottom: 8 }}>
        Return Line Items
      </Typography.Title>

      <Form.List name='items'>
        {(fields, { add, remove }) => (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {fields.map(({ key, name, ...restField }) => {
              const currentItem = items[name];
              const selectedProdId = currentItem?.product_id
                ? Number(currentItem.product_id)
                : undefined;
              const selectedProd = selectedProdId
                ? invoiceProductMap.get(selectedProdId)
                : undefined;
              const variantList = selectedProd?.variants || [];
              const hasVariants = variantList.length > 0;
              const matchedInvoiceItem = invoiceItems.find(
                (it) =>
                  it.product_id === selectedProdId &&
                  (!hasVariants ||
                    Number(it.variant_id || 0) === Number(currentItem?.variant_id || 0)),
              );
              const convFactor = Number(matchedInvoiceItem?.conversion_factor || 1) || 1;
              const basePurchased = Number(
                matchedInvoiceItem?.base_quantity && Number(matchedInvoiceItem.base_quantity) > 0
                  ? matchedInvoiceItem.base_quantity
                  : Number(matchedInvoiceItem?.quantity || 0) * convFactor,
              );
              const remainingBase = Math.max(
                0,
                basePurchased - Number(matchedInvoiceItem?.returned_quantity || 0),
              );
              const maxReturnQty = matchedInvoiceItem
                ? Number((remainingBase / convFactor).toFixed(3))
                : undefined;
              const lineTotal =
                Number(currentItem?.quantity || 0) *
                Number(currentItem?.unit_cost || 0);

              const otherItems = items.filter((_, idx) => idx !== name);
              const isOptionDisabled = (prodId: number, varId?: number) => {
                return otherItems.some(
                  (it) =>
                    Number(it?.product_id || 0) === prodId &&
                    Number(it?.variant_id || 0) === Number(varId || 0),
                );
              };

              return (
                <Card
                  key={key}
                  size='small'
                  style={{
                    backgroundColor: '#fafafa',
                    border: '1px solid #ebebeb',
                    borderRadius: 8,
                  }}
                >
                  <Row gutter={[12, 0]} align='middle'>
                    <Col
                      xs={24}
                      sm={24}
                      md={hasVariants ? 8 : 10}
                      lg={hasVariants ? 8 : 10}
                    >
                      <Form.Item
                        {...restField}
                        name={[name, 'product_id']}
                        label='Product'
                        rules={[
                          { required: true, message: 'Please select product' },
                          {
                            validator: async (_, value) => {
                              if (!value) return;
                              const prodInfo = invoiceProductMap.get(Number(value));
                              const rowHasVariants = (prodInfo?.variants?.length || 0) > 0;
                              if (!rowHasVariants && isOptionDisabled(Number(value))) {
                                throw new Error('This product is already added');
                              }
                            },
                          },
                        ]}
                      >
                        <Select
                          showSearch
                          disabled={!selectedPurchaseId}
                          loading={isSinglePurchaseLoading}
                          placeholder={
                            selectedPurchaseId
                              ? 'Select product from invoice'
                              : 'Select purchase invoice first'
                          }
                          filterOption={(input, option) =>
                            (option?.label ?? '')
                              .toString()
                              .toLowerCase()
                              .includes(input.toLowerCase())
                          }
                          options={invoiceProductOptions.map((p) => {
                            const allVariantsUsed =
                              p.variants.length > 0
                                ? p.variants.every((v) => isOptionDisabled(p.product_id, v.id))
                                : isOptionDisabled(p.product_id);
                            return {
                              label: p.label,
                              value: p.product_id,
                              disabled: allVariantsUsed,
                            };
                          })}
                          onChange={(val: number) => {
                            const prodInfo = invoiceProductMap.get(val);
                            const availableVariant =
                              prodInfo?.variants?.find((v) => !isOptionDisabled(val, v.id)) ||
                              prodInfo?.variants?.[0];
                            const matched = invoiceItems.find(
                              (it) =>
                                it.product_id === val &&
                                (!availableVariant || it.variant_id === availableVariant.id),
                            );
                            const nextItems = [...(form.getFieldValue('items') || [])];
                            nextItems[name] = {
                              ...nextItems[name],
                              product_id: val,
                              variant_id: availableVariant ? availableVariant.id : undefined,
                              purchase_item_id: matched?.id,
                              unit_id: matched?.unit_id,
                              unit_name: matched?.unit_name,
                              unit_cost: matched
                                ? Number(matched.unit_cost || matched.purchase_price || 0)
                                : 0,
                              quantity: 1,
                            };
                            form.setFieldValue('items', nextItems);
                          }}
                        />
                      </Form.Item>
                    </Col>

                    {hasVariants && (
                      <Col xs={24} sm={12} md={5} lg={5}>
                        <Form.Item
                          {...restField}
                          name={[name, 'variant_id']}
                          label='Variant'
                          rules={[
                            { required: true, message: 'Please select variant' },
                            {
                              validator: async (_, value) => {
                                if (!value || !selectedProdId) return;
                                if (isOptionDisabled(selectedProdId, Number(value))) {
                                  throw new Error('This variant is already added');
                                }
                              },
                            },
                          ]}
                        >
                          <Select
                            showSearch
                            placeholder='Select variant'
                            options={variantList.map((v) => ({
                              label: v.sku ? `${v.name} (${v.sku})` : v.name,
                              value: v.id,
                              disabled: selectedProdId
                                ? isOptionDisabled(selectedProdId, v.id)
                                : false,
                            }))}
                            onChange={(val: number) => {
                              const matched = invoiceItems.find(
                                (it) =>
                                  it.product_id === selectedProdId &&
                                  it.variant_id === val,
                              );
                              const nextItems = [...(form.getFieldValue('items') || [])];
                              nextItems[name] = {
                                ...nextItems[name],
                                variant_id: val,
                                purchase_item_id: matched?.id,
                                unit_id: matched?.unit_id,
                                unit_name: matched?.unit_name,
                                unit_cost: matched
                                  ? Number(matched.unit_cost || matched.purchase_price || 0)
                                  : 0,
                                quantity: 1,
                              };
                              form.setFieldValue('items', nextItems);
                            }}
                          />
                        </Form.Item>
                      </Col>
                    )}

                    <Col
                      xs={12}
                      sm={6}
                      md={hasVariants ? 3 : 4}
                      lg={hasVariants ? 3 : 4}
                    >
                      <FormInputNumber
                        {...restField}
                        name={[name, 'quantity']}
                        label={
                          maxReturnQty !== undefined
                            ? `Return Qty (${matchedInvoiceItem?.unit_name || 'Unit'}, Rem: ${maxReturnQty})`
                            : 'Return Qty'
                        }
                        min={0.001}
                        step={0.5}
                        precision={3}
                        required
                        rules={[
                          {
                            validator: (_: unknown, val: number) => {
                              if (
                                maxReturnQty !== undefined &&
                                val !== undefined &&
                                val !== null &&
                                Number(val) > maxReturnQty
                              ) {
                                return Promise.reject(
                                  new Error(
                                    `Return quantity cannot exceed remaining returnable quantity (${maxReturnQty})`,
                                  ),
                                );
                              }
                              return Promise.resolve();
                            },
                          },
                        ]}
                        md={24}
                        lg={24}
                      />
                    </Col>

                    <Col
                      xs={12}
                      sm={6}
                      md={hasVariants ? 3 : 4}
                      lg={hasVariants ? 3 : 4}
                    >
                      <FormInputNumber
                        {...restField}
                        name={[name, 'unit_cost']}
                        label='Unit Cost (৳)'
                        min={0}
                        precision={2}
                        required
                        md={24}
                        lg={24}
                      />
                    </Col>

                    <Col xs={18} sm={6} md={3} lg={3}>
                      <Form.Item label='Line Total'>
                        <div
                          style={{
                            padding: '4px 8px',
                            fontWeight: 600,
                            color: '#ff4d4f',
                            fontSize: 14,
                            lineHeight: '24px',
                          }}
                        >
                          ৳{' '}
                          {lineTotal.toLocaleString('en-US', {
                            minimumFractionDigits: 2,
                          })}
                        </div>
                      </Form.Item>
                    </Col>

                    <Col
                      xs={6}
                      sm={2}
                      md={1}
                      lg={1}
                      style={{ textAlign: 'right' }}
                    >
                      {fields.length > 1 && (
                        <Button
                          danger
                          type='text'
                          icon={<DeleteOutlined />}
                          onClick={() => remove(name)}
                          style={{ marginTop: 8 }}
                        />
                      )}
                    </Col>

                    <Col xs={24} sm={24} md={24} lg={24}>
                      <FormInputText
                        {...restField}
                        name={[name, 'reason']}
                        label='Defect / Return Reason'
                        placeholder='Reason for returning this line item'
                        md={24}
                        lg={24}
                      />
                    </Col>
                  </Row>
                </Card>
              );
            })}

            <Button
              type='dashed'
              disabled={!selectedPurchaseId || fields.length >= invoiceItems.length}
              onClick={() =>
                add({
                  product_id: undefined,
                  variant_id: undefined,
                  quantity: 1,
                  unit_cost: 0,
                  reason: '',
                })
              }
              icon={<PlusOutlined />}
              style={{ width: '100%', borderRadius: 8 }}
            >
              Add Return Line Item
            </Button>
          </div>
        )}
      </Form.List>

      <Typography.Title level={5} style={{ marginTop: 24, marginBottom: 8 }}>
        Settlement & Refund Details
      </Typography.Title>

      <Row gutter={[16, 0]}>
        <FormInputNumber
          name='refund_amount'
          label='Cash / Bank Refund Received (৳)'
          placeholder='0.00'
          min={0}
          precision={2}
          rules={[
            {
              validator: (_: unknown, val: number) => {
                if (
                  val !== undefined &&
                  val !== null &&
                  Number(val) > totalReturnAmount
                ) {
                  return Promise.reject(
                    new Error(
                      `Refund amount cannot exceed total return value of ৳${totalReturnAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
                    ),
                  );
                }
                return Promise.resolve();
              },
            },
          ]}
          md={12}
          lg={8}
        />
        <PaymentMethodWithAccount
          form={form}
          methodName='payment_method'
          methodLabel='Payment Type'
          accountName='payment_account_id'
          accountLabel='Refund Deposit Account'
          required={refundAmount > 0}
          methodMd={12}
          methodLg={8}
          accountMd={12}
          accountLg={8}
        />
        <FormInputTextArea
          name='reason'
          label='Overall Return Reason & Notes'
          placeholder='Enter vendor return explanations'
          rows={2}
          lg={8}
          md={24}
        />
      </Row>

      <Card
        size='small'
        style={{
          marginTop: 12,
          marginBottom: 20,
          background: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: 8,
        }}
      >
        <Row gutter={[16, 8]} justify='space-between' align='middle'>
          <Col xs={12} sm={8} md={6}>
            <span style={{ color: '#64748b', fontSize: 12 }}>
              Total Return Value:
            </span>
            <div style={{ fontWeight: 700, fontSize: 16, color: '#ff4d4f' }}>
              ৳{' '}
              {totalReturnAmount.toLocaleString('en-US', {
                minimumFractionDigits: 2,
              })}
            </div>
          </Col>
          <Col xs={12} sm={8} md={6}>
            <span style={{ color: '#64748b', fontSize: 12 }}>
              Refund Received:
            </span>
            <div style={{ fontWeight: 700, fontSize: 16, color: '#10b981' }}>
              ৳{' '}
              {refundAmount.toLocaleString('en-US', {
                minimumFractionDigits: 2,
              })}
            </div>
          </Col>
          <Col xs={24} sm={8} md={8}>
            <span style={{ color: '#64748b', fontSize: 12 }}>
              Vendor Payable Balance Reduction:
            </span>
            <div style={{ fontWeight: 700, fontSize: 16, color: '#0958d9' }}>
              ৳{' '}
              {netPayableReduction.toLocaleString('en-US', {
                minimumFractionDigits: 2,
              })}
            </div>
          </Col>
        </Row>
      </Card>

      <Row>
        <FromSubmit text='Submit Purchase Return' loading={loading} />
      </Row>
    </Form>
  );
};

export default PurchaseReturnInputs;
