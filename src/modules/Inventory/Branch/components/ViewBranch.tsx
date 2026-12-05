import {
  Card,
  Col,
  Descriptions,
  Divider,
  Empty,
  Row,
  Space,
  Spin,
  Statistic,
  Table,
  Tag,
} from 'antd';
import dayjs from 'dayjs';
import { useGetSingleBranchQuery } from '../api/branchEndpoints';
import type { IBranchWarehouseSummary } from '../types/branchTypes';

type Props = {
  id: number;
};

const ViewBranch = ({ id }: Props) => {
  const { data, isLoading, isFetching } = useGetSingleBranchQuery(id);
  const branch = data?.data;

  if (isLoading || isFetching) {
    return (
      <div style={{ textAlign: 'center', padding: 48 }}>
        <Spin size='large' />
      </div>
    );
  }

  if (!branch) {
    return <Empty description='Branch details not found' />;
  }

  const summary = branch.summary;

  return (
    <Space orientation='vertical' size={16} style={{ width: '100%' }}>
      <Card size='small'>
        <Space wrap size={8}>
          <Tag color='purple' style={{ fontWeight: 600 }}>
            {branch.code}
          </Tag>
          <strong style={{ fontSize: 16 }}>{branch.name}</strong>
          <Tag color={branch.is_active ? 'green' : 'red'}>
            {branch.is_active ? 'ACTIVE' : 'INACTIVE'}
          </Tag>
          {branch.is_main_branch && <Tag color='gold'>HEADQUARTERS</Tag>}
          {branch.invoice_prefix && (
            <Tag color='blue'>PREFIX: {branch.invoice_prefix}</Tag>
          )}
        </Space>
      </Card>

      <Row gutter={[12, 12]}>
        <Col xs={12} sm={8} lg={4}>
          <Card size='small'>
            <Statistic
              title='Warehouses'
              value={summary?.warehouses_count ?? 0}
            />
          </Card>
        </Col>
        <Col xs={12} sm={8} lg={4}>
          <Card size='small'>
            <Statistic
              title='Active Staff'
              value={summary?.active_staff_count ?? 0}
            />
          </Card>
        </Col>
        <Col xs={12} sm={8} lg={4}>
          <Card size='small'>
            <Statistic
              title='Stock Units'
              value={summary?.total_stock_items ?? 0}
              precision={2}
            />
          </Card>
        </Col>
        <Col xs={12} sm={8} lg={4}>
          <Card size='small'>
            <Statistic
              title='Stock Value'
              value={summary?.total_stock_value ?? 0}
              precision={2}
            />
          </Card>
        </Col>
        <Col xs={12} sm={8} lg={4}>
          <Card size='small'>
            <Statistic
              title='Accounts'
              value={summary?.accounts_count ?? 0}
            />
          </Card>
        </Col>
        <Col xs={12} sm={8} lg={4}>
          <Card size='small'>
            <Statistic
              title='Account Balance'
              value={summary?.total_account_balance ?? 0}
              precision={2}
            />
          </Card>
        </Col>
      </Row>

      <Descriptions bordered size='small' column={{ xs: 1, sm: 2 }}>
        <Descriptions.Item label='City'>{branch.city || '-'}</Descriptions.Item>
        <Descriptions.Item label='Phone'>
          {branch.phone || '-'}
        </Descriptions.Item>
        <Descriptions.Item label='Email'>
          {branch.email || '-'}
        </Descriptions.Item>
        <Descriptions.Item label='Branch Manager'>
          {branch.manager_name
            ? `${branch.manager_name}${branch.manager_phone ? ` (${branch.manager_phone})` : ''}`
            : '-'}
        </Descriptions.Item>
        <Descriptions.Item label='Invoice Prefix'>
          {branch.invoice_prefix || '-'}
        </Descriptions.Item>
        <Descriptions.Item label='Tax / BIN Number'>
          {branch.tax_number || '-'}
        </Descriptions.Item>
        <Descriptions.Item label='Physical Address' span={2}>
          {branch.address}
        </Descriptions.Item>
        <Descriptions.Item label='POS Receipt Footer' span={2}>
          {branch.receipt_footer || '-'}
        </Descriptions.Item>
        <Descriptions.Item label='Created At'>
          {branch.created_at
            ? dayjs(branch.created_at).format('DD MMM YYYY, hh:mm A')
            : '-'}
        </Descriptions.Item>
        <Descriptions.Item label='Updated At'>
          {branch.updated_at
            ? dayjs(branch.updated_at).format('DD MMM YYYY, hh:mm A')
            : '-'}
        </Descriptions.Item>
      </Descriptions>

      <Divider style={{ margin: '4px 0' }}>
        Linked Warehouses ({branch.warehouses?.length ?? 0})
      </Divider>

      <Table<IBranchWarehouseSummary>
        dataSource={branch.warehouses || []}
        rowKey='id'
        size='small'
        bordered
        pagination={false}
        columns={[
          {
            title: 'Code',
            dataIndex: 'code',
            key: 'code',
            width: 140,
            render: (code: string) => <Tag color='cyan'>{code}</Tag>,
          },
          {
            title: 'Warehouse Name',
            dataIndex: 'name',
            key: 'name',
          },
          {
            title: 'Type',
            dataIndex: 'type',
            key: 'type',
            width: 150,
            render: (type: string) => <Tag>{type}</Tag>,
          },
          {
            title: 'Status',
            dataIndex: 'is_active',
            key: 'is_active',
            width: 100,
            align: 'center',
            render: (active: boolean) => (
              <Tag color={active ? 'green' : 'red'}>
                {active ? 'ACTIVE' : 'INACTIVE'}
              </Tag>
            ),
          },
        ]}
      />
    </Space>
  );
};

export default ViewBranch;
