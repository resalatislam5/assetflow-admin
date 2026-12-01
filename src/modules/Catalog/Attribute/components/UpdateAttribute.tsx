import { Card, Form, Spin } from 'antd';
import { useEffect } from 'react';
import {
  useGetSingleAttributeQuery,
  useUpdateAttributeMutation,
} from '../api/attributeEndpoints';
import AttributeInputs from './AttributeInputs';
import type { ICreateAttribute } from '../types/attributeTypes';

type Props = {
  id: string | number;
};

const UpdateAttribute = ({ id }: Props) => {
  const [form] = Form.useForm<ICreateAttribute>();
  const { data, isLoading: isFetching } = useGetSingleAttributeQuery(id);
  const [updateAttribute, { isLoading }] = useUpdateAttributeMutation();

  useEffect(() => {
    if (data?.data) {
      form.setFieldsValue({
        name: data.data.name,
        type: data.data.type,
        values: data.data.values || [],
      });
    }
  }, [data, form]);

  const onFinish = (values: ICreateAttribute) => {
    updateAttribute({
      id,
      body: {
        ...values,
        values: (values.values || [])
          .filter((v) => v.value?.trim())
          .map((v) => ({
            ...v,
            id: v.id ? Number(v.id) : undefined,
            value: v.value.trim(),
            color_code:
              values.type === 'COLOR' ? v.color_code?.trim() || null : null,
          })),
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
      <AttributeInputs
        form={form}
        onFinish={onFinish}
        loading={isLoading}
        editMode
      />
    </Card>
  );
};

export default UpdateAttribute;
