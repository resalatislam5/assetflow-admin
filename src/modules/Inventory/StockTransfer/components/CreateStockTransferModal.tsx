import { MinusCircleOutlined, PlusOutlined } from '@ant-design/icons';
import { Button, Card, Col, Divider, Form, Input, InputNumber, Row, Segmented, Select, Tag, Typography } from 'antd';
import { useForm, useWatch } from 'antd/es/form/Form';
import { useEffect, useMemo } from 'react';
import FromSubmit from '../../../../common/Button/FromSubmit';
import { FormInputSelect } from '../../../../common/Form/FormIInput';
import {
  SelectBranch,
  SelectWarehouse,
  useGetProductSelectQuery,
  useGetWarehouseSelectQuery,
} from '../../../../common/SelectWithApi';
import { useActiveLocation } from '../../../../common/hooks/useActiveLocation';
import { sanitizeObjectValue } from '../../../../common/utils/sanitizeObjectValue';
import { buildProductUnitOptions } from '../../../../common/utils/uomFormat';
import { useGetStockBatchesQuery, useGetStockListQuery } from '../../Stock/api/stockEndpoints';
import { useCreateStockTransferMutation } from '../api/stockTransferEndpoints';
import type { ICreateStockTransferPayload } from '../types/stockTransferTypes';

const { Text } = Typography;

type LocationType = 'BRANCH' | 'WAREHOUSE';

interface ITransferFormValues {
  from_location_type: LocationType;
  to_location_type: LocationType;
  from_branch_id?: number;
  to_branch_id?: number;
  from_warehouse_id?: number;
  to_warehouse_id?: number;
  status: 'DRAFT' | 'PENDING' | 'SENT' | 'IN_TRANSIT';
  notes?: string;
  items: Array<{
    product_id: number;
    variant_id?: number;
    unit_id?: number;
    batch_id?: number;
    quantity_sent: number;
  }>;
}

