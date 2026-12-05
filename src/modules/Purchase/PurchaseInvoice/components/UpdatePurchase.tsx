import { Card, Form, Spin } from 'antd';
import { useEffect } from 'react';
import dayjs from 'dayjs';
import {
  useGetSinglePurchaseQuery,
  useUpdatePurchaseMutation,
} from '../api/purchaseEndpoints';
import { sanitizeObjectValue } from '../../../../common/utils/sanitizeObjectValue';
import { useActiveLocation } from '../../../../common/hooks/useActiveLocation';
import PurchaseInputs from './PurchaseInputs';
import type { ICreatePurchase, IUpdatePurchase } from '../types/purchaseTypes';

type Props = {
  id: string | number;
};

const UpdatePurchase = ({ id }: Props) => {
  const [form] = Form.useForm<ICreatePurchase>();
  const { isBranch, selectedBranchId, isWarehouse, selectedWarehouseId } = useActiveLocation();
  const { data, isLoading: isFetching } = useGetSinglePurchaseQuery(id);
  const [updatePurchase, { isLoading }] = useUpdatePurchaseMutation();

  useEffect(() => {
    if (data?.data) {
      const p = data.data;
      const editableStatus =
        p.status === 'PENDING' ||
        p.status === 'ORDERED' ||
        p.status === 'RECEIVED' ||
        p.status === 'CANCELLED'
          ? p.status
          : 'RECEIVED';
      form.setFieldsValue({
        branch_id: p.branch_id,
        supplier_id: p.supplier_id,
        warehouse_id: p.warehouse_id,
        purchase_date: p.purchase_date ? (dayjs(p.purchase_date) as unknown as string) : undefined,
        discount_amount: p.discount_amount,
        shipping_cost: p.shipping_cost,
        status: editableStatus,
        notes: p.notes,
        items: p.items?.map((it) => ({
          product_id: it.product_id,
          variant_id: it.variant_id,
          unit_id: it.unit_id,
          quantity: it.quantity,
          unit_cost: it.unit_cost,
          purchase_price: it.unit_cost,
          batch_number: it.batch_number,
          expiry_date: it.expiry_date ? (dayjs(it.expiry_date) as unknown as string) : undefined,
        })) || [],
      });
    }
  }, [data, form]);

  const onFinish = (values: ICreatePurchase) => {
    const formattedValues: IUpdatePurchase = {
      branch_id: isBranch && selectedBranchId ? selectedBranchId : values.branch_id ? Number(values.branch_id) : undefined,
      supplier_id: values.supplier_id ? Number(values.supplier_id) : 0,
      warehouse_id: isWarehouse && selectedWarehouseId ? selectedWarehouseId : values.warehouse_id ? Number(values.warehouse_id) : undefined,
      purchase_date: values.purchase_date
        ? dayjs(values.purchase_date).toISOString()
        : undefined,
      discount_amount: Number(values.discount_amount || 0),
      shipping_cost: Number(values.shipping_cost || 0),
      status: values.status || 'RECEIVED',
      notes: values.notes,
      items: (values.items || []).map((it) => {
        const cost = Number(
          it.unit_cost !== undefined && it.unit_cost !== null
            ? it.unit_cost
            : it.purchase_price || 0,
        );
        return {
          product_id: it.product_id,
          variant_id: it.variant_id ? it.variant_id : undefined,
          unit_id: it.unit_id ? Number(it.unit_id) : undefined,
          quantity: Number(it.quantity || 1),
          unit_cost: cost,
          purchase_price: cost,
          base_price:
            it.base_price !== undefined &&
            it.base_price !== null &&
            String(it.base_price) !== ''
              ? Number(it.base_price)
              : undefined,
          special_price:
            it.special_price !== undefined &&
            it.special_price !== null &&
            String(it.special_price) !== ''
              ? Number(it.special_price)
              : undefined,
          batch_number: it.batch_number ? String(it.batch_number).trim() : undefined,
          expiry_date: it.expiry_date ? dayjs(it.expiry_date).toISOString() : undefined,
        };
      }),
    };

    const sanitized = sanitizeObjectValue(formattedValues) as IUpdatePurchase;

    updatePurchase({ body: sanitized, id });
  };

  if (isFetching) {
    return (
      <div style={{ textAlign: 'center', padding: '40px 0' }}>
        <Spin size='large' />
      </div>
    );
  }

  return (
    <Card size='small' className='modal-container'>
      <PurchaseInputs
        form={form}
        onFinish={onFinish}
        loading={isLoading}
        editMode
      />
    </Card>
  );
};

export default UpdatePurchase;
