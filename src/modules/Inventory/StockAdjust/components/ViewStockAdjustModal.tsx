import { Card, Descriptions, Spin, Tag, Typography } from 'antd';
import { dateAndTimeFormat } from '../../../../common/utils/helper.function';
import { useGetSingleStockAdjustmentQuery } from '../api/stockAdjustEndpoints';
import type { TransactionType } from '../types/stockAdjustTypes';

type Props = {
  id: number | string;
};

const getTransactionColor = (type: TransactionType) => {
  switch (type) {
    case 'DAMAGED':
      return 'error';
    case 'EXPIRED':
      return 'magenta';
    case 'MANUAL_ADJUSTMENT':
      return 'blue';
    case 'PURCHASE_RECEIVED':
      return 'success';
    case 'TRANSFER_IN':
      return 'geekblue';
    case 'TRANSFER_OUT':
      return 'orange';
    case 'OPENING_STOCK':
      return 'purple';
    default:
      return 'default';
  }
};

const ViewStockAdjustModal = ({ id }: Props) => {
  const { data, isLoading } = useGetSingleStockAdjustmentQuery(id);
  const record = data?.data;

  if (isLoading) {
    return (
      <div style={{ textAlign: 'center', padding: 32 }}>
        <Spin />
      </div>
    );
  }

  if (!record) {
    return (
      <Typography.Text type='secondary'>
        Stock adjustment record not found.
      </Typography.Text>
    );
  }

  const qtyChange = Number(record.quantity_change);

  return (
    <Card size='small'>
      <Descriptions bordered column={2} size='small'>
        <Descriptions.Item label='Adjustment ID'>
          #{record.id}
        </Descriptions.Item>
        <Descriptions.Item label='Date & Time'>
          {dateAndTimeFormat(record.created_at)}
        </Descriptions.Item>
        <Descriptions.Item label='Product'>
          <strong>{record.product_title}</strong>
        </Descriptions.Item>
        <Descriptions.Item label='Product SKU'>
          <code>{record.product_sku}</code>
        </Descriptions.Item>
        {record.variant_name && (
          <>
            <Descriptions.Item label='Variant'>
              {record.variant_name}
            </Descriptions.Item>
            <Descriptions.Item label='Variant SKU'>
              <code>{record.variant_sku || '-'}</code>
            </Descriptions.Item>
          </>
        )}
        <Descriptions.Item label='Branch'>
          {record.branch_name
            ? `${record.branch_name}${record.branch_code ? ` (${record.branch_code})` : ''}`
            : 'Central'}
        </Descriptions.Item>
        <Descriptions.Item label='Warehouse'>
          {record.warehouse_name
            ? `${record.warehouse_name}${record.warehouse_code ? ` (${record.warehouse_code})` : ''}`
            : '-'}
        </Descriptions.Item>
        <Descriptions.Item label='Adjustment Type'>
          <Tag color={getTransactionColor(record.transaction_type)}>
            {record.transaction_type.replace(/_/g, ' ')}
          </Tag>
        </Descriptions.Item>
        <Descriptions.Item label='Batch Number'>
          {record.batch_number ? <code>{record.batch_number}</code> : '-'}
        </Descriptions.Item>
        <Descriptions.Item label='Previous Quantity'>
          {record.previous_quantity}
        </Descriptions.Item>
        <Descriptions.Item label='Quantity Change'>
          <span
            style={{
              fontWeight: 700,
              color: qtyChange > 0 ? '#52c41a' : qtyChange < 0 ? '#cf1322' : '#595959',
            }}
          >
            {qtyChange > 0 ? `+${qtyChange}` : qtyChange}
          </span>
        </Descriptions.Item>
        <Descriptions.Item label='New Quantity'>
          <strong>{record.new_quantity}</strong>
        </Descriptions.Item>
        <Descriptions.Item label='Reference'>
          {record.reference_type || record.reference_id
            ? `${record.reference_type || ''} ${record.reference_id || ''}`.trim()
            : '-'}
        </Descriptions.Item>
        <Descriptions.Item label='Recorded By' span={2}>
          {record.created_by_name
            ? `${record.created_by_name}${record.created_by_email ? ` (${record.created_by_email})` : ''}`
            : 'System'}
        </Descriptions.Item>
        <Descriptions.Item label='Notes / Reason' span={2}>
          {record.notes || '-'}
        </Descriptions.Item>
      </Descriptions>
    </Card>
  );
};

export default ViewStockAdjustModal;
