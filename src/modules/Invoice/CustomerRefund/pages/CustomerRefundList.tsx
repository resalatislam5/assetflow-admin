import {
  CheckOutlined,
  CloseOutlined,
  DownloadOutlined,
} from '@ant-design/icons';
import {
  Button,
  Card,
  Col,
  DatePicker,
  Popconfirm,
  Row,
  Select,
  Space,
  Statistic,
  Tag,
  Tooltip,
  Typography,
  theme,
} from 'antd';
import type { TableColumnsType } from 'antd';
import { useCallback, useMemo } from 'react';
import { useAppDispatch } from '../../../../app/hooks/hooks';
import { openModal } from '../../../../app/features/modalSlice';
import useCheckPermission from '../../../../common/hooks/useCheckPermission';
import { useActiveLocation } from '../../../../common/hooks/useActiveLocation';
import { useQueryParams } from '../../../../common/hooks/useQueryParams';
import ContainerLayout from '../../../../layout/components/ContainerLayout';
import AntTable from '../../../../common/Table/AntTable';
import ViewButton from '../../../../common/Button/ViewButton';
import DeleteButton from '../../../../common/Button/DeleteButton';
import {
  SelectAccount,
  SelectBranch,
  SelectCustomer,
  SelectOrder,
} from '../../../../common/SelectWithApi';
import { exportToExcel } from '../../../../common/utils/exportToExcel';
import {
  useDeleteCustomerRefundMutation,
  useGetCustomerRefundListQuery,
  useGetCustomerRefundSummaryQuery,
  useUpdateCustomerRefundStatusMutation,
} from '../api/customerRefundEndpoints';
import type {
  CustomerRefundPaymentType,
  CustomerRefundReason,
  CustomerRefundStatus,
  ICustomerRefundListItem,
  ICustomerRefundQuery,
} from '../types/customerRefundTypes';
import CreateCustomerRefund from '../components/CreateCustomerRefund';
import ViewCustomerRefund from '../components/ViewCustomerRefund';
import dayjs from 'dayjs';

const { Text } = Typography;
const { RangePicker } = DatePicker;

const getStatusColor = (status: CustomerRefundStatus) => {
  if (status === 'COMPLETED') return 'green';
  if (status === 'REJECTED') return 'red';
  return 'orange';
};

