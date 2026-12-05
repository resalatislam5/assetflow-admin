import { Card } from 'antd';
import { useForm } from 'antd/es/form/Form';
import dayjs from 'dayjs';
import { sanitizeObjectValue } from '../../../../common/utils/sanitizeObjectValue';
import { useCreateBalanceTransferMutation } from '../api/balanceTransferEndpoints';
import type {
  IBalanceTransferFormValues,
  ICreateBalanceTransfer,
} from '../types/balanceTransferTypes';
import BalanceTransferInputs from './BalanceTransferInputs';

const CreateBalanceTransfer = () => {
  const [form] = useForm<IBalanceTransferFormValues>();
  const [create, { isLoading }] = useCreateBalanceTransferMutation();

  const onFinish = (values: IBalanceTransferFormValues) => {
    const {
      from_payment_method: _fromMethod,
      to_payment_method: _toMethod,
      ...transferValues
    } = values;
    const formatted: ICreateBalanceTransfer = {
      ...transferValues,
      transfer_date:
        transferValues.transfer_date && dayjs.isDayjs(transferValues.transfer_date)
          ? transferValues.transfer_date.format('YYYY-MM-DD')
          : transferValues.transfer_date,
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
      <BalanceTransferInputs
        onFinish={onFinish}
        form={form}
        loading={isLoading}
      />
    </Card>
  );
};

export default CreateBalanceTransfer;
