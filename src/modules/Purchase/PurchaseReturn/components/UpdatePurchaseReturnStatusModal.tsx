import { Alert, Card, Form, Row, Spin } from 'antd';
import { useEffect } from 'react';
import FromSubmit from '../../../../common/Button/FromSubmit';
import {
  FormInputSelect,
  FormInputTextArea,
} from '../../../../common/Form/FormIInput';
import { sanitizeObjectValue } from '../../../../common/utils/sanitizeObjectValue';
import {
  useGetSinglePurchaseReturnQuery,
  useUpdatePurchaseReturnStatusMutation,
} from '../api/purchaseReturnEndpoints';
import type {
  IPurchaseReturnList,
  IUpdatePurchaseReturnStatus,
} from '../types/purchaseReturnTypes';

type Props = {
  record: IPurchaseReturnList;
};

const UpdatePurchaseReturnStatusModal = ({ record }: Props) => {
  const [form] = Form.useForm<IUpdatePurchaseReturnStatus>();
  const { data: detailRes, isLoading: isFetchingDetail } =
    useGetSinglePurchaseReturnQuery(record.id);
  const [updateStatus, { isLoading }] = useUpdatePurchaseReturnStatusMutation();

  const detail = detailRes?.data;
  const currentStatus = detail?.status || record.status;
  const isCancelled = currentStatus === 'CANCELLED';

  useEffect(() => {
    if (detail) {
      form.setFieldsValue({
        status: detail.status,
        reason: detail.reason,
      });
    }
  }, [detail, form]);

  const onFinish = (values: IUpdatePurchaseReturnStatus) => {
    const sanitized = sanitizeObjectValue(values) as IUpdatePurchaseReturnStatus;
    updateStatus({ id: record.id, body: sanitized });
  };

  if (isFetchingDetail) {
    return (
      <div style={{ textAlign: 'center', padding: '32px 0' }}>
        <Spin />
      </div>
    );
  }

  return (
    <Card size='small' className='modal-container'>
      {isCancelled && (
        <Alert
          type='warning'
          showIcon
          message='Cancelled purchase returns cannot be modified.'
          style={{ marginBottom: 12 }}
        />
      )}
      <Form<IUpdatePurchaseReturnStatus>
        form={form}
        onFinish={onFinish}
        layout='vertical'
        initialValues={{
          status: currentStatus,
          reason: detail?.reason ?? record.reason,
        }}
      >
        <Row gutter={[12, 12]}>
          <FormInputSelect
            name='status'
            label='Return Status'
            placeholder='Select status'
            required
            disabled={isCancelled}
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
            disabled={isCancelled}
            xs={24}
            sm={24}
            md={24}
            lg={24}
          />
        </Row>
        {!isCancelled && (
          <Row>
            <FromSubmit text='Update Status' loading={isLoading} />
          </Row>
        )}
      </Form>
    </Card>
  );
};

export default UpdatePurchaseReturnStatusModal;
