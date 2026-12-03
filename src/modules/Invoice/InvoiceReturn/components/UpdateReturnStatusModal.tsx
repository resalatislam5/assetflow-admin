import { Alert, Card, Form, Row } from 'antd';
import FromSubmit from '../../../../common/Button/FromSubmit';
import {
  FormInputNumber,
  FormInputSelect,
  FormInputTextArea,
} from '../../../../common/Form/FormIInput';
import { sanitizeObjectValue } from '../../../../common/utils/sanitizeObjectValue';
import { useUpdateReturnStatusMutation } from '../api/invoiceReturnEndpoints';
import type {
  IInvoiceReturn,
  IUpdateReturnStatus,
  ReturnStatus,
} from '../types/invoiceReturnTypes';

type Props = {
  record: IInvoiceReturn;
};

const ALLOWED_STATUS_OPTIONS: Record<
  ReturnStatus,
  { label: string; value: ReturnStatus }[]
> = {
  PENDING: [
    { label: 'PENDING', value: 'PENDING' },
    { label: 'APPROVED', value: 'APPROVED' },
    { label: 'COMPLETED', value: 'COMPLETED' },
    { label: 'REJECTED', value: 'REJECTED' },
  ],
  APPROVED: [
    { label: 'APPROVED', value: 'APPROVED' },
    { label: 'COMPLETED', value: 'COMPLETED' },
    { label: 'REJECTED', value: 'REJECTED' },
  ],
  COMPLETED: [{ label: 'COMPLETED', value: 'COMPLETED' }],
  REJECTED: [{ label: 'REJECTED', value: 'REJECTED' }],
};

const UpdateReturnStatusModal = ({ record }: Props) => {
  const [form] = Form.useForm<IUpdateReturnStatus>();
  const [updateReturnStatus, { isLoading }] = useUpdateReturnStatusMutation();

  const isCompletedOrRejected =
    record.status === 'COMPLETED' || record.status === 'REJECTED';

  const onFinish = async (values: IUpdateReturnStatus) => {
    const sanitized = sanitizeObjectValue(values) as IUpdateReturnStatus;
    await updateReturnStatus({ id: record.id, body: sanitized });
  };

  return (
    <Card size='small' className='modal-container'>
      {isCompletedOrRejected && (
        <Alert
          type='info'
          showIcon
          style={{ marginBottom: 12 }}
          message={
            record.status === 'COMPLETED'
              ? 'This return is already COMPLETED. Stock and accounting ledgers have been posted; only refund status or notes can be updated.'
              : 'This return is REJECTED and cannot be reopened.'
          }
        />
      )}

      <Form
        form={form}
        onFinish={onFinish}
        layout='vertical'
        initialValues={{
          status: record.status,
          refund_status: record.refund_status,
          refund_amount: record.refund_amount,
          notes: record.notes,
        }}
      >
        <Row gutter={[12, 12]}>
          <FormInputSelect
            name='status'
            label='Return Status'
            placeholder='Select status'
            required
            lg={12}
            disabled={isCompletedOrRejected}
            options={
              ALLOWED_STATUS_OPTIONS[record.status] || [
                { label: record.status, value: record.status },
              ]
            }
          />

          <FormInputSelect
            name='refund_status'
            label='Refund Status'
            placeholder='Select refund status'
            required={false}
            lg={12}
            disabled={record.status === 'REJECTED'}
            options={[
              { label: 'PENDING', value: 'PENDING' },
              { label: 'COMPLETED', value: 'COMPLETED' },
              { label: 'REJECTED', value: 'REJECTED' },
            ]}
          />

          <FormInputNumber
            name='refund_amount'
            label='Refund Amount (BDT)'
            placeholder='Enter amount to refund'
            required={false}
            lg={24}
            min={0}
            precision={2}
            disabled={isCompletedOrRejected}
          />

          <FormInputTextArea
            name='notes'
            label='Admin Notes / Instructions'
            placeholder='Reason for rejection or processing details'
            required={false}
            lg={24}
            rows={2}
            rules={[
              {
                max: 1000,
                message: 'Notes cannot exceed 1000 characters',
              },
            ]}
          />
        </Row>

        <FromSubmit text='Update Return Status' loading={isLoading} />
      </Form>
    </Card>
  );
};

export default UpdateReturnStatusModal;
