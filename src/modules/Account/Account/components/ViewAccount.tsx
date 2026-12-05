import { Card, Descriptions, Spin, Table, Tabs, Tag, Typography } from 'antd';
import {
  dateAndTimeFormat,
  formatLabel,
} from '../../../../common/utils/helper.function';
import { getStatusTag, type StatusType } from '../../../../common/utils/status';
import {
  useGetAccountMiniLedgerQuery,
  useGetSingleAccountQuery,
} from '../api/accountEndpoints';
import type { IAccountMiniLedgerItem } from '../types/accountTypes';

type Props = {
  id: number;
};

const ViewAccount = ({ id }: Props) => {
  const { data: accountRes, isLoading } = useGetSingleAccountQuery(id);
  const { data: ledgerRes, isLoading: isLedgerLoading } =
    useGetAccountMiniLedgerQuery({ account_id: id });

  const account = accountRes?.data;
  const transactions = ledgerRes?.data?.transactions || [];

  return (
    <Card className='modal-container' size='small'>
      <Tabs
        defaultActiveKey='details'
        items={[
          {
            key: 'details',
            label: 'Account Details',
            children: (
              <Spin spinning={isLoading}>
                {account && (
                  <Descriptions
                    column={1}
                    bordered
                    size='small'
                    items={[
                      {
                        key: 'account_name',
                        label: 'Account Name',
                        children: <strong>{account.name}</strong>,
                      },
                      {
                        key: 'account_type',
                        label: 'Account Type',
                        children: formatLabel(account.account_type),
                      },
                      {
                        key: 'head_name',
                        label: 'Account Head',
                        children: (
                          <span>
                            {account.head_name || '—'}{' '}
                            {account.account_category && (
                              <Tag color='geekblue'>
                                {account.account_category}
                              </Tag>
                            )}
                          </span>
                        ),
                      },
                      {
                        key: 'scope',
                        label: 'Scope / Branch',
                        children: account.is_global ? (
                          <Tag color='blue'>GLOBAL</Tag>
                        ) : (
                          <Tag color='cyan'>
                            {account.branch_display_name || 'Unassigned'}
                          </Tag>
                        ),
                      },
                      ...(account.bank_name
                        ? [
                            {
                              key: 'bank_name',
                              label: 'Bank Name',
                              children: account.bank_name,
                            },
                          ]
                        : []),
                      ...(account.branch_name
                        ? [
                            {
                              key: 'branch_name',
                              label: 'Bank Branch',
                              children: account.branch_name,
                            },
                          ]
                        : []),
                      ...(account.account_number
                        ? [
                            {
                              key: 'account_number',
                              label: 'Account / Mobile Number',
                              children: account.account_number,
                            },
                          ]
                        : []),
                      {
                        key: 'opening_balance',
                        label: 'Opening Balance',
                        children: `৳ ${Number(account.opening_balance || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
                      },
                      {
                        key: 'current_balance',
                        label: 'Current Balance',
                        children: (
                          <strong
                            style={{
                              color:
                                Number(account.current_balance) >= 0
                                  ? '#52c41a'
                                  : '#ff4d4f',
                            }}
                          >
                            ৳{' '}
                            {Number(
                              account.current_balance || 0,
                            ).toLocaleString('en-US', {
                              minimumFractionDigits: 2,
                            })}
                          </strong>
                        ),
                      },
                      {
                        key: 'status',
                        label: 'Status',
                        children: getStatusTag(account.status as StatusType),
                      },
                      ...(account.created_by_name
                        ? [
                            {
                              key: 'created_by',
                              label: 'Created By',
                              children: account.created_by_name,
                            },
                          ]
                        : []),
                      {
                        key: 'created_at',
                        label: 'Created At',
                        children: dateAndTimeFormat(account.created_at),
                      },
                      {
                        key: 'updated_at',
                        label: 'Updated At',
                        children: dateAndTimeFormat(account.updated_at),
                      },
                    ]}
                  />
                )}
              </Spin>
            ),
          },
          {
            key: 'ledger',
            label: 'Recent Transactions',
            children: (
              <div>
                <div
                  style={{
                    marginBottom: 12,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <Typography.Text type='secondary'>
                    Showing {transactions.length} ledger entries
                  </Typography.Text>
                  <Typography.Text strong>
                    Current Balance: ৳{' '}
                    {Number(
                      ledgerRes?.data?.total_last_balance ??
                        account?.current_balance ??
                        0,
                    ).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </Typography.Text>
                </div>
                <Table<IAccountMiniLedgerItem>
                  dataSource={[...transactions].reverse().slice(0, 20)}
                  rowKey='id'
                  size='small'
                  bordered
                  loading={isLedgerLoading}
                  pagination={false}
                  scroll={{ x: 600 }}
                  columns={[
                    {
                      title: 'Date',
                      dataIndex: 'date',
                      key: 'date',
                      width: 110,
                    },
                    {
                      title: 'Voucher',
                      dataIndex: 'voucher_no',
                      key: 'voucher_no',
                      width: 120,
                    },
                    {
                      title: 'Source',
                      dataIndex: 'source_type',
                      key: 'source_type',
                      width: 130,
                      render: (val: string) => <Tag>{val}</Tag>,
                    },
                    {
                      title: 'Description',
                      dataIndex: 'description',
                      key: 'description',
                    },
                    {
                      title: 'Type',
                      dataIndex: 'type',
                      key: 'type',
                      width: 90,
                      render: (val: string) => (
                        <Tag color={val === 'DEBIT' ? 'green' : 'volcano'}>
                          {val}
                        </Tag>
                      ),
                    },
                    {
                      title: 'Amount',
                      dataIndex: 'amount',
                      key: 'amount',
                      align: 'right',
                      width: 110,
                      render: (val: number) =>
                        `৳ ${Number(val || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
                    },
                    {
                      title: 'Balance',
                      dataIndex: 'last_balance',
                      key: 'last_balance',
                      align: 'right',
                      width: 120,
                      render: (val: number) => (
                        <strong>
                          ৳{' '}
                          {Number(val || 0).toLocaleString('en-US', {
                            minimumFractionDigits: 2,
                          })}
                        </strong>
                      ),
                    },
                  ]}
                />
              </div>
            ),
          },
        ]}
      />
    </Card>
  );
};

export default ViewAccount;
