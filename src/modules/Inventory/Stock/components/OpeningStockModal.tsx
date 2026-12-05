import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { Button, Card, Col, DatePicker, Form, Input, InputNumber, Row, Select } from 'antd';
import { useForm } from 'antd/es/form/Form';
import type { Dayjs } from 'dayjs';
import { useEffect } from 'react';
import FromSubmit from '../../../../common/Button/FromSubmit';
import { useActiveLocation } from '../../../../common/hooks/useActiveLocation';
import {
  SelectBranch,
  SelectWarehouse,
  useGetProductSelectQuery,
} from '../../../../common/SelectWithApi';
import { sanitizeObjectValue } from '../../../../common/utils/sanitizeObjectValue';
import { buildProductUnitOptions } from '../../../../common/utils/uomFormat';
import { useCreateOpeningStockMutation } from '../api/stockEndpoints';
import type { ICreateOpeningStockPayload } from '../types/stockTypes';

interface OpeningStockFormRow {
  product_id?: number | string;
  variant_id?: number | string | null;
  unit_id?: number | string | null;
  quantity?: number;
  purchase_price?: number;
  mrp?: number;
  mfg_date?: Dayjs | null;
  expiry_date?: Dayjs | null;
  bin_location?: string;
  notes?: string;
}

interface OpeningStockFormValues {
  branch_id?: number | string | null;
  warehouse_id?: number | string;
  items?: OpeningStockFormRow[];
}

