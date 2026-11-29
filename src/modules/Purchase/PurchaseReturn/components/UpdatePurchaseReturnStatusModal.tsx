import { Card, Form, Row, message } from 'antd';
import { useAppDispatch } from '../../../../app/hooks/hooks';
import { closeModal } from '../../../../app/features/modalSlice';
import FromSubmit from '../../../../common/Button/FromSubmit';
import {
  FormInputSelect,
  FormInputTextArea,
} from '../../../../common/Form/FormIInput';
import { sanitizeObjectValue } from '../../../../common/utils/sanitizeObjectValue';
import { useUpdatePurchaseReturnStatusMutation } from '../api/purchaseReturnEndpoints';
import type {
  IPurchaseReturnList,
  IUpdatePurchaseReturnStatus,
} from '../types/purchaseReturnTypes';

type Props = {
  record: IPurchaseReturnList;
};

const UpdatePurchaseReturnStatusModal = ({ record }: Props) => {
  const [form] = Form.useForm<IUpdatePurchaseReturnStatus>();
  const dispatch = useAppDispatch();
  const [updateStatus, { isLoading }] = useUpdatePurchaseReturnStatusMutation();

  const onFinish = (values: IUpdatePurchaseReturnStatus) => {
    const sanitized = sanitizeObjectValue(values) as IUpdatePurchaseReturnStatus;
    updateStatus({ id: record.id, body: sanitized })
      .unwrap()
      .then(() => {
        message.success('Purchase return status updated successfully');
        dispatch(closeModal());
      });
  };

  return (
    <Card size='small' className='modal-container'>
      <Form<IUpdatePurchaseReturnStatus>
        form={form}
        onFinish={onFinish}
        layout='vertical'
        initialValues={{
          status: record.status,
          reason: record.reason,
        }}
      >
        <Row gutter={[12, 12]}>
          <FormInputSelect
            name='status'
            label='Return Status'
            placeholder='Select status'
            required
            xs={24}
            sm={24}
            md={24}
            lg={24}
            options={[
              { label: 'Completed', value: 'COMPLETED' },
              { label: 'Approved', value: 'APPROVED' },
              { label: 'Pending', value: 'PENDING' },
              { label: 'Cancelled', value: 'CANCELLED' },
            ]}
          />
          <FormInputTextArea
            name='reason'
            label='Reason / Notes'
            placeholder='Enter reason or notes'
            rows={3}
            xs={24}
            sm={24}
            md={24}
            lg={24}
          />
        </Row>
        <Row>
          <FromSubmit text='Update Status' loading={isLoading} />
        </Row>
      </Form>
    </Card>
  );
};

export default UpdatePurchaseReturnStatusModal;
