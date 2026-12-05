import { DownloadOutlined } from '@ant-design/icons';
import {
  Button,
  Card,
  Col,
  DatePicker,
  Row,
  Select,
  Space,
  Statistic,
  Tag,
} from 'antd';
import dayjs from 'dayjs';
import { useAppDispatch } from '../../../../app/hooks/hooks';
import { openModal } from '../../../../app/features/modalSlice';
import useCheckPermission from '../../../../common/hooks/useCheckPermission';
import { useActiveLocation } from '../../../../common/hooks/useActiveLocation';
import { useQueryParams } from '../../../../common/hooks/useQueryParams';
import ContainerLayout from '../../../../layout/components/ContainerLayout';
import AntTable from '../../../../common/Table/AntTable';
import ViewButton from '../../../../common/Button/ViewButton';
import DeleteButton from '../../../../common/Button/DeleteButton';
import { dateAndTimeFormat } from '../../../../common/utils/helper.function';
import {
  SelectAccount,
  SelectBranch,
  SelectSupplier,
} from '../../../../common/SelectWithApi';
import {
  useDeleteSupplierPaymentMutation,
  useGetSupplierPaymentListQuery,
} from '../api/supplierPaymentEndpoints';
import type {
  ISupplierPaymentList,
  ISupplierPaymentQuery,
} from '../types/supplierPaymentTypes';
import CreateSupplierPayment from '../components/CreateSupplierPayment';
import ViewSupplierPayment from '../components/ViewSupplierPayment';

