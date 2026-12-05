import { useEffect } from 'react';
import { Card, Form, Spin } from 'antd';
import {
  useGetSingleBranchQuery,
  useUpdateBranchMutation,
} from '../api/branchEndpoints';
import type { IBranch, ICreateBranch, IUpdateBranch } from '../types/branchTypes';
import BranchInputs from './BranchInputs';

type Props = {
  record: IBranch;
};

const UpdateBranch = ({ record }: Props) => {
  const [form] = Form.useForm<ICreateBranch>();
  const { data: detailData, isFetching } = useGetSingleBranchQuery(record.id);
  const [updateBranch, { isLoading }] = useUpdateBranchMutation();

  useEffect(() => {
    const source = detailData?.data || record;
    form.setFieldsValue({
      name: source.name,
      code: source.code,
      phone: source.phone ?? undefined,
      email: source.email ?? undefined,
      city: source.city ?? undefined,
      address: source.address,
      manager_id: source.manager_id ?? undefined,
      invoice_prefix: source.invoice_prefix ?? undefined,
      tax_number: source.tax_number ?? undefined,
      receipt_footer: source.receipt_footer ?? undefined,
      is_main_branch: source.is_main_branch,
      is_active: source.is_active,
    });
  }, [detailData, record, form]);

  const onFinish = async (values: ICreateBranch) => {
    const payload: IUpdateBranch = {
      name: values.name.trim(),
      code: values.code.trim().toUpperCase(),
      address: values.address.trim(),
      phone: values.phone?.trim() || null,
      email: values.email?.trim() || null,
      city: values.city?.trim() || null,
      manager_id: values.manager_id ?? null,
      invoice_prefix: values.invoice_prefix?.trim()
        ? values.invoice_prefix.trim().toUpperCase()
        : null,
      tax_number: values.tax_number?.trim() || null,
      receipt_footer: values.receipt_footer?.trim() || null,
      is_main_branch: Boolean(values.is_main_branch),
      is_active: Boolean(values.is_active),
    };

    await updateBranch({ id: record.id, body: payload });
  };

  return (
    <Card size='small' className='modal-container'>
      <Spin spinning={isFetching}>
        <BranchInputs
          form={form}
          onFinish={onFinish}
          loading={isLoading}
          editMode
        />
      </Spin>
    </Card>
  );
};

export default UpdateBranch;
