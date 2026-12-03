import {
  Card,
  Descriptions,
  Divider,
  Space,
  Spin,
  Table,
  Tag,
  Typography,
  theme,
} from 'antd';
import type { TableColumnsType } from 'antd';
import { dateAndTimeFormat } from '../../../../common/utils/helper.function';
import { CustomImage } from '../../../../common/components/Image';
import { useGetSingleMoneyReceiptQuery } from '../api/moneyReceiptEndpoints';
import type {
  IMoneyReceiptAllocation,
  IMoneyReceiptList,
  IViewMoneyReceipt,
  MoneyReceiptStatus,
} from '../types/moneyReceiptTypes';
import PrintMoneyReceipt from './PrintMoneyReceipt';

const { Title, Text } = Typography;

type Props = {
  id?: number | string;
  record?: IMoneyReceiptList;
};

const ViewMoneyReceipt = ({ id, record }: Props) => {
  const { token } = theme.useToken();
  const receiptId = id || record?.id;
  const { data, isLoading } = useGetSingleMoneyReceiptQuery(receiptId || '', {
    skip: !receiptId,
  });

  const receipt: IViewMoneyReceipt | undefined =
    data?.data || (record as IViewMoneyReceipt | undefined);

  if (isLoading && !receipt) {
    return (
      <div style={{ textAlign: 'center', padding: '40px 0' }}>
        <Spin size='large' />
      </div>
    );
  }

  if (!receipt) {
    return (
      <Card style={{ textAlign: 'center', padding: '20px' }}>
        <Text type='secondary'>Money receipt not found</Text>
      </Card>
    );
  }

  const getPaymentStatusTag = (status?: string) => {
    switch (status) {
      case 'PAID':
        return <Tag color='success'>PAID</Tag>;
      case 'PARTIALLY_PAID':
        return <Tag color='warning'>PARTIALLY PAID</Tag>;
      default:
        return <Tag color='error'>{status || 'UNPAID'}</Tag>;
    }
  };

  const getReceiptStatusTag = (status?: MoneyReceiptStatus) => {
    switch (status) {
      case 'CLEARED':
        return <Tag color='success'>CLEARED</Tag>;
      case 'PENDING_CLEARANCE':
        return <Tag color='warning'>PENDING CLEARANCE</Tag>;
      case 'BOUNCED':
        return <Tag color='error'>BOUNCED</Tag>;
      default:
        return <Tag>{status || 'CLEARED'}</Tag>;
    }
  };

  const allocationColumns: TableColumnsType<IMoneyReceiptAllocation> = [
    {
      title: 'Invoice #',
      dataIndex: 'invoice_number',
      key: 'invoice_number',
      render: (val: string) => <Text strong>{val}</Text>,
    },
    {
      title: 'Invoice Total',
      dataIndex: 'invoice_grand_total',
      key: 'invoice_grand_total',
      align: 'right',
      render: (val: number) => `৳${Number(val || 0).toLocaleString()}`,
    },
    {
      title: 'Paid Total',
      dataIndex: 'invoice_paid_amount',
      key: 'invoice_paid_amount',
      align: 'right',
      render: (val: number) => `৳${Number(val || 0).toLocaleString()}`,
    },
    {
      title: 'Remaining Due',
      dataIndex: 'invoice_due_amount',
      key: 'invoice_due_amount',
      align: 'right',
      render: (val: number) => `৳${Number(val || 0).toLocaleString()}`,
    },
    {
      title: 'Allocated',
      dataIndex: 'allocated_amount',
      key: 'allocated_amount',
      align: 'right',
      render: (val: number) => (
        <Text strong style={{ color: token.colorSuccess }}>
          ৳{Number(val || 0).toLocaleString()}
        </Text>
      ),
    },
  ];

  return (
    <Card size='small' className='modal-container'>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div>
          <Title level={4} style={{ margin: 0, color: token.colorPrimary }}>
            Money Receipt: {receipt.receipt_number}
          </Title>
          <Text type='secondary' style={{ fontSize: 12 }}>
            Date: {dateAndTimeFormat(receipt.payment_date, 'DD MMM YYYY') || '—'}
          </Text>
        </div>
        <Space wrap>
          <Tag color='blue'>{receipt.receipt_mode}</Tag>
          {getReceiptStatusTag(receipt.status)}
          <Tag color='green'>{receipt.payment_type}</Tag>
          <PrintMoneyReceipt receipt={receipt} compact />
        </Space>
      </div>

      <Divider style={{ margin: '12px 0' }} />

      <Descriptions bordered size='small' column={{ xs: 1, sm: 2 }}>
        <Descriptions.Item label='Invoice Number'>
          <Text strong style={{ color: token.colorPrimary }}>
            {receipt.invoice_number ||
              receipt.order_number ||
              (receipt.receipt_mode === 'ADVANCE'
                ? 'Customer Advance'
                : 'Multiple Invoices')}
          </Text>
        </Descriptions.Item>
        <Descriptions.Item label='Invoice Payment Status'>
          {receipt.invoice_id
            ? getPaymentStatusTag(receipt.order_payment_status)
            : '—'}
        </Descriptions.Item>

        {receipt.invoice_id && (
          <>
            <Descriptions.Item label='Invoice Grand Total'>
              ৳{Number(receipt.order_grand_total || 0).toLocaleString()}
            </Descriptions.Item>
            <Descriptions.Item label='Invoice Paid / Due'>
              ৳{Number(receipt.order_paid_amount || 0).toLocaleString()} / ৳
              {Number(receipt.order_due_amount || 0).toLocaleString()}
            </Descriptions.Item>
          </>
        )}

        <Descriptions.Item label='Branch'>
          <Text strong>{receipt.branch_name || 'Central / Default'}</Text>
        </Descriptions.Item>
        <Descriptions.Item label='Deposit Account'>
          {receipt.account_name}{' '}
          {receipt.account_type ? `(${receipt.account_type})` : ''}
        </Descriptions.Item>

        <Descriptions.Item label='Customer Name'>
          <Text strong>{receipt.customer_name || 'Guest Customer'}</Text>
          {receipt.customer_code ? ` (${receipt.customer_code})` : ''}
        </Descriptions.Item>
        <Descriptions.Item label='Customer Contact'>
          {receipt.customer_phone || '—'}
          {receipt.customer_phone && receipt.customer_email ? ' • ' : ''}
          {receipt.customer_email || ''}
        </Descriptions.Item>

        <Descriptions.Item label='Account Number'>
          {receipt.account_number || '—'}
        </Descriptions.Item>
        <Descriptions.Item label='Total Received'>
          <Text strong style={{ fontSize: 14, color: token.colorPrimary }}>
            ৳{Number(receipt.amount || 0).toLocaleString()}
          </Text>
        </Descriptions.Item>

        <Descriptions.Item label='Service / Gateway Fee'>
          {Number(receipt.charge_amount) > 0 ? (
            <Text style={{ color: token.colorError }}>
              -৳{Number(receipt.charge_amount).toLocaleString()} (
              {receipt.charge_type === 'PERCENTAGE'
                ? `${receipt.charge_rate}%`
                : 'FIXED'}
              )
            </Text>
          ) : (
            '৳0.00'
          )}
        </Descriptions.Item>
        <Descriptions.Item label='Net Deposited'>
          <Text strong style={{ fontSize: 16, color: token.colorSuccess }}>
            ৳{Number(receipt.net_amount || 0).toLocaleString()}
          </Text>
        </Descriptions.Item>

        {receipt.payment_type === 'CHEQUE' && (
          <>
            <Descriptions.Item label='Cheque Number'>
              {receipt.cheque_number || '—'}
            </Descriptions.Item>
            <Descriptions.Item label='Cheque Bank / Date'>
              {receipt.cheque_bank_name || '—'}
              {receipt.cheque_date
                ? ` (${dateAndTimeFormat(receipt.cheque_date, 'DD MMM YYYY')})`
                : ''}
            </Descriptions.Item>
          </>
        )}

        {receipt.cleared_at && (
          <>
            <Descriptions.Item label='Cleared At'>
              {dateAndTimeFormat(receipt.cleared_at, 'DD MMM YYYY, hh:mm A')}
            </Descriptions.Item>
            <Descriptions.Item label='Cleared By'>
              {receipt.cleared_by_name || 'System'}
            </Descriptions.Item>
          </>
        )}

        {receipt.bounce_reason && (
          <Descriptions.Item label='Bounce Reason' span={2}>
            <Text type='danger'>{receipt.bounce_reason}</Text>
          </Descriptions.Item>
        )}

        <Descriptions.Item label='Reference / Trx ID' span={2}>
          {receipt.reference || '—'}
        </Descriptions.Item>

        <Descriptions.Item label='Notes' span={2}>
          {receipt.notes || '—'}
        </Descriptions.Item>

        {receipt.image && (
          <Descriptions.Item label='Receipt Attachment' span={2}>
            <CustomImage src={receipt.image} width={120} />
          </Descriptions.Item>
        )}

        <Descriptions.Item label='Recorded By'>
          {receipt.created_by_name || 'System'}
        </Descriptions.Item>
        <Descriptions.Item label='Created At'>
          {dateAndTimeFormat(receipt.created_at, 'DD MMM YYYY, hh:mm A') || '—'}
        </Descriptions.Item>
      </Descriptions>

      {receipt.allocations && receipt.allocations.length > 0 && (
        <>
          <Divider style={{ margin: '14px 0 8px' }} />
          <Text strong style={{ display: 'block', marginBottom: 8 }}>
            Invoice Allocations
          </Text>
          <Table<IMoneyReceiptAllocation>
            size='small'
            bordered
            pagination={false}
            rowKey='id'
            dataSource={receipt.allocations}
            columns={allocationColumns}
          />
        </>
      )}
    </Card>
  );
};

export default ViewMoneyReceipt;
