import {
  DollarOutlined,
  LockOutlined,
  PlusOutlined,
  PrinterOutlined,
  SwapOutlined,
  UnlockOutlined,
} from '@ant-design/icons';
import {
  Alert,
  Button,
  Card,
  Col,
  DatePicker,
  Flex,
  Row,
  Select,
  Space,
  Statistic,
  Tag,
  Tooltip,
  Typography,
} from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import ViewButton from '../../../../common/Button/ViewButton';
import { useActiveLocation } from '../../../../common/hooks/useActiveLocation';
import useCheckPermission from '../../../../common/hooks/useCheckPermission';
import { useQueryParams } from '../../../../common/hooks/useQueryParams';
import { useGetAccountSelectQuery } from '../../../../common/SelectWithApi/SelectEndpoints';
import AntTable from '../../../../common/Table/AntTable';
import { dateAndTimeFormat } from '../../../../common/utils/helper.function';
import ContainerLayout from '../../../../layout/components/ContainerLayout';
import {
  useGetActiveCashDrawerQuery,
  useGetCashDrawerListQuery,
  useGetCashDrawerSummaryQuery,
} from '../api/cashDrawerEndpoints';
import CashDrawerMovementModal from '../components/CashDrawerMovementModal';
import CloseCashDrawerModal from '../components/CloseCashDrawerModal';
import OpenCashDrawerModal from '../components/OpenCashDrawerModal';
import PrintCashDrawerReport from '../components/PrintCashDrawerReport';
import ViewCashDrawerDrawer from '../components/ViewCashDrawerDrawer';
import type { CashDrawerStatus, ICashDrawerListItem } from '../types/cashDrawerTypes';

const { Text } = Typography;

const STATUS_OPTIONS: Array<{ label: string; value: CashDrawerStatus }> = [
  { label: 'OPEN', value: 'OPEN' },
  { label: 'CLOSED', value: 'CLOSED' },
];

