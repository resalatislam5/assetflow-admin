import { Card, Form, Row } from 'antd';
import { useForm } from 'antd/es/form/Form';
import { useEffect, useState } from 'react';
import FromSubmit from '../../../../common/Button/FromSubmit';
import {
  FormInputNumber,
  FormInputSelect,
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
import { useGetStockBatchesQuery } from '../../Stock/api/stockEndpoints';
import { useCreateStockAdjustmentMutation } from '../api/stockAdjustEndpoints';
import type { ICreateStockAdjustmentPayload } from '../types/stockAdjustTypes';

const CreateStockAdjustModal = () => {
  const [form] = useForm<ICreateStockAdjustmentPayload>();
  const { isBranch, selectedBranchId, isWarehouse, selectedWarehouseId } =
    useActiveLocation();
  const [createStockAdjustment, { isLoading }] =
    useCreateStockAdjustmentMutation();
  const { data: productData } = useGetProductSelectQuery();

  const [selectedProductId, setSelectedProductId] = useState<
    number | string | undefined
  >();
  const [transactionType, setTransactionType] = useState<
    'MANUAL_ADJUSTMENT' | 'DAMAGED' | 'EXPIRED'
  >('MANUAL_ADJUSTMENT');
  const watchedVariantId = Form.useWatch('variant_id', form);
  const watchedUnitId = Form.useWatch('unit_id', form);
  const watchedWarehouseId = Form.useWatch('warehouse_id', form);

  useEffect(() => {
    if (selectedBranchId) {
      form.setFieldValue('branch_id', selectedBranchId);
    }
    if (selectedWarehouseId) {
      form.setFieldValue('warehouse_id', selectedWarehouseId);
    }
  }, [selectedBranchId, selectedWarehouseId, form]);

  const effectiveWarehouseId =
    isWarehouse && selectedWarehouseId
      ? Number(selectedWarehouseId)
      : watchedWarehouseId
        ? Number(watchedWarehouseId)
        : undefined;

  const { data: batchData } = useGetStockBatchesQuery(
    {
      product_id: Number(selectedProductId),
      warehouse_id: effectiveWarehouseId,
      limit: 100,
    },
    {
      skip: !selectedProductId || !effectiveWarehouseId,
    },
  );

  const selectedProduct = productData?.data?.find(
    (p) => String(p.id) === String(selectedProductId),
  );

  const variantOptions =
    selectedProduct?.variants?.map((v) => ({
      label: `${v.variant_name} (${v.sku})`,
      value: v.id,
    })) || [];

  const selectedVariant = selectedProduct?.variants?.find(
    (v) => Number(v.id) === Number(watchedVariantId),
  );
  const unitOptions = selectedProduct
    ? buildProductUnitOptions(selectedProduct, selectedVariant)
    : [];
  const selectedUnit =
    unitOptions.find((u) => Number(u.unit_id) === Number(watchedUnitId)) ||
    unitOptions[0];

  const batchOptions =
    batchData?.data
      ?.filter((b) =>
        watchedVariantId
          ? Number(b.variant_id) === Number(watchedVariantId)
          : !b.variant_id,
      )
      .map((b) => ({
        label: `${b.batch_number} (Rem: ${b.remaining_quantity}${b.expiry_date ? `, Exp: ${String(b.expiry_date).slice(0, 10)}` : ''})`,
        value: Number(b.id),
      })) || [];

  const onFinish = async (values: ICreateStockAdjustmentPayload) => {
    const resolvedBranchId =
      isBranch && selectedBranchId
        ? selectedBranchId
        : values.branch_id
          ? Number(values.branch_id)
          : undefined;
    const resolvedWarehouseId =
      isWarehouse && selectedWarehouseId
        ? selectedWarehouseId
        : values.warehouse_id
          ? Number(values.warehouse_id)
          : undefined;

    if (!resolvedBranchId && !resolvedWarehouseId) {
      form.setFields([
        {
          name: 'warehouse_id',
          errors: ['Please select a branch or target warehouse'],
        },
      ]);
      return;
    }

    let quantityChange = Number(values.quantity_change);
    if (
      (transactionType === 'DAMAGED' || transactionType === 'EXPIRED') &&
      quantityChange > 0
    ) {
      quantityChange = -Math.abs(quantityChange);
    }

    const payload = sanitizeObjectValue({
      branch_id: resolvedBranchId,
      warehouse_id: resolvedWarehouseId,
      product_id: Number(values.product_id),
      variant_id: values.variant_id ? Number(values.variant_id) : undefined,
      unit_id: values.unit_id ? Number(values.unit_id) : undefined,
      batch_id: values.batch_id ? Number(values.batch_id) : undefined,
      transaction_type: values.transaction_type,
      quantity_change: quantityChange,
      safety_stock:
        values.safety_stock !== undefined && values.safety_stock !== null
          ? Number(values.safety_stock)
          : undefined,
      notes: values.notes,
    }) as unknown as ICreateStockAdjustmentPayload;

    const res = await createStockAdjustment(payload);
    if ('data' in res && res.data?.success) {
      form.resetFields();
    }
  };

  const getQuantityLabel = () => {
    if (transactionType === 'DAMAGED') {
      return 'Damaged Quantity to Deduct';
    }
    if (transactionType === 'EXPIRED') {
      return 'Expired Quantity to Deduct';
    }
    return 'Quantity Change (+ to add, - to deduct)';
  };

  const getQuantityPlaceholder = () => {
    if (transactionType === 'DAMAGED') {
      return 'Enter units damaged / write-off';
    }
    if (transactionType === 'EXPIRED') {
      return 'Enter units expired / write-off';
    }
    return 'e.g. 50 (to add) or -10 (to deduct)';
  };

  return (
    <Card size='small' className='modal-container'>
      <Form
        onFinish={onFinish}
        form={form}
        layout='vertical'
        initialValues={{
          transaction_type: 'MANUAL_ADJUSTMENT',
        }}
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
              required={false}
              lg={12}
              onChange={() => {
                form.setFieldValue('batch_id', undefined);
              }}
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
              form.setFieldValue('batch_id', undefined);
              const prod = productData?.data?.find(
                (p) => String(p.id) === String(val),
              );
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
              onChange={() => {
                form.setFieldValue('batch_id', undefined);
              }}
            />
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

          {batchOptions.length > 0 && (
            <FormInputSelect
              name='batch_id'
              label='Target Batch (Optional)'
              placeholder='Auto FIFO or select specific batch'
              required={false}
              lg={12}
              options={batchOptions}
            />
          )}

          <FormInputSelect
            name='transaction_type'
            label='Adjustment Type'
            placeholder='Select adjustment type'
            required
            lg={12}
            onChange={(val) =>
              setTransactionType(
                val as 'MANUAL_ADJUSTMENT' | 'DAMAGED' | 'EXPIRED',
              )
            }
            options={[
              {
                label: 'Manual Adjustment (+ or -)',
                value: 'MANUAL_ADJUSTMENT',
              },
              { label: 'Damaged / Write-Off (-)', value: 'DAMAGED' },
              { label: 'Expired / Write-Off (-)', value: 'EXPIRED' },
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
                  if (
                    value !== undefined &&
                    value !== null &&
                    Number(value) === 0
                  ) {
                    return Promise.reject(
                      new Error('Quantity change cannot be zero'),
                    );
                  }
                  return Promise.resolve();
                },
              },
            ]}
          />

          <FormInputNumber
            name='safety_stock'
            label='Safety Stock Threshold'
            placeholder='Optional low-stock alert threshold'
            required={false}
            lg={12}
            min={0}
          />

          <FormInputTextArea
            name='notes'
            label='Adjustment Reason / Notes'
            placeholder='Enter reference note or reason for adjustment'
            required={false}
            lg={24}
            rules={[
              { max: 500, message: 'Notes must be at most 500 characters' },
            ]}
          />

          <FromSubmit text='Save Adjustment' loading={isLoading} />
        </Row>
      </Form>
    </Card>
  );
};

export default CreateStockAdjustModal;