const OpeningStockModal = () => {
  const [form] = useForm<OpeningStockFormValues>();
  const { isBranch, selectedBranchId, isWarehouse, selectedWarehouseId } =
    useActiveLocation();
  const [createOpeningStock, { isLoading }] = useCreateOpeningStockMutation();
  const { data: productData } = useGetProductSelectQuery();
  const watchedItems = Form.useWatch('items', form) || [];

  useEffect(() => {
    if (selectedBranchId) {
      form.setFieldValue('branch_id', selectedBranchId);
    }
    if (selectedWarehouseId) {
      form.setFieldValue('warehouse_id', selectedWarehouseId);
    }
  }, [form, selectedBranchId, selectedWarehouseId]);

  const onFinish = async (values: OpeningStockFormValues) => {
    const payload = sanitizeObjectValue({
      branch_id:
        isBranch && selectedBranchId
          ? selectedBranchId
          : values.branch_id
            ? Number(values.branch_id)
            : undefined,
      warehouse_id:
        isWarehouse && selectedWarehouseId
          ? selectedWarehouseId
          : Number(values.warehouse_id),
      items: (values.items || []).map((item) => ({
        product_id: Number(item.product_id),
        variant_id: item.variant_id ? Number(item.variant_id) : undefined,
        unit_id: item.unit_id ? Number(item.unit_id) : undefined,
        quantity: Number(item.quantity),
        purchase_price: Number(item.purchase_price),
        mrp: item.mrp !== undefined ? Number(item.mrp) : undefined,
        mfg_date: item.mfg_date ? item.mfg_date.format('YYYY-MM-DD') : undefined,
        expiry_date: item.expiry_date
          ? item.expiry_date.format('YYYY-MM-DD')
          : undefined,
        bin_location: item.bin_location || undefined,
        notes: item.notes || undefined,
      })),
    }) as ICreateOpeningStockPayload;

    const res = await createOpeningStock(payload);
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
        initialValues={{ items: [{}] }}
      >
        <Row gutter={[12, 12]}>
          {!isBranch && (
            <SelectBranch
              name='branch_id'
              label='Branch'
              placeholder='Select branch (optional)'
              required={false}
              lg={12}
            />
          )}
          {!isWarehouse && (
            <SelectWarehouse
              name='warehouse_id'
              label='Target Warehouse'
              placeholder='Select warehouse'
              required
              lg={12}
            />
          )}
        </Row>

        <Form.List name='items'>
          {(fields, { add, remove }) => (
            <>
              {fields.map(({ key, name, ...restField }, index) => {
                const row = watchedItems[index] || {};
                const selectedProduct = productData?.data?.find(
                  (p) => String(p.id) === String(row.product_id),
                );
                const variantOptions =
                  selectedProduct?.variants?.map((v) => ({
                    label: `${v.variant_name} (${v.sku})`,
                    value: v.id,
                  })) || [];
                const selectedVariant = selectedProduct?.variants?.find(
                  (v) => Number(v.id) === Number(row.variant_id),
                );
                const unitOptions = selectedProduct
                  ? buildProductUnitOptions(selectedProduct, selectedVariant)
                  : [];

                return (
                  <Card
                    key={key}
                    size='small'
                    style={{ marginBottom: 12, background: '#fafafa' }}
                    title={`Item #${index + 1}`}
                    extra={
                      fields.length > 1 ? (
                        <Button
                          type='text'
                          danger
                          size='small'
                          icon={<DeleteOutlined />}
                          onClick={() => remove(name)}
                        />
                      ) : null
                    }
                  >
                    <Row gutter={[10, 8]}>
                      <Col xs={24} md={8}>
                        <Form.Item
                          {...restField}
                          name={[name, 'product_id']}
                          label='Product'
                          rules={[{ required: true, message: 'Product is required' }]}
                        >
                          <Select
                            showSearch
                            optionFilterProp='label'
                            placeholder='Select product'
                            options={productData?.data?.map((p) => ({
                              label: `${p.title} (${p.sku})`,
                              value: p.id,
                            }))}
                            onChange={(val) => {
                              const prod = productData?.data?.find(
                                (p) => String(p.id) === String(val),
                              );
                              const opts = prod ? buildProductUnitOptions(prod) : [];
                              const nextItems = [...(form.getFieldValue('items') || [])];
                              nextItems[index] = {
                                ...nextItems[index],
                                variant_id: undefined,
                                unit_id: opts[0]?.unit_id,
                                purchase_price: prod?.purchase_price ?? 0,
                              };
                              form.setFieldValue('items', nextItems);
                            }}
                          />
                        </Form.Item>
                      </Col>

                      {variantOptions.length > 0 && (
                        <Col xs={24} md={8}>
                          <Form.Item
                            {...restField}
                            name={[name, 'variant_id']}
                            label='Variant'
                          >
                            <Select
                              allowClear
                              placeholder='Select variant'
                              options={variantOptions}
                            />
                          </Form.Item>
                        </Col>
                      )}

                      {unitOptions.length > 0 && (
                        <Col xs={24} md={8}>
                          <Form.Item
                            {...restField}
                            name={[name, 'unit_id']}
                            label='Unit'
                          >
                            <Select
                              placeholder='Select unit'
                              options={unitOptions.map((u) => ({
                                label: u.unit_name,
                                value: u.unit_id,
                              }))}
                            />
                          </Form.Item>
                        </Col>
                      )}

                      <Col xs={12} md={6}>
                        <Form.Item
                          {...restField}
                          name={[name, 'quantity']}
                          label='Quantity'
                          rules={[
                            { required: true, message: 'Quantity is required' },
                            {
                              validator: (_, val) =>
                                val !== undefined && Number(val) <= 0
                                  ? Promise.reject(new Error('Must be greater than 0'))
                                  : Promise.resolve(),
                            },
                          ]}
                        >
                          <InputNumber min={0.001} style={{ width: '100%' }} placeholder='Qty' />
                        </Form.Item>
                      </Col>

                      <Col xs={12} md={6}>
                        <Form.Item
                          {...restField}
                          name={[name, 'purchase_price']}
                          label='Purchase Price'
                          rules={[{ required: true, message: 'Purchase price is required' }]}
                        >
                          <InputNumber min={0} precision={2} style={{ width: '100%' }} placeholder='0.00' />
                        </Form.Item>
                      </Col>

                      <Col xs={12} md={6}>
                        <Form.Item {...restField} name={[name, 'mrp']} label='MRP'>
                          <InputNumber min={0} precision={2} style={{ width: '100%' }} placeholder='0.00' />
                        </Form.Item>
                      </Col>

                      <Col xs={12} md={6}>
                        <Form.Item
                          {...restField}
                          name={[name, 'bin_location']}
                          label='Bin Location'
                          rules={[{ max: 50, message: 'Max 50 characters' }]}
                        >
                          <Input placeholder='e.g. RACK-A1' />
                        </Form.Item>
                      </Col>

                      <Col xs={12} md={6}>
                        <Form.Item {...restField} name={[name, 'mfg_date']} label='Mfg Date'>
                          <DatePicker style={{ width: '100%' }} />
                        </Form.Item>
                      </Col>

                      <Col xs={12} md={6}>
                        <Form.Item {...restField} name={[name, 'expiry_date']} label='Expiry Date'>
                          <DatePicker style={{ width: '100%' }} />
                        </Form.Item>
                      </Col>

                      <Col xs={24} md={12}>
                        <Form.Item
                          {...restField}
                          name={[name, 'notes']}
                          label='Notes'
                          rules={[{ max: 500, message: 'Max 500 characters' }]}
                        >
                          <Input placeholder='Optional notes' />
                        </Form.Item>
                      </Col>
                    </Row>
                  </Card>
                );
              })}

              <Button
                type='dashed'
                block
                icon={<PlusOutlined />}
                onClick={() => add({})}
                style={{ marginBottom: 16 }}
              >
                Add Another Opening Stock Item
              </Button>
            </>
          )}
        </Form.List>

        <FromSubmit text='Save Opening Stock' loading={isLoading} />
      </Form>
    </Card>
  );
};

export default OpeningStockModal;
