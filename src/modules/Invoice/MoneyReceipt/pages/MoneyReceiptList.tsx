import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  DownloadOutlined,
  PrinterOutlined,
} from '@ant-design/icons';
import {
  Button,
  Card,
  Col,
  DatePicker,
  Form,
  Input,
  Modal,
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
import { useMemo, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../../../app/hooks/hooks';
import { setQuery as setFilterQuery } from '../../../../app/features/filterSlice';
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
import { dateAndTimeFormat } from '../../../../common/utils/helper.function';
import { exportToExcel } from '../../../../common/utils/exportToExcel';
import {
  useDeleteMoneyReceiptMutation,
  useGetMoneyReceiptListQuery,
  useGetMoneyReceiptSummaryQuery,
  useUpdateMoneyReceiptStatusMutation,
} from '../api/moneyReceiptEndpoints';
import type {
  IMoneyReceiptList,
  IMoneyReceiptQuery,
  MoneyReceiptMode,
  MoneyReceiptPaymentType,
  MoneyReceiptStatus,
} from '../types/moneyReceiptTypes';
import CreateMoneyReceipt from '../components/CreateMoneyReceipt';
import ViewMoneyReceipt from '../components/ViewMoneyReceipt';
import dayjs from 'dayjs';

const { Text } = Typography;
const { RangePicker } = DatePicker;

const MoneyReceiptList = () => {
  const { token } = theme.useToken();
  const { can_create, can_update, can_delete } =
    useCheckPermission('MONEY_RECEIPT');
  const { isBranch } = useActiveLocation();
  const dispatch = useAppDispatch();
  const filterState = useAppSelector((state) => state.filter);
  const { query, setQuery } = useQueryParams<IMoneyReceiptQuery>();

  const { data, isLoading, isFetching } = useGetMoneyReceiptListQuery(query);
  const { data: summaryRes } = useGetMoneyReceiptSummaryQuery(query);
  const [deleteReceipt] = useDeleteMoneyReceiptMutation();
  const [updateReceiptStatus, { isLoading: isUpdatingStatus }] =
    useUpdateMoneyReceiptStatusMutation();

  const [bounceTarget, setBounceTarget] = useState<IMoneyReceiptList | null>(
    null,
  );
  const [bounceForm] = Form.useForm<{ bounce_reason: string }>();

  const updateFilter = (patch: Partial<IMoneyReceiptQuery>) => {
    dispatch(
      setFilterQuery({
        limit: filterState.limit,
        skip: 0,
        search: filterState.search,
      }),
    );
    setQuery({ ...patch, skip: 0, page: 1 });
  };

  const handleDelete = async (id: number | string) => {
    await deleteReceipt(id);
  };

  const handleClearCheque = async (id: number | string) => {
    await updateReceiptStatus({
      id,
      body: { status: 'CLEARED' },
    });
  };

  const handleBounceSubmit = async (values: { bounce_reason: string }) => {
    if (!bounceTarget) return;
    await updateReceiptStatus({
      id: bounceTarget.id,
      body: {
        status: 'BOUNCED',
        bounce_reason: values.bounce_reason,
      },
    });
    setBounceTarget(null);
    bounceForm.resetFields();
  };

  const handleExportExcel = () => {
    const rows = data?.data || [];
    exportToExcel<IMoneyReceiptList>(
      rows,
      `money-receipts-${dayjs().format('YYYY-MM-DD')}`,
      [
        { title: 'Receipt #', dataIndex: 'receipt_number' },
        {
          title: 'Receipt Date',
          dataIndex: 'payment_date',
          render: (val: unknown) =>
            dateAndTimeFormat(String(val || ''), 'DD MMM YYYY'),
        },
        { title: 'Mode', dataIndex: 'receipt_mode' },
        { title: 'Status', dataIndex: 'status' },
        { title: 'Branch', dataIndex: 'branch_name' },
        { title: 'Invoice #', dataIndex: 'invoice_number' },
        { title: 'Customer', dataIndex: 'customer_name' },
        { title: 'Phone', dataIndex: 'customer_phone' },
        { title: 'Method', dataIndex: 'payment_type' },
        { title: 'Account', dataIndex: 'account_name' },
        { title: 'Received Amount', dataIndex: 'amount' },
        { title: 'Gateway Fee', dataIndex: 'charge_amount' },
        { title: 'Net Deposited', dataIndex: 'net_amount' },
        { title: 'Reference', dataIndex: 'reference' },
        { title: 'Created By', dataIndex: 'created_by_name' },
      ],
      {
        receipt_number: 'TOTAL',
        amount: summaryRes?.data?.totalPayments ?? 0,
        charge_amount: summaryRes?.data?.totalCharges ?? 0,
        net_amount: summaryRes?.data?.totalNet ?? 0,
      },
      token.colorPrimary,
    );
  };

  const getPaymentTypeTag = (type: MoneyReceiptPaymentType) => {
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

  const getStatusTag = (status: MoneyReceiptStatus) => {
    switch (status) {
      case 'CLEARED':
        return <Tag color='success'>CLEARED</Tag>;
      case 'PENDING_CLEARANCE':
        return <Tag color='warning'>PENDING CLEARANCE</Tag>;
      case 'BOUNCED':
        return <Tag color='error'>BOUNCED</Tag>;
      default:
        return <Tag>{status}</Tag>;
    }
  };

  const getModeTag = (mode: MoneyReceiptMode, allocationCount?: number) => {
    switch (mode) {
      case 'MULTI_INVOICE':
        return (
          <Tag color='geekblue'>
            MULTI ({allocationCount || 0})
          </Tag>
        );
      case 'ADVANCE':
        return <Tag color='magenta'>ADVANCE</Tag>;
      default:
        return <Tag color='default'>INVOICE</Tag>;
    }
  };

  const columns: TableColumnsType<IMoneyReceiptList> = useMemo(
    () => [
      {
        title: 'Receipt #',
        dataIndex: 'receipt_number',
        key: 'receipt_number',
        width: 150,
        render: (text: string) => (
          <Text strong style={{ color: token.colorPrimary }}>
            {text}
          </Text>
        ),
      },
      {
        title: 'Receipt Date',
        dataIndex: 'payment_date',
        key: 'payment_date',
        width: 120,
        render: (text: string) =>
          dateAndTimeFormat(text, 'DD MMM YYYY') || '—',
      },
      {
        title: 'Mode / Status',
        key: 'mode_status',
        width: 165,
        render: (_, record) => (
          <Space direction='vertical' size={2}>
            {getModeTag(record.receipt_mode, record.allocation_count)}
            {getStatusTag(record.status)}
          </Space>
        ),
      },
      {
        title: 'Branch',
        dataIndex: 'branch_name',
        key: 'branch_name',
        width: 130,
        render: (name?: string) => name || '—',
      },
      {
        title: 'Invoice #',
        dataIndex: 'invoice_number',
        key: 'invoice_number',
        width: 165,
        render: (_: string, record) => {
          if (record.receipt_mode === 'MULTI_INVOICE') {
            return (
              <Tag color='geekblue'>
                {record.allocation_count || 0} Invoices Allocated
              </Tag>
            );
          }
          if (record.receipt_mode === 'ADVANCE') {
            return <Tag color='magenta'>Customer Advance</Tag>;
          }
          const num = record.invoice_number || record.order_number;
          const total = record.order_grand_total ?? 0;
          return (
            <Space direction='vertical' size={0}>
              <Text strong style={{ color: token.colorPrimary }}>
                {num}
              </Text>
              <Text type='secondary' style={{ fontSize: 11 }}>
                Total: ৳{Number(total).toLocaleString()}
              </Text>
            </Space>
          );
        },
      },
      {
        title: 'Customer',
        key: 'customer',
        render: (_, record) => (
          <div>
            <Text strong style={{ color: token.colorTextHeading }}>
              {record.customer_name || 'Guest Customer'}
            </Text>
            <div style={{ fontSize: 11, color: token.colorTextSecondary }}>
              {record.customer_phone && <span>{record.customer_phone}</span>}
              {record.customer_phone && record.customer_email && (
                <span> &bull; </span>
              )}
              {record.customer_email && <span>{record.customer_email}</span>}
            </div>
          </div>
        ),
      },
      {
        title: 'Payment Method',
        dataIndex: 'payment_type',
        key: 'payment_type',
        width: 145,
        render: (type: MoneyReceiptPaymentType, record) => (
          <Space direction='vertical' size={2}>
            {getPaymentTypeTag(type)}
            {record.cheque_number && (
              <Text type='secondary' style={{ fontSize: 11 }}>
                #{record.cheque_number}
              </Text>
            )}
          </Space>
        ),
      },
      {
        title: 'Deposit Account',
        key: 'account',
        render: (_, record) => (
          <div>
            <Text strong>{record.account_name}</Text>
            {record.account_number && (
              <div style={{ fontSize: 11, color: token.colorTextSecondary }}>
                {record.account_number}
              </div>
            )}
          </div>
        ),
      },
      {
        title: 'Received Amount',
        dataIndex: 'amount',
        key: 'amount',
        align: 'right',
        width: 140,
        render: (val: number, record) => (
          <Space
            direction='vertical'
            size={0}
            style={{ textAlign: 'right', width: '100%' }}
          >
            <Text strong style={{ color: token.colorPrimary }}>
              ৳{Number(val || 0).toLocaleString()}
            </Text>
            {Number(record.charge_amount) > 0 && (
              <Text
                type='secondary'
                style={{ fontSize: 11, color: token.colorError }}
              >
                Fee: -৳{Number(record.charge_amount).toLocaleString()}
              </Text>
            )}
          </Space>
        ),
      },
      {
        title: 'Net Deposited',
        dataIndex: 'net_amount',
        key: 'net_amount',
        align: 'right',
        width: 130,
        render: (val: number) => (
          <Text strong style={{ color: token.colorSuccess }}>
            ৳{Number(val || 0).toLocaleString()}
          </Text>
        ),
      },
      {
        title: 'Reference',
        dataIndex: 'reference',
        key: 'reference',
        width: 130,
        render: (text?: string) => text || '—',
      },
      {
        title: 'Created By',
        dataIndex: 'created_by_name',
        key: 'created_by_name',
        width: 120,
        render: (name?: string) => name || 'System',
      },
      {
        title: 'Action',
        key: 'action',
        fixed: 'right',
        width: 155,
        align: 'center',
        render: (_, record) => (
          <Space size='small'>
            <ViewButton
              onClick={() =>
                dispatch(
                  openModal({
                    title: `Money Receipt: ${record.receipt_number}`,
                    content: <ViewMoneyReceipt record={record} />,
                    open: true,
                    width: 800,
                  }),
                )
              }
            />
            <Tooltip title='Print Receipt'>
              <Button
                size='small'
                icon={<PrinterOutlined />}
                onClick={() =>
                  dispatch(
                    openModal({
                      title: `Money Receipt: ${record.receipt_number}`,
                      content: <ViewMoneyReceipt record={record} />,
                      open: true,
                      width: 800,
                    }),
                  )
                }
              />
            </Tooltip>
            {can_update && record.status === 'PENDING_CLEARANCE' && (
              <>
                <Popconfirm
                  title='Clear Cheque'
                  description='Confirm this cheque has cleared and post to ledger?'
                  onConfirm={() => handleClearCheque(record.id)}
                >
                  <Tooltip title='Mark as Cleared'>
                    <Button
                      size='small'
                      type='primary'
                      icon={<CheckCircleOutlined />}
                    />
                  </Tooltip>
                </Popconfirm>
                <Tooltip title='Mark as Bounced'>
                  <Button
                    size='small'
                    danger
                    icon={<CloseCircleOutlined />}
                    onClick={() => setBounceTarget(record)}
                  />
                </Tooltip>
              </>
            )}
            <DeleteButton
              can_delete={can_delete}
              popconfirmTitle='Void Money Receipt'
              popconfirmDescription='Are you sure you want to void this money receipt? Order paid balance and accounting entries will be reverted.'
              onClick={() => handleDelete(record.id)}
            />
          </Space>
        ),
      },
    ],
    [token, can_update, can_delete, dispatch],
  );

  const summary = summaryRes?.data;

  return (
    <ContainerLayout
      title='Money Receipts'
      buttonText={can_create ? 'Create Money Receipt' : undefined}
      options={{ showButton: can_create }}
      onClick={() =>
        dispatch(
          openModal({
            title: 'Record Money Receipt',
            content: <CreateMoneyReceipt />,
            open: true,
            width: 800,
          }),
        )
      }
      additionalFilter={
        <Space wrap>
          {!isBranch && (
            <SelectBranch
              standalone
              placeholder='Filter by Branch'
              value={query.branch_id ? Number(query.branch_id) : undefined}
              onChange={(val) => updateFilter({ branch_id: val })}
              style={{ width: 180 }}
            />
          )}
          <SelectCustomer
            standalone
            placeholder='Filter by Customer'
            allowClear
            value={query.customer_id ? Number(query.customer_id) : undefined}
            onChange={(val) =>
              updateFilter({ customer_id: val ? Number(val) : undefined })
            }
            style={{ width: 200 }}
          />
          <SelectOrder
            standalone
            placeholder='Filter by Invoice'
            allowClear
            value={query.order_id ? Number(query.order_id) : undefined}
            onChange={(val) =>
              updateFilter({ order_id: val ? Number(val) : undefined })
            }
            style={{ width: 200 }}
          />
          <Select
            placeholder='Payment Method'
            allowClear
            value={query.payment_type || undefined}
            onChange={(val) => updateFilter({ payment_type: val || undefined })}
            style={{ width: 155 }}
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
            placeholder='Receipt Status'
            allowClear
            value={query.status || undefined}
            onChange={(val) => updateFilter({ status: val || undefined })}
            style={{ width: 155 }}
            options={[
              { label: 'Cleared', value: 'CLEARED' },
              { label: 'Pending Clearance', value: 'PENDING_CLEARANCE' },
              { label: 'Bounced', value: 'BOUNCED' },
            ]}
          />
          <Select
            placeholder='Receipt Mode'
            allowClear
            value={query.receipt_mode || undefined}
            onChange={(val) => updateFilter({ receipt_mode: val || undefined })}
            style={{ width: 150 }}
            options={[
              { label: 'Single Invoice', value: 'INVOICE' },
              { label: 'Multi-Invoice', value: 'MULTI_INVOICE' },
              { label: 'Advance', value: 'ADVANCE' },
            ]}
          />
          <SelectAccount
            standalone
            placeholder='Filter by Account'
            value={query.account_id ? Number(query.account_id) : undefined}
            onChange={(val) => updateFilter({ account_id: val })}
            style={{ width: 185 }}
          />
          <RangePicker
            value={
              query.from_date && query.to_date
                ? [dayjs(query.from_date), dayjs(query.to_date)]
                : null
            }
            onChange={(dates) => {
              if (dates && dates[0] && dates[1]) {
                updateFilter({
                  from_date: dates[0].format('YYYY-MM-DD'),
                  to_date: dates[1].format('YYYY-MM-DD'),
                });
              } else {
                updateFilter({ from_date: undefined, to_date: undefined });
              }
            }}
          />
          <Button
            icon={<DownloadOutlined />}
            onClick={handleExportExcel}
            disabled={!data?.data?.length}
          >
            Export Excel
          </Button>
        </Space>
      }
    >
      <Row gutter={[12, 12]} style={{ marginBottom: 14 }}>
        <Col xs={24} sm={12} md={6}>
          <Card size='small'>
            <Statistic
              title={`Total Collected (${summary?.totalCount ?? 0} receipts)`}
              value={summary?.totalPayments ?? 0}
              prefix='৳'
              precision={2}
              valueStyle={{ color: token.colorPrimary }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card size='small'>
            <Statistic
              title='Net Deposited'
              value={summary?.totalNet ?? 0}
              prefix='৳'
              precision={2}
              valueStyle={{ color: token.colorSuccess }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card size='small'>
            <Statistic
              title='Gateway / Service Fees'
              value={summary?.totalCharges ?? 0}
              prefix='৳'
              precision={2}
              valueStyle={{ color: token.colorError }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card size='small'>
            <Statistic
              title={`Pending Cheques (${summary?.pendingChequeCount ?? 0})`}
              value={summary?.pendingChequeTotal ?? 0}
              prefix='৳'
              precision={2}
              valueStyle={{ color: token.colorWarning }}
            />
          </Card>
        </Col>
      </Row>

      {summary && (
        <Space wrap style={{ marginBottom: 12 }}>
          <Tag color='green'>
            Cash: ৳{Number(summary.cashTotal || 0).toLocaleString()}
          </Tag>
          <Tag color='blue'>
            Bank: ৳{Number(summary.bankTotal || 0).toLocaleString()}
          </Tag>
          <Tag color='purple'>
            Mobile Banking: ৳
            {Number(summary.mobileBankingTotal || 0).toLocaleString()}
          </Tag>
          <Tag color='cyan'>
            Card: ৳{Number(summary.cardTotal || 0).toLocaleString()}
          </Tag>
          <Tag color='orange'>
            Cheque (Cleared): ৳
            {Number(summary.chequeTotal || 0).toLocaleString()}
          </Tag>
          <Tag>
            Other: ৳{Number(summary.otherTotal || 0).toLocaleString()}
          </Tag>
        </Space>
      )}

      <AntTable<IMoneyReceiptList>
        dataSource={data?.data}
        rowKey='id'
        bordered
        size='small'
        loading={isFetching || isLoading}
        total={data?.total}
        scroll={{ x: 'max-content' }}
        columns={columns}
      />

      <Modal
        open={Boolean(bounceTarget)}
        title={`Mark Cheque Bounced: ${bounceTarget?.receipt_number || ''}`}
        onCancel={() => {
          setBounceTarget(null);
          bounceForm.resetFields();
        }}
        onOk={() => bounceForm.submit()}
        confirmLoading={isUpdatingStatus}
        okText='Confirm Bounce'
        okButtonProps={{ danger: true }}
      >
        <Form form={bounceForm} layout='vertical' onFinish={handleBounceSubmit}>
          <Form.Item
            name='bounce_reason'
            label='Bounce Reason'
            rules={[
              { required: true, message: 'Bounce reason is required' },
              { max: 500, message: 'Bounce reason cannot exceed 500 characters' },
            ]}
          >
            <Input.TextArea
              rows={3}
              maxLength={500}
              placeholder='Enter reason for cheque bounce (e.g. Insufficient funds)'
            />
          </Form.Item>
        </Form>
      </Modal>
    </ContainerLayout>
  );
};

export default MoneyReceiptList;
