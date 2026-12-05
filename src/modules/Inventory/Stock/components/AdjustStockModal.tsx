import { Alert, Card, Form, Row } from 'antd';
import { useForm } from 'antd/es/form/Form';
import { useEffect, useState } from 'react';
import FromSubmit from '../../../../common/Button/FromSubmit';
import {
  FormInputNumber,
  FormInputSelect,
  FormInputText,
  FormInputTextArea,
} from '../../../../common/Form/FormIInput';
import { sanitizeObjectValue } from '../../../../common/utils/sanitizeObjectValue';
import { buildProductUnitOptions } from '../../../../common/utils/uomFormat';
import {
  SelectBranch,
  SelectProduct,
  SelectWarehouse,
  useGetProductSelectQuery,
} from '../../../../common/SelectWithApi';
import { useActiveLocation } from '../../../../common/hooks/useActiveLocation';
import { useAdjustStockMutation } from '../api/stockEndpoints';
import type { IAdjustStockPayload, IStock, TransactionType } from '../types/stockTypes';

type Props = {
  record?: IStock;
};

const AdjustStockModal = ({ record }: Props) => {
  const [form] = useForm<IAdjustStockPayload>();
  const { isBranch, selectedBranchId, isWarehouse, selectedWarehouseId } = useActiveLocation();
  const [adjustStock, { isLoading }] = useAdjustStockMutation();
  const { data: productData } = useGetProductSelectQuery();

  const [selectedProductId, setSelectedProductId] = useState<number | string | undefined>(
    record?.product_id
  );
  const [currentTransactionType, setCurrentTransactionType] = useState<TransactionType>(
    'MANUAL_ADJUSTMENT'
  );
  const watchedVariantId = Form.useWatch('variant_id', form);
  const watchedUnitId = Form.useWatch('unit_id', form);

  const selectedProduct = productData?.data?.find(
    (p) => String(p.id) === String(selectedProductId)
  );

  const variantOptions =
    selectedProduct?.variants?.map((v) => ({
      label: `${v.variant_name} (${v.sku})`,
      value: v.id,
    })) || [];

  const selectedVariant = selectedProduct?.variants?.find(
    (v) => Number(v.id) === Number(watchedVariantId ?? record?.variant_id)
  );
  const unitOptions = selectedProduct
    ? buildProductUnitOptions(selectedProduct, selectedVariant)
    : [];
  const selectedUnit =
    unitOptions.find((u) => Number(u.unit_id) === Number(watchedUnitId)) ||
    unitOptions[0];

  const onFinish = async (values: IAdjustStockPayload) => {
    let quantityChange = Number(values.quantity_change);
    if ((currentTransactionType === 'DAMAGED' || currentTransactionType === 'EXPIRED') && quantityChange > 0) {
      quantityChange = -Math.abs(quantityChange);
    }

    const body = sanitizeObjectValue({
      ...values,
      stock_id: record?.id,
      branch_id: record ? record.branch_id : isBranch && selectedBranchId ? selectedBranchId : values.branch_id ? Number(values.branch_id) : undefined,
      warehouse_id: record ? record.warehouse_id : isWarehouse && selectedWarehouseId ? selectedWarehouseId : values.warehouse_id ? Number(values.warehouse_id) : undefined,
      product_id: record ? record.product_id : Number(values.product_id),
      variant_id: record?.variant_id ?? (values.variant_id ? Number(values.variant_id) : undefined),
      unit_id: values.unit_id ? Number(values.unit_id) : undefined,
      quantity_change: quantityChange,
    }) as IAdjustStockPayload;

    const res = await adjustStock(body);
    if ('data' in res && res.data?.success) {
      form.resetFields();
    }
  };

  useEffect(() => {
    if (record) {
      setSelectedProductId(record.product_id);
      form.setFieldsValue({
        stock_id: record.id,
        branch_id: record.branch_id,
        warehouse_id: record.warehouse_id,
        product_id: record.product_id,
        variant_id: record.variant_id,
        safety_stock: record.safety_stock,
        bin_location: record.bin_location,
        transaction_type: 'MANUAL_ADJUSTMENT',
      });
    } else {
      if (selectedBranchId) {
        form.setFieldValue('branch_id', selectedBranchId);
      }
      if (selectedWarehouseId) {
        form.setFieldValue('warehouse_id', selectedWarehouseId);
      }
    }
  }, [form, record, selectedBranchId, selectedWarehouseId]);

  const getQuantityLabel = () => {
    if (currentTransactionType === 'DAMAGED') {
      return 'Damaged Quantity to Deduct';
    }
    if (currentTransactionType === 'EXPIRED') {
      return 'Expired Quantity to Deduct';
    }
    return 'Quantity Change (+ to add, - to deduct)';
  };

  const getQuantityPlaceholder = () => {
    if (currentTransactionType === 'DAMAGED') {
      return 'Enter units damaged / write off';
    }
    if (currentTransactionType === 'EXPIRED') {
      return 'Enter units expired / write off';
    }
    return 'e.g. 50 (to add) or -10 (to deduct)';
  };

  return (
    <Card size='small' className='modal-container'>
      {record && (
        <Alert
          type='info'
          showIcon
          style={{ marginBottom: 16 }}
          message={
            <div>
              <strong>Product:</strong> {record.product_title} &nbsp;|&nbsp;{' '}
              <strong>SKU:</strong> <code>{record.product_sku}</code> &nbsp;|&nbsp;{' '}
              {record.branch_name && (
                <>
                  <strong>Branch:</strong> {record.branch_name} &nbsp;|&nbsp;{' '}
                </>
              )}
              <strong>Warehouse:</strong> {record.warehouse_name} &nbsp;|&nbsp;{' '}
              <strong>On Hand:</strong>{' '}
              <span style={{ color: '#1677ff', fontWeight: 600 }}>
                {record.quantity_on_hand}
              </span>{' '}
              &nbsp;|&nbsp;{' '}
              <strong>Reserved:</strong> {record.quantity_reserved}
            </div>
          }
        />
      )}

      <Form
        onFinish={onFinish}
        form={form}
        layout='vertical'
        initialValues={{
          transaction_type: 'MANUAL_ADJUSTMENT',
          safety_stock: record?.safety_stock ?? 5,
        }}
      >
        <Row gutter={[12, 12]}>
          {!record && (
            <>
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
                  required={false}
                  lg={12}
                />
              )}

              <SelectProduct
                name='product_id'
                label='Target Product'
                placeholder='Select catalog product'
                required
                lg={12}
                onChange={(val) => {
                  setSelectedProductId(val as number | string);
                  form.setFieldValue('variant_id', undefined);
                  const prod = productData?.data?.find((p) => String(p.id) === String(val));
                  const opts = prod ? buildProductUnitOptions(prod) : [];
                  form.setFieldValue('unit_id', opts[0]?.unit_id);
                }}
              />

              {variantOptions.length > 0 && (
                <FormInputSelect
                  name='variant_id'
                  label='Product Variant'
                  placeholder='Select variant'
                  required={false}
                  lg={12}
                  options={variantOptions}
                />
              )}
            </>
          )}

          {unitOptions.length > 0 && (
            <FormInputSelect
              name='unit_id'
              label='Unit'
              placeholder='Select unit'
              required={false}
              lg={12}
              options={unitOptions.map((u) => ({
                label: `${u.unit_name}${u.conversion_factor > 1 ? ` (= ${u.conversion_factor} ${unitOptions[0]?.unit_code || 'PCS'})` : ''}`,
                value: u.unit_id,
              }))}
            />
          )}

          <FormInputSelect
            name='transaction_type'
            label='Transaction Type'
            placeholder='Select movement type'
            required
            lg={12}
            onChange={(val) => setCurrentTransactionType(val as TransactionType)}
            options={[
              { label: 'Manual Adjustment (+ or -)', value: 'MANUAL_ADJUSTMENT' },
              { label: 'Damaged / Write Off (-)', value: 'DAMAGED' },
              { label: 'Expired / Write Off (-)', value: 'EXPIRED' },
            ]}
          />

          <FormInputNumber
            name='quantity_change'
            label={getQuantityLabel()}
            placeholder={getQuantityPlaceholder()}
            precision={selectedUnit?.allow_decimal ? 3 : 0}
            step={selectedUnit?.allow_decimal ? 0.5 : 1}
            required
            lg={12}
            rules={[
              {
                validator: (_, value) => {
                  if (value !== undefined && value !== null && Number(value) === 0) {
                    return Promise.reject(new Error('Quantity change cannot be zero'));
                  }
                  return Promise.resolve();
                },
              },
            ]}
          />

          <FormInputNumber
            name='safety_stock'
            label='Safety Stock Threshold'
            placeholder='Low stock alert point'
            required={false}
            lg={12}
            min={0}
          />

          <FormInputText
            name='bin_location'
            label='Bin / Shelf Location'
            placeholder='e.g. RACK-A2'
            required={false}
            lg={12}
            rules={[{ max: 50, message: 'Bin location must be at most 50 characters' }]}
          />

          <FormInputTextArea
            name='notes'
            label='Movement Notes / Reference'
            placeholder='Audit count discrepancy, damaged goods write off reason, etc.'
            required={false}
            lg={24}
            rows={2}
            rules={[{ max: 500, message: 'Notes must be at most 500 characters' }]}
          />
        </Row>

        <FromSubmit text='Confirm Stock Adjustment' loading={isLoading} />
      </Form>
    </Card>
  );
};

export default AdjustStockModal;