const formatCurrency = (val: number | null | undefined) =>
  `৳${Number(val || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const CashDrawerList = () => {
  const { can_create, can_update } = useCheckPermission('CASH_DRAWER');
  const { isBranch, isWarehouse } = useActiveLocation();
  const { query, setQuery } = useQueryParams();

  const [openModalVisible, setOpenModalVisible] = useState(false);
  const [movementModalState, setMovementModalState] = useState<{
    open: boolean;
    sessionId: number | null;
    sessionNumber?: string;
  }>({ open: false, sessionId: null });
  const [closeModalState, setCloseModalState] = useState<{
    open: boolean;
    sessionId: number | null;
  }>({ open: false, sessionId: null });
  const [viewDrawerState, setViewDrawerState] = useState<{
    open: boolean;
    sessionId: number | null;
  }>({ open: false, sessionId: null });
  const [xReportOpen, setXReportOpen] = useState(false);

  const { data, isLoading, isFetching } = useGetCashDrawerListQuery(query);
  const { data: summaryData } = useGetCashDrawerSummaryQuery();
  const { data: activeData } = useGetActiveCashDrawerQuery();
  const { data: accountSelectData } = useGetAccountSelectQuery();

  const sessions = data?.data || [];
  const summary = summaryData?.data;
  const activeSession = activeData?.data ?? null;

  const cashAccountOptions = (accountSelectData?.data || [])
    .filter((acc) => acc.account_type === 'CASH')
    .map((acc) => ({
      label: `${acc.name}${acc.account_number ? ` (${acc.account_number})` : ''}`,
      value: String(acc.id),
    }));

  return (
    <ContainerLayout
      title='Cash Drawer Sessions'
      buttonText='Open Cash Drawer'
      onClick={() => setOpenModalVisible(true)}
      options={{ showButton: can_create && isBranch }}
      additionalFilter={
        <Space wrap>
          <Select
            allowClear
            placeholder='Status'
            options={STATUS_OPTIONS}
            value={query.status as string | undefined}
            onChange={(val) => setQuery({ status: val })}
            style={{ width: 130 }}
          />
          <Select
            allowClear
            showSearch
            optionFilterProp='label'
            placeholder='Cash Account'
            options={cashAccountOptions}
            value={query.account_id ? String(query.account_id) : undefined}
            onChange={(val) => setQuery({ account_id: val })}
            style={{ width: 200 }}
          />
          <DatePicker.RangePicker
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
                setQuery({ start_date: undefined, end_date: undefined });
              }
            }}
          />
        </Space>
      }
    >
      <Space direction='vertical' size={16} style={{ width: '100%' }}>
        <Row gutter={[16, 16]}>
          <Col xs={24} sm={12} lg={6}>
            <Card size='small'>
              <Statistic
                title='Active Open Drawers'
                value={summary?.open_drawers_count ?? 0}
                prefix={<UnlockOutlined style={{ color: '#16a34a' }} />}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card size='small'>
              <Statistic
                title='Total Opening Cash'
                value={summary?.total_opening_cash ?? 0}
                precision={2}
                prefix='৳'
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card size='small'>
              <Statistic
                title='Total Expected Cash'
                value={summary?.total_expected_cash ?? 0}
                precision={2}
                prefix='৳'
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card size='small'>
              <Statistic
                title='Net Shift Variance'
                value={summary?.net_variance_amount ?? 0}
                precision={2}
                prefix='৳'
                valueStyle={{
                  color:
                    (summary?.net_variance_amount ?? 0) === 0
                      ? '#16a34a'
                      : (summary?.net_variance_amount ?? 0) > 0
                        ? '#2563eb'
                        : '#dc2626',
                }}
              />
            </Card>
          </Col>
        </Row>

        {isWarehouse ? (
          <Alert
            type='warning'
            showIcon
            message='Cash drawer operations are only available for Branch locations. Switch to a Branch to open or manage cash drawers.'
          />
        ) : activeSession ? (
          <Alert
            type='success'
            showIcon
            icon={<DollarOutlined />}
            message={
              <Flex wrap='wrap' align='center' justify='space-between' gap={12}>
                <Space wrap size={12}>
                  <Text strong>
                    Active Drawer: {activeSession.session_number} ({activeSession.account_name})
                  </Text>
                  <Text type='secondary'>
                    Opening: <Text strong>{formatCurrency(activeSession.opening_cash)}</Text>
                  </Text>
                  <Text type='secondary'>
                    Live Expected Cash:{' '}
                    <Text strong style={{ color: '#1d4ed8' }}>
                      {formatCurrency(activeSession.expected_cash)}
                    </Text>
                  </Text>
                </Space>
                <Space>
                  <Button
                    size='small'
                    icon={<PrinterOutlined />}
                    onClick={() => setXReportOpen(true)}
                  >
                    X-Report
                  </Button>
                  {can_update && (
                    <>
                      <Button
                        size='small'
                        icon={<SwapOutlined />}
                        onClick={() =>
                          setMovementModalState({
                            open: true,
                            sessionId: activeSession.id,
                            sessionNumber: activeSession.session_number,
                          })
                        }
                      >
                        Cash In / Out
                      </Button>
                      <Button
                        size='small'
                        type='primary'
                        danger
                        icon={<LockOutlined />}
                        onClick={() =>
                          setCloseModalState({ open: true, sessionId: activeSession.id })
                        }
                      >
                        Close Drawer
                      </Button>
                    </>
                  )}
                </Space>
              </Flex>
            }
          />
        ) : (
          <Alert
            type='warning'
            showIcon
            message={
              <Flex wrap='wrap' align='center' justify='space-between' gap={8}>
                <span>
                  {isBranch
                    ? 'No cash drawer is currently open in the selected branch.'
                    : 'Select a specific Branch from the top navbar to open a new cash drawer.'}
                </span>
                {can_create && isBranch && (
                  <Button
                    size='small'
                    type='primary'
                    icon={<PlusOutlined />}
                    onClick={() => setOpenModalVisible(true)}
                  >
                    Open Drawer Now
                  </Button>
                )}
              </Flex>
            }
          />
        )}

        <AntTable<ICashDrawerListItem>
          rowKey='id'
          loading={isLoading || isFetching}
          dataSource={sessions}
          total={data?.total || 0}
          columns={[
            {
              title: 'Session No',
              dataIndex: 'session_number',
              key: 'session_number',
              render: (val: string) => <Text strong>{val}</Text>,
            },
            {
              title: 'Cash Account',
              dataIndex: 'account_name',
              key: 'account_name',
            },
            {
              title: 'Branch',
              dataIndex: 'branch_name',
              key: 'branch_name',
              render: (val: string | null) => val || 'Global',
            },
            {
              title: 'Opened By',
              dataIndex: 'opened_by_name',
              key: 'opened_by_name',
              render: (val: string | null) => val || '-',
            },
            {
              title: 'Opened At',
              dataIndex: 'opened_at',
              key: 'opened_at',
              render: (val: string) => dateAndTimeFormat(val),
            },
            {
              title: 'Opening',
              dataIndex: 'opening_cash',
              key: 'opening_cash',
              render: (val: number) => formatCurrency(val),
            },
            {
              title: 'Expected',
              dataIndex: 'expected_cash',
              key: 'expected_cash',
              render: (val: number) => formatCurrency(val),
            },
            {
              title: 'Closing',
              dataIndex: 'closing_cash',
              key: 'closing_cash',
              render: (val: number | null) => (val !== null ? formatCurrency(val) : '-'),
            },
            {
              title: 'Variance',
              dataIndex: 'variance_amount',
              key: 'variance_amount',
              render: (val: number, record: ICashDrawerListItem) =>
                record.status === 'OPEN' ? (
                  '-'
                ) : (
                  <Tag color={val === 0 ? 'green' : val > 0 ? 'blue' : 'red'}>
                    {formatCurrency(val)}
                  </Tag>
                ),
            },
            {
              title: 'Status',
              dataIndex: 'status',
              key: 'status',
              render: (val: CashDrawerStatus) => (
                <Tag color={val === 'OPEN' ? 'green' : 'default'}>{val}</Tag>
              ),
            },
            {
              title: 'Action',
              key: 'action',
              render: (_: unknown, record: ICashDrawerListItem) => (
                <Space size='small'>
                  <ViewButton
                    onClick={() =>
                      setViewDrawerState({ open: true, sessionId: record.id })
                    }
                  />
                  {record.status === 'OPEN' && can_update && (
                    <>
                      <Tooltip title='Cash In / Out'>
                        <Button
                          size='small'
                          icon={<SwapOutlined />}
                          onClick={() =>
                            setMovementModalState({
                              open: true,
                              sessionId: record.id,
                              sessionNumber: record.session_number,
                            })
                          }
                        />
                      </Tooltip>
                      <Tooltip title='Close Drawer'>
                        <Button
                          size='small'
                          danger
                          icon={<LockOutlined />}
                          onClick={() =>
                            setCloseModalState({ open: true, sessionId: record.id })
                          }
                        />
                      </Tooltip>
                    </>
                  )}
                </Space>
              ),
            },
          ]}
        />
      </Space>

      <OpenCashDrawerModal
        open={openModalVisible}
        onClose={() => setOpenModalVisible(false)}
      />

      <CashDrawerMovementModal
        open={movementModalState.open}
        sessionId={movementModalState.sessionId}
        sessionNumber={movementModalState.sessionNumber}
        onClose={() => setMovementModalState({ open: false, sessionId: null })}
      />

      <CloseCashDrawerModal
        open={closeModalState.open}
        sessionId={closeModalState.sessionId}
        onClose={() => setCloseModalState({ open: false, sessionId: null })}
      />

      <ViewCashDrawerDrawer
        open={viewDrawerState.open}
        sessionId={viewDrawerState.sessionId}
        onClose={() => setViewDrawerState({ open: false, sessionId: null })}
      />

      <PrintCashDrawerReport
        open={xReportOpen}
        session={activeSession}
        onClose={() => setXReportOpen(false)}
      />
    </ContainerLayout>
  );
};

export default CashDrawerList;
