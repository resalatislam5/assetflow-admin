import { Card, Form, Row } from 'antd';
import { useForm } from 'antd/es/form/Form';
import { useEffect, useState } from 'react';
import { useAppDispatch } from '../../../../app/hooks/hooks';
import { closeModal } from '../../../../app/features/modalSlice';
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
import { useCreateStockAdjustmentMutation } from '../api/stockAdjustEndpoints';
import type { ICreateStockAdjustmentPayload } from '../types/stockAdjustTypes';

const CreateStockAdjustModal = () => {
  const [form] = useForm<ICreateStockAdjustmentPayload>();
  const dispatch = useAppDispatch();
  const { isBranch, selectedBranchId, isWarehouse, selectedWarehouseId } = useActiveLocation();
  const [createStockAdjustment, { isLoading }] = useCreateStockAdjustmentMutation();
  const { data: productData } = useGetProductSelectQuery();

  const [selectedProductId, setSelectedProductId] = useState<number | string | undefined>();
  const [transactionType, setTransactionType] = useState<'MANUAL_ADJUSTMENT' | 'DAMAGED'>('MANUAL_ADJUSTMENT');
  const watchedVariantId = Form.useWatch('variant_id', form);
  const watchedUnitId = Form.useWatch('unit_id', form);

  useEffect(() => {
    if (selectedBranchId) {
      form.setFieldValue('branch_id', selectedBranchId);
    }
    if (selectedWarehouseId) {
      form.setFieldValue('warehouse_id', selectedWarehouseId);
    }
  }, [selectedBranchId, selectedWarehouseId, form]);

  const selectedProduct = productData?.data?.find(
    (p) => String(p.id) === String(selectedProductId)
  );

  const variantOptions =
    selectedProduct?.variants?.map((v) => ({
      label: `${v.variant_name} (${v.sku})`,
      value: v.id,
    })) || [];

  const selectedVariant = selectedProduct?.variants?.find(
    (v) => Number(v.id) === Number(watchedVariantId)
  );
  const unitOptions = selectedProduct
    ? buildProductUnitOptions(selectedProduct, selectedVariant)
    : [];
  const selectedUnit =
    unitOptions.find((u) => Number(u.unit_id) === Number(watchedUnitId)) ||
    unitOptions[0];

  const onFinish = async (values: ICreateStockAdjustmentPayload) => {
    let quantityChange = Number(values.quantity_change);
    if (transactionType === 'DAMAGED' && quantityChange > 0) {
      quantityChange = -Math.abs(quantityChange);
    }

    const payload = sanitizeObjectValue({
      branch_id: isBranch && selectedBranchId ? selectedBranchId : values.branch_id ? Number(values.branch_id) : undefined,
      warehouse_id: isWarehouse && selectedWarehouseId ? selectedWarehouseId : values.warehouse_id ? Number(values.warehouse_id) : undefined,
      product_id: Number(values.product_id),
      variant_id: values.variant_id ? Number(values.variant_id) : undefined,
      unit_id: values.unit_id ? Number(values.unit_id) : undefined,
      transaction_type: values.transaction_type,
      quantity_change: quantityChange,
      notes: values.notes,
    }) as unknown as ICreateStockAdjustmentPayload;

    const res = await createStockAdjustment(payload);
    if ('data' in res && res.data?.success) {
      form.resetFields();
      dispatch(closeModal());
    }
  };

  const getQuantityLabel = () => {
    if (transactionType === 'DAMAGED') {
      return 'Damaged Quantity to Deduct';
    }
    return 'Quantity Change (+ to add, - to deduct)';
  };

  const getQuantityPlaceholder = () => {
    if (transactionType === 'DAMAGED') {
      return 'Enter units damaged / write-off';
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
            label='Adjustment Type'
            placeholder='Select adjustment type'
            required
            lg={12}
            onChange={(val) => setTransactionType(val as 'MANUAL_ADJUSTMENT' | 'DAMAGED')}
            options={[
              { label: 'Manual Adjustment (+ or -)', value: 'MANUAL_ADJUSTMENT' },
              { label: 'Damaged / Write-Off (-)', value: 'DAMAGED' },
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
          />

          <FormInputTextArea
            name='notes'
            label='Adjustment Reason / Notes'
            placeholder='Enter reference note or reason for adjustment'
            required={false}
            lg={24}
          />

          <FromSubmit text='Save Adjustment' loading={isLoading} />
        </Row>
      </Form>
    </Card>
  );
};

export default CreateStockAdjustModal;
