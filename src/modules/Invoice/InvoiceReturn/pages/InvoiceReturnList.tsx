import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  CloseCircleOutlined,
  DollarOutlined,
  EyeOutlined,
  RollbackOutlined,
  SyncOutlined,
} from '@ant-design/icons';
import {
  Button,
  Card,
  Col,
  Row,
  Select,
  Space,
  Statistic,
  Tag,
  Tooltip,
} from 'antd';
import { openModal } from '../../../../app/features/modalSlice';
import { useAppDispatch } from '../../../../app/hooks/hooks';
import useActiveLocation from '../../../../common/hooks/useActiveLocation';
import useCheckPermission from '../../../../common/hooks/useCheckPermission';
import { useQueryParams } from '../../../../common/hooks/useQueryParams';
import {
  SelectBranch,
  SelectCustomer,
  SelectWarehouse,
} from '../../../../common/SelectWithApi';
import AntTable from '../../../../common/Table/AntTable';
import { dateAndTimeFormat } from '../../../../common/utils/helper.function';
import ContainerLayout from '../../../../layout/components/ContainerLayout';
import CreateCustomerRefund from '../../CustomerRefund/components/CreateCustomerRefund';
import {
  useGetOrderReturnListQuery,
  useGetOrderReturnSummaryQuery,
} from '../api/invoiceReturnEndpoints';
import CreateInvoiceReturnModal from '../components/CreateInvoiceReturnModal';
import UpdateReturnStatusModal from '../components/UpdateReturnStatusModal';
import ViewReturnDrawer from '../components/ViewReturnDrawer';
import type {
  IInvoiceReturn,
  IInvoiceReturnQuery,
  RefundStatus,
  ReturnReason,
  ReturnStatus,
} from '../types/invoiceReturnTypes';

