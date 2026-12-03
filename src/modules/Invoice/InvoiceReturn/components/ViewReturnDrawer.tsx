import { DollarOutlined } from '@ant-design/icons';
import {
  Button,
  Card,
  Descriptions,
  Divider,
  Space,
  Spin,
  Table,
  Tag,
} from 'antd';
import { openModal } from '../../../../app/features/modalSlice';
import { useAppDispatch } from '../../../../app/hooks/hooks';
import useCheckPermission from '../../../../common/hooks/useCheckPermission';
import { dateAndTimeFormat } from '../../../../common/utils/helper.function';
import CreateCustomerRefund from '../../CustomerRefund/components/CreateCustomerRefund';
import { useGetSingleOrderReturnQuery } from '../api/invoiceReturnEndpoints';
import PrintReturnCreditNote from './PrintReturnCreditNote';
import type {
  IInvoiceReturnItem,
  ReturnReason,
  ReturnStatus,
} from '../types/invoiceReturnTypes';

type Props = {
  id: number | string;
};

const ViewReturnDrawer = ({ id }: Props) => {
  const dispatch = useAppDispatch();
  const { can_create: canCreateRefund } = useCheckPermission('CUSTOMER_REFUND');
  const { data, isLoading } = useGetSingleOrderReturnQuery(id);
  const record = data?.data;

  if (isLoading) {
    return (
      <div style={{ textAlign: 'center', padding: '40px 0' }}>
        <Spin size='large' />
      </div>
    );
  }

  if (!record) {
    return <div>Return details not found</div>;
  }

  const getReturnStatusTag = (status: ReturnStatus) => {
    switch (status) {
      case 'PENDING':
        return <Tag color='orange'>PENDING</Tag>;
      case 'APPROVED':
        return <Tag color='blue'>APPROVED</Tag>;
      case 'COMPLETED':
        return <Tag color='green'>COMPLETED</Tag>;
      case 'REJECTED':
        return <Tag color='red'>REJECTED</Tag>;
      default:
        return <Tag>{status}</Tag>;
    }
  };

  const getReasonLabel = (reason: ReturnReason) => {
    switch (reason) {
      case 'DEFECTIVE':
        return 'Defective / Faulty Item';
      case 'WRONG_ITEM':
        return 'Wrong Item Delivered';
      case 'EXCHANGE':
        return 'Exchange Request';
      case 'CUSTOMER_RETURN':
        return 'Customer Return';
      case 'OTHER':
      default:
        return 'Other';
    }
  };

  const canIssueRefund =
    canCreateRefund &&
    (record.status === 'APPROVED' || record.status === 'COMPLETED') &&
    record.refund_status !== 'COMPLETED';

  return (
    <Card size='small' className='modal-container'>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 8,
          marginBottom: 12,
        }}
      >
        <PrintReturnCreditNote record={record} />
        {canIssueRefund && (
          <Button
            type='primary'
            icon={<DollarOutlined />}
            onClick={() =>
              dispatch(
                openModal({
                  title: `Issue Refund — ${record.return_number}`,
                  content: (
                    <CreateCustomerRefund
                      defaultCustomerId={record.customer_id}
                      defaultOrderId={record.invoice_id}
                      defaultReturnId={record.id}
                      defaultAmount={Number(record.refund_amount || 0)}
                    />
                  ),
                  open: true,
                  width: 1000,
                }),
              )
            }
          >
            Issue Refund
          </Button>
        )}
      </div>

      <Descriptions
        bordered
        size='small'
        column={{ xs: 1, sm: 2 }}
        style={{ marginBottom: 16 }}
      >
        <Descriptions.Item label='Return Number'>
          <Tag color='purple'>{record.return_number}</Tag>
        </Descriptions.Item>
        <Descriptions.Item label='Invoice Number'>
          <strong>{record.invoice_number || '—'}</strong>
        </Descriptions.Item>
        <Descriptions.Item label='Branch'>
          <strong>{record.branch_name || 'Central / Default'}</strong>
        </Descriptions.Item>
        <Descriptions.Item label='Warehouse'>
          <strong>{record.warehouse_name || 'Central Warehouse'}</strong>
        </Descriptions.Item>
        <Descriptions.Item label='Customer Name'>
          {record.customer_name || 'Guest Customer'}
        </Descriptions.Item>
        <Descriptions.Item label='Customer Phone'>
          {record.customer_phone || 'N/A'}
        </Descriptions.Item>
        <Descriptions.Item label='Return Status'>
          {getReturnStatusTag(record.status)}
        </Descriptions.Item>
        <Descriptions.Item label='Refund Status'>
          <Tag
            color={
              record.refund_status === 'COMPLETED'
                ? 'green'
                : record.refund_status === 'REJECTED'
                  ? 'red'
                  : 'orange'
            }
          >
            {record.refund_status}
          </Tag>
        </Descriptions.Item>
        <Descriptions.Item label='Refund Amount'>
          <strong style={{ color: '#0958d9' }}>
            ৳{Number(record.refund_amount || 0).toLocaleString()}
          </strong>
        </Descriptions.Item>
        <Descriptions.Item label='Return Reason'>
          <Tag color='magenta'>{getReasonLabel(record.return_reason)}</Tag>
        </Descriptions.Item>
        <Descriptions.Item label='Return Date'>
          {record.return_date
            ? dateAndTimeFormat(record.return_date, 'DD MMM YYYY')
            : dateAndTimeFormat(record.created_at, 'DD MMM YYYY')}
        </Descriptions.Item>
        <Descriptions.Item label='Processed By'>
          {record.processed_by_name || 'Pending assignment'}
        </Descriptions.Item>
        <Descriptions.Item label='Date Created'>
          {dateAndTimeFormat(record.created_at)}
        </Descriptions.Item>
        <Descriptions.Item label='Notes'>
          {record.notes || 'None'}
        </Descriptions.Item>
      </Descriptions>

      <Divider style={{ margin: '16px 0 12px' }}>Returned Items</Divider>

      <Table<IInvoiceReturnItem>
        dataSource={record.items || []}
        rowKey='id'
        size='small'
        pagination={false}
        bordered
        scroll={{ x: 760 }}
        columns={[
          {
            title: 'Product Title',
            dataIndex: 'product_title',
            key: 'product_title',
            render: (title: string, item) => (
              <div>
                <strong>{title}</strong>
                {item.variant_name && (
                  <Tag color='blue' style={{ marginLeft: 6 }}>
                    {item.variant_name}
                  </Tag>
                )}
              </div>
            ),
          },
          {
            title: 'SKU',
            dataIndex: 'sku',
            key: 'sku',
            width: 120,
            render: (sku: string) => <Tag color='purple'>{sku}</Tag>,
          },
          {
            title: 'Condition',
            dataIndex: 'item_condition',
            key: 'item_condition',
            width: 100,
            align: 'center',
            render: (cond?: string) => (
              <Tag color={cond === 'DAMAGED' ? 'red' : 'green'}>
                {cond || 'GOOD'}
              </Tag>
            ),
          },
          {
            title: 'Returned Qty',
            dataIndex: 'quantity',
            key: 'quantity',
            width: 130,
            align: 'center',
            render: (qty: number, item) => (
              <div>
                <Tag color='red'>
                  {qty} {item.unit_name || ''}
                </Tag>
                {Number(item.conversion_factor || 1) !== 1 &&
                  item.base_quantity !== undefined && (
                    <div style={{ fontSize: 11, color: '#64748b' }}>
                      Base: {item.base_quantity}
                    </div>
                  )}
              </div>
            ),
          },
          {
            title: 'Batch / Serials',
            key: 'tracking',
            width: 160,
            render: (_, item) => {
              const hasSerials =
                item.serial_numbers && item.serial_numbers.length > 0;
              if (!item.batch_number && !hasSerials) {
                return <span style={{ color: '#999' }}>-</span>;
              }
              return (
                <Space direction='vertical' size={2}>
                  {item.batch_number && (
                    <Tag color='cyan'>{item.batch_number}</Tag>
                  )}
                  {hasSerials && (
                    <Space wrap size={[4, 4]}>
                      {item.serial_numbers?.map((sn) => (
                        <Tag key={sn}>{sn}</Tag>
                      ))}
                    </Space>
                  )}
                </Space>
              );
            },
          },
          {
            title: 'Unit Price',
            dataIndex: 'unit_price',
            key: 'unit_price',
            width: 100,
            align: 'right',
            render: (price: number) => `৳${Number(price || 0).toLocaleString()}`,
          },
          {
            title: 'Refund Amount',
            dataIndex: 'refund_amount',
            key: 'refund_amount',
            width: 120,
            align: 'right',
            render: (amt: number) => (
              <strong style={{ color: '#0958d9' }}>
                ৳{Number(amt || 0).toLocaleString()}
              </strong>
            ),
          },
          {
            title: 'Specific Reason',
            dataIndex: 'reason',
            key: 'reason',
            render: (reason) =>
              reason || <span style={{ color: '#999' }}>-</span>,
          },
        ]}
      />
    </Card>
  );
};

export default ViewReturnDrawer;
