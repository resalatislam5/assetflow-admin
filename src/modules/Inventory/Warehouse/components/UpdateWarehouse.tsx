import { useEffect } from 'react';
import { Card, Form } from 'antd';
import {
  useGetSingleWarehouseQuery,
  useUpdateWarehouseMutation,
} from '../api/warehouseEndpoints';
import type { ICreateWarehouse, IWarehouse } from '../types/warehouseTypes';
import WarehouseInputs from './WarehouseInputs';

type Props = {
  record: IWarehouse;
};

const UpdateWarehouse = ({ record }: Props) => {
  const [form] = Form.useForm<ICreateWarehouse>();
  const { data: singleData, isFetching } = useGetSingleWarehouseQuery(
    record.id,
  );
  const [updateWarehouse, { isLoading }] = useUpdateWarehouseMutation();

  const warehouse = singleData?.data ?? record;

  useEffect(() => {
    form.setFieldsValue({
      name: warehouse.name,
      code: warehouse.code,
      branch_id: warehouse.branch_id ?? undefined,
      type: warehouse.type,
      allow_negative_stock: warehouse.allow_negative_stock ?? false,
      phone: warehouse.phone ?? undefined,
      email: warehouse.email ?? undefined,
      address: warehouse.address,
      is_active: warehouse.is_active,
    });
  }, [warehouse, form]);

  const onFinish = async (values: ICreateWarehouse) => {
    const payload: ICreateWarehouse = {
      name: values.name.trim(),
      code: values.code.trim().toUpperCase(),
      branch_id: values.branch_id ? Number(values.branch_id) : null,
      type: values.type || 'OUTLET_STORE',
      allow_negative_stock: Boolean(values.allow_negative_stock),
      phone: values.phone?.trim() || null,
      email: values.email?.trim() || null,
      address: values.address.trim(),
      is_active: values.is_active,
    };
    await updateWarehouse({ id: record.id, body: payload });
  };

  return (
    <Card size='small' className='modal-container' loading={isFetching}>
      <WarehouseInputs
        form={form}
        onFinish={onFinish}
        loading={isLoading}
        editMode
      />
    </Card>
  );
};

export default UpdateWarehouse;
