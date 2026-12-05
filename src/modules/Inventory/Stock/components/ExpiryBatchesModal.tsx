import { Card, Segmented, Table, Tag } from 'antd';
import { useState } from 'react';
import { useGetStockBatchesQuery } from '../api/stockEndpoints';
import type { ExpiryStatusType, IStockBatch } from '../types/stockTypes';

type FilterType = 'EXPIRED' | 'NEAR_EXPIRY' | 'ALL';

const ExpiryBatchesModal = () => {
  const [filter, setFilter] = useState<FilterType>('NEAR_EXPIRY');

  const { data, isFetching } = useGetStockBatchesQuery({
    expiry_status: filter === 'ALL' ? '' : (filter as ExpiryStatusType),
    has_remaining: true,
    limit: 50,
  });

  return (
    <Card size='small' className='modal-container'>
      <div style={{ marginBottom: 12 }}>
        <Segmented
          value={filter}
          onChange={(val) => setFilter(val as FilterType)}
          options={[
            { label: 'Near Expiry (<= 30 Days)', value: 'NEAR_EXPIRY' },
            { label: 'Expired', value: 'EXPIRED' },
            { label: 'All Active Batches', value: 'ALL' },
          ]}
        />
      </div>

      <Table<IStockBatch>
        dataSource={data?.data || []}
        loading={isFetching}
        rowKey='id'
        size='small'
        bordered
        pagination={{ pageSize: 8 }}
        columns={[
          {
            title: 'Batch No',
            dataIndex: 'batch_number',
            key: 'batch_number',
            render: (val: string) => <Tag color='blue'>{val}</Tag>,
          },
          {
            title: 'Product',
            dataIndex: 'product_title',
            key: 'product_title',
            render: (title: string, record) => (
              <div>
                <strong>{title}</strong>
                {record.variant_name && (
                  <Tag color='geekblue' style={{ marginLeft: 6 }}>
                    {record.variant_name}
                  </Tag>
                )}
                <div style={{ fontSize: 11, color: '#888' }}>{record.product_sku}</div>
              </div>
            ),
          },
          {
            title: 'Warehouse',
            dataIndex: 'warehouse_name',
            key: 'warehouse_name',
          },
          {
            title: 'Remaining Qty',
            dataIndex: 'remaining_quantity',
            key: 'remaining_quantity',
            align: 'center',
            render: (val: number) => <strong>{val}</strong>,
          },
          {
            title: 'Expiry Date',
            dataIndex: 'expiry_date',
            key: 'expiry_date',
            render: (val?: string | null) =>
              val ? new Date(val).toLocaleDateString() : '-',
          },
          {
            title: 'Status',
            dataIndex: 'expiry_status',
            key: 'expiry_status',
            align: 'center',
            render: (status?: string) => {
              if (status === 'EXPIRED') return <Tag color='red'>EXPIRED</Tag>;
              if (status === 'NEAR_EXPIRY') return <Tag color='orange'>NEAR EXPIRY</Tag>;
              return <Tag color='green'>VALID</Tag>;
            },
          },
        ]}
      />
    </Card>
  );
};

export default ExpiryBatchesModal;
