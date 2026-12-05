import { Card, Spin } from 'antd';
import { useForm } from 'antd/es/form/Form';
import { useEffect } from 'react';
import { closeModal } from '../../../../app/features/modalSlice';
import { useAppDispatch } from '../../../../app/hooks/hooks';
import { useGetSingleAccountHeadQuery, useUpdateAccountHeadMutation } from '../api/accountHeadEndpoints';
import type {
  IAccountHeadList,
  ICreateAccountHead,
  IUpdateAccountHead,
} from '../types/accountHeadTypes';
import AccountHeadInputs from './AccountHeadInputs';

type Props = {
  record: IAccountHeadList;
};

const UpdateAccountHead = ({ record }: Props) => {
  const [form] = useForm<ICreateAccountHead>();
  const dispatch = useAppDispatch();
  const { data, isLoading: isFetchingSingle } = useGetSingleAccountHeadQuery(
    record.id,
  );
  const [updateAccountHead, { isLoading }] = useUpdateAccountHeadMutation();
  const detail = data?.data || record;

  const onFinish = (values: ICreateAccountHead) => {
    const body: IUpdateAccountHead = {
      name: values.name.trim(),
      code: values.code ? values.code.trim() : null,
      parent_id: values.parent_id ? Number(values.parent_id) : null,
      account_category: values.account_category,
      status: values.status || 'ACTIVE',
    };

    updateAccountHead({ body, id: record.id })
      .unwrap()
      .then(() => {
        form.resetFields();
        dispatch(closeModal());
      });
  };

  useEffect(() => {
    if (detail) {
      form.setFieldsValue({
        name: detail.name,
        code: detail.code ?? undefined,
        parent_id: detail.parent_id ? Number(detail.parent_id) : undefined,
        account_category: detail.account_category,
        status: detail.status,
      });
    }
  }, [form, detail]);

  return (
    <Card size='small' className='modal-container'>
      <Spin spinning={isFetchingSingle}>
        <AccountHeadInputs
          form={form}
          onFinish={onFinish}
          loading={isLoading}
          editMode={true}
          excludeId={record.id}
        />
      </Spin>
    </Card>
  );
};

export default UpdateAccountHead;
