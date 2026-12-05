import { Card, Form, Spin } from 'antd';
import { useEffect } from 'react';
import {
  useGetSingleSupplierQuery,
  useUpdateSupplierMutation,
} from '../api/supplierEndpoints';
import SupplierInputs from './SupplierInputs';
import type { IUpdateSupplier } from '../types/supplierTypes';

type Props = {
  id: string | number;
};

const UpdateSupplier = ({ id }: Props) => {
  const [form] = Form.useForm<IUpdateSupplier>();
  const { data, isLoading: isFetching } = useGetSingleSupplierQuery(id);
  const [updateSupplier, { isLoading }] = useUpdateSupplierMutation();

  useEffect(() => {
    if (data?.data) {
      form.setFieldsValue({
        name: data.data.name,
        company_name: data.data.company_name,
        phone: data.data.phone,
        email: data.data.email,
        address: data.data.address,
        status: data.data.status,
      });
    }
  }, [data, form]);

  const onFinish = (values: IUpdateSupplier) => {
    const payload: IUpdateSupplier = {
      name: values.name,
      company_name: values.company_name ?? '',
      phone: values.phone,
      email: values.email ?? '',
      address: values.address ?? '',
      status: values.status,
    };

    updateSupplier({ body: payload, id });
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
      <SupplierInputs
        form={form}
        onFinish={onFinish}
        loading={isLoading}
        editMode
      />
    </Card>
  );
};

export default UpdateSupplier;
