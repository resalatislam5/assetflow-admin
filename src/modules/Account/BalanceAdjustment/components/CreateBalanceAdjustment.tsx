import { Card } from 'antd';
import { useForm } from 'antd/es/form/Form';
import dayjs from 'dayjs';
import { sanitizeObjectValue } from '../../../../common/utils/sanitizeObjectValue';
import { useCreateBalanceAdjustmentMutation } from '../api/balanceAdjustmentEndpoints';
import type { IBalanceAdjustmentFormValues } from '../types/balanceAdjustmentTypes';
import BalanceAdjustmentInputs from './BalanceAdjustmentInputs';

const CreateBalanceAdjustment = () => {
  const [form] = useForm<IBalanceAdjustmentFormValues>();
  const [create, { isLoading }] = useCreateBalanceAdjustmentMutation();

  const onFinish = (values: IBalanceAdjustmentFormValues) => {
    const { payment_method: _paymentMethod, ...rest } = values;
    const formatted = {
      ...rest,
      adjustment_date:
        rest.adjustment_date && dayjs.isDayjs(rest.adjustment_date)
          ? (rest.adjustment_date as dayjs.Dayjs).format('YYYY-MM-DD')
          : rest.adjustment_date,
    };
    const body = sanitizeObjectValue(formatted);
    create(body)
      .unwrap()
      .then(() => {
        form.resetFields();
      });
  };

  return (
    <Card size='small' className='modal-container'>
      <BalanceAdjustmentInputs
        onFinish={onFinish}
        form={form}
        loading={isLoading}
      />
    </Card>
  );
};

export default CreateBalanceAdjustment;
