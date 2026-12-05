import { Card, Form } from 'antd';
import dayjs from 'dayjs';
import { useEffect } from 'react';
import { useCreateSupplierPaymentMutation } from '../api/supplierPaymentEndpoints';
import { sanitizeFormData } from '../../../../common/utils/sanitizeFormData';
import { useActiveLocation } from '../../../../common/hooks/useActiveLocation';
import SupplierPaymentInputs from './SupplierPaymentInputs';
import type { ICreateSupplierPayment } from '../types/supplierPaymentTypes';

type Props = {
  supplierId?: number | string;
  purchaseId?: number | string;
  amount?: number;
};

const CreateSupplierPayment = ({ supplierId, purchaseId, amount }: Props) => {
  const [form] = Form.useForm<ICreateSupplierPayment>();
  const { isBranch, selectedBranchId } = useActiveLocation();
  const [createPayment, { isLoading }] = useCreateSupplierPaymentMutation();

  useEffect(() => {
    if (selectedBranchId) {
      form.setFieldValue('branch_id', selectedBranchId);
    }
  }, [selectedBranchId, form]);

  const onFinish = (values: ICreateSupplierPayment) => {
    const rawPayload: Record<string, unknown> = {
      ...values,
      branch_id:
        isBranch && selectedBranchId
          ? selectedBranchId
          : values.branch_id
            ? Number(values.branch_id)
            : undefined,
      amount: Number(values.amount),
      payment_date: values.payment_date
        ? dayjs(values.payment_date).format('YYYY-MM-DD')
        : undefined,
    };

    const formData = sanitizeFormData(rawPayload, { fileKeys: ['image'] });

    createPayment(formData)
      .unwrap()
      .then(() => {
        form.resetFields();
      })
      .catch(() => {});
  };

  return (
    <Card size='small' className='modal-container'>
      <SupplierPaymentInputs
        form={form}
        onFinish={onFinish}
        loading={isLoading}
        initialSupplierId={supplierId}
        initialPurchaseId={purchaseId}
        initialAmount={amount}
      />
    </Card>
  );
};

export default CreateSupplierPayment;
