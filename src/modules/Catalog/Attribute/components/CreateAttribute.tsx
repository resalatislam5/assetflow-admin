import { Card, Form } from 'antd';
import { useCreateAttributeMutation } from '../api/attributeEndpoints';
import AttributeInputs from './AttributeInputs';
import type { ICreateAttribute } from '../types/attributeTypes';

const CreateAttribute = () => {
  const [form] = Form.useForm<ICreateAttribute>();
  const [createAttribute, { isLoading }] = useCreateAttributeMutation();

  const onFinish = (values: ICreateAttribute) => {
    createAttribute({
      ...values,
      values: (values.values || [])
        .filter((v) => v.value?.trim())
        .map((v) => ({
          ...v,
          value: v.value.trim(),
          color_code:
            values.type === 'COLOR' ? v.color_code?.trim() || null : null,
        })),
    })
      .unwrap()
      .then(() => {
        form.resetFields();
      });
  };

  return (
    <Card className='modal-container'>
      <AttributeInputs form={form} onFinish={onFinish} loading={isLoading} />
    </Card>
  );
};

export default CreateAttribute;
