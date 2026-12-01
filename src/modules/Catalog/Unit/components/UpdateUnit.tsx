import { Card, Form, Spin } from 'antd';
import { useEffect } from 'react';
import {
  useGetSingleUnitQuery,
  useUpdateUnitMutation,
} from '../api/unitEndpoints';
import UnitInputs from './UnitInputs';
import type { ICreateUnit } from '../types/unitTypes';

type Props = {
  id: string | number;
};

const UpdateUnit = ({ id }: Props) => {
  const [form] = Form.useForm<ICreateUnit>();
  const { data, isLoading: isFetching } = useGetSingleUnitQuery(id);
  const [updateUnit, { isLoading }] = useUpdateUnitMutation();

  useEffect(() => {
    if (data?.data) {
      form.setFieldsValue({
        name: data.data.name,
        code: data.data.code,
        allow_decimal: Boolean(data.data.allow_decimal),
        status: data.data.status,
      });
    }
  }, [data, form]);

  const onFinish = (values: ICreateUnit) => {
    updateUnit({
      id,
      body: {
        ...values,
        name: values.name.trim(),
        code: values.code.trim().toUpperCase(),
        allow_decimal: Boolean(values.allow_decimal),
      },
    });
  };

  if (isFetching) {
    return (
      <div style={{ textAlign: 'center', padding: '40px 0' }}>
        <Spin size='large' />
      </div>
    );
  }

  return (
    <Card className='modal-container'>
      <UnitInputs
        form={form}
        onFinish={onFinish}
        loading={isLoading}
        editMode
      />
    </Card>
  );
};

export default UpdateUnit;
