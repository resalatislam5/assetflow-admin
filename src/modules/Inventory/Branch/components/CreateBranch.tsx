import { Card, Form } from 'antd';
import { useCreateBranchMutation } from '../api/branchEndpoints';
import type { ICreateBranch } from '../types/branchTypes';
import BranchInputs from './BranchInputs';

const CreateBranch = () => {
  const [form] = Form.useForm<ICreateBranch>();
  const [createBranch, { isLoading }] = useCreateBranchMutation();

  const onFinish = async (values: ICreateBranch) => {
    const payload: ICreateBranch = {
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
    };

    const res = await createBranch(payload);
    if ('data' in res && res.data?.success) {
      form.resetFields();
    }
  };

  return (
    <Card size='small' className='modal-container'>
      <BranchInputs form={form} onFinish={onFinish} loading={isLoading} />
    </Card>
  );
};

export default CreateBranch;
