import { Card, Form } from 'antd';
import { useCreateUnitMutation } from '../api/unitEndpoints';
import UnitInputs from './UnitInputs';
import type { ICreateUnit } from '../types/unitTypes';

const CreateUnit = () => {
  const [form] = Form.useForm<ICreateUnit>();
  const [createUnit, { isLoading }] = useCreateUnitMutation();

  const onFinish = (values: ICreateUnit) => {
    createUnit({
      ...values,
      name: values.name.trim(),
      code: values.code.trim().toUpperCase(),
      allow_decimal: Boolean(values.allow_decimal),
    })
      .unwrap()
      .then(() => {
        form.resetFields();
      });
  };

  return (
    <Card className='modal-container'>
      <UnitInputs form={form} onFinish={onFinish} loading={isLoading} />
    </Card>
  );
};

export default CreateUnit;
