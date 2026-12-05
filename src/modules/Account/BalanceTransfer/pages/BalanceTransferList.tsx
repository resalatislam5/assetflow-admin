import { Button, Card, Col, DatePicker, Row, Select, Space, Statistic, Tag, Tooltip } from 'antd';
import { ArrowRightOutlined, PrinterOutlined } from '@ant-design/icons';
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
  useGetBalanceTransferListQuery,
  useGetBalanceTransferSummaryQuery,
} from '../api/balanceTransferEndpoints';
import type { IBalanceTransferList } from '../types/balanceTransferTypes';
import CreateBalanceTransfer from '../components/CreateBalanceTransfer';
import ViewBalanceTransfer from '../components/ViewBalanceTransfer';

const BalanceTransferList = () => {
  const { can_create } = useCheckPermission('BALANCE_TRANSFER');
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { query, setQuery } = useQueryParams();
  const { data, isLoading, isFetching } = useGetBalanceTransferListQuery(query);
  const { data: summaryData } = useGetBalanceTransferSummaryQuery();
  const { data: accountSelectData } = useGetAccountSelectQuery();

  const transfers = data?.data || [];
  const summary = summaryData?.data;
  const accountOptions = (accountSelectData?.data || []).map((acc) => ({
    label: `${acc.name}${acc.account_number ? ` (${acc.account_number})` : ''}`,
    value: String(acc.id),
  }));

  const handleExportCsv = () => {
    const headers = [
      'ID',
      'Transfer Date',
      'Transfer No',
      'From Account',
      'From Type',
      'To Account',
      'To Type',
      'Amount',
      'Charge',
      'Reference',
    ];
    const escapeCell = (val: unknown) => {
      const str = String(val ?? '').replace(/"/g, '""');
      return `"${str}"`;
    };
    const rows = transfers.map((item) => [
      item.id,
      item.transfer_date,
      item.transfer_number,
      item.from_account_name || '',
      item.from_account_type || '',
      item.to_account_name || '',
      item.to_account_type || '',
      Number(item.amount || 0).toFixed(2),
      Number(item.charge_amount || 0).toFixed(2),
      item.reference || '',
    ]);
    const csvContent = [
      headers.map(escapeCell).join(','),
      ...rows.map((r) => r.map(escapeCell).join(',')),
    ].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `balance-transfers-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <ContainerLayout
      onClick={() =>
        dispatch(
          openModal({
            title: 'Create Balance Transfer',
            content: <CreateBalanceTransfer />,
            open: true,
            width: 680,
          }),
        )
      }
      title='Balance Transfer List'
      options={{ showButton: can_create }}
      additionalFilter={
        <>
          <Col xs={24} sm={8} lg={4}>
            <Select
              allowClear
              showSearch
              optionFilterProp='label'
              style={{ width: '100%' }}
              placeholder='From Account'
              value={query.from_account_id ? String(query.from_account_id) : undefined}
              options={accountOptions}
              onChange={(val) => setQuery({ from_account_id: val || '' })}
            />
          </Col>
          <Col xs={24} sm={8} lg={4}>
            <Select
              allowClear
              showSearch
              optionFilterProp='label'
              style={{ width: '100%' }}
              placeholder='To Account'
              value={query.to_account_id ? String(query.to_account_id) : undefined}
              options={accountOptions}
              onChange={(val) => setQuery({ to_account_id: val || '' })}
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
              disabled={!transfers.length}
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
              title='Total Transfers'
              value={summary?.totalTransfers ?? data?.total ?? 0}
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
              title='Total Transferred Amount'
              value={summary?.totalTransferredAmount ?? 0}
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
              background: '#fff7e6',
              borderColor: '#ffd591',
            }}
          >
            <Statistic
              title='Total Charges'
              value={summary?.totalCharges ?? 0}
              precision={2}
              prefix='৳'
              valueStyle={{ color: '#d46b08', fontWeight: 700 }}
            />
          </Card>
        </Col>
      </Row>
      <AntTable<IBalanceTransferList>
        dataSource={transfers}
        rowKey='id'
        bordered
        size='small'
        loading={isFetching || isLoading}
        total={data?.total}
        columns={[
          {
            dataIndex: 'transfer_date',
            key: 'transfer_date',
            title: 'Date',
            width: 140,
            render: (text) => dateAndTimeFormat(text),
          },
          {
            dataIndex: 'transfer_number',
            key: 'transfer_number',
            title: 'Transfer No',
            width: 150,
            render: (text) => <Tag color='blue'>{text}</Tag>,
          },
          {
            dataIndex: 'from_account_name',
            key: 'from_account_name',
            title: 'From Account',
            render: (text, record) => (
              <Space direction='vertical' size={0}>
                <span><strong>{text || '-'}</strong></span>
                <span style={{ fontSize: 11, color: '#888' }}>
                  {formatLabel(record.from_account_type || '')}
                </span>
              </Space>
            ),
          },
          {
            title: '',
            key: 'arrow',
            width: 40,
            align: 'center',
            render: () => <ArrowRightOutlined style={{ color: '#1890ff' }} />,
          },
          {
            dataIndex: 'to_account_name',
            key: 'to_account_name',
            title: 'To Account',
            render: (text, record) => (
              <Space direction='vertical' size={0}>
                <span><strong>{text || '-'}</strong></span>
                <span style={{ fontSize: 11, color: '#888' }}>
                  {formatLabel(record.to_account_type || '')}
                </span>
              </Space>
            ),
          },
          {
            dataIndex: 'amount',
            key: 'amount',
            title: 'Amount',
            align: 'right',
            width: 130,
            render: (val) => (
              <strong style={{ color: '#52c41a' }}>
                ৳ {Number(val || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </strong>
            ),
          },
          {
            dataIndex: 'charge_amount',
            key: 'charge_amount',
            title: 'Charge',
            align: 'right',
            width: 100,
            render: (val) => (
              Number(val) > 0
                ? `৳ ${Number(val).toLocaleString('en-US', { minimumFractionDigits: 2 })}`
                : '-'
            ),
          },
          {
            dataIndex: 'reference',
            key: 'reference',
            title: 'Reference',
            render: (val) => val || '-',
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
                        title: 'View Balance Transfer',
                        content: <ViewBalanceTransfer id={record.id} />,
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
                    onClick={() => navigate(`/account/balance-transfer/${record.id}`)}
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

export default BalanceTransferList;