const CustomerRefundList = () => {
  const { token } = theme.useToken();
  const { can_create, can_update, can_delete } =
    useCheckPermission('CUSTOMER_REFUND');
  const { isAll } = useActiveLocation();
  const dispatch = useAppDispatch();
  const { query, setQuery } = useQueryParams<ICustomerRefundQuery>();

  const { data, isLoading, isFetching } = useGetCustomerRefundListQuery(query);
  const { data: summaryData, isLoading: isSummaryLoading } =
    useGetCustomerRefundSummaryQuery({
      branch_id: query.branch_id,
      from_date: query.from_date,
      to_date: query.to_date,
    });
  const [deleteRefund] = useDeleteCustomerRefundMutation();
  const [updateStatus, { isLoading: isUpdatingStatus }] =
    useUpdateCustomerRefundStatusMutation();

  const summary = summaryData?.data;

  const handleDelete = useCallback(
    async (id: number | string) => {
      await deleteRefund(id);
    },
    [deleteRefund],
  );

  const handleStatusUpdate = useCallback(
    async (id: number | string, status: 'COMPLETED' | 'REJECTED') => {
      await updateStatus({ id, status });
    },
    [updateStatus],
  );

  const getPaymentTypeTag = (type: CustomerRefundPaymentType) => {
    switch (type) {
      case 'CASH':
        return <Tag color='green'>CASH</Tag>;
      case 'BANK':
        return <Tag color='blue'>BANK</Tag>;
      case 'MOBILE_BANKING':
        return <Tag color='purple'>MOBILE BANKING</Tag>;
      case 'CARD':
        return <Tag color='cyan'>CARD</Tag>;
      case 'CHEQUE':
        return <Tag color='orange'>CHEQUE</Tag>;
      case 'OTHER':
        return <Tag color='default'>OTHER</Tag>;
      default:
        return <Tag>{type}</Tag>;
    }
  };

  const getReasonTag = (reason: CustomerRefundReason) => {
    switch (reason) {
      case 'ORDER_CANCELLED':
        return <Tag color='red'>CANCELLED</Tag>;
      case 'ORDER_RETURN':
        return <Tag color='orange'>RETURN</Tag>;
      case 'OVERPAYMENT':
        return <Tag color='cyan'>OVERPAYMENT</Tag>;
      case 'PRODUCT_UNAVAILABLE':
        return <Tag color='volcano'>UNAVAILABLE</Tag>;
      default:
        return <Tag>{reason}</Tag>;
    }
  };

  const handleExport = () => {
    const rows = data?.data || [];
    exportToExcel(
      rows,
      `customer-refunds-${dayjs().format('YYYY-MM-DD')}`,
      [
        { title: 'Voucher #', dataIndex: 'refund_number' },
        {
          title: 'Refund Date',
          dataIndex: 'refund_date',
          render: (val: unknown) => dayjs(String(val)).format('DD MMM YYYY'),
        },
        { title: 'Customer', dataIndex: 'customer_name' },
        { title: 'Phone', dataIndex: 'customer_phone' },
        { title: 'Branch', dataIndex: 'branch_name' },
        { title: 'Invoice #', dataIndex: 'invoice_number' },
        { title: 'Return #', dataIndex: 'return_number' },
        { title: 'Account', dataIndex: 'account_name' },
        { title: 'Method', dataIndex: 'payment_type' },
        { title: 'Reason', dataIndex: 'refund_reason' },
        { title: 'Status', dataIndex: 'status' },
        { title: 'Amount', dataIndex: 'amount' },
        { title: 'Fee', dataIndex: 'charge_amount' },
        { title: 'Net Outflow', dataIndex: 'net_amount' },
        { title: 'Processed By', dataIndex: 'created_by_name' },
      ],
      {
        refund_number: 'Total',
        amount: rows.reduce((s, r) => s + Number(r.amount || 0), 0),
        charge_amount: rows.reduce(
          (s, r) => s + Number(r.charge_amount || 0),
          0,
        ),
        net_amount: rows.reduce((s, r) => s + Number(r.net_amount || 0), 0),
      },
      token.colorPrimary,
    );
  };

  const columns: TableColumnsType<ICustomerRefundListItem> = useMemo(
    () => [
      {
        title: 'Refund Voucher #',
        dataIndex: 'refund_number',
        key: 'refund_number',
        width: 160,
        render: (val: string, record: ICustomerRefundListItem) => (
          <Space direction='vertical' size={2}>
            <Text
              strong
              style={{ color: token.colorPrimary, cursor: 'pointer' }}
              onClick={() =>
                dispatch(
                  openModal({
                    title: `Refund Voucher: ${record.refund_number}`,
                    content: <ViewCustomerRefund record={record} />,
                    open: true,
                    width: 800,
                  }),
                )
              }
            >
              {val}
            </Text>
            <Text type='secondary' style={{ fontSize: 11 }}>
              {dayjs(record.refund_date).format('DD MMM YYYY')}
            </Text>
          </Space>
        ),
      },
      {
        title: 'Customer',
        key: 'customer',
        width: 180,
        render: (_, record) => (
          <Space direction='vertical' size={2}>
            <Text strong>{record.customer_name || 'N/A'}</Text>
            {record.customer_phone && (
              <Text type='secondary' style={{ fontSize: 12 }}>
                {record.customer_phone}
              </Text>
            )}
          </Space>
        ),
      },
      {
        title: 'Branch',
        dataIndex: 'branch_name',
        key: 'branch_name',
        width: 140,
        render: (name?: string) => name || '—',
      },
      {
        title: 'Invoice / Return',
        key: 'order_return',
        width: 150,
        render: (_, record) => (
          <Space direction='vertical' size={2}>
            {record.invoice_number ? (
              <Text style={{ fontSize: 12 }}>
                Invoice: <Text strong>{record.invoice_number}</Text>
              </Text>
            ) : (
              <Text type='secondary' style={{ fontSize: 12 }}>
                Direct Advance
              </Text>
            )}
            {record.return_number && (
              <Text type='secondary' style={{ fontSize: 11 }}>
                Ret: {record.return_number}
              </Text>
            )}
          </Space>
        ),
      },
      {
        title: 'Account & Method',
        key: 'account',
        width: 170,
        render: (_, record) => (
          <Space direction='vertical' size={2}>
            <Text>{record.account_name}</Text>
            {getPaymentTypeTag(record.payment_type)}
          </Space>
        ),
      },
      {
        title: 'Reason',
        dataIndex: 'refund_reason',
        key: 'refund_reason',
        width: 130,
        render: (reason: CustomerRefundReason) => getReasonTag(reason),
      },
      {
        title: 'Status',
        dataIndex: 'status',
        key: 'status',
        width: 110,
        render: (status: CustomerRefundStatus) => (
          <Tag color={getStatusColor(status)}>{status}</Tag>
        ),
      },
      {
        title: 'Amount',
        dataIndex: 'amount',
        key: 'amount',
        align: 'right',
        width: 130,
        render: (val: number, record: ICustomerRefundListItem) => (
          <Space
            direction='vertical'
            size={0}
            style={{ textAlign: 'right', width: '100%' }}
          >
            <Text strong style={{ color: '#52c41a' }}>
              ৳
              {Number(val || 0).toLocaleString('en-IN', {
                minimumFractionDigits: 2,
              })}
            </Text>
            {Number(record.charge_amount || 0) > 0 && (
              <Text type='secondary' style={{ fontSize: 11 }}>
                Fee: ৳{Number(record.charge_amount).toLocaleString()}
              </Text>
            )}
          </Space>
        ),
      },
      {
        title: 'Net Outflow',
        dataIndex: 'net_amount',
        key: 'net_amount',
        align: 'right',
        width: 130,
        render: (val: number) => (
          <Text strong style={{ color: '#f5222d' }}>
            ৳
            {Number(val || 0).toLocaleString('en-IN', {
              minimumFractionDigits: 2,
            })}
          </Text>
        ),
      },
      {
        title: 'Processed By',
        dataIndex: 'created_by_name',
        key: 'created_by_name',
        width: 130,
        render: (name?: string) => name || 'System',
      },
      {
        title: 'Action',
        key: 'action',
        fixed: 'right',
        width: 145,
        align: 'center',
        render: (_, record) => (
          <Space size='small'>
            <ViewButton
              onClick={() =>
                dispatch(
                  openModal({
                    title: `Refund Voucher: ${record.refund_number}`,
                    content: <ViewCustomerRefund record={record} />,
                    open: true,
                    width: 800,
                  }),
                )
              }
            />
            {can_update && record.status === 'PENDING' && (
              <>
                <Popconfirm
                  title='Approve Customer Refund'
                  description='Post this refund to customer and accounting ledgers?'
                  onConfirm={() => handleStatusUpdate(record.id, 'COMPLETED')}
                  okText='Approve'
                >
                  <Tooltip title='Approve Refund'>
                    <Button
                      size='small'
                      type='primary'
                      icon={<CheckOutlined />}
                      loading={isUpdatingStatus}
                    />
                  </Tooltip>
                </Popconfirm>
                <Popconfirm
                  title='Reject Customer Refund'
                  description='Reject this pending refund?'
                  onConfirm={() => handleStatusUpdate(record.id, 'REJECTED')}
                  okText='Reject'
                  okButtonProps={{ danger: true }}
                >
                  <Tooltip title='Reject Refund'>
                    <Button
                      size='small'
                      danger
                      icon={<CloseOutlined />}
                      loading={isUpdatingStatus}
                    />
                  </Tooltip>
                </Popconfirm>
              </>
            )}
            <DeleteButton
              can_delete={can_delete}
              popconfirmTitle='Void Customer Refund'
              popconfirmDescription='Are you sure you want to void this customer refund?'
              onClick={() => handleDelete(record.id)}
            />
          </Space>
        ),
      },
    ],
    [
      can_delete,
      can_update,
      dispatch,
      handleDelete,
      handleStatusUpdate,
      isUpdatingStatus,
      token,
    ],
  );

  return (
    <ContainerLayout
      title='Customer Refunds'
      options={{ showButton: can_create }}
      onClick={() =>
        dispatch(
          openModal({
            title: 'Issue Customer Refund',
            content: <CreateCustomerRefund />,
            open: true,
            width: 1000,
          }),
        )
      }
      additionalFilter={
        <Space wrap>
          {isAll && (
            <SelectBranch
              standalone
              placeholder='Filter by Branch'
              value={query.branch_id ? Number(query.branch_id) : undefined}
              onChange={(val) => setQuery({ branch_id: val, page: 1 })}
              style={{ width: 170 }}
            />
          )}
          <SelectCustomer
            standalone
            placeholder='Filter by Customer'
            value={query.customer_id ? Number(query.customer_id) : undefined}
            onChange={(val) => setQuery({ customer_id: val, page: 1 })}
            style={{ width: 170 }}
          />
          <SelectOrder
            standalone
            placeholder='Filter by Order'
            value={query.order_id ? Number(query.order_id) : undefined}
            onChange={(val) => setQuery({ order_id: val, page: 1 })}
            style={{ width: 170 }}
          />
          <SelectAccount
            standalone
            placeholder='Filter by Account'
            value={query.account_id ? Number(query.account_id) : undefined}
            onChange={(val) => setQuery({ account_id: val, page: 1 })}
            style={{ width: 170 }}
          />
          <Select
            placeholder='Payment Method'
            allowClear
            value={query.payment_type || undefined}
            onChange={(val) =>
              setQuery({ payment_type: val || undefined, page: 1 })
            }
            style={{ width: 160 }}
            options={[
              { label: 'Cash', value: 'CASH' },
              { label: 'Bank Transfer', value: 'BANK' },
              { label: 'Mobile Banking', value: 'MOBILE_BANKING' },
              { label: 'Card Payment', value: 'CARD' },
              { label: 'Cheque', value: 'CHEQUE' },
              { label: 'Other', value: 'OTHER' },
            ]}
          />
          <Select
            placeholder='Refund Reason'
            allowClear
            value={query.refund_reason || undefined}
            onChange={(val) =>
              setQuery({ refund_reason: val || undefined, page: 1 })
            }
            style={{ width: 165 }}
            options={[
              { label: 'Order Cancelled', value: 'ORDER_CANCELLED' },
              { label: 'Order Return', value: 'ORDER_RETURN' },
              { label: 'Overpayment', value: 'OVERPAYMENT' },
              { label: 'Product Unavailable', value: 'PRODUCT_UNAVAILABLE' },
              { label: 'Other', value: 'OTHER' },
            ]}
          />
          <Select
            placeholder='Status'
            allowClear
            value={query.status || undefined}
            onChange={(val) => setQuery({ status: val || undefined, page: 1 })}
            style={{ width: 135 }}
            options={[
              { label: 'Completed', value: 'COMPLETED' },
              { label: 'Pending', value: 'PENDING' },
              { label: 'Rejected', value: 'REJECTED' },
            ]}
          />
          <RangePicker
            value={
              query.from_date && query.to_date
                ? [dayjs(query.from_date), dayjs(query.to_date)]
                : null
            }
            onChange={(dates) =>
              setQuery({
                from_date: dates?.[0]
                  ? dates[0].format('YYYY-MM-DD')
                  : undefined,
                to_date: dates?.[1]
                  ? dates[1].format('YYYY-MM-DD')
                  : undefined,
                page: 1,
              })
            }
            format='DD MMM YYYY'
          />
          <Button
            icon={<DownloadOutlined />}
            onClick={handleExport}
            disabled={!data?.data?.length}
          >
            Export Excel
          </Button>
        </Space>
      }
    >
      <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
        <Col xs={12} sm={12} md={6}>
          <Card size='small' loading={isSummaryLoading}>
            <Statistic
              title={`Completed Refunds (${summary?.completedCount ?? 0})`}
              value={summary?.totalRefunds ?? 0}
              precision={2}
              prefix='৳'
              valueStyle={{ color: '#52c41a', fontSize: 18, fontWeight: 700 }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={12} md={6}>
          <Card size='small' loading={isSummaryLoading}>
            <Statistic
              title={`Pending Approval (${summary?.pendingCount ?? 0})`}
              value={summary?.pendingAmount ?? 0}
              precision={2}
              prefix='৳'
              valueStyle={{ color: '#fa8c16', fontSize: 18, fontWeight: 700 }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={12} md={6}>
          <Card size='small' loading={isSummaryLoading}>
            <Statistic
              title={`Net Outflow (Fee: ৳${Number(summary?.totalCharges || 0).toLocaleString()})`}
              value={summary?.totalNet ?? 0}
              precision={2}
              prefix='৳'
              valueStyle={{ color: '#f5222d', fontSize: 18, fontWeight: 700 }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={12} md={6}>
          <Card size='small' loading={isSummaryLoading}>
            <Space direction='vertical' size={2} style={{ width: '100%' }}>
              <Text type='secondary' style={{ fontSize: 12 }}>
                Method Breakdown (Total: {summary?.totalCount ?? 0})
              </Text>
              <Text style={{ fontSize: 12 }}>
                Cash: <Text strong>৳{Number(summary?.cashTotal || 0).toLocaleString()}</Text>
                {' · '}Bank: <Text strong>৳{Number(summary?.bankTotal || 0).toLocaleString()}</Text>
              </Text>
              <Text style={{ fontSize: 12 }}>
                MFS: <Text strong>৳{Number(summary?.mobileBankingTotal || 0).toLocaleString()}</Text>
                {' · '}Rejected: <Text strong>{summary?.rejectedCount ?? 0}</Text>
              </Text>
            </Space>
          </Card>
        </Col>
      </Row>

      <AntTable<ICustomerRefundListItem>
        dataSource={data?.data}
        rowKey='id'
        bordered
        size='small'
        loading={isFetching || isLoading}
        total={data?.total}
        scroll={{ x: 'max-content' }}
        columns={columns}
      />
    </ContainerLayout>
  );
};

export default CustomerRefundList;
