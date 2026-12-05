import { Card, Spin } from 'antd';
import { useForm } from 'antd/es/form/Form';
import { useEffect } from 'react';
import { sanitizeObjectValue } from '../../../../common/utils/sanitizeObjectValue';
import {
  useGetSingleAccountQuery,
  useUpdateAccountMutation,
} from '../api/accountEndpoints';
import type {
  IAccountList,
  ICreateAccount,
  IUpdateAccount,
} from '../types/accountTypes';
import AccountInputs from './AccountInputs';

type Props = {
  record: IAccountList;
};

const UpdateAccount = ({ record }: Props) => {
  const [form] = useForm<ICreateAccount>();
  const { data, isLoading: isFetchingSingle } = useGetSingleAccountQuery(
    record.id,
  );
  const [update, { isLoading }] = useUpdateAccountMutation();
  const detail = data?.data || record;

  const onFinish = (values: ICreateAccount) => {
    const { opening_balance: _ignored, ...rest } = values;
    const body = sanitizeObjectValue(rest) as IUpdateAccount;
    update({ body, id: record.id })
      .unwrap()
      .then(() => {
        form.resetFields();
      });
  };

  useEffect(() => {
    if (detail) {
      form.setFieldsValue({
        head_id: detail.head_id,
        branch_id: detail.branch_id ?? undefined,
        is_global: Boolean(detail.is_global),
        name: detail.name,
        account_type: detail.account_type,
        bank_name: detail.bank_name ?? undefined,
        branch_name: detail.branch_name ?? undefined,
        account_number: detail.account_number ?? undefined,
        status: detail.status,
      });
    }
  }, [form, detail]);

  return (
    <Card size='small' className='modal-container'>
      <Spin spinning={isFetchingSingle}>
        <AccountInputs
          onFinish={onFinish}
          form={form}
          loading={isLoading}
          editMode={true}
        />
      </Spin>
    </Card>
  );
};

export default UpdateAccount;
