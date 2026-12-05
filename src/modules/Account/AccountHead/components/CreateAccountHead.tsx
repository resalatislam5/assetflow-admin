import { Card } from 'antd';
import { useForm } from 'antd/es/form/Form';
import { closeModal } from '../../../../app/features/modalSlice';
import { useAppDispatch } from '../../../../app/hooks/hooks';
import { sanitizeObjectValue } from '../../../../common/utils/sanitizeObjectValue';
import { useCreateAccountHeadMutation } from '../api/accountHeadEndpoints';
import type { ICreateAccountHead } from '../types/accountHeadTypes';
import AccountHeadInputs from './AccountHeadInputs';

const CreateAccountHead = () => {
  const [form] = useForm<ICreateAccountHead>();
  const dispatch = useAppDispatch();
  const [createAccountHead, { isLoading }] = useCreateAccountHeadMutation();

  const onFinish = (values: ICreateAccountHead) => {
    const body = sanitizeObjectValue(values) as ICreateAccountHead;
    createAccountHead(body)
      .unwrap()
      .then(() => {
        form.resetFields();
        dispatch(closeModal());
      });
  };

  return (
    <Card size='small' className='modal-container'>
      <AccountHeadInputs form={form} onFinish={onFinish} loading={isLoading} />
    </Card>
  );
};

export default CreateAccountHead;
