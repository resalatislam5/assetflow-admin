import { useMemo } from 'react';
import { Card, Col, Row, Select, Space, Statistic, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useQueryParams } from '../../../../common/hooks/useQueryParams';
import ReportContainer from '../../../../layout/components/ReportContainer';
import AntTable from '../../../../common/Table/AntTable';
import { SelectSupplier } from '../../../../common/SelectWithApi/Select';
import { formatDate } from '../../../../common/utils/dateFormat';
import { numberWithComma } from '../../../../common/utils/numberFormate';
import { useGetSupplierLedgerQuery } from '../api/supplierLedgerEndpoints';
import type {
  ISupplierLedgerItem,
  ISupplierLedgerQuery,
  SupplierLedgerTransactionType,
} from '../types/supplierLedgerTypes';

const { Text } = Typography;

const getTransactionTag = (type: SupplierLedgerTransactionType) => {
  switch (type) {
    case 'PURCHASE_INVOICE':
      return <Tag color='blue'>Purchase Invoice</Tag>;
    case 'PURCHASE_PAYMENT':
    case 'SUPPLIER_PAYMENT':
      return <Tag color='green'>Payment Made</Tag>;
    case 'PURCHASE_RETURN':
      return <Tag color='orange'>Purchase Return</Tag>;
    case 'BALANCE_ADJUSTMENT':
      return <Tag color='cyan'>Adjustment</Tag>;
    case 'OPENING_BALANCE':
      return <Tag color='gold'>Opening Balance</Tag>;
    case 'MANUAL':
    default:
      return <Tag>Manual</Tag>;
  }
};

const SupplierLedgerReport = () => {
  const { query, setQuery } = useQueryParams<ISupplierLedgerQuery>();
  const { data, isLoading, isFetching } = useGetSupplierLedgerQuery(query, {
    skip: !query?.from_date || !query?.to_date,
  });

  const summary = data?.summary || {
    total_debit: 0,
    total_credit: 0,
    current_balance: 0,
  };

  const columns: ColumnsType<ISupplierLedgerItem> = useMemo(
    () => [
      {
        dataIndex: 'transaction_date',
        key: 'transaction_date',
        title: 'Date',
        width: 110,
        render: (date: string) => formatDate(date),
      },
      {
        dataIndex: 'voucher_no',
        key: 'voucher_no',
        title: 'Voucher / Ref',
        width: 140,
        render: (text: string) => <Text strong>{text || '—'}</Text>,
      },
      {
        dataIndex: 'supplier_name',
        key: 'supplier_name',
        title: 'Supplier',
        render: (name: string, record) => (
          <Space direction='vertical' size={0}>
            <Text strong>{name}</Text>
            <Text type='secondary' style={{ fontSize: 12 }}>
              {record.supplier_phone || ''}
            </Text>
          </Space>
        ),
      },
      {
        dataIndex: 'transaction_type',
        key: 'transaction_type',
        title: 'Transaction Type',
        width: 150,
        render: (type: SupplierLedgerTransactionType) => getTransactionTag(type),
      },
      {
        dataIndex: 'purchase_number',
        key: 'purchase_number',
        title: 'Purchase Ref',
        width: 140,
        render: (_: unknown, record) =>
          record.purchase_number || record.payment_number || '—',
      },
      {
        dataIndex: 'amount',
        key: 'debit',
        title: 'Debit (-) Paid',
        width: 130,
        align: 'right',
        render: (_: unknown, record) =>
          record.type === 'DEBIT' ? (
            <Text type='success' strong>
              ৳{numberWithComma(record.amount)}
            </Text>
          ) : (
            '—'
          ),
      },
      {
        dataIndex: 'amount',
        key: 'credit',
        title: 'Credit (+) Billed',
        width: 130,
        align: 'right',
        render: (_: unknown, record) =>
          record.type === 'CREDIT' ? (
            <Text type='danger' strong>
              ৳{numberWithComma(record.amount)}
            </Text>
          ) : (
            '—'
          ),
      },
      {
        dataIndex: 'balance',
        key: 'balance',
        title: 'Running Balance',
        width: 140,
        align: 'right',
        render: (balance: number) => {
          const num = Number(balance || 0);
          return (
            <Text strong style={{ color: num > 0 ? '#cf1322' : '#3f8600' }}>
              ৳{numberWithComma(num)}
            </Text>
          );
        },
      },
      {
        dataIndex: 'description',
        key: 'description',
        title: 'Description',
        render: (desc?: string) => desc || '—',
      },
    ],
    [],
  );

  return (
    <ReportContainer
      title='Supplier Ledger Report'
      options={{ showSearch: true, showDateRange: true }}
      exportExcel={
        data?.data
          ? {
              data: data.data,
              fileName: 'Supplier_Ledger_Report',
              columns: columns,
              summary: {
                supplier_name: 'Grand Total:',
                debit: `৳${numberWithComma(summary.total_debit)}`,
                credit: `৳${numberWithComma(summary.total_credit)}`,
                balance: `৳${numberWithComma(summary.current_balance)}`,
              },
            }
          : undefined
      }
      additionalFilter={
        <Space wrap>
          <SelectSupplier
            standalone
            placeholder='Filter by Supplier'
            style={{ width: 220 }}
            value={query.supplier_id ? Number(query.supplier_id) : undefined}
            onChange={(val) => setQuery({ supplier_id: val })}
          />
          <Select
            allowClear
            placeholder='Filter by Type'
            style={{ width: 130 }}
            value={query.type}
            onChange={(val) => setQuery({ type: val })}
            options={[
              { label: 'Debit (-)', value: 'DEBIT' },
              { label: 'Credit (+)', value: 'CREDIT' },
            ]}
          />
          <Select
            allowClear
            placeholder='Transaction Type'
            style={{ width: 170 }}
            value={query.transaction_type}
            onChange={(val) => setQuery({ transaction_type: val })}
            options={[
              { label: 'Purchase Invoice', value: 'PURCHASE_INVOICE' },
              { label: 'Payment Made', value: 'PURCHASE_PAYMENT' },
              { label: 'Supplier Payment', value: 'SUPPLIER_PAYMENT' },
              { label: 'Purchase Return', value: 'PURCHASE_RETURN' },
              { label: 'Balance Adjustment', value: 'BALANCE_ADJUSTMENT' },
              { label: 'Opening Balance', value: 'OPENING_BALANCE' },
              { label: 'Manual', value: 'MANUAL' },
            ]}
          />
        </Space>
      }
    >
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={8}>
          <Card size='small'>
            <Statistic
              title='Total Billed (Credit)'
              value={numberWithComma(summary.total_credit)}
              prefix='৳'
              valueStyle={{ color: '#cf1322' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card size='small'>
            <Statistic
              title='Total Paid / Returned (Debit)'
              value={numberWithComma(summary.total_debit)}
              prefix='৳'
              valueStyle={{ color: '#3f8600' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card size='small'>
            <Statistic
              title='Net Payable / Balance'
              value={numberWithComma(summary.current_balance)}
              prefix='৳'
              valueStyle={{
                color: summary.current_balance > 0 ? '#cf1322' : '#3f8600',
              }}
            />
          </Card>
        </Col>
      </Row>

      <AntTable<ISupplierLedgerItem>
        columns={columns}
        dataSource={data?.data || []}
        loading={isLoading || isFetching}
        total={data?.total || 0}
        rowKey='id'
      />
    </ReportContainer>
  );
};

export default SupplierLedgerReport;