const escapeCsvValue = (value: unknown): string => {
  const str = value === null || value === undefined ? '' : String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

const SupplierPaymentList = () => {
  const { can_create, can_delete } = useCheckPermission('SUPPLIER_PAYMENT');
  const { isBranch } = useActiveLocation();
  const dispatch = useAppDispatch();
  const { query, setQuery } = useQueryParams<ISupplierPaymentQuery>();
  const { data, isLoading, isFetching } = useGetSupplierPaymentListQuery(query);
  const [deletePayment, { isLoading: isDeleting }] =
    useDeleteSupplierPaymentMutation();

  const getMethodTag = (method: string) => {
    switch (method) {
      case 'CASH':
        return <Tag color='green'>CASH</Tag>;
      case 'BANK':
        return <Tag color='blue'>BANK</Tag>;
      case 'MOBILE_BANKING':
        return <Tag color='magenta'>MFS</Tag>;
      case 'CHEQUE':
        return <Tag color='orange'>CHEQUE</Tag>;
      default:
        return <Tag>{method || 'OTHER'}</Tag>;
    }
  };

  const handleExportCsv = () => {
    const rows = data?.data || [];
    if (rows.length === 0) return;

    const headers = [
      'Voucher No',
      'Payment Date',
      'Supplier Name',
      'Supplier Phone',
      'Branch',
      'Account Name',
      'Account Type',
      'Payment Method',
      'Amount',
      'Purchase Invoice',
      'Reference',
    ];

    const csvLines = [
      headers.map(escapeCsvValue).join(','),
      ...rows.map((row) =>
        [
          row.payment_number,
          row.payment_date ? dayjs(row.payment_date).format('YYYY-MM-DD') : '',
          row.supplier_name,
          row.supplier_phone || '',
          row.branch_name || 'Central',
          row.account_name,
          row.account_type,
          row.payment_method,
          Number(row.amount || 0).toFixed(2),
          row.purchase_number || '',
          row.reference || '',
        ]
          .map(escapeCsvValue)
          .join(','),
      ),
    ];

    const blob = new Blob([csvLines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `supplier-payments-${dayjs().format('YYYY-MM-DD')}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const summary = data?.summary;

  return (
    <ContainerLayout
      onClick={() =>
        dispatch(
          openModal({
            title: 'Disburse Supplier Payment',
            content: <CreateSupplierPayment />,
            open: true,
            width: 700,
          }),
        )
      }
      title='Supplier Payment Disbursals'
      options={{ showButton: can_create }}
      additionalFilter={
        <Space wrap>
          <SelectSupplier
            standalone
            placeholder='Filter by Supplier'
            value={query.supplier_id ? Number(query.supplier_id) : undefined}
            onChange={(val) => setQuery({ supplier_id: val, page: 1 })}
            style={{ width: 180 }}
          />
          {!isBranch && (
            <SelectBranch
              standalone
              placeholder='Filter by Branch'
              value={query.branch_id ? Number(query.branch_id) : undefined}
              onChange={(val) => setQuery({ branch_id: val, page: 1 })}
              style={{ width: 160 }}
            />
          )}
          <SelectAccount
            standalone
            placeholder='Filter by Account'
            value={query.account_id ? Number(query.account_id) : undefined}
            onChange={(val) => setQuery({ account_id: val, page: 1 })}
            style={{ width: 180 }}
          />
          <Select
            placeholder='Payment Method'
            allowClear
            value={query.payment_method}
            onChange={(val) => setQuery({ payment_method: val, page: 1 })}
            style={{ width: 160 }}
            options={[
              { label: 'Cash', value: 'CASH' },
              { label: 'Bank Transfer', value: 'BANK' },
              { label: 'Mobile Banking', value: 'MOBILE_BANKING' },
              { label: 'Cheque', value: 'CHEQUE' },
              { label: 'Other', value: 'OTHER' },
            ]}
          />
          <DatePicker.RangePicker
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
                to_date: dates?.[1] ? dates[1].format('YYYY-MM-DD') : undefined,
                page: 1,
              })
            }
          />
          <Button
            icon={<DownloadOutlined />}
            onClick={handleExportCsv}
            disabled={!data?.data?.length}
          >
            Export CSV
          </Button>
        </Space>
      }
    >
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={12} md={8}>
          <Card size='small'>
            <Statistic
              title='Total Disbursed Amount'
              value={Number(summary?.total_amount || 0)}
              precision={2}
              prefix='৳'
              valueStyle={{ color: '#cf1322', fontWeight: 700 }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={8}>
          <Card size='small'>
            <Statistic
              title='Total Payment Vouchers'
              value={Number(summary?.total_count ?? data?.total ?? 0)}
              valueStyle={{ color: '#0958d9', fontWeight: 700 }}
            />
          </Card>
        </Col>
      </Row>
      <AntTable<ISupplierPaymentList>
        dataSource={data?.data}
        rowKey='id'
        bordered
        size='small'
        loading={isFetching || isLoading}
        total={data?.total}
        columns={[
          {
            dataIndex: 'payment_number',
            key: 'payment_number',
            title: 'Voucher No',
            width: 140,
            render: (text) => (
              <strong style={{ color: '#0958d9' }}>{text}</strong>
            ),
          },
          {
            dataIndex: 'payment_date',
            key: 'payment_date',
            title: 'Payment Date',
            width: 130,
            render: (text) => dateAndTimeFormat(text),
          },
          {
            dataIndex: 'supplier_name',
            key: 'supplier_name',
            title: 'Supplier',
            render: (text, record) => (
              <Space direction='vertical' size={0}>
                <strong>{text}</strong>
                {record.supplier_phone && (
                  <span style={{ fontSize: 12, color: '#888' }}>
                    {record.supplier_phone}
                  </span>
                )}
              </Space>
            ),
          },
          {
            dataIndex: 'branch_name',
            key: 'branch_name',
            title: 'Branch',
            width: 120,
            render: (text) => text || 'Central',
          },
          {
            dataIndex: 'account_name',
            key: 'account_name',
            title: 'Paid From Account',
            render: (text, record) => (
              <Space direction='vertical' size={0}>
                <strong>{text}</strong>
                <span style={{ fontSize: 12, color: '#888' }}>
                  {record.account_type}
                </span>
              </Space>
            ),
          },
          {
            dataIndex: 'payment_method',
            key: 'payment_method',
            title: 'Method',
            width: 110,
            render: (method) => getMethodTag(method),
          },
          {
            dataIndex: 'amount',
            key: 'amount',
            title: 'Disbursed (৳)',
            align: 'right',
            width: 130,
            render: (val) => (
              <strong style={{ color: '#ff4d4f' }}>
                ৳{' '}
                {Number(val || 0).toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                })}
              </strong>
            ),
          },
          {
            key: 'invoice_reference',
            title: 'Invoice / Ref',
            width: 140,
            render: (_text, record) => (
              <Space direction='vertical' size={0}>
                {record.purchase_number && (
                  <Tag color='blue'>{record.purchase_number}</Tag>
                )}
                {record.reference && record.reference !== record.purchase_number && (
                  <span style={{ fontSize: 12, color: '#888' }}>
                    {record.reference}
                  </span>
                )}
                {!record.purchase_number && !record.reference && '-'}
              </Space>
            ),
          },
          {
            title: 'Action',
            key: 'action',
            width: 120,
            align: 'center',
            render: (_text, record) => (
              <Space size='small'>
                <ViewButton
                  onClick={() =>
                    dispatch(
                      openModal({
                        title: 'View Payment Voucher',
                        content: <ViewSupplierPayment id={record.id} />,
                        open: true,
                        width: 700,
                      }),
                    )
                  }
                />
                <DeleteButton
                  can_delete={can_delete}
                  loading={isDeleting}
                  popconfirmTitle='Delete Payment'
                  popconfirmDescription='Are you sure you want to delete this payment voucher?'
                  onClick={() => deletePayment(record.id)}
                />
              </Space>
            ),
          },
        ]}
      />
    </ContainerLayout>
  );
};

export default SupplierPaymentList;