const CreateStockTransferModal = () => {
  const [form] = useForm<ITransferFormValues>();
  const { isBranch, selectedBranchId, isWarehouse, selectedWarehouseId } = useActiveLocation();
  const [createTransfer, { isLoading }] = useCreateStockTransferMutation();
  const { data: productData } = useGetProductSelectQuery();
  const { data: warehouseData } = useGetWarehouseSelectQuery();

  const watchedStatus = useWatch('status', form) || 'PENDING';
  const watchedFromType = useWatch('from_location_type', form) || 'BRANCH';
  const watchedToType = useWatch('to_location_type', form) || 'BRANCH';
  const watchedFromBranchId = useWatch('from_branch_id', form);
  const watchedFromWarehouseId = useWatch('from_warehouse_id', form);
  const watchedItems = useWatch('items', form);

  const isDirectDispatch = watchedStatus === 'IN_TRANSIT' || watchedStatus === 'SENT';

  const resolvedFromWarehouseId = useMemo(() => {
    if (watchedFromType === 'WAREHOUSE') {
      return watchedFromWarehouseId ? Number(watchedFromWarehouseId) : undefined;
    }
    if (watchedFromType === 'BRANCH' && watchedFromBranchId) {
      const warehouses = warehouseData?.data || [];
      const branchWarehouses = warehouses.filter(
        (w) => w.branch_id !== null && w.branch_id !== undefined && Number(w.branch_id) === Number(watchedFromBranchId),
      );
      const preferred =
        branchWarehouses.find((w) => w.type === 'OUTLET_STORE') || branchWarehouses[0];
      return preferred ? Number(preferred.id) : undefined;
    }
    return undefined;
  }, [watchedFromType, watchedFromWarehouseId, watchedFromBranchId, warehouseData]);

  const canQuerySourceStock =
    Boolean(resolvedFromWarehouseId) &&
    !(isWarehouse && Number(resolvedFromWarehouseId) !== Number(selectedWarehouseId)) &&
    !(isBranch && watchedFromBranchId && Number(watchedFromBranchId) !== Number(selectedBranchId));

  const { data: stockData } = useGetStockListQuery(
    { warehouse_id: resolvedFromWarehouseId, limit: 500 },
    { skip: !canQuerySourceStock },
  );
  const { data: batchData } = useGetStockBatchesQuery(
    { warehouse_id: resolvedFromWarehouseId, has_remaining: true, limit: 500 },
    { skip: !canQuerySourceStock },
  );

  const products = productData?.data || [];
  const stocks = canQuerySourceStock ? stockData?.data || [] : [];
  const batches = canQuerySourceStock ? batchData?.data || [] : [];

  useEffect(() => {
    if (isBranch && selectedBranchId) {
      if (isDirectDispatch) {
        form.setFieldsValue({
          from_location_type: 'BRANCH',
          from_branch_id: selectedBranchId,
          from_warehouse_id: undefined,
        });
        if (Number(form.getFieldValue('to_branch_id')) === Number(selectedBranchId)) {
          form.setFieldValue('to_branch_id', undefined);
        }
      } else {
        const currentToType = form.getFieldValue('to_location_type');
        const currentToBranch = form.getFieldValue('to_branch_id');
        if (!currentToBranch || currentToType !== 'BRANCH') {
          form.setFieldsValue({
            to_location_type: 'BRANCH',
            to_branch_id: selectedBranchId,
            to_warehouse_id: undefined,
          });
        }
        if (Number(form.getFieldValue('from_branch_id')) === Number(selectedBranchId)) {
          form.setFieldValue('from_branch_id', undefined);
        }
      }
      return;
    }

    if (isWarehouse && selectedWarehouseId) {
      if (isDirectDispatch) {
        form.setFieldsValue({
          from_location_type: 'WAREHOUSE',
          from_warehouse_id: selectedWarehouseId,
          from_branch_id: undefined,
        });
        if (Number(form.getFieldValue('to_warehouse_id')) === Number(selectedWarehouseId)) {
          form.setFieldValue('to_warehouse_id', undefined);
        }
      } else {
        const currentToType = form.getFieldValue('to_location_type');
        const currentToWh = form.getFieldValue('to_warehouse_id');
        if (!currentToWh || currentToType !== 'WAREHOUSE') {
          form.setFieldsValue({
            to_location_type: 'WAREHOUSE',
            to_warehouse_id: selectedWarehouseId,
            to_branch_id: undefined,
          });
        }
        if (Number(form.getFieldValue('from_warehouse_id')) === Number(selectedWarehouseId)) {
          form.setFieldValue('from_warehouse_id', undefined);
        }
      }
    }
  }, [isBranch, selectedBranchId, isWarehouse, selectedWarehouseId, isDirectDispatch, form]);

  const resetItemBatches = () => {
    const currentItems: ITransferFormValues['items'] = form.getFieldValue('items') || [];
    form.setFieldValue(
      'items',
      currentItems.map((item) => ({ ...item, batch_id: undefined })),
    );
  };

  const onFinish = async (values: ITransferFormValues) => {
    const payload = sanitizeObjectValue({
      from_branch_id:
        values.from_location_type === 'BRANCH' && values.from_branch_id
          ? Number(values.from_branch_id)
          : undefined,
      from_warehouse_id:
        values.from_location_type === 'WAREHOUSE' && values.from_warehouse_id
          ? Number(values.from_warehouse_id)
          : undefined,
      to_branch_id:
        values.to_location_type === 'BRANCH' && values.to_branch_id
          ? Number(values.to_branch_id)
          : undefined,
      to_warehouse_id:
        values.to_location_type === 'WAREHOUSE' && values.to_warehouse_id
          ? Number(values.to_warehouse_id)
          : undefined,
      status: values.status || 'PENDING',
      notes: values.notes,
      items: values.items.map((item) => ({
        product_id: Number(item.product_id),
        variant_id: item.variant_id ? Number(item.variant_id) : undefined,
        unit_id: item.unit_id ? Number(item.unit_id) : undefined,
        batch_id: item.batch_id ? Number(item.batch_id) : undefined,
        quantity_sent: Number(item.quantity_sent),
      })),
    }) as unknown as ICreateStockTransferPayload;

    const res = await createTransfer(payload);
    if ('data' in res && res.data?.success) {
      form.resetFields();
    }
  };

  return (
    <Card size='small' className='modal-container'>
      <Form
        form={form}
        layout='vertical'
        onFinish={onFinish}
        initialValues={{
          from_location_type: isWarehouse ? 'WAREHOUSE' : 'BRANCH',
          to_location_type: isWarehouse ? 'WAREHOUSE' : 'BRANCH',
          status: 'PENDING',
          items: [{ quantity_sent: 1 }],
        }}
      >
        <Row gutter={[12, 12]}>
          <Col xs={24} md={12}>
            <FormInputSelect
              name='status'
              label='Transfer Type / Initial Status'
              placeholder='Select status'
              required
              options={[
                { label: 'Requisition / Request (PENDING)', value: 'PENDING' },
                { label: 'Direct Dispatch (IN_TRANSIT)', value: 'IN_TRANSIT' },
                { label: 'Draft Transfer (DRAFT)', value: 'DRAFT' },
              ]}
            />
          </Col>

          <Col xs={24} md={12}>
            <Form.Item
              name='notes'
              label='Transfer Notes / Purpose'
              rules={[{ max: 1000, message: 'Notes cannot exceed 1000 characters' }]}
            >
              <Input.TextArea
                rows={1}
                maxLength={1000}
                placeholder='Reason for stock transfer, challan notes, truck info...'
              />
            </Form.Item>
          </Col>

          <Col xs={24} md={12}>
            <Card
              size='small'
              title={<Text strong style={{ color: '#cf1322' }}>Source Location (From)</Text>}
              style={{ background: '#fff1f0', borderColor: '#ffa39e' }}
            >
              <Form.Item name='from_location_type' label='Source Type' style={{ marginBottom: 12 }}>
                <Segmented
                  block
                  disabled={(isBranch || isWarehouse) && isDirectDispatch}
                  options={[
                    { label: 'Branch', value: 'BRANCH' },
                    { label: 'Warehouse', value: 'WAREHOUSE' },
                  ]}
                  onChange={(val) => {
                    const nextType = val as LocationType;
                    form.setFieldsValue({
                      from_location_type: nextType,
                      from_branch_id: undefined,
                      from_warehouse_id: undefined,
                    });
                    resetItemBatches();
                  }}
                />
              </Form.Item>

              {watchedFromType === 'BRANCH' ? (
                <SelectBranch
                  name='from_branch_id'
                  label='Source Branch'
                  placeholder='Select source branch'
                  required
                  lg={24}
                  disabled={isBranch && isDirectDispatch}
                  onChange={resetItemBatches}
                />
              ) : (
                <SelectWarehouse
                  name='from_warehouse_id'
                  label='Source Warehouse'
                  placeholder='Select source warehouse'
                  required
                  lg={24}
                  disabled={isWarehouse && isDirectDispatch}
                  onChange={resetItemBatches}
                />
              )}
            </Card>
          </Col>

          <Col xs={24} md={12}>
            <Card
              size='small'
              title={<Text strong style={{ color: '#237804' }}>Destination Location (To)</Text>}
              style={{ background: '#f6ffed', borderColor: '#b7eb8f' }}
            >
              <Form.Item name='to_location_type' label='Destination Type' style={{ marginBottom: 12 }}>
                <Segmented
                  block
                  options={[
                    { label: 'Branch', value: 'BRANCH' },
                    { label: 'Warehouse', value: 'WAREHOUSE' },
                  ]}
                  onChange={(val) => {
                    const nextType = val as LocationType;
                    form.setFieldsValue({
                      to_location_type: nextType,
                      to_branch_id: undefined,
                      to_warehouse_id: undefined,
                    });
                  }}
                />
              </Form.Item>

              {watchedToType === 'BRANCH' ? (
                <SelectBranch
                  name='to_branch_id'
                  label='Destination Branch'
                  placeholder='Select destination branch'
                  required
                  lg={24}
                  rules={[
                    { required: true, message: 'Destination branch is required' },
                    {
                      validator: (_, value) => {
                        const fromType = form.getFieldValue('from_location_type');
                        const fromBr = form.getFieldValue('from_branch_id');
                        if (
                          fromType === 'BRANCH' &&
                          value &&
                          fromBr &&
                          Number(value) === Number(fromBr)
                        ) {
                          return Promise.reject(
                            new Error('Destination branch must differ from source branch'),
                          );
                        }
                        return Promise.resolve();
                      },
                    },
                  ]}
                />
              ) : (
                <SelectWarehouse
                  name='to_warehouse_id'
                  label='Destination Warehouse'
                  placeholder='Select destination warehouse'
                  required
                  lg={24}
                  rules={[
                    { required: true, message: 'Destination warehouse is required' },
                    {
                      validator: (_, value) => {
                        const fromType = form.getFieldValue('from_location_type');
                        const fromWh = form.getFieldValue('from_warehouse_id');
                        if (
                          fromType === 'WAREHOUSE' &&
                          value &&
                          fromWh &&
                          Number(value) === Number(fromWh)
                        ) {
                          return Promise.reject(
                            new Error('Destination warehouse must differ from source warehouse'),
                          );
                        }
                        return Promise.resolve();
                      },
                    },
                  ]}
                />
              )}
            </Card>
          </Col>
        </Row>

        <Divider style={{ margin: '16px 0 12px' }}>
          <Text strong>Transfer Line Items</Text>
        </Divider>

        <Form.List name='items'>
          {(fields, { add, remove }) => (
            <>
              {fields.map(({ key, name, ...restField }, index) => {
                const rowValues = watchedItems?.[name];
                const currentProductId = rowValues?.product_id;
                const currentVariantId = rowValues?.variant_id;
                const currentUnitId = rowValues?.unit_id;
                const currentProduct = products.find((p) => Number(p.id) === Number(currentProductId));
                const variantOpts =
                  currentProduct?.variants?.map((v) => ({
                    label: `${v.variant_name} (${v.sku})`,
                    value: v.id,
                  })) || [];
                const currentVariant = currentProduct?.variants?.find(
                  (v) => Number(v.id) === Number(currentVariantId),
                );
                const unitOptions = currentProduct
                  ? buildProductUnitOptions(currentProduct, currentVariant)
                  : [];
                const currentUnit =
                  unitOptions.find((u) => Number(u.unit_id) === Number(currentUnitId)) ||
                  unitOptions[0];

                const matchedStock =
                  canQuerySourceStock && currentProductId
                    ? stocks.find(
                        (s) =>
                          Number(s.product_id) === Number(currentProductId) &&
                          (currentVariantId
                            ? Number(s.variant_id) === Number(currentVariantId)
                            : !s.variant_id),
                      )
                    : undefined;
                const availableQty = matchedStock
                  ? Number(
                      (
                        Number(matchedStock.quantity_on_hand || 0) -
                        Number(matchedStock.quantity_reserved || 0)
                      ).toFixed(3),
                    )
                  : null;

                const batchOptions =
                  canQuerySourceStock && currentProductId
                    ? batches
                        .filter(
                          (b) =>
                            Number(b.product_id) === Number(currentProductId) &&
                            Number(b.remaining_quantity) > 0 &&
                            (currentVariantId
                              ? Number(b.variant_id) === Number(currentVariantId)
                              : !b.variant_id),
                        )
                        .map((b) => ({
                          label: `${b.batch_number} (Rem: ${b.remaining_quantity})`,
                          value: Number(b.id),
                        }))
                    : [];

                return (
                  <Row
                    key={key}
                    gutter={[8, 8]}
                    align='middle'
                    style={{
                      background: '#fafafa',
                      padding: '8px 12px',
                      borderRadius: 6,
                      marginBottom: 8,
                      border: '1px solid #f0f0f0',
                    }}
                  >
                    <Col xs={24} sm={6}>
                      <Form.Item
                        {...restField}
                        name={[name, 'product_id']}
                        label={index === 0 ? 'Product' : ''}
                        rules={[{ required: true, message: 'Please select product' }]}
                        style={{ marginBottom: 0 }}
                      >
                        <Select
                          showSearch
                          placeholder='Select product'
                          optionFilterProp='label'
                          options={products.map((p) => ({
                            label: `${p.title} (${p.sku})`,
                            value: p.id,
                          }))}
                          onChange={(val) => {
                            form.setFieldValue(['items', name, 'variant_id'], undefined);
                            form.setFieldValue(['items', name, 'batch_id'], undefined);
                            const prod = products.find((p) => Number(p.id) === Number(val));
                            const opts = prod ? buildProductUnitOptions(prod) : [];
                            form.setFieldValue(['items', name, 'unit_id'], opts[0]?.unit_id);
                          }}
                        />
                      </Form.Item>
                      {canQuerySourceStock && currentProductId && (
                        <div style={{ marginTop: 4 }}>
                          <Tag color={availableQty && availableQty > 0 ? 'green' : 'red'}>
                            Avail: {availableQty ?? 0}
                          </Tag>
                        </div>
                      )}
                    </Col>

                    <Col xs={24} sm={5}>
                      <Form.Item
                        {...restField}
                        name={[name, 'variant_id']}
                        label={index === 0 ? 'Variant' : ''}
                        style={{ marginBottom: 0 }}
                      >
                        <Select
                          allowClear
                          placeholder='Standard'
                          options={variantOpts}
                          disabled={variantOpts.length === 0}
                          onChange={() => {
                            form.setFieldValue(['items', name, 'batch_id'], undefined);
                          }}
                        />
                      </Form.Item>
                    </Col>

                    <Col xs={12} sm={4}>
                      <Form.Item
                        {...restField}
                        name={[name, 'batch_id']}
                        label={index === 0 ? 'Batch' : ''}
                        style={{ marginBottom: 0 }}
                      >
                        <Select
                          allowClear
                          showSearch
                          optionFilterProp='label'
                          placeholder='Any Batch'
                          options={batchOptions}
                          disabled={batchOptions.length === 0}
                        />
                      </Form.Item>
                    </Col>

                    <Col xs={12} sm={3}>
                      <Form.Item
                        {...restField}
                        name={[name, 'unit_id']}
                        label={index === 0 ? 'Unit' : ''}
                        style={{ marginBottom: 0 }}
                      >
                        <Select
                          placeholder='Unit'
                          disabled={unitOptions.length === 0}
                          options={unitOptions.map((u) => ({
                            label: u.unit_name,
                            value: u.unit_id,
                          }))}
                        />
                      </Form.Item>
                    </Col>

                    <Col xs={18} sm={4}>
                      <Form.Item
                        {...restField}
                        name={[name, 'quantity_sent']}
                        label={index === 0 ? 'Qty' : ''}
                        rules={[{ required: true, message: 'Quantity is required' }]}
                        style={{ marginBottom: 0 }}
                      >
                        <InputNumber
                          min={currentUnit?.allow_decimal ? 0.001 : 1}
                          step={currentUnit?.allow_decimal ? 0.5 : 1}
                          precision={currentUnit?.allow_decimal ? 3 : 0}
                          placeholder='Qty'
                          style={{ width: '100%' }}
                        />
                      </Form.Item>
                    </Col>

                    <Col xs={6} sm={2} style={{ textAlign: 'center', paddingTop: index === 0 ? 28 : 0 }}>
                      {fields.length > 1 && (
                        <MinusCircleOutlined
                          style={{ color: '#ff4d4f', fontSize: 18, cursor: 'pointer' }}
                          onClick={() => remove(name)}
                        />
                      )}
                    </Col>
                  </Row>
                );
              })}

              <Form.Item style={{ marginTop: 8 }}>
                <Button
                  type='dashed'
                  onClick={() => add({ quantity_sent: 1 })}
                  block
                  icon={<PlusOutlined />}
                >
                  Add Another Line Item
                </Button>
              </Form.Item>
            </>
          )}
        </Form.List>

        <FromSubmit text='Initiate Stock Transfer' loading={isLoading} />
      </Form>
    </Card>
  );
};

export default CreateStockTransferModal;
