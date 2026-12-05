import { Button, Card, Col, DatePicker, Row, Select, Space, Statistic, Tag, Tooltip } from 'antd';
import { PrinterOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { useNavigate } from 'react-router';
import { useAppDispatch } from '../../../../app/hooks/hooks';
import { openModal } from '../../../../app/features/modalSlice';
import useCheckPermission from '../../../../common/hooks/useCheckPermission';
import { useQueryParams } from '../../../../common/hooks/useQueryParams';
import ContainerLayout from '../../../../layout/components/ContainerLayout';
import AntTable from '../../../../common/Table/AntTable';
import Iconify from '../../../../common/Table/Iconify';
import ViewButton from '../../../../common/Button/ViewButton';
import { useGetAccountSelectQuery } from '../../../../common/SelectWithApi/SelectEndpoints';
import {
  dateAndTimeFormat,
  formatLabel,
} from '../../../../common/utils/helper.function';
import {
  useGetBalanceAdjustmentListQuery,
  useGetBalanceAdjustmentSummaryQuery,
} from '../api/balanceAdjustmentEndpoints';
import type { IBalanceAdjustmentList } from '../types/balanceAdjustmentTypes';
import CreateBalanceAdjustment from '../components/CreateBalanceAdjustment';
import ViewBalanceAdjustment from '../components/ViewBalanceAdjustment';

const ADJUSTMENT_TYPE_FILTER_OPTIONS = [
  { label: 'INCREASE', value: 'INCREASE' },
  { label: 'DECREASE', value: 'DECREASE' },
];

const BalanceAdjustmentList = () => {
  const { can_create } = useCheckPermission('BALANCE_ADJUSTMENT');
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { query, setQuery } = useQueryParams();
  const { data, isLoading, isFetching } = useGetBalanceAdjustmentListQuery(query);
  const { data: summaryData } = useGetBalanceAdjustmentSummaryQuery();
  const { data: accountSelectData } = useGetAccountSelectQuery();

  const adjustments = data?.data || [];
  const summary = summaryData?.data;
  const accountOptions = (accountSelectData?.data || []).map((acc) => ({
    label: `${acc.name}${acc.account_number ? ` (${acc.account_number})` : ''}`,
    value: String(acc.id),
  }));

  const handleExportCsv = () => {
    const headers = [
      'ID',
      'Adjustment Date',
      'Adjustment No',
      'Account',
      'Account Type',
      'Type',
      'Amount',
      'Reason',
    ];
    const escapeCell = (val: unknown) => {
      const str = String(val ?? '').replace(/"/g, '""');
      return `"${str}"`;
    };
    const rows = adjustments.map((item) => [
      item.id,
      item.adjustment_date,
      item.adjustment_number,
      item.account_name || '',
      item.account_type || '',
      item.type,
      Number(item.amount || 0).toFixed(2),
      item.reason || '',
    ]);
    const csvContent = [
      headers.map(escapeCell).join(','),
      ...rows.map((r) => r.map(escapeCell).join(',')),
    ].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `balance-adjustments-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <ContainerLayout
      onClick={() =>
        dispatch(
          openModal({
            title: 'Create Balance Adjustment',
            content: <CreateBalanceAdjustment />,
            open: true,
            width: 640,
          }),
        )
      }
      title='Balance Adjustment List'
      options={{ showButton: can_create }}
      additionalFilter={
        <>
          <Col xs={24} sm={8} lg={4}>
            <Select
              allowClear
              showSearch
              optionFilterProp='label'
              style={{ width: '100%' }}
              placeholder='Account'
              value={query.account_id ? String(query.account_id) : undefined}
              options={accountOptions}
              onChange={(val) => setQuery({ account_id: val || '' })}
            />
          </Col>
          <Col xs={24} sm={8} lg={4}>
            <Select
              allowClear
              style={{ width: '100%' }}
              placeholder='Adjustment Type'
              value={query.type || undefined}
              options={ADJUSTMENT_TYPE_FILTER_OPTIONS}
              onChange={(val) => setQuery({ type: val || '' })}
            />
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <DatePicker.RangePicker
              style={{ width: '100%' }}
              value={
                query.start_date && query.end_date
                  ? [dayjs(String(query.start_date)), dayjs(String(query.end_date))]
                  : null
              }
              onChange={(dates) => {
                if (dates && dates[0] && dates[1]) {
                  setQuery({
                    start_date: dates[0].format('YYYY-MM-DD'),
                    end_date: dates[1].format('YYYY-MM-DD'),
                  });
                } else {
                  setQuery({ start_date: '', end_date: '' });
                }
              }}
            />
          </Col>
          <Col>
            <Button
              onClick={handleExportCsv}
              disabled={!adjustments.length}
              icon={<Iconify icon='mdi:file-delimited-outline' />}
            >
              Export CSV
            </Button>
          </Col>
        </>
      }
    >
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={8}>
          <Card
            size='small'
            bordered
            style={{
              borderRadius: 8,
              background: '#e6f7ff',
              borderColor: '#91d5ff',
            }}
          >
            <Statistic
              title='Total Adjustments'
              value={summary?.totalAdjustments ?? data?.total ?? 0}
              valueStyle={{ color: '#096dd9', fontWeight: 700 }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card
            size='small'
            bordered
            style={{
              borderRadius: 8,
              background: '#f6ffed',
              borderColor: '#b7eb8f',
            }}
          >
            <Statistic
              title='Total Increased'
              value={summary?.totalIncreased ?? 0}
              precision={2}
              prefix='৳'
              valueStyle={{ color: '#389e0d', fontWeight: 700 }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card
            size='small'
            bordered
            style={{
              borderRadius: 8,
              background: '#fff2f0',
              borderColor: '#ffccc7',
            }}
          >
            <Statistic
              title='Total Decreased'
              value={summary?.totalDecreased ?? 0}
              precision={2}
              prefix='৳'
              valueStyle={{ color: '#cf1322', fontWeight: 700 }}
            />
          </Card>
        </Col>
      </Row>
      <AntTable<IBalanceAdjustmentList>
        dataSource={adjustments}
        rowKey='id'
        bordered
        size='small'
        loading={isFetching || isLoading}
        total={data?.total}
        columns={[
          {
            dataIndex: 'adjustment_date',
            key: 'adjustment_date',
            title: 'Date',
            width: 140,
            render: (text) => dateAndTimeFormat(text),
          },
          {
            dataIndex: 'adjustment_number',
            key: 'adjustment_number',
            title: 'Adjustment No',
            width: 150,
            render: (text) => <Tag color='blue'>{text}</Tag>,
          },
          {
            dataIndex: 'account_name',
            key: 'account_name',
            title: 'Account',
            render: (text, record) => (
              <Space direction='vertical' size={0}>
                <span><strong>{text || '-'}</strong></span>
                <span style={{ fontSize: 11, color: '#888' }}>
                  {formatLabel(record.account_type || '')}
                </span>
              </Space>
            ),
          },
          {
            dataIndex: 'type',
            key: 'type',
            title: 'Type',
            width: 120,
            align: 'center',
            render: (val) => (
              <Tag color={val === 'INCREASE' ? 'green' : 'red'}>
                {val}
              </Tag>
            ),
          },
          {
            dataIndex: 'amount',
            key: 'amount',
            title: 'Amount',
            align: 'right',
            width: 130,
            render: (val, record) => (
              <strong style={{ color: record.type === 'INCREASE' ? '#52c41a' : '#ff4d4f' }}>
                {record.type === 'INCREASE' ? '+' : '-'} ৳{' '}
                {Number(val || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </strong>
            ),
          },
          {
            dataIndex: 'reason',
            key: 'reason',
            title: 'Reason',
            render: (val) => val || '-',
          },
          {
            title: 'Action',
            key: 'action',
            width: 110,
            align: 'center',
            render: (_text, record) => (
              <Space size='small'>
                <ViewButton
                  onClick={() =>
                    dispatch(
                      openModal({
                        title: 'View Balance Adjustment',
                        content: <ViewBalanceAdjustment id={record.id} />,
                        open: true,
                        width: 600,
                      }),
                    )
                  }
                />
                <Tooltip title='Print Voucher'>
                  <Button
                    size='small'
                    icon={<PrinterOutlined />}
                    onClick={() => navigate(`/account/balance-adjustment/${record.id}`)}
                  />
                </Tooltip>
              </Space>
            ),
          },
        ]}
      />
    </ContainerLayout>
  );
};

export default BalanceAdjustmentList;
