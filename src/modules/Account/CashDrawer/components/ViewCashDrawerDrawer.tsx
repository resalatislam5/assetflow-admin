import { PrinterOutlined } from '@ant-design/icons';
import {
  Button,
  Card,
  Col,
  Descriptions,
  Drawer,
  Flex,
  Row,
  Space,
  Spin,
  Table,
  Tag,
  Typography,
} from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { useGetSingleCashDrawerQuery } from '../api/cashDrawerEndpoints';
import type { ICashDrawerMovement, IDenominationItem } from '../types/cashDrawerTypes';
import PrintCashDrawerReport from './PrintCashDrawerReport';

const { Text } = Typography;

interface ViewCashDrawerDrawerProps {
  open: boolean;
  sessionId: number | null;
  onClose: () => void;
}

const formatCurrency = (val: number | null | undefined) =>
  `৳${Number(val || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const renderDenominationTags = (items: IDenominationItem[] | null | undefined) => {
  if (!items || items.length === 0) return '-';
  return (
    <Space wrap size={4}>
      {items.map((item) => (
        <Tag key={item.denomination}>
          ৳{item.denomination} × {item.count} = ৳
          {(item.denomination * item.count).toLocaleString()}
        </Tag>
      ))}
    </Space>
  );
};

const ViewCashDrawerDrawer = ({
  open,
  sessionId,
  onClose,
}: ViewCashDrawerDrawerProps) => {
  const [printOpen, setPrintOpen] = useState(false);

  const { data: sessionRes, isFetching } = useGetSingleCashDrawerQuery(sessionId ?? 0, {
    skip: !open || !sessionId,
  });

  const session = sessionRes?.data ?? null;

  return (
    <>
      <Drawer
        open={open}
        onClose={onClose}
        title={`Cash Drawer Session${session ? ` — ${session.session_number}` : ''}`}
        width={760}
        extra={
          session && (
            <Button
              type='primary'
              icon={<PrinterOutlined />}
              onClick={() => setPrintOpen(true)}
            >
              {session.status === 'OPEN' ? 'Print X-Report' : 'Print Z-Report'}
            </Button>
          )
        }
      >
        {isFetching || !session ? (
          <Flex justify='center' style={{ padding: '48px 0' }}>
            <Spin />
          </Flex>
        ) : (
          <Space direction='vertical' size={16} style={{ width: '100%' }}>
            <Card size='small' title='Session Overview'>
              <Descriptions column={2} size='small'>
                <Descriptions.Item label='Session Number'>
                  <Text strong>{session.session_number}</Text>
                </Descriptions.Item>
                <Descriptions.Item label='Status'>
                  <Tag color={session.status === 'OPEN' ? 'green' : 'default'}>
                    {session.status}
                  </Tag>
                </Descriptions.Item>
                <Descriptions.Item label='Cash Account'>
                  {session.account_name}
                </Descriptions.Item>
                <Descriptions.Item label='Branch'>
                  {session.branch_name || 'Global'}
                </Descriptions.Item>
                <Descriptions.Item label='Opened By'>
                  {session.opened_by_name || '-'}
                </Descriptions.Item>
                <Descriptions.Item label='Opened At'>
                  {dayjs(session.opened_at).format('YYYY-MM-DD hh:mm A')}
                </Descriptions.Item>
                <Descriptions.Item label='Closed By'>
                  {session.closed_by_name || '-'}
                </Descriptions.Item>
                <Descriptions.Item label='Closed At'>
                  {session.closed_at
                    ? dayjs(session.closed_at).format('YYYY-MM-DD hh:mm A')
                    : 'Active'}
                </Descriptions.Item>
                <Descriptions.Item label='Opening Notes' span={2}>
                  {session.opening_notes || '-'}
                </Descriptions.Item>
                <Descriptions.Item label='Closing Notes' span={2}>
                  {session.closing_notes || '-'}
                </Descriptions.Item>
              </Descriptions>
            </Card>

            <Card size='small' title='Cash Drawer Reconciliation'>
              <Descriptions column={2} size='small'>
                <Descriptions.Item label='Opening Cash'>
                  {formatCurrency(session.opening_cash)}
                </Descriptions.Item>
                <Descriptions.Item label='Expected Cash'>
                  <Text strong style={{ color: '#2563eb' }}>
                    {formatCurrency(session.expected_cash)}
                  </Text>
                </Descriptions.Item>
                <Descriptions.Item label='Cash Sales'>
                  +{formatCurrency(session.total_cash_sales)}
                </Descriptions.Item>
                <Descriptions.Item label='Cash Receipts'>
                  +{formatCurrency(session.total_cash_receipts)}
                </Descriptions.Item>
                <Descriptions.Item label='Cash In'>
                  +{formatCurrency(session.total_cash_in)}
                </Descriptions.Item>
                <Descriptions.Item label='Cash Out'>
                  -{formatCurrency(session.total_cash_out)}
                </Descriptions.Item>
                <Descriptions.Item label='Cash Refunds'>
                  -{formatCurrency(session.total_cash_refunds)}
                </Descriptions.Item>
                <Descriptions.Item label='Cash Expenses / Purchases'>
                  -{formatCurrency(session.total_cash_expenses)}
                </Descriptions.Item>
                <Descriptions.Item label='Closing Cash'>
                  {session.closing_cash !== null
                    ? formatCurrency(session.closing_cash)
                    : '-'}
                </Descriptions.Item>
                <Descriptions.Item label='Variance'>
                  <Tag
                    color={
                      session.variance_amount === 0
                        ? 'green'
                        : session.variance_amount > 0
                          ? 'blue'
                          : 'red'
                    }
                  >
                    {formatCurrency(session.variance_amount)}
                  </Tag>
                </Descriptions.Item>
              </Descriptions>
            </Card>

            {((session.opening_denominations && session.opening_denominations.length > 0) ||
              (session.closing_denominations && session.closing_denominations.length > 0)) && (
              <Card size='small' title='Cash Denomination Breakdown'>
                <Row gutter={[16, 12]}>
                  <Col xs={24} md={12}>
                    <Text strong style={{ display: 'block', marginBottom: 6, fontSize: 12 }}>
                      Opening Denominations
                    </Text>
                    {renderDenominationTags(session.opening_denominations)}
                  </Col>
                  <Col xs={24} md={12}>
                    <Text strong style={{ display: 'block', marginBottom: 6, fontSize: 12 }}>
                      Closing Denominations
                    </Text>
                    {renderDenominationTags(session.closing_denominations)}
                  </Col>
                </Row>
              </Card>
            )}

            <Card size='small' title='Digital & Bank Shift Summary'>
              <Descriptions column={2} size='small'>
                <Descriptions.Item label='Mobile Banking In'>
                  {formatCurrency(session.total_mobile_banking_in)}
                </Descriptions.Item>
                <Descriptions.Item label='Mobile Banking Out'>
                  {formatCurrency(session.total_mobile_banking_out)}
                </Descriptions.Item>
                <Descriptions.Item label='Bank / Card In'>
                  {formatCurrency(session.total_bank_in)}
                </Descriptions.Item>
                <Descriptions.Item label='Bank / Card Out'>
                  {formatCurrency(session.total_bank_out)}
                </Descriptions.Item>
              </Descriptions>
              {session.non_cash_accounts.length > 0 && (
                <Table
                  size='small'
                  pagination={false}
                  rowKey='account_id'
                  style={{ marginTop: 12 }}
                  dataSource={session.non_cash_accounts}
                  columns={[
                    { title: 'Account', dataIndex: 'account_name', key: 'account_name' },
                    {
                      title: 'Type',
                      dataIndex: 'account_type',
                      key: 'account_type',
                      render: (val: string) => (
                        <Tag color={val === 'MOBILE_BANKING' ? 'purple' : 'blue'}>{val}</Tag>
                      ),
                    },
                    {
                      title: 'In',
                      dataIndex: 'in_amount',
                      key: 'in_amount',
                      render: (v: number) => formatCurrency(v),
                    },
                    {
                      title: 'Out',
                      dataIndex: 'out_amount',
                      key: 'out_amount',
                      render: (v: number) => formatCurrency(v),
                    },
                    {
                      title: 'Net',
                      dataIndex: 'net_amount',
                      key: 'net_amount',
                      render: (v: number) => <Text strong>{formatCurrency(v)}</Text>,
                    },
                  ]}
                />
              )}
            </Card>

            <Card size='small' title='Mid-Shift Cash Movements'>
              <Table<ICashDrawerMovement>
                size='small'
                pagination={false}
                rowKey='id'
                dataSource={session.movements}
                locale={{ emptyText: 'No mid-shift cash movements recorded' }}
                columns={[
                  {
                    title: 'Number',
                    dataIndex: 'movement_number',
                    key: 'movement_number',
                  },
                  {
                    title: 'Type',
                    dataIndex: 'type',
                    key: 'type',
                    render: (val: string) => (
                      <Tag color={val === 'CASH_IN' ? 'green' : 'volcano'}>{val}</Tag>
                    ),
                  },
                  {
                    title: 'Amount',
                    dataIndex: 'amount',
                    key: 'amount',
                    render: (v: number) => formatCurrency(v),
                  },
                  { title: 'Reason', dataIndex: 'reason', key: 'reason' },
                  {
                    title: 'By',
                    dataIndex: 'created_by_name',
                    key: 'created_by_name',
                    render: (v: string | null) => v || '-',
                  },
                  {
                    title: 'Time',
                    dataIndex: 'created_at',
                    key: 'created_at',
                    render: (v: string) => dayjs(v).format('YYYY-MM-DD hh:mm A'),
                  },
                ]}
              />
            </Card>
          </Space>
        )}
      </Drawer>

      <PrintCashDrawerReport
        open={printOpen}
        session={session}
        onClose={() => setPrintOpen(false)}
      />
    </>
  );
};

export default ViewCashDrawerDrawer;