const InvoiceReturnList = () => {
  const { can_create, can_update } = useCheckPermission('INVOICE_RETURN');
  const { can_create: canCreateRefund } = useCheckPermission('CUSTOMER_REFUND');
  const { isAll } = useActiveLocation();
  const dispatch = useAppDispatch();
  const { query, setQuery } = useQueryParams<IInvoiceReturnQuery>();

  const { data, isLoading, isFetching } = useGetOrderReturnListQuery(query);
  const { data: summaryData, isLoading: isSummaryLoading } =
    useGetOrderReturnSummaryQuery();

  const summary = summaryData?.data;

  const handleStatusFilter = (value?: string) => {
    setQuery({ status: (value as ReturnStatus) || undefined, page: 1 });
  };

  const handleRefundStatusFilter = (value?: string) => {
    setQuery({ refund_status: (value as RefundStatus) || undefined, page: 1 });
  };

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

  const getReasonTag = (reason: ReturnReason) => {
    switch (reason) {
      case 'DEFECTIVE':
        return <Tag color='red'>Defective</Tag>;
      case 'WRONG_ITEM':
        return <Tag color='orange'>Wrong Item</Tag>;
      case 'EXCHANGE':
        return <Tag color='purple'>Exchange</Tag>;
      case 'CUSTOMER_RETURN':
        return <Tag color='magenta'>Customer Return</Tag>;
      case 'OTHER':
      default:
        return <Tag color='default'>Other</Tag>;
    }
  };

  return (
    <ContainerLayout
      title='Invoice Returns & Refunds'
      buttonText='Create Return'
      options={{
        showButton: can_create,
        showSearch: true,
      }}
      onClick={() =>
        dispatch(
          openModal({
            title: 'Create Invoice Return',
            content: <CreateInvoiceReturnModal />,
            open: true,
            width: 1000,
          }),
        )
      }
      additionalFilter={
        <>
          {isAll && (
            <>
              <Col xs={24} sm={12} lg={4}>
                <SelectBranch
                  standalone
                  placeholder='Filter by Branch'
                  allowClear
                  value={query.branch_id}
                  onChange={(val) =>
                    setQuery({
                      branch_id: val ? Number(val) : undefined,
                      page: 1,
                    })
                  }
                />
              </Col>
              <Col xs={24} sm={12} lg={4}>
                <SelectWarehouse
                  standalone
                  placeholder='Filter by Warehouse'
                  allowClear
                  value={query.warehouse_id}
                  onChange={(val) =>
                    setQuery({
                      warehouse_id: val ? Number(val) : undefined,
                      page: 1,
                    })
                  }
                />
              </Col>
            </>
          )}
          <Col xs={24} sm={12} lg={4}>
            <SelectCustomer
              standalone
              placeholder='Filter by Customer'
              allowClear
              value={query.customer_id}
              onChange={(val) =>
                setQuery({
                  customer_id: val ? Number(val) : undefined,
                  page: 1,
                })
              }
            />
          </Col>
          <Col xs={24} sm={12} lg={4}>
            <Select
              style={{ width: '100%' }}
              placeholder='Filter by Status'
              allowClear
              value={query.status}
              onChange={handleStatusFilter}
              options={[
                { label: 'Pending', value: 'PENDING' },
                { label: 'Approved', value: 'APPROVED' },
                { label: 'Completed', value: 'COMPLETED' },
                { label: 'Rejected', value: 'REJECTED' },
              ]}
            />
          </Col>
          <Col xs={24} sm={12} lg={4}>
            <Select
              style={{ width: '100%' }}
              placeholder='Filter by Refund'
              allowClear
              value={query.refund_status}
              onChange={handleRefundStatusFilter}
              options={[
                { label: 'Pending', value: 'PENDING' },
                { label: 'Completed', value: 'COMPLETED' },
                { label: 'Rejected', value: 'REJECTED' },
              ]}
            />
          </Col>
        </>
      }
    >
      <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
        <Col xs={12} sm={8} md={4}>
          <Card
            size='small'
            loading={isSummaryLoading}
            bordered
            style={{
              background: '#f0f5ff',
              borderColor: '#adc6ff',
              borderRadius: 8,
            }}
          >
            <Statistic
              title={
                <span
                  style={{ color: '#1d39c4', fontSize: 13, fontWeight: 500 }}
                >
                  Total Returns
                </span>
              }
              value={summary?.totalReturns ?? 0}
              prefix={
                <RollbackOutlined
                  style={{ color: '#2f54eb', marginRight: 4 }}
                />
              }
              valueStyle={{ color: '#1d39c4', fontWeight: 700, fontSize: 18 }}
            />
          </Card>
        </Col>

        <Col xs={12} sm={8} md={4}>
          <Card
            size='small'
            loading={isSummaryLoading}
            bordered
            style={{
              background: '#fffbe6',
              borderColor: '#ffe58f',
              borderRadius: 8,
            }}
          >
            <Statistic
              title={
                <span
                  style={{ color: '#d46b08', fontSize: 13, fontWeight: 500 }}
                >
                  Pending
                </span>
              }
              value={summary?.pendingReturns ?? summary?.requestedReturns ?? 0}
              prefix={
                <ClockCircleOutlined
                  style={{ color: '#fa8c16', marginRight: 4 }}
                />
              }
              valueStyle={{ color: '#d46b08', fontWeight: 700, fontSize: 18 }}
            />
          </Card>
        </Col>

        <Col xs={12} sm={8} md={4}>
          <Card
            size='small'
            loading={isSummaryLoading}
            bordered
            style={{
              background: '#e6f4ff',
              borderColor: '#91caff',
              borderRadius: 8,
            }}
          >
            <Statistic
              title={
                <span
                  style={{ color: '#0958d9', fontSize: 13, fontWeight: 500 }}
                >
                  Approved
                </span>
              }
              value={summary?.approvedReturns ?? 0}
              prefix={
                <CheckCircleOutlined
                  style={{ color: '#1677ff', marginRight: 4 }}
                />
              }
              valueStyle={{ color: '#0958d9', fontWeight: 700, fontSize: 18 }}
            />
          </Card>
        </Col>

        <Col xs={12} sm={8} md={4}>
          <Card
            size='small'
            loading={isSummaryLoading}
            bordered
            style={{
              background: '#f6ffed',
              borderColor: '#b7eb8f',
              borderRadius: 8,
            }}
          >
            <Statistic
              title={
                <span
                  style={{ color: '#237804', fontSize: 13, fontWeight: 500 }}
                >
                  Completed
                </span>
              }
              value={summary?.completedReturns ?? 0}
              prefix={
                <CheckCircleOutlined
                  style={{ color: '#52c41a', marginRight: 4 }}
                />
              }
              valueStyle={{ color: '#237804', fontWeight: 700, fontSize: 18 }}
            />
          </Card>
        </Col>

        <Col xs={12} sm={8} md={4}>
          <Card
            size='small'
            loading={isSummaryLoading}
            bordered
            style={{
              background: '#fff1f0',
              borderColor: '#ffa39e',
              borderRadius: 8,
            }}
          >
            <Statistic
              title={
                <span
                  style={{ color: '#cf1322', fontSize: 13, fontWeight: 500 }}
                >
                  Rejected
                </span>
              }
              value={summary?.rejectedReturns ?? 0}
              prefix={
                <CloseCircleOutlined
                  style={{ color: '#f5222d', marginRight: 4 }}
                />
              }
              valueStyle={{ color: '#cf1322', fontWeight: 700, fontSize: 18 }}
            />
          </Card>
        </Col>

        <Col xs={12} sm={8} md={4}>
          <Card
            size='small'
            loading={isSummaryLoading}
            bordered
            style={{
              background: '#f9f0ff',
              borderColor: '#d3adf7',
              borderRadius: 8,
            }}
          >
            <Statistic
              title={
                <span
                  style={{ color: '#531dab', fontSize: 13, fontWeight: 500 }}
                >
                  Total Credit
                </span>
              }
              value={summary?.totalRefundAmount ?? 0}
              prefix={
                <DollarOutlined style={{ color: '#722ed1', marginRight: 4 }} />
              }
              suffix='৳'
              valueStyle={{ color: '#531dab', fontWeight: 700, fontSize: 18 }}
            />
          </Card>
        </Col>
      </Row>

      <AntTable<IInvoiceReturn>
        dataSource={data?.data}
        rowKey='id'
        bordered
        size='small'
        loading={isFetching || isLoading}
        total={data?.total}
        columns={[
          {
            title: 'Return #',
            dataIndex: 'return_number',
            key: 'return_number',
            width: 155,
            render: (retNum: string, record) => (
              <Button
                type='link'
                style={{ padding: 0, fontWeight: 600 }}
                onClick={() =>
                  dispatch(
                    openModal({
                      title: `Return Details: ${record.return_number}`,
                      content: <ViewReturnDrawer id={record.id} />,
                      open: true,
                      width: 800,
                    }),
                  )
                }
              >
                {retNum}
              </Button>
            ),
          },
          {
            title: 'Invoice #',
            dataIndex: 'invoice_number',
            key: 'invoice_number',
            width: 155,
            render: (_: string, record) => (
              <strong>{record.invoice_number || '—'}</strong>
            ),
          },
          {
            title: 'Customer',
            key: 'customer',
            render: (_, record) => (
              <div>
                <strong>{record.customer_name || 'Guest Customer'}</strong>
                <div style={{ fontSize: '11px', color: '#888' }}>
                  {record.customer_phone && (
                    <span>{record.customer_phone} &bull; </span>
                  )}
                  {record.customer_email}
                </div>
              </div>
            ),
          },
          {
            title: 'Branch',
            dataIndex: 'branch_name',
            key: 'branch_name',
            width: 130,
            render: (branch: string) =>
              branch ? <Tag color='geekblue'>{branch}</Tag> : <Tag>Central</Tag>,
          },
          {
            title: 'Reason',
            dataIndex: 'return_reason',
            key: 'return_reason',
            width: 135,
            render: (reason: ReturnReason) => getReasonTag(reason),
          },
          {
            title: 'Refund Amount',
            dataIndex: 'refund_amount',
            key: 'refund_amount',
            width: 125,
            align: 'right',
            render: (amt: number) => (
              <strong style={{ color: '#0958d9' }}>
                ৳{Number(amt || 0).toLocaleString()}
              </strong>
            ),
          },
          {
            title: 'Return Status',
            dataIndex: 'status',
            key: 'status',
            width: 115,
            align: 'center',
            render: (status: ReturnStatus) => getReturnStatusTag(status),
          },
          {
            title: 'Refund Status',
            dataIndex: 'refund_status',
            key: 'refund_status',
            width: 115,
            align: 'center',
            render: (refStatus: RefundStatus) => (
              <Tag
                color={
                  refStatus === 'COMPLETED'
                    ? 'green'
                    : refStatus === 'REJECTED'
                      ? 'red'
                      : 'orange'
                }
              >
                {refStatus}
              </Tag>
            ),
          },
          {
            title: 'Date',
            dataIndex: 'created_at',
            key: 'created_at',
            width: 145,
            render: (val: string) => dateAndTimeFormat(val),
          },
          {
            title: 'Action',
            key: 'action',
            width: 140,
            align: 'center',
            render: (_, record: IInvoiceReturn) => {
              const showIssueRefund =
                canCreateRefund &&
                (record.status === 'APPROVED' ||
                  record.status === 'COMPLETED') &&
                record.refund_status !== 'COMPLETED';

              return (
                <Space size='small'>
                  <Tooltip title='View Return Details'>
                    <Button
                      size='small'
                      icon={<EyeOutlined />}
                      onClick={() =>
                        dispatch(
                          openModal({
                            title: `Return Details: ${record.return_number}`,
                            content: <ViewReturnDrawer id={record.id} />,
                            open: true,
                            width: 800,
                          }),
                        )
                      }
                    />
                  </Tooltip>

                  <Tooltip title='Update Return Status'>
                    <Button
                      size='small'
                      type='primary'
                      ghost
                      icon={<SyncOutlined />}
                      disabled={!can_update}
                      onClick={() =>
                        dispatch(
                          openModal({
                            title: `Update Return: ${record.return_number}`,
                            content: <UpdateReturnStatusModal record={record} />,
                            open: true,
                            width: 600,
                          }),
                        )
                      }
                    />
                  </Tooltip>

                  {showIssueRefund && (
                    <Tooltip title='Issue Customer Refund'>
                      <Button
                        size='small'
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
                                  defaultAmount={Number(
                                    record.refund_amount || 0,
                                  )}
                                />
                              ),
                              open: true,
                              width: 1000,
                            }),
                          )
                        }
                      />
                    </Tooltip>
                  )}
                </Space>
              );
            },
          },
        ]}
      />
    </ContainerLayout>
  );
};

export default InvoiceReturnList;
