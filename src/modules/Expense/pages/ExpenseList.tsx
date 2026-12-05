import { useState } from 'react';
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
  Tooltip,
  Typography,
} from 'antd';
import { PrinterOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { useNavigate } from 'react-router';
import { useAppDispatch } from '../../../app/hooks/hooks';
import { openModal } from '../../../app/features/modalSlice';
import useCheckPermission from '../../../common/hooks/useCheckPermission';
import { useQueryParams } from '../../../common/hooks/useQueryParams';
import ContainerLayout from '../../../layout/components/ContainerLayout';
import AntTable from '../../../common/Table/AntTable';
import Iconify from '../../../common/Table/Iconify';
import ViewButton from '../../../common/Button/ViewButton';
import DeleteButton from '../../../common/Button/DeleteButton';
import {
  useGetAccountHeadSelectQuery,
  useGetAccountSelectQuery,
} from '../../../common/SelectWithApi/SelectEndpoints';
import { dateAndTimeFormat } from '../../../common/utils/helper.function';
import { numberWithComma } from '../../../common/utils/numberFormate';
import {
  useDeleteExpenseMutation,
  useGetExpenseListQuery,
  useGetExpenseSummaryQuery,
} from '../api/expenseEndpoints';
import type { IExpense, IExpenseQuery } from '../types/expense.types';
import CreateExpenseModal from '../components/CreateExpenseModal';
import ViewExpenseModal from '../components/ViewExpenseModal';

const ExpenseList = () => {
  const { can_create, can_delete } = useCheckPermission('EXPENSE');
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { query, setQuery } = useQueryParams<IExpenseQuery>();
  const { data, isLoading, isFetching } = useGetExpenseListQuery(query);
  const { data: summaryData } = useGetExpenseSummaryQuery();
  const { data: accountSelectData } = useGetAccountSelectQuery();
  const { data: headSelectData } = useGetAccountHeadSelectQuery({
    account_category: 'EXPENSE',
  });
  const [deleteExpense] = useDeleteExpenseMutation();
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const expenses = data?.data || [];
  const summary = summaryData?.data;

  const accountOptions = (accountSelectData?.data || []).map((acc) => ({
    label: `${acc.name}${acc.account_number ? ` (${acc.account_number})` : ''}`,
    value: String(acc.id),
  }));

  const headOptions = (headSelectData?.data || []).map((head) => ({
    label: head.code ? `${head.code} - ${head.name}` : head.name,
    value: String(head.id),
  }));

  const handleDelete = async (id: number) => {
    setDeletingId(id);
    try {
      await deleteExpense(id).unwrap();
    } finally {
      setDeletingId(null);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'ID',
      'Expense Date',
      'Voucher No',
      'Reference No',
      'Payment Account',
      'Account Type',
      'Expense Heads',
      'Items',
      'Total Amount',
      'Recorded By',
    ];
    const escapeCell = (val: unknown) => {
      const str = String(val ?? '').replace(/"/g, '""');
      return `"${str}"`;
    };
    const rows = expenses.map((item) => [
      item.id,
      item.expense_date,
      item.voucher_no,
      item.reference_no || '',
      item.account_name || '',
      item.account_type || '',
      (item.expense_head_names || []).join(' | '),
      item.total_items || 0,
      Number(item.total_amount || 0).toFixed(2),
      item.created_by_name || '',
    ]);
    const csvContent = [
      headers.map(escapeCell).join(','),
      ...rows.map((r) => r.map(escapeCell).join(',')),
    ].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `expenses-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <ContainerLayout
      onClick={() =>
        dispatch(
          openModal({
            title: 'Record New Expense',
            content: <CreateExpenseModal />,
            open: true,
            width: 720,
          }),
        )
      }
      title='Expense Voucher List'
      options={{ showButton: can_create }}
      additionalFilter={
        <>
          <Col xs={24} sm={8} lg={4}>
            <Select
              allowClear
              showSearch
              optionFilterProp='label'
              style={{ width: '100%' }}
              placeholder='Payment Account'
              value={query.account_id ? String(query.account_id) : undefined}
              options={accountOptions}
              onChange={(val) => setQuery({ account_id: val || '' })}
            />
          </Col>
          <Col xs={24} sm={8} lg={4}>
            <Select
              allowClear
              showSearch
              optionFilterProp='label'
              style={{ width: '100%' }}
              placeholder='Expense Head'
              value={query.head_id ? String(query.head_id) : undefined}
              options={headOptions}
              onChange={(val) => setQuery({ head_id: val || '' })}
            />
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <DatePicker.RangePicker
              style={{ width: '100%' }}
              value={
                query.from_date && query.to_date
                  ? [dayjs(query.from_date), dayjs(query.to_date)]
                  : null
              }
              onChange={(dates) => {
                if (dates && dates[0] && dates[1]) {
                  setQuery({
                    from_date: dates[0].format('YYYY-MM-DD'),
                    to_date: dates[1].format('YYYY-MM-DD'),
                  });
                } else {
                  setQuery({ from_date: '', to_date: '' });
                }
              }}
            />
          </Col>
          <Col>
            <Button
              icon={<Iconify icon='mdi:file-export-outline' />}
              onClick={handleExportCsv}
              disabled={expenses.length === 0}
            >
              Export CSV
            </Button>
          </Col>
        </>
      }
    >
      <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
        <Col xs={12} sm={6}>
          <Card size='small'>
            <Statistic
              title='Total Vouchers'
              value={summary?.totalExpenses || 0}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size='small'>
            <Statistic
              title='Total Expenses'
              value={Number(summary?.totalAmount || 0)}
              precision={2}
              prefix='৳'
              valueStyle={{ color: '#cf1322' }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size='small'>
            <Statistic
              title='This Month'
              value={Number(summary?.thisMonthAmount || 0)}
              precision={2}
              prefix='৳'
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size='small'>
            <Statistic
              title='Today'
              value={Number(summary?.todayAmount || 0)}
              precision={2}
              prefix='৳'
            />
          </Card>
        </Col>
      </Row>

      <AntTable<IExpense>
        dataSource={expenses}
        rowKey='id'
        bordered
        size='small'
        loading={isFetching || isLoading}
        total={data?.total}
        columns={[
          {
            dataIndex: 'expense_date',
            key: 'expense_date',
            title: 'Date',
            width: 120,
            render: (text) => dateAndTimeFormat(text),
          },
          {
            dataIndex: 'voucher_no',
            key: 'voucher_no',
            title: 'Voucher No',
            width: 135,
            render: (text) => <Tag color='blue'>{text}</Tag>,
          },
          {
            dataIndex: 'reference_no',
            key: 'reference_no',
            title: 'Reference',
            width: 130,
            render: (text) => text || '-',
          },
          {
            dataIndex: 'account_name',
            key: 'account_name',
            title: 'Payment Account',
            render: (text, record) => (
              <Space direction='vertical' size={0}>
                <span>
                  <strong>{text}</strong>
                </span>
                {record.account_type && (
                  <span style={{ fontSize: 11, color: '#888' }}>
                    {record.account_type}
                  </span>
                )}
              </Space>
            ),
          },
          {
            dataIndex: 'expense_head_names',
            key: 'expense_head_names',
            title: 'Expense Heads',
            render: (heads?: string[]) =>
              heads && heads.length > 0 ? (
                <Space wrap size={[0, 4]}>
                  {heads.map((head, idx) => (
                    <Tag key={idx} color='purple'>
                      {head}
                    </Tag>
                  ))}
                </Space>
              ) : (
                '-'
              ),
          },
          {
            dataIndex: 'total_items',
            key: 'total_items',
            title: 'Items',
            width: 75,
            align: 'center',
          },
          {
            dataIndex: 'total_amount',
            key: 'total_amount',
            title: 'Total Amount',
            width: 140,
            align: 'right',
            render: (amount: number | string) => (
              <Typography.Text strong style={{ color: '#cf1322' }}>
                ৳ {numberWithComma(Number(amount || 0))}
              </Typography.Text>
            ),
          },
          {
            dataIndex: 'created_by_name',
            key: 'created_by_name',
            title: 'Recorded By',
            width: 120,
            render: (name) => name || '-',
          },
          {
            title: 'Action',
            key: 'action',
            width: 120,
            align: 'center',
            render: (_, record) => (
              <Space size='small'>
                <ViewButton
                  onClick={() =>
                    dispatch(
                      openModal({
                        title: `Expense Voucher: ${record.voucher_no}`,
                        content: <ViewExpenseModal id={record.id} />,
                        open: true,
                        width: 700,
                      }),
                    )
                  }
                />
                <Tooltip title='Print Voucher'>
                  <Button
                    size='small'
                    icon={<PrinterOutlined />}
                    onClick={() => navigate(`/expenses/${record.id}`)}
                  />
                </Tooltip>
                <DeleteButton
                  can_delete={can_delete}
                  onClick={() => handleDelete(record.id)}
                  loading={deletingId === record.id}
                />
              </Space>
            ),
          },
        ]}
      />
    </ContainerLayout>
  );
};

export default ExpenseList;
