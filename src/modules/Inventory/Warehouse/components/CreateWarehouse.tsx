import { Card, Form } from 'antd';
import { useCreateWarehouseMutation } from '../api/warehouseEndpoints';
import type { ICreateWarehouse } from '../types/warehouseTypes';
import WarehouseInputs from './WarehouseInputs';

const CreateWarehouse = () => {
  const [form] = Form.useForm<ICreateWarehouse>();
  const [createWarehouse, { isLoading }] = useCreateWarehouseMutation();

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
    };
    const res = await createWarehouse(payload);
    if ('data' in res && res.data?.success) {
      form.resetFields();
    }
  };

  return (
    <Card size='small' className='modal-container'>
      <WarehouseInputs
        form={form}
        onFinish={onFinish}
        loading={isLoading}
      />
    </Card>
  );
};

export default CreateWarehouse;
