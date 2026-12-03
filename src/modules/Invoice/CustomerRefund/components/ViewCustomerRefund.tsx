import { CheckOutlined, CloseOutlined } from '@ant-design/icons';
import {
  Button,
  Descriptions,
  Divider,
  Popconfirm,
  Space,
  Spin,
  Tag,
  Typography,
} from 'antd';
import { CustomImage } from '../../../../common/components/Image';
import useCheckPermission from '../../../../common/hooks/useCheckPermission';
import {
  useGetSingleCustomerRefundQuery,
  useUpdateCustomerRefundStatusMutation,
} from '../api/customerRefundEndpoints';
import type {
  CustomerRefundStatus,
  ICustomerRefundDetail,
  ICustomerRefundListItem,
} from '../types/customerRefundTypes';
import PrintRefundVoucher from './PrintRefundVoucher';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

type Props = {
  id?: number | string;
  record?: ICustomerRefundListItem;
};

const getStatusColor = (status: CustomerRefundStatus) => {
  if (status === 'COMPLETED') return 'green';
  if (status === 'REJECTED') return 'red';
  return 'orange';
};

const ViewCustomerRefund = ({ id, record }: Props) => {
  const refundId = id || record?.id;
  const { can_update } = useCheckPermission('CUSTOMER_REFUND');
  const { data, isLoading } = useGetSingleCustomerRefundQuery(refundId || '', {
    skip: !refundId,
  });
  const [updateStatus, { isLoading: isUpdating }] =
    useUpdateCustomerRefundStatusMutation();

  const detail = data?.data;
  const refund: Partial<ICustomerRefundDetail> | undefined = detail || record;

  if (isLoading && !refund) {
    return (
      <div style={{ textAlign: 'center', padding: 32 }}>
        <Spin />
      </div>
    );
  }

  if (!refund) {
    return <Text type='secondary'>No refund details found.</Text>;
  }

  const handleStatusUpdate = async (status: 'COMPLETED' | 'REJECTED') => {
    if (!refundId) return;
    await updateStatus({ id: refundId, status });
  };

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 8,
          marginBottom: 16,
        }}
      >
        <div>
          <Title level={4} style={{ margin: 0 }}>
            {refund.refund_number}
          </Title>
          <Text type='secondary'>
            {refund.refund_date
              ? dayjs(refund.refund_date).format('DD MMM YYYY')
              : '—'}
          </Text>
        </div>
        <Space wrap>
          {refund.status && (
            <Tag color={getStatusColor(refund.status)}>{refund.status}</Tag>
          )}
          {detail && <PrintRefundVoucher record={detail} compact />}
          {can_update && refund.status === 'PENDING' && (
            <>
              <Popconfirm
                title='Approve Customer Refund'
                description='This will post the refund to customer and accounting ledgers. Continue?'
                onConfirm={() => handleStatusUpdate('COMPLETED')}
                okText='Approve'
              >
                <Button
                  type='primary'
                  size='small'
                  icon={<CheckOutlined />}
                  loading={isUpdating}
                >
                  Approve
                </Button>
              </Popconfirm>
              <Popconfirm
                title='Reject Customer Refund'
                description='Are you sure you want to reject this pending refund?'
                onConfirm={() => handleStatusUpdate('REJECTED')}
                okText='Reject'
                okButtonProps={{ danger: true }}
              >
                <Button
                  danger
                  size='small'
                  icon={<CloseOutlined />}
                  loading={isUpdating}
                >
                  Reject
                </Button>
              </Popconfirm>
            </>
          )}
        </Space>
      </div>

      <Descriptions bordered column={2} size='small'>
        <Descriptions.Item label='Customer Name'>
          {refund.customer_name || 'N/A'}
          {refund.customer_code ? ` (${refund.customer_code})` : ''}
        </Descriptions.Item>
        <Descriptions.Item label='Customer Phone'>
          {refund.customer_phone || 'N/A'}
        </Descriptions.Item>

        <Descriptions.Item label='Branch'>
          <Text strong>{refund.branch_name || 'Central / Default'}</Text>
        </Descriptions.Item>
        <Descriptions.Item label='Refunded From Account'>
          {refund.account_name}
          {refund.account_type ? ` (${refund.account_type})` : ''}
        </Descriptions.Item>

        <Descriptions.Item label='Invoice Number'>
          {refund.invoice_number || 'Direct Advance'}
        </Descriptions.Item>
        <Descriptions.Item label='Return Number'>
          {refund.return_number || 'N/A'}
        </Descriptions.Item>

        {refund.invoice_id && (
          <>
            <Descriptions.Item label='Invoice Total / Paid'>
              ৳{Number(refund.order_grand_total || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              {' / '}
              ৳{Number(refund.order_paid_amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </Descriptions.Item>
            <Descriptions.Item label='Invoice Status'>
              <Tag>{refund.order_status || 'N/A'}</Tag>
            </Descriptions.Item>
          </>
        )}

        <Descriptions.Item label='Payment Method'>
          <Tag color='blue'>{refund.payment_type}</Tag>
        </Descriptions.Item>
        <Descriptions.Item label='Refund Reason'>
          <Tag color='purple'>{refund.refund_reason}</Tag>
        </Descriptions.Item>

        <Descriptions.Item label='Customer Account / Phone'>
          {refund.customer_account_details || 'N/A'}
        </Descriptions.Item>
        <Descriptions.Item label='Transaction ID / Reference'>
          {refund.reference || 'N/A'}
        </Descriptions.Item>

        <Descriptions.Item label='Processed By'>
          {refund.created_by_name || 'System'}
        </Descriptions.Item>
        <Descriptions.Item label='Refund Date'>
          {refund.refund_date
            ? dayjs(refund.refund_date).format('DD MMM YYYY')
            : 'N/A'}
        </Descriptions.Item>

        <Descriptions.Item label='Refund Amount' span={2}>
          <Text strong style={{ fontSize: 16, color: '#52c41a' }}>
            ৳ {Number(refund.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </Text>
        </Descriptions.Item>

        {(Number(refund.charge_amount || 0) > 0 || refund.charge_type) && (
          <Descriptions.Item label='Transfer Charge' span={2}>
            ৳ {Number(refund.charge_amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            {refund.charge_type
              ? ` (${refund.charge_type === 'PERCENTAGE' ? `${Number(refund.charge_rate || 0)}%` : 'FIXED'})`
              : ''}
          </Descriptions.Item>
        )}

        <Descriptions.Item label='Total Company Outflow' span={2}>
          <Text strong style={{ fontSize: 16, color: '#f5222d' }}>
            ৳ {Number(refund.net_amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </Text>
        </Descriptions.Item>

        {refund.notes && (
          <Descriptions.Item label='Notes' span={2}>
            {refund.notes}
          </Descriptions.Item>
        )}

        {refund.created_at && (
          <Descriptions.Item label='Created At'>
            {dayjs(refund.created_at).format('DD MMM YYYY hh:mm A')}
          </Descriptions.Item>
        )}
        {refund.updated_at && (
          <Descriptions.Item label='Updated At'>
            {dayjs(refund.updated_at).format('DD MMM YYYY hh:mm A')}
          </Descriptions.Item>
        )}

        {refund.image && (
          <Descriptions.Item label='Receipt / Slip' span={2}>
            <CustomImage src={refund.image} width={120} />
          </Descriptions.Item>
        )}
      </Descriptions>

      <Divider style={{ margin: '16px 0' }} />
    </div>
  );
};

export default ViewCustomerRefund;
